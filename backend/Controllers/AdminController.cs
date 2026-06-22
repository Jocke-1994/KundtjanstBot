using Microsoft.AspNetCore.Mvc;
using Backend.Models;
using Backend.Services;

namespace Backend.Controllers;

[ApiController]
[Route("api/admin")]
public class AdminController : ControllerBase
{
    private readonly AdminTokenService _tokenService;
    private readonly IConfiguration _config;

    public AdminController(AdminTokenService tokenService, IConfiguration config)
    {
        _tokenService = tokenService;
        _config = config;
    }

    [HttpPost("verify")]
    public IActionResult Verify([FromBody] VerifyRequest request)
    {
        var pin = _config["ADMIN_PIN"];
        if (string.IsNullOrEmpty(pin) || request.Pin != pin)
            return Unauthorized(new { error = "Fel PIN-kod." });

        return Ok(new { token = _tokenService.Issue() });
    }
}
