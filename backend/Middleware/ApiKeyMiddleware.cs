using Backend.Data;
using Microsoft.EntityFrameworkCore;

namespace Backend.Middleware;

public class ApiKeyMiddleware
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

    public ApiKeyMiddleware(RequestDelegate next)
    {
        _next = next;
    }

    public async Task InvokeAsync(HttpContext context, IDbContextFactory<AppDbContext> dbFactory)
    {
        var path = context.Request.Path.Value ?? "";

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
