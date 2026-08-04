using System.Net.Http.Json;
using System.Text.Json.Serialization;

namespace Backend.Services;

public class EscalationService
{
    private readonly HttpClient _http;
    private readonly ILogger<EscalationService> _logger;

    public EscalationService(HttpClient http, ILogger<EscalationService> logger)
    {
        _http = http;
        _logger = logger;
    }

    public async Task<(bool Success, int? TicketNumber, string? Error)> SendTicketAsync(
        string url, string message, string contactEmail)
    {
        var body = new
        {
            subject = "Fråga från kundtjänstbot",
            category = "Feedback",
            message,
            channel = "kundtjanstbot",
            contactEmail,
        };

        try
        {
            var response = await _http.PostAsJsonAsync(url, body);
            if (!response.IsSuccessStatusCode)
            {
                var errorBody = await response.Content.ReadAsStringAsync();
                _logger.LogError("Eskalering {Status}: {Body}", (int)response.StatusCode, errorBody);
                return (false, null, "Kunde inte skicka till support just nu.");
            }

            var data = await response.Content.ReadFromJsonAsync<TicketResponse>(
                new System.Text.Json.JsonSerializerOptions { PropertyNameCaseInsensitive = true });
            return (true, data?.TicketNumber, null);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Eskalering till {Url} misslyckades", url);
            return (false, null, "Kunde inte nå supportinkorgen just nu.");
        }
    }

    private record TicketResponse(
        [property: JsonPropertyName("id")] string? Id,
        [property: JsonPropertyName("ticketNumber")] int? TicketNumber);
}
