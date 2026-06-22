using Microsoft.AspNetCore.RateLimiting;
using Microsoft.EntityFrameworkCore;
using Backend.Data;
using Backend.Services;

// Npgsql 6+ kräver att DateTime-värden är UTC — detta aktiverar bakåtkompatibelt beteende
AppContext.SetSwitch("Npgsql.EnableLegacyTimestampBehavior", true);

var builder = WebApplication.CreateBuilder(args);

// ── Databas ──────────────────────────────────────────────────────────────────
var databaseUrl = builder.Configuration["DATABASE_URL"]
    ?? builder.Configuration.GetConnectionString("DefaultConnection")
    ?? throw new InvalidOperationException("Saknad konfiguration: sätt DATABASE_URL eller ConnectionStrings:DefaultConnection");

var connectionString = databaseUrl.StartsWith("postgres", StringComparison.OrdinalIgnoreCase)
    && databaseUrl.Contains("://")
    ? ToNpgsqlConnectionString(databaseUrl)
    : databaseUrl;

builder.Services.AddDbContextFactory<AppDbContext>(options => options.UseNpgsql(connectionString));

// ── Tjänster ─────────────────────────────────────────────────────────────────
builder.Services.AddControllers();
builder.Services.AddMemoryCache();
builder.Services.AddHttpClient<ClaudeService>();
builder.Services.AddSingleton<KnowledgeBaseService>();
builder.Services.AddSingleton<InputValidationService>();
builder.Services.AddSingleton<ConversationLogService>();
builder.Services.AddSingleton<AdminTokenService>();
builder.Services.AddHealthChecks();

builder.Services.AddRateLimiter(options =>
{
    var cfg = builder.Configuration.GetSection("RateLimit");
    options.AddFixedWindowLimiter("chat", opt =>
    {
        opt.PermitLimit = cfg.GetValue<int>("PermitLimit", 15);
        opt.Window = TimeSpan.FromMinutes(cfg.GetValue<int>("WindowMinutes", 2));
        opt.QueueLimit = 0;
    });
    options.RejectionStatusCode = 429;
});

builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowFrontend", policy =>
        policy.WithOrigins("http://localhost:5173", "http://localhost:5174", "https://*.vercel.app")
              .SetIsOriginAllowedToAllowWildcardSubdomains()
              .AllowAnyMethod()
              .AllowAnyHeader());
});

var app = builder.Build();

// ── Skapa DB-schema vid startup ───────────────────────────────────────────────
var dbFactory = app.Services.GetRequiredService<IDbContextFactory<AppDbContext>>();
using (var db = dbFactory.CreateDbContext())
{
    db.Database.EnsureCreated();
}

// ── Middleware ────────────────────────────────────────────────────────────────
app.UseCors("AllowFrontend");
app.UseRateLimiter();
app.MapHealthChecks("/health");
app.MapControllers();
app.Run();

// ── Hjälpfunktion: postgresql://user:pass@host:port/db → Npgsql-sträng ───────
static string ToNpgsqlConnectionString(string url)
{
    var uri = new Uri(url);
    var userInfo = uri.UserInfo.Split(':', 2);
    return new Npgsql.NpgsqlConnectionStringBuilder
    {
        Host = uri.Host,
        Port = uri.Port > 0 ? uri.Port : 5432,
        Database = uri.AbsolutePath.TrimStart('/'),
        Username = userInfo[0],
        Password = Uri.UnescapeDataString(userInfo[1]),
        SslMode = Npgsql.SslMode.Require
    }.ConnectionString;
}
