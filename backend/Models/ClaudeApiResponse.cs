using System.Text.Json;
using System.Text.Json.Serialization;

namespace Backend.Models;

public class ClaudeApiResponse
{
    public List<ContentBlock> Content { get; set; } = new();
    public Usage? Usage { get; set; }

    [JsonPropertyName("stop_reason")]
    public string? StopReason { get; set; }
}

public class ContentBlock
{
    public string Text { get; set; } = "";
    public string Type { get; set; } = "";

    // Bara satta för Type == "tool_use"
    public string? Id { get; set; }
    public string? Name { get; set; }
    public JsonElement? Input { get; set; }
}

public class Usage
{
    [JsonPropertyName("input_tokens")]
    public int InputTokens { get; set; }

    [JsonPropertyName("output_tokens")]
    public int OutputTokens { get; set; }
}
