using Backend.Models;

namespace Backend.Services;

public class ConversationLogService
{
    private const int MaxEntries = 200;
    private readonly List<ConversationLog> _logs = [];
    private readonly object _lock = new();
    private int _nextId = 1;

    public void Add(ConversationLog log)
    {
        lock (_lock)
        {
            log.Id = _nextId++;
            _logs.Insert(0, log);
            if (_logs.Count > MaxEntries)
                _logs.RemoveAt(_logs.Count - 1);
        }
    }

    public List<ConversationLog> GetAll()
    {
        lock (_lock)
            return [.. _logs];
    }
}
