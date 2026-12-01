namespace Backend.Services;

// Håller koll på om Claude API-nyckeln verkar fungera — dvs. om senaste
// anropen misslyckats med statuskoder som tyder på ogiltig/obetald nyckel
// (401/403/402/429), snarare än tillfälliga fel (500/529/timeout). Rensas
// automatiskt så fort ett anrop lyckas igen.
public class ClaudeKeyHealthService
{
    private static readonly int[] BillingOrAuthStatusCodes = [401, 402, 403, 429];

    private readonly object _lock = new();
    private DateTime? _lastFailureAt;
    private string? _lastFailureReason;
    private int _consecutiveFailures;

    public void RecordFailure(int statusCode, string body)
    {
        if (!BillingOrAuthStatusCodes.Contains(statusCode))
            return;

        lock (_lock)
        {
            _lastFailureAt = DateTime.UtcNow;
            _lastFailureReason = $"{statusCode}: {(body.Length > 300 ? body[..300] + "…" : body)}";
            _consecutiveFailures++;
        }
    }

    public void RecordSuccess()
    {
        lock (_lock)
        {
            _consecutiveFailures = 0;
        }
    }

    public (bool Healthy, DateTime? LastFailureAt, string? LastFailureReason, int ConsecutiveFailures) GetStatus()
    {
        lock (_lock)
        {
            return (_consecutiveFailures == 0, _lastFailureAt, _lastFailureReason, _consecutiveFailures);
        }
    }
}
