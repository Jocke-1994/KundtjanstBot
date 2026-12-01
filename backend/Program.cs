using System.Threading.RateLimiting;
using Microsoft.EntityFrameworkCore;
using Backend.Data;
using Backend.Middleware;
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
builder.Services.AddHttpClient<EscalationService>();
builder.Services.AddHttpClient<EventsSearchService>();
builder.Services.AddHttpClient<DiscordNotifyService>();
builder.Services.AddHttpClient("scraper", client =>
{
    client.Timeout = TimeSpan.FromSeconds(15);
    client.DefaultRequestHeaders.Add("User-Agent", "Mozilla/5.0 (compatible; LumioBot/1.0; +https://lumio.se)");
});
builder.Services.AddSingleton<KnowledgeBaseService>();
builder.Services.AddSingleton<InputValidationService>();
builder.Services.AddSingleton<ConversationLogService>();
builder.Services.AddSingleton<AdminTokenService>();
builder.Services.AddSingleton<ClaudeKeyHealthService>();
builder.Services.AddHealthChecks();

builder.Services.AddRateLimiter(options =>
{
    var cfg = builder.Configuration.GetSection("RateLimit");
    var permitLimit = cfg.GetValue<int>("PermitLimit", 60);
    var windowMinutes = cfg.GetValue<int>("WindowMinutes", 1);

    // Per-tenant rate limiting — partitionerar på CompanyId satt av ApiKeyMiddleware
    options.AddPolicy("chat", httpContext =>
    {
        var companyId = httpContext.Items.TryGetValue("CompanyId", out var id)
            ? id?.ToString() ?? "unknown"
            : "unknown";

        return RateLimitPartition.GetFixedWindowLimiter(
            partitionKey: companyId,
            factory: _ => new FixedWindowRateLimiterOptions
            {
                PermitLimit = permitLimit,
                Window = TimeSpan.FromMinutes(windowMinutes),
                QueueLimit = 0
            });
    });

    // Striktare gräns för eskalering till supportinkorg — förhindrar att en
    // spammad chattsession skapar massvis av riktiga supportärenden
    options.AddPolicy("escalation", httpContext =>
    {
        var companyId = httpContext.Items.TryGetValue("CompanyId", out var id)
            ? id?.ToString() ?? "unknown"
            : "unknown";

        return RateLimitPartition.GetFixedWindowLimiter(
            partitionKey: companyId,
            factory: _ => new FixedWindowRateLimiterOptions
            {
                PermitLimit = 5,
                Window = TimeSpan.FromMinutes(10),
                QueueLimit = 0
            });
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

    // Öppen CORS för widget-anrop från externa kundsidor
    options.AddPolicy("AllowWidget", policy =>
        policy.AllowAnyOrigin()
              .AllowAnyMethod()
              .AllowAnyHeader());
});

var app = builder.Build();

// ── Kör migrationer vid startup ───────────────────────────────────────────────
var dbFactory = app.Services.GetRequiredService<IDbContextFactory<AppDbContext>>();
using (var db = dbFactory.CreateDbContext())
{
    db.Database.Migrate();

    // Seed mockföretag i Development om de saknas
    if (app.Environment.IsDevelopment())
    {
        var mockCompanies = new[]
        {
            new Backend.Models.Company { Name = "Elbolaget AB",    ApiKey = "lmb_elbolaget_demo", SystemPrompt = "Du är en kundtjänstbot för Elbolaget AB och hjälper kunder med frågor om elavtal, förbrukning och fakturor.", IsActive = true,  CreatedAt = DateTime.UtcNow },
            new Backend.Models.Company { Name = "BankDemo Sverige", ApiKey = "lmb_bankdemo_demo",  SystemPrompt = "Du är en kundtjänstbot för BankDemo Sverige och hjälper kunder med frågor om konton, kort och lån.",          IsActive = false, CreatedAt = DateTime.UtcNow },
            new Backend.Models.Company { Name = "Försäkringsbolaget", ApiKey = "lmb_forsakring_demo", SystemPrompt = "Du är en kundtjänstbot för Försäkringsbolaget och hjälper kunder med frågor om försäkringar och skadeärenden.", IsActive = true, CreatedAt = DateTime.UtcNow },
        };
        foreach (var c in mockCompanies)
            if (!db.Companies.Any(x => x.ApiKey == c.ApiKey))
                db.Companies.Add(c);
        db.SaveChanges();
    }
}

// ── Middleware ────────────────────────────────────────────────────────────────
app.UseStaticFiles();
app.UseCors("AllowFrontend");
app.UseMiddleware<ApiKeyMiddleware>();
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
