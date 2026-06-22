using Microsoft.AspNetCore.RateLimiting;
using Backend.Services;

var builder = WebApplication.CreateBuilder(args);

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
app.UseCors("AllowFrontend");
app.UseRateLimiter();
app.MapHealthChecks("/health");
app.MapControllers();
app.Run();
