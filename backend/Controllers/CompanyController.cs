using Microsoft.AspNetCore.Cors;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Backend.Data;

namespace Backend.Controllers;

[ApiController]
[Route("api/company")]
[EnableCors("AllowWidget")]
public class CompanyController : ControllerBase
{
    private readonly IDbContextFactory<AppDbContext> _dbFactory;

    public CompanyController(IDbContextFactory<AppDbContext> dbFactory)
    {
        _dbFactory = dbFactory;
    }

    [HttpGet("config")]
    [HttpGet("/api/public/{companyId:int}/config")] // Hostad chattsida — companyId identifieras via URL, se ApiKeyMiddleware
    public async Task<IActionResult> GetConfig()
    {
        var companyId = HttpContext.Items["CompanyId"] as int? ?? 1;
        using var db = _dbFactory.CreateDbContext();
        var company = await db.Companies
            .Where(c => c.Id == companyId)
            .Select(c => new { c.Name, c.LogoUrl, c.SupportEscalationUrl })
            .FirstOrDefaultAsync();

        if (company == null) return NotFound();
        return Ok(new { name = company.Name, logoUrl = company.LogoUrl, hasEscalation = !string.IsNullOrWhiteSpace(company.SupportEscalationUrl) });
    }
}
