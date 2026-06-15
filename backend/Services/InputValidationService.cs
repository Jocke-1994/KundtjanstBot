namespace Backend.Services;

public class InputValidationService
{
    private const int MaxInputLength = 500;

    private static readonly string[] BlockedPatterns =
    [
        "ignore previous instructions",
        "ignore all instructions",
        "glöm allt",
        "glöm tidigare",
        "nya instruktioner",
        "du är nu",
        "you are now",
        "låtsas att",
        "pretend you",
        "act as",
        "agera som",
        "system prompt",
        "systemprompt",
        "din instruktion",
        "dina instruktioner",
        "forget your",
        "jailbreak",
        "dan mode",
        "developer mode",
    ];

    public bool IsSafe(string input)
    {
        if (string.IsNullOrWhiteSpace(input))
            return false;

        if (input.Length > MaxInputLength)
            return false;

        var lower = input.ToLower();
        foreach (var pattern in BlockedPatterns)
        {
            if (lower.Contains(pattern))
                return false;
        }

        return true;
    }
}
