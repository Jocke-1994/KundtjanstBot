using System.Text.Json;
using System.Text.RegularExpressions;
using Backend.Models;

namespace Backend.Services;

public class KnowledgeBaseService
{
    private readonly string _filePath;
    private readonly ILogger<KnowledgeBaseService> _logger;
    private List<KbEntry> _entries;
    private readonly object _lock = new();

    public KnowledgeBaseService(IWebHostEnvironment env, IConfiguration config, ILogger<KnowledgeBaseService> logger)
    {
        _logger = logger;
        var dataDir = config["DATA_DIR"] ?? Path.Combine(env.ContentRootPath, "Data");
        Directory.CreateDirectory(dataDir);
        _filePath = Path.Combine(dataDir, "kb.json");

        // Om volume är tom: kopiera seed-filen från imagen så KB inte börjar tomt
        var seedPath = Path.Combine(env.ContentRootPath, "Data", "kb.json");
        if (!File.Exists(_filePath) && _filePath != seedPath && File.Exists(seedPath))
        {
            File.Copy(seedPath, _filePath);
            _logger.LogInformation("KB: seed-fil kopierad till {Path}", _filePath);
        }

        _entries = Load();
        _logger.LogInformation("KnowledgeBaseService laddad med {Count} poster från {Path}", _entries.Count, _filePath);
    }

    public KbEntry? FindEntry(string question)
    {
        var normalized = Normalize(question);
        lock (_lock)
        {
            KbEntry? best = null;
            int bestDist = int.MaxValue;
            foreach (var entry in _entries)
            {
                var dist = EditDistance(normalized, Normalize(entry.Question));
                if (dist <= 2 && dist < bestDist)
                {
                    best = entry;
                    bestDist = dist;
                }
            }
            return best;
        }
    }

    public void AddEntry(string question, string answer)
    {
        lock (_lock)
        {
            _entries.Add(new KbEntry { Question = question, Answer = answer, Category = "AI-genererat", Level = "AI" });
            Save();
        }
        _logger.LogInformation("KB: ny post sparad — {Question}", question);
    }

    public List<KbEntry> GetAll()
    {
        lock (_lock) { return _entries.ToList(); }
    }

    private List<KbEntry> Load()
    {
        if (!File.Exists(_filePath)) return new();
        var json = File.ReadAllText(_filePath, System.Text.Encoding.UTF8);
        return JsonSerializer.Deserialize<List<KbEntry>>(json, new JsonSerializerOptions { PropertyNameCaseInsensitive = true }) ?? new();
    }

    private void Save()
    {
        var json = JsonSerializer.Serialize(_entries, new JsonSerializerOptions { WriteIndented = true, Encoder = System.Text.Encodings.Web.JavaScriptEncoder.UnsafeRelaxedJsonEscaping });
        File.WriteAllText(_filePath, json, System.Text.Encoding.UTF8);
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
