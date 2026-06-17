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
    public int InputTokens { get; set; }
    public int OutputTokens { get; set; }
}
