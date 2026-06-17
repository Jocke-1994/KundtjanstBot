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
    private readonly ILogger<ChatController> _logger;

    public ChatController(
        ClaudeService claudeService,
        KnowledgeBaseService kb,
        InputValidationService inputValidationService,
        ILogger<ChatController> logger)
    {
        _claudeService = claudeService;
        _kb = kb;
        _inputValidationService = inputValidationService;
        _logger = logger;
    }

    [HttpPost]
    public async Task<IActionResult> Post([FromBody] ChatRequest request)
    {
        if (!_inputValidationService.IsSafe(request.Message))
            return Ok(new ChatResponse
            {
                Reply = "Jag kan tyvärr bara hjälpa dig med frågor om Telenors tjänster.",
                Source = "blocked"
            });

        var entry = _kb.FindEntry(request.Message);
        if (entry != null)
        {
            _logger.LogInformation("KB-träff för fråga: {Message}", request.Message);
            return Ok(new ChatResponse { Reply = entry.Answer, Source = "kb" });
        }

        var result = await _claudeService.SendAsync(request.Messages);
        _kb.AddEntry(request.Message, result.Reply);

        return Ok(new ChatResponse
        {
            Reply = result.Reply,
            Source = "ai",
            LatencyMs = result.LatencyMs,
            TokensIn = result.TokensIn,
            TokensOut = result.TokensOut
        });
    }
}
