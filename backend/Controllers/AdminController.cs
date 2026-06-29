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
    private readonly KnowledgeBaseService _kb;

    public AdminController(AdminTokenService tokenService, IConfiguration config, IDbContextFactory<AppDbContext> dbFactory, KnowledgeBaseService kb)
    {
        _tokenService = tokenService;
        _config = config;
        _dbFactory = dbFactory;
        _kb = kb;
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

    [HttpGet("kb/template")]
    public IActionResult GetKbTemplate([FromHeader(Name = "X-Admin-Token")] string? token)
    {
        if (!_tokenService.IsValid(token))
            return Unauthorized(new { error = "Ogiltig eller saknad admin-token." });

        var csv =
            "Kategori,Fråga,Svar\r\n" +
            "Faktura,Hur betalar jag min faktura?,Betalning sker via autogiro eller e-faktura på Mina sidor.\r\n" +
            "Support,Hur kontaktar jag kundtjänst?,Ring 010-12345 eller chatta på vår hemsida vardagar 9-18.\r\n" +
            "Leverans,Hur lång är leveranstiden?,Leverans sker inom 2-5 arbetsdagar.\r\n";

        var bytes = System.Text.Encoding.UTF8.GetPreamble().Concat(System.Text.Encoding.UTF8.GetBytes(csv)).ToArray();
        return File(bytes, "text/csv;charset=utf-8", "kb-mall.csv");
    }

    [HttpPost("kb/import/{companyId:int}")]
    [Consumes("multipart/form-data")]
    public async Task<IActionResult> ImportKb(
        int companyId,
        [FromHeader(Name = "X-Admin-Token")] string? token,
        IFormFile file)
    {
        if (!_tokenService.IsValid(token))
            return Unauthorized(new { error = "Ogiltig eller saknad admin-token." });

        using var db = _dbFactory.CreateDbContext();
        if (!await db.Companies.AnyAsync(c => c.Id == companyId))
            return NotFound(new { error = "Företag hittades inte." });

        if (file == null || file.Length == 0)
            return BadRequest(new { error = "Ingen fil skickades." });

        using var reader = new System.IO.StreamReader(file.OpenReadStream(), System.Text.Encoding.UTF8);
        var entries = new List<KbEntry>();
        var lineNum = 0;
        string? line;

        while ((line = await reader.ReadLineAsync()) != null)
        {
            lineNum++;
            if (lineNum == 1 || string.IsNullOrWhiteSpace(line)) continue;

            var fields = ParseCsvLine(line);
            if (fields.Count < 3) continue;

            var category = fields[0].Trim();
            var question = fields[1].Trim();
            var answer   = fields[2].Trim();
            if (string.IsNullOrEmpty(question) || string.IsNullOrEmpty(answer)) continue;

            entries.Add(new KbEntry
            {
                CompanyId = companyId,
                Category  = category,
                Question  = question,
                Answer    = answer,
                Level     = "B",
            });
        }

        if (entries.Count == 0)
            return BadRequest(new { error = "Inga giltiga rader hittades. Kontrollera att filen följer mallen." });

        var count = _kb.ImportEntries(entries);
        return Ok(new { imported = count });
    }

    private static List<string> ParseCsvLine(string line)
    {
        var fields  = new List<string>();
        var current = new System.Text.StringBuilder();
        bool inQuotes = false;
        foreach (char c in line)
        {
            if (c == '"')          { inQuotes = !inQuotes; }
            else if (c == ',' && !inQuotes) { fields.Add(current.ToString()); current.Clear(); }
            else                   { current.Append(c); }
        }
        fields.Add(current.ToString());
        return fields;
    }
}

public record CreateCompanyRequest(string Name, string SystemPrompt);
public record UpdateCompanyRequest(bool? IsActive, string? SystemPrompt);
