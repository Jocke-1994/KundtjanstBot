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
    private readonly CacheService _cacheService;
    private readonly InputValidationService _inputValidationService;
    private readonly ILogger<ChatController> _logger;

    public ChatController(
        ClaudeService claudeService,
        CacheService cacheService,
        InputValidationService inputValidationService,
        ILogger<ChatController> logger)
    {
        _claudeService = claudeService;
        _cacheService = cacheService;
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
                FromCache = false
            });

        var cached = _cacheService.Get(request.Message);
        if (cached != null)
        {
            _logger.LogInformation("Cache-träff för fråga: {Message}", request.Message);
            return Ok(new ChatResponse { Reply = cached, FromCache = true, LatencyMs = 0, TokensIn = 0, TokensOut = 0 });
        }

        var result = await _claudeService.SendAsync(request.Messages);

        _cacheService.Set(request.Message, result.Reply);

        return Ok(new ChatResponse
        {
            Reply = result.Reply,
            FromCache = false,
            LatencyMs = result.LatencyMs,
            TokensIn = result.TokensIn,
            TokensOut = result.TokensOut
        });
    }
}
