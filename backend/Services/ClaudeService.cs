using System.Diagnostics;
using System.Net.Http.Json;
using Backend.Models;

namespace Backend.Services;

public class ClaudeService
{
    private const string LowConfidenceMarker = "[LOW_CONFIDENCE]";

    private const string LowConfidenceInstruction =
        "Om frågan handlar om företagets tjänster men du inte kan ge ett konkret, " +
        "hjälpsamt svar — t.ex. den kräver kontospecifik information eller mänsklig " +
        "bedömning — avsluta ditt svar med exakt \"" + LowConfidenceMarker + "\" på en " +
        "egen rad. Använd ALDRIG markören om frågan är helt orelaterad till företaget " +
        "(då avböjer du bara som vanligt, ingen markör).";

    private readonly HttpClient _http;
    private readonly ILogger<ClaudeService> _logger;

    public ClaudeService(HttpClient http, IConfiguration configuration, ILogger<ClaudeService> logger)
    {
        _http = http;
        _logger = logger;
        _http.BaseAddress = new Uri("https://api.anthropic.com/");
        _http.DefaultRequestHeaders.Add("x-api-key", configuration["CLAUDE_API_KEY"]);
        _http.DefaultRequestHeaders.Add("anthropic-version", "2023-06-01");
    }

    public async Task<ClaudeResult> SendAsync(List<Message> messages, string systemPrompt)
    {
        // Sliding window — behåll de 8 senaste meddelandena (4 utbyten)
        var trimmed = messages.Count > 8 ? messages.TakeLast(8).ToList() : messages;

        var body = new
        {
            model = "claude-sonnet-4-6",
            max_tokens = 1024,
            system = systemPrompt + "\n\n" + LowConfidenceInstruction,
            messages = trimmed.Select(m => new { role = m.Role, content = m.Content })
        };

        var sw = Stopwatch.StartNew();
        var response = await _http.PostAsJsonAsync("v1/messages", body);
        sw.Stop();

        if (!response.IsSuccessStatusCode)
        {
            var errorBody = await response.Content.ReadAsStringAsync();
            _logger.LogError("Claude API {Status}: {Body}", (int)response.StatusCode, errorBody);
            return new ClaudeResult("Något gick fel, försök igen.", 0, 0, sw.ElapsedMilliseconds);
        }

        var data = await response.Content.ReadFromJsonAsync<ClaudeApiResponse>(new System.Text.Json.JsonSerializerOptions
        {
            PropertyNameCaseInsensitive = true
        });

        var tokensIn = data?.Usage?.InputTokens ?? 0;
        var tokensOut = data?.Usage?.OutputTokens ?? 0;

        _logger.LogInformation(
            "Claude API svarade på {Ms}ms — tokens: {Input} in / {Output} ut",
            sw.ElapsedMilliseconds, tokensIn, tokensOut);

        var reply = data?.Content?.FirstOrDefault()?.Text ?? "Något gick fel, försök igen.";

        var lowConfidence = reply.Contains(LowConfidenceMarker);
        if (lowConfidence)
            reply = reply.Replace(LowConfidenceMarker, "").TrimEnd();

        return new ClaudeResult(reply, tokensIn, tokensOut, sw.ElapsedMilliseconds, lowConfidence);
    }

    public async Task<string> ExtractAsync(string systemPrompt, string userContent)
    {
        var body = new
        {
            model      = "claude-haiku-4-5-20251001",
            max_tokens = 4096,
            system     = systemPrompt,
            messages   = new[] { new { role = "user", content = userContent } }
        };

        var response = await _http.PostAsJsonAsync("v1/messages", body);
        if (!response.IsSuccessStatusCode) return "";

        var data = await response.Content.ReadFromJsonAsync<ClaudeApiResponse>(
            new System.Text.Json.JsonSerializerOptions { PropertyNameCaseInsensitive = true });

        return data?.Content?.FirstOrDefault()?.Text ?? "";
    }
}
