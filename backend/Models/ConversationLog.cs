namespace Backend.Models;

public class ConversationLog
{
    public int Id { get; set; }
    public int CompanyId { get; set; }
    public Company? Company { get; set; }
    public DateTime Timestamp { get; set; }
    public string Question { get; set; } = "";
    public string Answer { get; set; } = "";
    public string Source { get; set; } = "";
    public long? LatencyMs { get; set; }
    public int? TokensIn { get; set; }
    public int? TokensOut { get; set; }
}
