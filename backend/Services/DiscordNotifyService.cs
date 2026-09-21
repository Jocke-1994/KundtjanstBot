using System.Net.Http.Json;

namespace Backend.Services;

// Skickar en Discord-notis per inkommande kundfråga, för tenants som har
// Company.DiscordNotifyWebhookUrl konfigurerad. Fel här ska aldrig påverka
// chattsvaret till användaren — allt fångas och loggas, aldrig kastas vidare.
public class DiscordNotifyService
{
    private const int MaxFieldLength = 1000;

    private readonly HttpClient _http;
    private readonly ILogger<DiscordNotifyService> _logger;

    public DiscordNotifyService(HttpClient http, ILogger<DiscordNotifyService> logger)
    {
        _http = http;
        _logger = logger;
    }

    public async Task NotifyAsync(string webhookUrl, string companyName, string question, string answer, string source)
    {
        var embed = new
        {
            title = $"Ny fråga — {companyName}",
            color = source switch { "ai" => 0x0066CC, "kb" => 0x2E7D32, _ => 0xC62828 },
            fields = new[]
            {
                new { name = "Fråga", value = Truncate(question), inline = false },
                new { name = "Svar",  value = Truncate(answer),   inline = false },
                new { name = "Källa", value = source, inline = true },
            },
            timestamp = DateTime.UtcNow.ToString("o"),
        };

        try
        {
            var response = await _http.PostAsJsonAsync(webhookUrl, new { embeds = new[] { embed } });
            if (!response.IsSuccessStatusCode)
                _logger.LogWarning("Discord-notis {Status} för {Company}", (int)response.StatusCode, companyName);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Discord-notis misslyckades för {Company}", companyName);
        }
    }

    private static string Truncate(string text) =>
        string.IsNullOrEmpty(text) ? "—" : (text.Length > MaxFieldLength ? text[..MaxFieldLength] + "…" : text);
}
