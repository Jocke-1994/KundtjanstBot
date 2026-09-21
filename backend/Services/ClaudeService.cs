using System.Diagnostics;
using System.Net.Http.Json;
using System.Text.Json;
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

    private static readonly object EventsSearchTool = new
    {
        name = "search_events",
        description = "Sök efter faktiska händelser (polisrapporter, väder, trafik, myndighetsmeddelanden) " +
            "från verifierade svenska myndighetskällor. Använd det här när en användare frågar om vad som " +
            "hänt på en specifik plats eller tidpunkt — gissa aldrig ett svar själv.",
        input_schema = new
        {
            type = "object",
            properties = new
            {
                geography = new { type = "string", description = "Plats att söka efter, t.ex. \"Stockholm\". Fritext, ingen exakt matchning krävs." },
                sokord = new { type = "string", description = "Fritextsökord mot titel och innehåll, t.ex. \"trafikolycka\" eller \"brand\"." },
                eventType = new { type = "string", description = "Kategori, bara tillgänglig för källan Polisen (t.ex. \"Trafikolycka\"). Lämna tomt annars." },
                shortName = new { type = "string", description = "Filtrera på en specifik källa: Polisen, SMHI, Krisinformation eller Trafikverket." },
                from = new { type = "string", description = "Startdatum, ISO 8601 (t.ex. \"2026-09-13\")." },
                to = new { type = "string", description = "Slutdatum, ISO 8601." },
            }
        }
    };

    private readonly HttpClient _http;
    private readonly EventsSearchService _eventsSearchService;
    private readonly ClaudeKeyHealthService _keyHealth;
    private readonly ILogger<ClaudeService> _logger;

    public ClaudeService(
        HttpClient http,
        EventsSearchService eventsSearchService,
        ClaudeKeyHealthService keyHealth,
        IConfiguration configuration,
        ILogger<ClaudeService> logger)
    {
        _http = http;
        _eventsSearchService = eventsSearchService;
        _keyHealth = keyHealth;
        _logger = logger;
        _http.BaseAddress = new Uri("https://api.anthropic.com/");
        _http.DefaultRequestHeaders.Add("x-api-key", configuration["CLAUDE_API_KEY"]);
        _http.DefaultRequestHeaders.Add("anthropic-version", "2023-06-01");
    }

    public async Task<ClaudeResult> SendAsync(List<Message> messages, string systemPrompt, string? eventsSearchUrl = null)
    {
        // Sliding window — behåll de 8 senaste meddelandena (4 utbyten)
        var trimmed = messages.Count > 8 ? messages.TakeLast(8).ToList() : messages;
        var apiMessages = trimmed.Select(m => (object)new { role = m.Role, content = m.Content }).ToList();

        var useTools = !string.IsNullOrWhiteSpace(eventsSearchUrl);
        var sw = Stopwatch.StartNew();

        var (data, tokensIn, tokensOut) = await CallClaudeAsync(apiMessages, systemPrompt, useTools);
        if (data == null)
        {
            sw.Stop();
            return new ClaudeResult("Något gick fel, försök igen.", tokensIn, tokensOut, sw.ElapsedMilliseconds);
        }

        var usedTool = false;
        if (data.StopReason == "tool_use")
        {
            usedTool = true;

            var echoContent = new List<object>();
            foreach (var b in data.Content)
            {
                echoContent.Add(b.Type == "tool_use"
                    ? new { type = "tool_use", id = b.Id, name = b.Name, input = b.Input }
                    : (object)new { type = "text", text = b.Text });
            }
            apiMessages.Add(new { role = "assistant", content = echoContent });

            var toolResults = new List<object>();
            foreach (var block in data.Content.Where(b => b.Type == "tool_use"))
            {
                var result = await _eventsSearchService.SearchAsync(eventsSearchUrl!, block.Input ?? default);
                toolResults.Add(new { type = "tool_result", tool_use_id = block.Id, content = result });
            }
            apiMessages.Add(new { role = "user", content = toolResults });

            var (data2, tokensIn2, tokensOut2) = await CallClaudeAsync(apiMessages, systemPrompt, useTools);
            sw.Stop();
            tokensIn += tokensIn2;
            tokensOut += tokensOut2;

            if (data2 == null)
                return new ClaudeResult("Något gick fel, försök igen.", tokensIn, tokensOut, sw.ElapsedMilliseconds, false, usedTool);

            // Enrundad tool-use — om Claude vill söka igen här (data2.StopReason == "tool_use")
            // saknas text att returnera och BuildResult faller tillbaka på felmeddelandet.
            // Medvetet vald begränsning, se #237.
            return BuildResult(data2, tokensIn, tokensOut, sw.ElapsedMilliseconds, usedTool);
        }

        sw.Stop();
        return BuildResult(data, tokensIn, tokensOut, sw.ElapsedMilliseconds, usedTool);
    }

    private async Task<(ClaudeApiResponse? Data, int TokensIn, int TokensOut)> CallClaudeAsync(
        List<object> apiMessages, string systemPrompt, bool useTools)
    {
        var body = new Dictionary<string, object?>
        {
            ["model"] = "claude-sonnet-4-6",
            ["max_tokens"] = 1024,
            ["system"] = systemPrompt + "\n\n" + LowConfidenceInstruction,
            ["messages"] = apiMessages,
        };
        // Anthropics API avvisar "tools": null — nyckeln måste utelämnas helt
        // när verktyget inte ska användas, inte bara sättas till null.
        if (useTools)
            body["tools"] = new[] { EventsSearchTool };

        var response = await _http.PostAsJsonAsync("v1/messages", body);
        if (!response.IsSuccessStatusCode)
        {
            var errorBody = await response.Content.ReadAsStringAsync();
            var statusCode = (int)response.StatusCode;
            _keyHealth.RecordFailure(statusCode, errorBody);
            if (statusCode is 401 or 402 or 403 or 429)
                _logger.LogCritical("Claude API {Status} — nyckeln kan vara ogiltig eller obetald: {Body}", statusCode, errorBody);
            else
                _logger.LogError("Claude API {Status}: {Body}", statusCode, errorBody);
            return (null, 0, 0);
        }
        _keyHealth.RecordSuccess();

        var data = await response.Content.ReadFromJsonAsync<ClaudeApiResponse>(new System.Text.Json.JsonSerializerOptions
        {
            PropertyNameCaseInsensitive = true
        });

        return (data, data?.Usage?.InputTokens ?? 0, data?.Usage?.OutputTokens ?? 0);
    }

    private ClaudeResult BuildResult(ClaudeApiResponse data, int tokensIn, int tokensOut, long latencyMs, bool usedTool)
    {
        _logger.LogInformation(
            "Claude API svarade på {Ms}ms — tokens: {Input} in / {Output} ut, verktyg: {UsedTool}",
            latencyMs, tokensIn, tokensOut, usedTool);

        var reply = data.Content.FirstOrDefault(b => b.Type == "text")?.Text ?? "Något gick fel, försök igen.";

        var lowConfidence = reply.Contains(LowConfidenceMarker);
        if (lowConfidence)
            reply = reply.Replace(LowConfidenceMarker, "").TrimEnd();

        return new ClaudeResult(reply, tokensIn, tokensOut, latencyMs, lowConfidence, usedTool);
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
