namespace Backend.Models;

public class Company
{
    public int Id { get; set; }
    public string Name { get; set; } = "";
    public string ApiKey { get; set; } = "";
    public string SystemPrompt { get; set; } = "";
    public bool IsActive { get; set; } = true;
    public DateTime CreatedAt { get; set; }
    public string? LogoUrl { get; set; }
    public string? Website { get; set; }
    public string? PricingPlan { get; set; }
    public string? SupportEscalationUrl { get; set; }
    public string? EventsSearchUrl { get; set; }
    public string? DiscordNotifyWebhookUrl { get; set; }
}
