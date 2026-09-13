using System.Net.Http.Json;
using System.Text.Json;
using System.Text.Json.Serialization;

namespace Backend.Services;

public class EventsSearchService
{
    private const int MaxContentLength = 600;
    private static readonly string[] QueryFields = ["geography", "sokord", "eventType", "shortName", "from", "to"];

    private readonly HttpClient _http;
    private readonly ILogger<EventsSearchService> _logger;

    public EventsSearchService(HttpClient http, ILogger<EventsSearchService> logger)
    {
        _http = http;
        _logger = logger;
    }

    public async Task<string> SearchAsync(string baseUrl, JsonElement input)
    {
        var url = $"{baseUrl}?{BuildQuery(input)}";

        try
        {
            var response = await _http.GetAsync(url);
            if (!response.IsSuccessStatusCode)
            {
                _logger.LogWarning("Händelsesökning {Status} mot {Url}", (int)response.StatusCode, baseUrl);
                return "{\"error\": \"Kunde inte söka bland händelser just nu.\"}";
            }

            var data = await response.Content.ReadFromJsonAsync<EventsSearchResult>(
                new JsonSerializerOptions { PropertyNameCaseInsensitive = true });
            if (data == null)
                return "{\"error\": \"Kunde inte tolka svaret från händelsesökningen.\"}";

            foreach (var e in data.Events)
            {
                if (e.Content.Length > MaxContentLength)
                    e.Content = e.Content[..MaxContentLength] + "…";
            }

            return JsonSerializer.Serialize(data);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Händelsesökning mot {Url} misslyckades", baseUrl);
            return "{\"error\": \"Kunde inte nå händelsedatan just nu.\"}";
        }
    }

    private static string BuildQuery(JsonElement input)
    {
        var parts = new List<string>();
        if (input.ValueKind == JsonValueKind.Object)
        {
            foreach (var field in QueryFields)
            {
                if (input.TryGetProperty(field, out var value) &&
                    value.ValueKind == JsonValueKind.String &&
                    !string.IsNullOrWhiteSpace(value.GetString()))
                {
                    parts.Add($"{field}={Uri.EscapeDataString(value.GetString()!)}");
                }
            }
        }
        parts.Add("pageSize=8");
        return string.Join("&", parts);
    }
}

public class EventsSearchResult
{
    public int Total { get; set; }

    [JsonPropertyName("sourcesSearched")]
    public List<string> SourcesSearched { get; set; } = new();

    public List<EventItem> Events { get; set; } = new();
}

public class EventItem
{
    public string Title { get; set; } = "";
    public string Content { get; set; } = "";
    public string SourceName { get; set; } = "";
    public string SourceUrl { get; set; } = "";
    public string Location { get; set; } = "";
    public string Timestamp { get; set; } = "";
}
