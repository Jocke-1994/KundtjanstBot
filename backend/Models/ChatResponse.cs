namespace Backend.Models;

public class ChatResponse
{
    public string Reply { get; set; } = "";
    public string Source { get; set; } = ""; // "kb", "ai", "blocked"
    public long LatencyMs { get; set; }
    public int TokensIn { get; set; }
    public int TokensOut { get; set; }
    public List<string> Suggestions { get; set; } = [];
    public int ConversationLogId { get; set; }
    public bool LowConfidence { get; set; }
}

public record ClaudeResult(string Reply, int TokensIn, int TokensOut, long LatencyMs, bool LowConfidence = false, bool UsedTool = false);
