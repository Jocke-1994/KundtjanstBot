namespace Backend.Models;

public class Feedback
{
    public int Id { get; set; }
    public int ConversationLogId { get; set; }
    public int CompanyId { get; set; }
    public bool IsPositive { get; set; }
    public string? Comment { get; set; }
    public DateTime CreatedAt { get; set; }
    public ConversationLog ConversationLog { get; set; } = null!;
    public Company Company { get; set; } = null!;
}
