using Backend.Data;
using Backend.Models;
using Microsoft.EntityFrameworkCore;

namespace Backend.Services;

public class ConversationLogService
{
    private const int MaxEntries = 200;
    private readonly IDbContextFactory<AppDbContext> _dbFactory;
    private readonly ILogger<ConversationLogService> _logger;

    public ConversationLogService(IDbContextFactory<AppDbContext> dbFactory, ILogger<ConversationLogService> logger)
    {
        _dbFactory = dbFactory;
        _logger = logger;
    }

    public void Add(ConversationLog log)
    {
        log.Id = 0;
        log.Timestamp = DateTime.UtcNow;
        using var db = _dbFactory.CreateDbContext();
        db.Logs.Add(log);
        db.SaveChanges();

        var count = db.Logs.Count();
        if (count > MaxEntries)
        {
            var oldest = db.Logs.OrderBy(l => l.Timestamp).Take(count - MaxEntries).ToList();
            db.Logs.RemoveRange(oldest);
            db.SaveChanges();
        }

        _logger.LogInformation("Logg sparad: id={Id}", log.Id);
    }

    public List<ConversationLog> GetAll()
    {
        using var db = _dbFactory.CreateDbContext();
        return [.. db.Logs.OrderByDescending(l => l.Timestamp)];
    }
}
