using System.Text.Json.Serialization;

namespace Backend.Models;

public class ClaudeApiResponse
{
    public List<ContentBlock> Content { get; set; } = new();
    public Usage? Usage { get; set; }
}

public class ContentBlock
{
    public string Text { get; set; } = "";
    public string Type { get; set; } = "";
}

public class Usage
{
    [JsonPropertyName("input_tokens")]
    public int InputTokens { get; set; }

    [JsonPropertyName("output_tokens")]
    public int OutputTokens { get; set; }
}
