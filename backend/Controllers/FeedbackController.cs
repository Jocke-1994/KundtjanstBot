using Microsoft.AspNetCore.Cors;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Backend.Data;
using Backend.Models;

namespace Backend.Controllers;

[ApiController]
[Route("api/[controller]")]
[EnableCors("AllowWidget")]
public class FeedbackController : ControllerBase
{
    private readonly IDbContextFactory<AppDbContext> _dbFactory;

    public FeedbackController(IDbContextFactory<AppDbContext> dbFactory)
    {
        _dbFactory = dbFactory;
    }

    [HttpPost]
    [HttpPost("/api/public/{companyId:int}/feedback")] // Hostad chattsida — companyId identifieras via URL, se ApiKeyMiddleware
    public async Task<IActionResult> Post([FromBody] FeedbackRequest request)
    {
        var companyId = HttpContext.Items["CompanyId"] as int? ?? 1;

        using var db = _dbFactory.CreateDbContext();
        var log = await db.Logs.FindAsync(request.ConversationLogId);
        if (log == null || log.CompanyId != companyId)
            return NotFound();

        db.Feedbacks.Add(new Feedback
        {
            ConversationLogId = request.ConversationLogId,
            CompanyId         = companyId,
            IsPositive        = request.IsPositive,
            Comment           = request.Comment?.Trim(),
            CreatedAt         = DateTime.UtcNow,
        });
        await db.SaveChangesAsync();
        return Ok();
    }
}

public record FeedbackRequest(int ConversationLogId, bool IsPositive, string? Comment);
