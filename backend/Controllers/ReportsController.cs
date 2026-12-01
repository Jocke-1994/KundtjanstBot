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
    private readonly IConfiguration _config;

    public ReportsController(AdminTokenService tokenService, IDbContextFactory<AppDbContext> dbFactory, IConfiguration config)
    {
        _tokenService = tokenService;
        _dbFactory = dbFactory;
        _config = config;
    }

    // Uppskattad kostnad — baserad på Claude-modellen som ClaudeService anropar
    // (claude-sonnet-4-6) och en ungefärlig USD/SEK-kurs. Priser och kurs är
    // konfigurerbara i appsettings.json eftersom båda rör sig över tid; ingen
    // historisk växelkurs används, dagens kurs tillämpas på all data.
    private decimal EstimateCostSek(long tokensIn, long tokensOut)
    {
        var inputPrice  = _config.GetValue("ClaudeCost:InputPricePerMillionUsd", 3.0m);
        var outputPrice = _config.GetValue("ClaudeCost:OutputPricePerMillionUsd", 15.0m);
        var usdToSek    = _config.GetValue("ClaudeCost:UsdToSekRate", 9.84m);

        var usd = (tokensIn / 1_000_000m) * inputPrice + (tokensOut / 1_000_000m) * outputPrice;
        return Math.Round(usd * usdToSek, 2);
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
            var tokensIn  = cl.Sum(l => l.TokensIn ?? 0);
            var tokensOut = cl.Sum(l => l.TokensOut ?? 0);
            return new
            {
                c.Id,
                c.Name,
                c.IsActive,
                Conversations   = cl.Count,
                TokensIn        = tokensIn,
                TokensOut       = tokensOut,
                AvgLatencyMs    = latencies.Count > 0 ? (long)latencies.Average() : 0,
                EstimatedCostSek = EstimateCostSek(tokensIn, tokensOut)
            };
        }).ToList();

        var totalTokensIn  = logs.Sum(l => l.TokensIn ?? 0);
        var totalTokensOut = logs.Sum(l => l.TokensOut ?? 0);

        return Ok(new
        {
            TotalConversations   = logs.Count,
            TotalTokensIn        = totalTokensIn,
            TotalTokensOut       = totalTokensOut,
            TotalEstimatedCostSek = EstimateCostSek(totalTokensIn, totalTokensOut),
            ActiveTenants        = companies.Count(c => c.IsActive),
            Tenants              = tenants
        });
    }

    private static bool TryParseDate(string? value, out DateTime date)
    {
        return DateTime.TryParseExact(value, "yyyy-MM-dd", null, System.Globalization.DateTimeStyles.None, out date);
    }

    [HttpGet("{companyId:int}")]
    public async Task<IActionResult> GetByCompany(
        int companyId,
        [FromQuery] string? from,
        [FromQuery] string? to,
        [FromHeader(Name = "X-Admin-Token")] string? token)
    {
        if (!_tokenService.IsValid(token))
            return Unauthorized(new { error = "Ogiltig eller saknad admin-token." });

        DateTime? fromDate = TryParseDate(from, out var f) ? f.Date : null;
        DateTime? toDate   = TryParseDate(to, out var t) ? t.Date : null;

        using var db = _dbFactory.CreateDbContext();
        var company = await db.Companies.FindAsync(companyId);
        if (company == null)
            return NotFound(new { error = "Företag hittades inte." });

        var logsQuery = db.Logs.Where(l => l.CompanyId == companyId);
        if (fromDate.HasValue) logsQuery = logsQuery.Where(l => l.Timestamp.Date >= fromDate.Value);
        if (toDate.HasValue)   logsQuery = logsQuery.Where(l => l.Timestamp.Date <= toDate.Value);
        var logs = await logsQuery.ToListAsync();

        var total   = logs.Count;
        var kb      = logs.Count(l => l.Source == "kb");
        var ai      = logs.Count(l => l.Source == "ai");
        var blocked = logs.Count(l => l.Source == "blocked");

        var latencies  = logs.Where(l => l.LatencyMs.HasValue).Select(l => l.LatencyMs!.Value).ToList();
        var tokensIn   = logs.Where(l => l.TokensIn.HasValue).Select(l => (double)l.TokensIn!.Value).ToList();
        var tokensOut  = logs.Where(l => l.TokensOut.HasValue).Select(l => (double)l.TokensOut!.Value).ToList();
        var sumTokensIn  = logs.Sum(l => l.TokensIn ?? 0);
        var sumTokensOut = logs.Sum(l => l.TokensOut ?? 0);

        var rangeStart = fromDate ?? DateTime.UtcNow.Date.AddDays(-6);
        var rangeEnd   = toDate ?? DateTime.UtcNow.Date;
        var dayCount   = Math.Max(0, (rangeEnd - rangeStart).Days) + 1;
        var daily = Enumerable.Range(0, dayCount)
            .Select(i => rangeEnd.AddDays(-i))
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

        var feedbacksQuery = db.Feedbacks.Where(f => f.CompanyId == companyId);
        if (fromDate.HasValue) feedbacksQuery = feedbacksQuery.Where(f => f.CreatedAt.Date >= fromDate.Value);
        if (toDate.HasValue)   feedbacksQuery = feedbacksQuery.Where(f => f.CreatedAt.Date <= toDate.Value);
        var feedbacks = await feedbacksQuery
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
            EstimatedCostSek = EstimateCostSek(sumTokensIn, sumTokensOut),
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

        if (!TryParseDate(date, out var day))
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

    [HttpGet("{companyId:int}/feedbacks")]
    public async Task<IActionResult> GetFeedbacks(
        int companyId,
        [FromQuery] string? from,
        [FromQuery] string? to,
        [FromHeader(Name = "X-Admin-Token")] string? token)
    {
        if (!_tokenService.IsValid(token))
            return Unauthorized(new { error = "Ogiltig eller saknad admin-token." });

        DateTime? fromDate = TryParseDate(from, out var f) ? f.Date : null;
        DateTime? toDate   = TryParseDate(to, out var t) ? t.Date : null;

        using var db = _dbFactory.CreateDbContext();
        var company = await db.Companies.FindAsync(companyId);
        if (company == null)
            return NotFound(new { error = "Företag hittades inte." });

        var query = db.Feedbacks
            .Include(f => f.ConversationLog)
            .Where(f => f.CompanyId == companyId);

        if (fromDate.HasValue) query = query.Where(f => f.CreatedAt.Date >= fromDate.Value);
        if (toDate.HasValue)   query = query.Where(f => f.CreatedAt.Date <= toDate.Value);

        var feedbacks = await query
            .OrderByDescending(f => f.CreatedAt)
            .Select(f => new
            {
                f.IsPositive,
                f.Comment,
                f.CreatedAt,
                Question = f.ConversationLog.Question,
                Answer   = f.ConversationLog.Answer,
            })
            .ToListAsync();

        return Ok(new { Feedbacks = feedbacks });
    }

    [HttpGet("{companyId:int}/question")]
    public async Task<IActionResult> GetByCompanyAndQuestion(
        int companyId,
        [FromQuery] string text,
        [FromQuery] string? from,
        [FromQuery] string? to,
        [FromHeader(Name = "X-Admin-Token")] string? token)
    {
        if (!_tokenService.IsValid(token))
            return Unauthorized(new { error = "Ogiltig eller saknad admin-token." });

        if (string.IsNullOrWhiteSpace(text))
            return BadRequest(new { error = "Frågetext saknas." });

        DateTime? fromDate = TryParseDate(from, out var f) ? f.Date : null;
        DateTime? toDate   = TryParseDate(to, out var t) ? t.Date : null;

        using var db = _dbFactory.CreateDbContext();
        var company = await db.Companies.FindAsync(companyId);
        if (company == null)
            return NotFound(new { error = "Företag hittades inte." });

        var normalized = text.Trim().ToLower();
        var logsQuery = db.Logs.Where(l => l.CompanyId == companyId);
        if (fromDate.HasValue) logsQuery = logsQuery.Where(l => l.Timestamp.Date >= fromDate.Value);
        if (toDate.HasValue)   logsQuery = logsQuery.Where(l => l.Timestamp.Date <= toDate.Value);

        var occurrences = (await logsQuery.ToListAsync())
            .Where(l => l.Question.Trim().ToLower() == normalized)
            .OrderBy(l => l.Timestamp)
            .Select(l => new { l.Timestamp, l.Answer })
            .ToList();

        return Ok(new { Question = text, Occurrences = occurrences });
    }
}
