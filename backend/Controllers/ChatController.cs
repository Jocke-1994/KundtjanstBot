using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Backend.Models;
using Backend.Services;

namespace Backend.Controllers;

[ApiController]
[Route("api/[controller]")]
[EnableRateLimiting("chat")]
public class ChatController : ControllerBase
{
    private readonly ClaudeService _claudeService;
    private readonly KnowledgeBaseService _kb;
    private readonly InputValidationService _inputValidationService;
    private readonly ConversationLogService _logService;
    private readonly ILogger<ChatController> _logger;

    public ChatController(
        ClaudeService claudeService,
        KnowledgeBaseService kb,
        InputValidationService inputValidationService,
        ConversationLogService logService,
        ILogger<ChatController> logger)
    {
        _claudeService = claudeService;
        _kb = kb;
        _inputValidationService = inputValidationService;
        _logService = logService;
        _logger = logger;
    }

    private static bool HasMultipleQuestions(string message) =>
        message.Count(c => c == '?') > 1;

    [HttpPost]
    public async Task<IActionResult> Post([FromBody] ChatRequest request)
    {
        if (!_inputValidationService.IsSafe(request.Message))
        {
            var reply = "Jag kan tyvärr bara hjälpa dig med frågor om Lumios tjänster.";
            _logService.Add(new ConversationLog
            {
                CompanyId = 1,
                Timestamp = DateTime.UtcNow,
                Question  = request.Message,
                Answer    = reply,
                Source    = "blocked",
            });
            return Ok(new ChatResponse { Reply = reply, Source = "blocked" });
        }

        var entry = HasMultipleQuestions(request.Message) ? null : _kb.FindEntry(request.Message);
        if (entry != null)
        {
            _logger.LogInformation("KB-träff för fråga: {Message}", request.Message);
            _logService.Add(new ConversationLog
            {
                CompanyId = 1,
                Timestamp = DateTime.UtcNow,
                Question  = request.Message,
                Answer    = entry.Answer,
                Source    = "kb",
            });
            return Ok(new ChatResponse { Reply = entry.Answer, Source = "kb" });
        }

        var result = await _claudeService.SendAsync(request.Messages);
        _kb.AddEntry(request.Message, result.Reply);

        _logService.Add(new ConversationLog
        {
            CompanyId = 1,
            Timestamp = DateTime.UtcNow,
            Question  = request.Message,
            Answer    = result.Reply,
            Source    = "ai",
            LatencyMs = result.LatencyMs,
            TokensIn  = result.TokensIn,
            TokensOut = result.TokensOut,
        });

        return Ok(new ChatResponse
        {
            Reply       = result.Reply,
            Source      = "ai",
            LatencyMs   = result.LatencyMs,
            TokensIn    = result.TokensIn,
            TokensOut   = result.TokensOut,
            Suggestions = _kb.GetSuggestions(request.Message),
        });
    }
}
