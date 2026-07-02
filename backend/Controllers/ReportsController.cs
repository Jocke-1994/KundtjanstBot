using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Backend.Data;
using Backend.Services;

namespace Backend.Controllers;

[ApiController]
[Route("api/admin/reports")]
public class ReportsController : ControllerBase
{
    private readonly AdminTokenService _tokenService;
    private readonly IDbContextFactory<AppDbContext> _dbFactory;

    public ReportsController(AdminTokenService tokenService, IDbContextFactory<AppDbContext> dbFactory)
    {
        _tokenService = tokenService;
        _dbFactory = dbFactory;
    }

    [HttpGet("global")]
    public async Task<IActionResult> GetGlobal([FromHeader(Name = "X-Admin-Token")] string? token)
    {
        if (!_tokenService.IsValid(token))
            return Unauthorized(new { error = "Ogiltig eller saknad admin-token." });

        using var db = _dbFactory.CreateDbContext();
        var logs = await db.Logs.ToListAsync();
        var companies = await db.Companies.OrderBy(c => c.Id).ToListAsync();

        var tenants = companies.Select(c =>
        {
            var cl = logs.Where(l => l.CompanyId == c.Id).ToList();
            var latencies = cl.Where(l => l.LatencyMs.HasValue).Select(l => l.LatencyMs!.Value).ToList();
            return new
            {
                c.Id,
                c.Name,
                c.IsActive,
                Conversations = cl.Count,
                TokensIn      = cl.Sum(l => l.TokensIn ?? 0),
                TokensOut     = cl.Sum(l => l.TokensOut ?? 0),
                AvgLatencyMs  = latencies.Count > 0 ? (long)latencies.Average() : 0
            };
        }).ToList();

        return Ok(new
        {
            TotalConversations = logs.Count,
            TotalTokensIn      = logs.Sum(l => l.TokensIn ?? 0),
            TotalTokensOut     = logs.Sum(l => l.TokensOut ?? 0),
            ActiveTenants      = companies.Count(c => c.IsActive),
            Tenants            = tenants
        });
    }

    [HttpGet("{companyId:int}")]
    public async Task<IActionResult> GetByCompany(
        int companyId,
        [FromHeader(Name = "X-Admin-Token")] string? token)
    {
        if (!_tokenService.IsValid(token))
            return Unauthorized(new { error = "Ogiltig eller saknad admin-token." });

        using var db = _dbFactory.CreateDbContext();
        var company = await db.Companies.FindAsync(companyId);
        if (company == null)
            return NotFound(new { error = "Företag hittades inte." });

        var logs = await db.Logs.Where(l => l.CompanyId == companyId).ToListAsync();
        var total   = logs.Count;
        var kb      = logs.Count(l => l.Source == "kb");
        var ai      = logs.Count(l => l.Source == "ai");
        var blocked = logs.Count(l => l.Source == "blocked");

        var latencies  = logs.Where(l => l.LatencyMs.HasValue).Select(l => l.LatencyMs!.Value).ToList();
        var tokensIn   = logs.Where(l => l.TokensIn.HasValue).Select(l => (double)l.TokensIn!.Value).ToList();
        var tokensOut  = logs.Where(l => l.TokensOut.HasValue).Select(l => (double)l.TokensOut!.Value).ToList();

        var cutoff = DateTime.UtcNow.Date.AddDays(-6);
        var daily = Enumerable.Range(0, 7)
            .Select(i => cutoff.AddDays(i))
            .Select(date => new
            {
                Date  = date.ToString("yyyy-MM-dd"),
                Count = logs.Count(l => l.Timestamp.Date == date)
            })
            .ToList();

        var topQuestions = logs
            .GroupBy(l => l.Question.Trim().ToLower())
            .OrderByDescending(g => g.Count())
            .Take(10)
            .Select(g => new { Question = g.First().Question, Count = g.Count() })
            .ToList();

        var feedbacks = await db.Feedbacks
            .Where(f => f.CompanyId == companyId)
            .OrderByDescending(f => f.CreatedAt)
            .ToListAsync();

        var fbPositive = feedbacks.Count(f => f.IsPositive);
        var fbNegative = feedbacks.Count(f => !f.IsPositive);
        var negativeComments = feedbacks
            .Where(f => !f.IsPositive && !string.IsNullOrWhiteSpace(f.Comment))
            .Take(20)
            .Select(f => new { f.Comment, f.CreatedAt })
            .ToList();

        return Ok(new
        {
            CompanyName      = company.Name,
            Total            = total,
            SourceBreakdown  = new { Kb = kb, Ai = ai, Blocked = blocked },
            AvgLatencyMs     = latencies.Count > 0 ? (long)latencies.Average() : 0,
            AvgTokensIn      = tokensIn.Count  > 0 ? (long)tokensIn.Average()  : 0,
            AvgTokensOut     = tokensOut.Count > 0 ? (long)tokensOut.Average() : 0,
            DailyVolume      = daily,
            TopQuestions     = topQuestions,
            Feedback         = new { Positive = fbPositive, Negative = fbNegative, NegativeComments = negativeComments }
        });
    }

    [HttpGet("{companyId:int}/day/{date}")]
    public async Task<IActionResult> GetByCompanyAndDay(
        int companyId,
        string date,
        [FromHeader(Name = "X-Admin-Token")] string? token)
    {
        if (!_tokenService.IsValid(token))
            return Unauthorized(new { error = "Ogiltig eller saknad admin-token." });

        if (!DateTime.TryParseExact(date, "yyyy-MM-dd", null, System.Globalization.DateTimeStyles.None, out var day))
            return BadRequest(new { error = "Ogiltigt datumformat, förväntar yyyy-MM-dd." });

        using var db = _dbFactory.CreateDbContext();
        var company = await db.Companies.FindAsync(companyId);
        if (company == null)
            return NotFound(new { error = "Företag hittades inte." });

        var conversations = await db.Logs
            .Where(l => l.CompanyId == companyId && l.Timestamp.Date == day.Date)
            .OrderBy(l => l.Timestamp)
            .Select(l => new
            {
                l.Timestamp,
                l.Question,
                l.Answer,
                l.Source
            })
            .ToListAsync();

        return Ok(new { Date = date, Conversations = conversations });
    }
}
