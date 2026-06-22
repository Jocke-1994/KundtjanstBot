using System.Text.Json;
using Backend.Models;

namespace Backend.Services;

public class ConversationLogService
{
    private const int MaxEntries = 200;
    private readonly string _filePath;
    private readonly ILogger<ConversationLogService> _logger;
    private readonly List<ConversationLog> _logs;
    private readonly object _lock = new();
    private int _nextId;

    public ConversationLogService(IWebHostEnvironment env, IConfiguration config, ILogger<ConversationLogService> logger)
    {
        _logger = logger;
        var dataDir = config["DATA_DIR"] ?? Path.Combine(env.ContentRootPath, "Data");
        Directory.CreateDirectory(dataDir);
        _filePath = Path.Combine(dataDir, "logs.json");
        _logs = Load();
        _nextId = _logs.Count > 0 ? _logs.Max(l => l.Id) + 1 : 1;
        _logger.LogInformation("ConversationLogService laddad med {Count} poster från {Path}", _logs.Count, _filePath);
    }

    public void Add(ConversationLog log)
    {
        lock (_lock)
        {
            log.Id = _nextId++;
            _logs.Insert(0, log);
            if (_logs.Count > MaxEntries)
                _logs.RemoveAt(_logs.Count - 1);
            Save();
        }
    }

    public List<ConversationLog> GetAll()
    {
        lock (_lock)
            return [.. _logs];
    }

    private List<ConversationLog> Load()
    {
        if (!File.Exists(_filePath)) return [];
        var json = File.ReadAllText(_filePath, System.Text.Encoding.UTF8);
        return JsonSerializer.Deserialize<List<ConversationLog>>(json,
            new JsonSerializerOptions { PropertyNameCaseInsensitive = true }) ?? [];
    }

    private void Save()
    {
        var json = JsonSerializer.Serialize(_logs, new JsonSerializerOptions
        {
            WriteIndented = true,
            Encoder = System.Text.Encodings.Web.JavaScriptEncoder.UnsafeRelaxedJsonEscaping
        });
        File.WriteAllText(_filePath, json, System.Text.Encoding.UTF8);
    }
}
