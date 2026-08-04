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
[EnableRateLimiting("escalation")]
[EnableCors("AllowWidget")]
public class EscalationController : ControllerBase
{
    private readonly EscalationService _escalationService;
    private readonly InputValidationService _inputValidationService;
    private readonly IDbContextFactory<AppDbContext> _dbFactory;
    private readonly ILogger<EscalationController> _logger;

    public EscalationController(
        EscalationService escalationService,
        InputValidationService inputValidationService,
        IDbContextFactory<AppDbContext> dbFactory,
        ILogger<EscalationController> logger)
    {
        _escalationService = escalationService;
        _inputValidationService = inputValidationService;
        _dbFactory = dbFactory;
        _logger = logger;
    }

    [HttpPost]
    [HttpPost("/api/public/{companyId:int}/escalation")] // Hostad chattsida — companyId identifieras via URL, se ApiKeyMiddleware
    public async Task<IActionResult> Post([FromBody] EscalationRequest request)
    {
        var companyId = HttpContext.Items["CompanyId"] as int? ?? 1;

        if (string.IsNullOrWhiteSpace(request.ContactEmail))
            return BadRequest(new { error = "E-postadress krävs för att vi ska kunna svara dig." });

        using var db = _dbFactory.CreateDbContext();
        var company = await db.Companies.FindAsync(companyId);
        if (company == null || string.IsNullOrWhiteSpace(company.SupportEscalationUrl))
            return BadRequest(new { error = "Eskalering till support är inte konfigurerad för det här företaget." });

        if (request.Messages == null || request.Messages.Count == 0)
            return BadRequest(new { error = "Ingen konversation att skicka." });

        var formatted = string.Join("\n\n", request.Messages.Select(m =>
            $"{(m.Role == "user" ? "Besökare" : "Bot")}: {m.Content}"));

        if (_inputValidationService.ContainsBlockedPattern(formatted))
            return BadRequest(new { error = "Konversationen kunde inte skickas till support." });

        var (success, ticketNumber, error) = await _escalationService.SendTicketAsync(
            company.SupportEscalationUrl, formatted, request.ContactEmail.Trim());

        if (!success)
        {
            _logger.LogWarning("Eskalering misslyckades för företag {CompanyId}: {Error}", companyId, error);
            return StatusCode(502, new { error = error ?? "Kunde inte skicka till support just nu." });
        }

        return Ok(new { ticketNumber });
    }
}

public record EscalationRequest(string ContactEmail, List<Message> Messages);
