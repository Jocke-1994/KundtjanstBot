namespace Backend.Models;

public class ClaudeApiResponse
{
    public List<ContentBlock> Content { get; set; } = new();
}

public class ContentBlock
{
    public string Text { get; set; } = "";
    public string Type { get; set; } = "";
}
