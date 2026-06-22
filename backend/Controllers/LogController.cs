using Microsoft.AspNetCore.Mvc;
using Backend.Services;

namespace Backend.Controllers;

[ApiController]
[Route("api/[controller]")]
public class LogController : ControllerBase
{
    private readonly ConversationLogService _logService;
    private readonly AdminTokenService _tokenService;

    public LogController(ConversationLogService logService, AdminTokenService tokenService)
    {
        _logService = logService;
        _tokenService = tokenService;
    }

    [HttpGet]
    public IActionResult Get([FromHeader(Name = "X-Admin-Token")] string? token)
    {
        if (!_tokenService.IsValid(token))
            return Unauthorized(new { error = "Ogiltig eller saknad admin-token." });

        return Ok(_logService.GetAll());
    }
}
