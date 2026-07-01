using System.Text.RegularExpressions;
using Backend.Data;
using Microsoft.EntityFrameworkCore;

namespace Backend.Middleware;

public partial class ApiKeyMiddleware
{
    private readonly RequestDelegate _next;

    // Paths som hanterar sin egen autentisering eller inte behöver tenant-identifiering
    private static readonly string[] ExemptPaths =
    [
        "/api/admin",
        "/api/log",
        "/api/kb",
        "/health"
    ];

    // Hostad chattsida (/chat/:companyId) — identifierar tenant via companyId i URL:en
    // istället för X-Api-Key, eftersom en publik sida inte kan gömma en hemlig nyckel
    [GeneratedRegex(@"^/api/public/(\d+)/")]
    private static partial Regex PublicRoutePattern();

    public ApiKeyMiddleware(RequestDelegate next)
    {
        _next = next;
    }

    public async Task InvokeAsync(HttpContext context, IDbContextFactory<AppDbContext> dbFactory)
    {
        var path = context.Request.Path.Value ?? "";

        var publicMatch = PublicRoutePattern().Match(path);
        if (publicMatch.Success)
        {
            using var publicDb = dbFactory.CreateDbContext();
            var publicCompany = await publicDb.Companies.FindAsync(int.Parse(publicMatch.Groups[1].Value));
            if (publicCompany == null || !publicCompany.IsActive)
            {
                context.Response.StatusCode = 404;
                await context.Response.WriteAsync("Företaget hittades inte eller är inaktivt.");
                return;
            }

            context.Items["CompanyId"] = publicCompany.Id;
            await _next(context);
            return;
        }

        if (ExemptPaths.Any(p => path.StartsWith(p, StringComparison.OrdinalIgnoreCase)))
        {
            await _next(context);
            return;
        }

        if (!context.Request.Headers.TryGetValue("X-Api-Key", out var apiKey) || string.IsNullOrWhiteSpace(apiKey))
        {
            context.Response.StatusCode = 401;
            await context.Response.WriteAsync("API-nyckel saknas.");
            return;
        }

        using var db = dbFactory.CreateDbContext();
        var company = await db.Companies
            .FirstOrDefaultAsync(c => c.ApiKey == apiKey.ToString());

        if (company == null || !company.IsActive)
        {
            context.Response.StatusCode = 401;
            await context.Response.WriteAsync("Ogiltig eller inaktiv API-nyckel.");
            return;
        }

        context.Items["CompanyId"] = company.Id;
        await _next(context);
    }
}
