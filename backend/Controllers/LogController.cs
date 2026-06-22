using Microsoft.AspNetCore.Mvc;
using Backend.Services;

namespace Backend.Controllers;

[ApiController]
[Route("api/[controller]")]
public class LogController : ControllerBase
{
    private readonly ConversationLogService _logService;

    public LogController(ConversationLogService logService)
    {
        _logService = logService;
    }

    [HttpGet]
    public IActionResult Get() => Ok(_logService.GetAll());
}
