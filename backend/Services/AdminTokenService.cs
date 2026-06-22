namespace Backend.Services;

public class AdminTokenService
{
    private readonly HashSet<string> _tokens = [];
    private readonly object _lock = new();

    public string Issue()
    {
        var token = Guid.NewGuid().ToString();
        lock (_lock) _tokens.Add(token);
        return token;
    }

    public bool IsValid(string? token)
    {
        if (string.IsNullOrEmpty(token)) return false;
        lock (_lock) return _tokens.Contains(token);
    }
}
