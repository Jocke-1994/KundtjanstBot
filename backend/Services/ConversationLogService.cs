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

    public int Add(ConversationLog log)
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
        return log.Id;
    }

    public List<ConversationLog> GetAll(int? companyId = null)
    {
        using var db = _dbFactory.CreateDbContext();
        var query = db.Logs.AsQueryable();
        if (companyId.HasValue) query = query.Where(l => l.CompanyId == companyId.Value);
        return [.. query.OrderByDescending(l => l.Timestamp)];
    }
}
