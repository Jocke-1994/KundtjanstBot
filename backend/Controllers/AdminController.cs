using System.Security.Cryptography;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Backend.Data;
using Backend.Models;
using Backend.Services;

namespace Backend.Controllers;

[ApiController]
[Route("api/admin")]
public class AdminController : ControllerBase
{
    private readonly AdminTokenService _tokenService;
    private readonly IConfiguration _config;
    private readonly IDbContextFactory<AppDbContext> _dbFactory;

    public AdminController(AdminTokenService tokenService, IConfiguration config, IDbContextFactory<AppDbContext> dbFactory)
    {
        _tokenService = tokenService;
        _config = config;
        _dbFactory = dbFactory;
    }

    [HttpPost("verify")]
    public IActionResult Verify([FromBody] VerifyRequest request)
    {
        var pin = _config["ADMIN_PIN"];
        if (string.IsNullOrEmpty(pin) || request.Pin != pin)
            return Unauthorized(new { error = "Fel PIN-kod." });

        return Ok(new { token = _tokenService.Issue() });
    }

    [HttpGet("companies")]
    public async Task<IActionResult> GetCompanies([FromHeader(Name = "X-Admin-Token")] string? token)
    {
        if (!_tokenService.IsValid(token))
            return Unauthorized(new { error = "Ogiltig eller saknad admin-token." });

        using var db = _dbFactory.CreateDbContext();
        var companies = await db.Companies
            .OrderBy(c => c.Id)
            .Select(c => new { c.Id, c.Name, c.ApiKey, c.IsActive, c.CreatedAt })
            .ToListAsync();

        return Ok(companies);
    }

    [HttpPost("companies")]
    public async Task<IActionResult> CreateCompany(
        [FromHeader(Name = "X-Admin-Token")] string? token,
        [FromBody] CreateCompanyRequest request)
    {
        if (!_tokenService.IsValid(token))
            return Unauthorized(new { error = "Ogiltig eller saknad admin-token." });

        if (string.IsNullOrWhiteSpace(request.Name))
            return BadRequest(new { error = "Namn krävs." });

        var apiKey = "lmb_" + Convert.ToHexString(RandomNumberGenerator.GetBytes(8)).ToLower();

        var company = new Company
        {
            Name = request.Name.Trim(),
            ApiKey = apiKey,
            SystemPrompt = request.SystemPrompt ?? "",
            IsActive = true,
            CreatedAt = DateTime.UtcNow
        };

        using var db = _dbFactory.CreateDbContext();
        db.Companies.Add(company);
        await db.SaveChangesAsync();

        return Ok(new { company.Id, company.Name, company.ApiKey, company.IsActive, company.CreatedAt });
    }

    [HttpDelete("companies/{id:int}")]
    public async Task<IActionResult> DeleteCompany(
        int id,
        [FromHeader(Name = "X-Admin-Token")] string? token)
    {
        if (!_tokenService.IsValid(token))
            return Unauthorized(new { error = "Ogiltig eller saknad admin-token." });

        if (id == 1)
            return BadRequest(new { error = "Demo-tenanten kan inte tas bort." });

        using var db = _dbFactory.CreateDbContext();
        var company = await db.Companies.FindAsync(id);
        if (company == null)
            return NotFound(new { error = "Företag hittades inte." });

        db.Companies.Remove(company);
        await db.SaveChangesAsync();
        return Ok(new { deleted = id });
    }

    [HttpPatch("companies/{id:int}")]
    public async Task<IActionResult> UpdateCompany(
        int id,
        [FromHeader(Name = "X-Admin-Token")] string? token,
        [FromBody] UpdateCompanyRequest request)
    {
        if (!_tokenService.IsValid(token))
            return Unauthorized(new { error = "Ogiltig eller saknad admin-token." });

        using var db = _dbFactory.CreateDbContext();
        var company = await db.Companies.FindAsync(id);
        if (company == null)
            return NotFound(new { error = "Företag hittades inte." });

        if (request.IsActive.HasValue)
            company.IsActive = request.IsActive.Value;

        if (request.SystemPrompt is not null)
            company.SystemPrompt = request.SystemPrompt;

        await db.SaveChangesAsync();
        return Ok(new { company.Id, company.Name, company.ApiKey, company.IsActive, company.CreatedAt });
    }
}

public record CreateCompanyRequest(string Name, string SystemPrompt);
public record UpdateCompanyRequest(bool? IsActive, string? SystemPrompt);
