using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Backend.Data;
using Backend.Services;

namespace Backend.Controllers;

[ApiController]
[Route("api/[controller]")]
public class LogController : ControllerBase
{
    private readonly IDbContextFactory<AppDbContext> _dbFactory;
    private readonly AdminTokenService _tokenService;

    public LogController(IDbContextFactory<AppDbContext> dbFactory, AdminTokenService tokenService)
    {
        _dbFactory = dbFactory;
        _tokenService = tokenService;
    }

    [HttpGet]
    public async Task<IActionResult> Get([FromHeader(Name = "X-Admin-Token")] string? token)
    {
        if (!_tokenService.IsValid(token))
            return Unauthorized(new { error = "Ogiltig eller saknad admin-token." });

        using var db = _dbFactory.CreateDbContext();
        var logs = await db.Logs
            .OrderByDescending(l => l.Timestamp)
            .ToListAsync();

        var logIds = logs.Select(l => l.Id).ToList();
        var feedbacks = await db.Feedbacks
            .Where(f => logIds.Contains(f.ConversationLogId))
            .ToListAsync();

        var feedbackByLogId = feedbacks.ToDictionary(f => f.ConversationLogId);

        var result = logs.Select(l => new
        {
            l.Id,
            l.CompanyId,
            l.Timestamp,
            l.Question,
            l.Answer,
            l.Source,
            l.LatencyMs,
            l.TokensIn,
            l.TokensOut,
            Feedback = feedbackByLogId.TryGetValue(l.Id, out var f)
                ? (object)new { f.IsPositive, f.Comment }
                : null
        });

        return Ok(result);
    }
}
