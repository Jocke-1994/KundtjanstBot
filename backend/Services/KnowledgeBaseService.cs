using System.Text.Json;
using System.Text.RegularExpressions;
using Backend.Data;
using Backend.Models;
using Microsoft.EntityFrameworkCore;

namespace Backend.Services;

public class KnowledgeBaseService
{
    private readonly IDbContextFactory<AppDbContext> _dbFactory;
    private readonly ILogger<KnowledgeBaseService> _logger;
    private List<KbEntry> _cache;
    private readonly object _lock = new();

    public KnowledgeBaseService(IDbContextFactory<AppDbContext> dbFactory, IWebHostEnvironment env, ILogger<KnowledgeBaseService> logger)
    {
        _dbFactory = dbFactory;
        _logger = logger;

        using var db = _dbFactory.CreateDbContext();

        if (!db.KbEntries.Any())
        {
            var seedPath = Path.Combine(env.ContentRootPath, "Data", "kb.json");
            if (File.Exists(seedPath))
            {
                var json = File.ReadAllText(seedPath, System.Text.Encoding.UTF8);
                var entries = JsonSerializer.Deserialize<List<KbEntry>>(json,
                    new JsonSerializerOptions { PropertyNameCaseInsensitive = true }) ?? [];
                foreach (var e in entries) { e.Id = 0; e.CompanyId = 1; db.KbEntries.Add(e); }
                db.SaveChanges();
                _logger.LogInformation("KB: {Count} poster seedade från {Path}", entries.Count, seedPath);
            }
        }

        _cache = [.. db.KbEntries];
        _logger.LogInformation("KnowledgeBaseService laddad med {Count} poster", _cache.Count);
    }

    public KbEntry? FindEntry(string question)
    {
        var normalized = Normalize(question);
        lock (_lock)
        {
            KbEntry? best = null;
            int bestDist = int.MaxValue;
            foreach (var entry in _cache)
            {
                var dist = EditDistance(normalized, Normalize(entry.Question));
                if (dist <= 2 && dist < bestDist) { best = entry; bestDist = dist; }
            }
            return best;
        }
    }

    public void AddEntry(string question, string answer)
    {
        var entry = new KbEntry { CompanyId = 1, Question = question, Answer = answer, Category = "AI-genererat", Level = "AI" };
        using var db = _dbFactory.CreateDbContext();
        db.KbEntries.Add(entry);
        db.SaveChanges();
        lock (_lock) _cache.Add(entry);
        _logger.LogInformation("KB: ny post sparad — {Question}", question);
    }

    public List<string> GetSuggestions(string userMessage, int count = 3)
    {
        var lower = userMessage.ToLowerInvariant();
        var category = lower switch
        {
            _ when lower.Contains("nummer") || lower.Contains("flytt") || lower.Contains("porta") => "Nummerflyttning",
            _ when lower.Contains("roam") || lower.Contains("utomlands") || lower.Contains("eu") || lower.Contains("usa") => "Roaming",
            _ when lower.Contains("sim") || lower.Contains("sparr") || lower.Contains("spärr") => "Spärra SIM-kort",
            _ when lower.Contains("avslut") || lower.Contains("uppsäg") || lower.Contains("uppsag") || lower.Contains("pausa") || lower.Contains("bind") => "Avsluta abonnemang",
            _ when lower.Contains("faktura") || lower.Contains("betala") || lower.Contains("autogiro") => "Faktura och betalning",
            _ when lower.Contains("täck") || lower.Contains("tack") || lower.Contains("5g") || lower.Contains("4g") || lower.Contains("internet") => "Tackning och nat",
            _ when lower.Contains("abonnemang") || lower.Contains("uppgradera") || lower.Contains("minderarig") => "Abonnemang och uppgradering",
            _ when lower.Contains("data") || lower.Contains("surf") => "Dataforbrukning",
            _ => null
        };

        lock (_lock)
        {
            var pool = category != null
                ? _cache.Where(e => e.Category == category && e.Level != "AI").ToList()
                : _cache.Where(e => e.Level == "B").ToList();

            return pool.OrderBy(_ => Guid.NewGuid()).Take(count).Select(e => e.Question).ToList();
        }
    }

    public List<KbEntry> GetAll()
    {
        lock (_lock) return [.. _cache];
    }

    private static string Normalize(string s) =>
        Regex.Replace(s.ToLowerInvariant().Trim(), @"[^\wåäö\s]", " ").Trim();

    private static int EditDistance(string a, string b)
    {
        var m = a.Length; var n = b.Length;
        var dp = new int[m + 1, n + 1];
        for (int i = 0; i <= m; i++) dp[i, 0] = i;
        for (int j = 0; j <= n; j++) dp[0, j] = j;
        for (int i = 1; i <= m; i++)
            for (int j = 1; j <= n; j++)
                dp[i, j] = a[i - 1] == b[j - 1]
                    ? dp[i - 1, j - 1]
                    : 1 + Math.Min(dp[i - 1, j - 1], Math.Min(dp[i - 1, j], dp[i, j - 1]));
        return dp[m, n];
    }
}
