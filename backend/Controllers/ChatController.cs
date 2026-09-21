using Microsoft.AspNetCore.Cors;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.EntityFrameworkCore;
using Backend.Data;
using Backend.Models;
using Backend.Services;

namespace Backend.Controllers;

[ApiController]
[Route("api/[controller]")]
[EnableRateLimiting("chat")]
[EnableCors("AllowWidget")]
public class ChatController : ControllerBase
{
    private readonly ClaudeService _claudeService;
    private readonly KnowledgeBaseService _kb;
    private readonly InputValidationService _inputValidationService;
    private readonly ConversationLogService _logService;
    private readonly DiscordNotifyService _discordNotify;
    private readonly IDbContextFactory<AppDbContext> _dbFactory;
    private readonly ILogger<ChatController> _logger;

    public ChatController(
        ClaudeService claudeService,
        KnowledgeBaseService kb,
        InputValidationService inputValidationService,
        ConversationLogService logService,
        DiscordNotifyService discordNotify,
        IDbContextFactory<AppDbContext> dbFactory,
        ILogger<ChatController> logger)
    {
        _claudeService = claudeService;
        _kb = kb;
        _inputValidationService = inputValidationService;
        _logService = logService;
        _discordNotify = discordNotify;
        _dbFactory = dbFactory;
        _logger = logger;
    }

    private Task NotifyDiscordAsync(Company company, string question, string answer, string source) =>
        company.DiscordNotifyWebhookUrl != null
            ? _discordNotify.NotifyAsync(company.DiscordNotifyWebhookUrl, company.Name, question, answer, source)
            : Task.CompletedTask;

    private static bool HasMultipleQuestions(string message) =>
        message.Count(c => c == '?') > 1;

    [HttpPost]
    [HttpPost("/api/public/{companyId:int}/chat")] // Hostad chattsida — companyId identifieras via URL, se ApiKeyMiddleware
    public async Task<IActionResult> Post([FromBody] ChatRequest request)
    {
        var companyId = HttpContext.Items["CompanyId"] as int? ?? 1;

        using var db = _dbFactory.CreateDbContext();
        var company = await db.Companies.FindAsync(companyId);
        if (company == null)
            return StatusCode(500, "Företagskonfiguration saknas.");

        if (!_inputValidationService.IsSafe(request.Message))
        {
            var reply = "Jag kan tyvärr bara hjälpa dig med frågor om våra tjänster.";
            var blockedId = _logService.Add(new ConversationLog
            {
                CompanyId = companyId,
                Timestamp = DateTime.UtcNow,
                Question  = request.Message,
                Answer    = reply,
                Source    = "blocked",
            });
            await NotifyDiscordAsync(company, request.Message, reply, "blocked");
            return Ok(new ChatResponse { Reply = reply, Source = "blocked", ConversationLogId = blockedId });
        }

        var entry = HasMultipleQuestions(request.Message) ? null : _kb.FindEntry(request.Message, companyId);
        if (entry != null)
        {
            _logger.LogInformation("KB-träff för fråga: {Message}", request.Message);
            var kbReply = company.SupportEscalationUrl != null
                ? entry.Answer + "\n\nDet här svaret finns också under Vanliga frågor."
                : entry.Answer;
            var kbId = _logService.Add(new ConversationLog
            {
                CompanyId = companyId,
                Timestamp = DateTime.UtcNow,
                Question  = request.Message,
                Answer    = entry.Answer,
                Source    = "kb",
            });
            await NotifyDiscordAsync(company, request.Message, entry.Answer, "kb");
            return Ok(new ChatResponse { Reply = kbReply, Source = "kb", ConversationLogId = kbId });
        }

        var result = await _claudeService.SendAsync(request.Messages, company.SystemPrompt, company.EventsSearchUrl);

        // Svar baserade på live händelsedata ska inte cachas i KB — de är
        // tidskänsliga och skulle annars serveras som ett inaktuellt svar
        // på en liknande fråga imorgon (fuzzy-matchning i FindEntry)
        if (!result.UsedTool)
            _kb.AddEntry(request.Message, result.Reply, companyId);

        var aiId = _logService.Add(new ConversationLog
        {
            CompanyId = companyId,
            Timestamp = DateTime.UtcNow,
            Question  = request.Message,
            Answer    = result.Reply,
            Source    = "ai",
            LatencyMs = result.LatencyMs,
            TokensIn  = result.TokensIn,
            TokensOut = result.TokensOut,
        });

        await NotifyDiscordAsync(company, request.Message, result.Reply, "ai");

        return Ok(new ChatResponse
        {
            Reply              = result.Reply,
            Source             = "ai",
            LatencyMs          = result.LatencyMs,
            TokensIn           = result.TokensIn,
            TokensOut          = result.TokensOut,
            Suggestions        = _kb.GetSuggestions(request.Message, companyId),
            ConversationLogId  = aiId,
            LowConfidence      = result.LowConfidence,
        });
    }
}
