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
    private Dictionary<int, List<KbEntry>> _cache;
    private readonly object _lock = new();

    public KnowledgeBaseService(IDbContextFactory<AppDbContext> dbFactory, IWebHostEnvironment env, ILogger<KnowledgeBaseService> logger)
    {
        _dbFactory = dbFactory;
        _logger = logger;

        using var db = _dbFactory.CreateDbContext();

        // Seed kb.json till Lumio (CompanyId=1) om inga poster finns för den tenanten
        if (!db.KbEntries.Any(e => e.CompanyId == 1))
        {
            var seedPath = Path.Combine(env.ContentRootPath, "Data", "kb.json");
            if (File.Exists(seedPath))
            {
                var json = File.ReadAllText(seedPath, System.Text.Encoding.UTF8);
                var entries = JsonSerializer.Deserialize<List<KbEntry>>(json,
                    new JsonSerializerOptions { PropertyNameCaseInsensitive = true }) ?? [];
                foreach (var e in entries) { e.Id = 0; e.CompanyId = 1; db.KbEntries.Add(e); }
                db.SaveChanges();
                _logger.LogInformation("KB: {Count} poster seedade för Lumio (CompanyId=1)", entries.Count);
            }
        }

        _cache = db.KbEntries
            .AsNoTracking()
            .ToList()
            .GroupBy(e => e.CompanyId)
            .ToDictionary(g => g.Key, g => g.ToList());

        _logger.LogInformation("KnowledgeBaseService laddad med {Count} tenants", _cache.Count);
    }

    public KbEntry? FindEntry(string question, int companyId)
    {
        var normalized = Normalize(question);
        lock (_lock)
        {
            if (!_cache.TryGetValue(companyId, out var entries)) return null;

            KbEntry? best = null;
            int bestDist = int.MaxValue;
            foreach (var entry in entries)
            {
                var dist = EditDistance(normalized, Normalize(entry.Question));
                if (dist <= 2 && dist < bestDist) { best = entry; bestDist = dist; }
            }
            return best;
        }
    }

    public int ClearEntries(int companyId)
    {
        using var db = _dbFactory.CreateDbContext();
        var entries = db.KbEntries.Where(e => e.CompanyId == companyId).ToList();
        db.KbEntries.RemoveRange(entries);
        db.SaveChanges();
        lock (_lock) { _cache.Remove(companyId); }
        _logger.LogInformation("KB: {Count} poster rensade för CompanyId={CompanyId}", entries.Count, companyId);
        return entries.Count;
    }

    public void AddEntry(string question, string answer, int companyId)
    {
        var entry = new KbEntry { CompanyId = companyId, Question = question, Answer = answer, Category = "AI-genererat", Level = "AI" };
        using var db = _dbFactory.CreateDbContext();
        db.KbEntries.Add(entry);
        db.SaveChanges();
        lock (_lock)
        {
            if (!_cache.ContainsKey(companyId)) _cache[companyId] = [];
            _cache[companyId].Add(entry);
        }
        _logger.LogInformation("KB: ny post sparad för CompanyId={CompanyId} — {Question}", companyId, question);
    }

    public List<string> GetSuggestions(string userMessage, int companyId, int count = 3)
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
            if (!_cache.TryGetValue(companyId, out var entries)) return [];

            var pool = category != null
                ? entries.Where(e => e.Category == category && e.Level != "AI").ToList()
                : entries.Where(e => e.Level == "B").ToList();

            return pool.OrderBy(_ => Guid.NewGuid()).Take(count).Select(e => e.Question).ToList();
        }
    }

    public int ImportEntries(List<KbEntry> entries)
    {
        using var db = _dbFactory.CreateDbContext();
        foreach (var e in entries) { e.Id = 0; db.KbEntries.Add(e); }
        db.SaveChanges();
        lock (_lock)
        {
            foreach (var e in entries)
            {
                if (!_cache.ContainsKey(e.CompanyId)) _cache[e.CompanyId] = [];
                _cache[e.CompanyId].Add(e);
            }
        }
        _logger.LogInformation("KB: {Count} poster importerade för CompanyId={CompanyId}", entries.Count, entries.FirstOrDefault()?.CompanyId);
        return entries.Count;
    }

    public List<KbEntry> GetAll(int? companyId = null)
    {
        lock (_lock)
        {
            if (companyId.HasValue)
                return _cache.TryGetValue(companyId.Value, out var entries) ? [.. entries] : [];

            return _cache.Values.SelectMany(e => e).ToList();
        }
    }

    public KbEntry AddManualEntry(int companyId, string category, string question, string answer)
    {
        var entry = new KbEntry { CompanyId = companyId, Category = category, Question = question, Answer = answer, Level = "B" };
        using var db = _dbFactory.CreateDbContext();
        db.KbEntries.Add(entry);
        db.SaveChanges();
        lock (_lock)
        {
            if (!_cache.ContainsKey(companyId)) _cache[companyId] = [];
            _cache[companyId].Add(entry);
        }
        _logger.LogInformation("KB: manuell post skapad för CompanyId={CompanyId} — {Question}", companyId, question);
        return entry;
    }

    public KbEntry? UpdateEntry(int id, int companyId, string category, string question, string answer)
    {
        using var db = _dbFactory.CreateDbContext();
        var entry = db.KbEntries.Find(id);
        if (entry == null || entry.CompanyId != companyId) return null;

        entry.Category = category;
        entry.Question = question;
        entry.Answer = answer;
        db.SaveChanges();

        lock (_lock)
        {
            if (_cache.TryGetValue(companyId, out var list))
            {
                var idx = list.FindIndex(e => e.Id == id);
                if (idx >= 0) list[idx] = entry;
            }
        }
        _logger.LogInformation("KB: post {Id} uppdaterad för CompanyId={CompanyId}", id, companyId);
        return entry;
    }

    public bool DeleteEntry(int id, int companyId)
    {
        using var db = _dbFactory.CreateDbContext();
        var entry = db.KbEntries.Find(id);
        if (entry == null || entry.CompanyId != companyId) return false;

        db.KbEntries.Remove(entry);
        db.SaveChanges();

        lock (_lock)
        {
            if (_cache.TryGetValue(companyId, out var list))
                list.RemoveAll(e => e.Id == id);
        }
        _logger.LogInformation("KB: post {Id} borttagen för CompanyId={CompanyId}", id, companyId);
        return true;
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
