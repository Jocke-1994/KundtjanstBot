namespace Backend.Models;

public class ChatResponse
{
    public string Reply { get; set; } = "";
    public bool FromCache { get; set; }
    public long LatencyMs { get; set; }
    public int TokensIn { get; set; }
    public int TokensOut { get; set; }
}

public record ClaudeResult(string Reply, int TokensIn, int TokensOut, long LatencyMs);
