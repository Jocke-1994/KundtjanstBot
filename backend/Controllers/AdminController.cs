using System.Security.Cryptography;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Backend.Data;
using Backend.Models;
using Backend.Services;

namespace Backend.Controllers;

[ApiController]
[Route("api/admin")]
public class AdminController : ControllerBase
{
    private readonly AdminTokenService _tokenService;
    private readonly IConfiguration _config;
    private readonly IDbContextFactory<AppDbContext> _dbFactory;
    private readonly KnowledgeBaseService _kb;
    private readonly ClaudeService _claude;
    private readonly ClaudeKeyHealthService _keyHealth;
    private readonly IHttpClientFactory _httpFactory;

    public AdminController(
        AdminTokenService tokenService,
        IConfiguration config,
        IDbContextFactory<AppDbContext> dbFactory,
        KnowledgeBaseService kb,
        ClaudeService claude,
        ClaudeKeyHealthService keyHealth,
        IHttpClientFactory httpFactory)
    {
        _tokenService = tokenService;
        _config = config;
        _dbFactory = dbFactory;
        _kb = kb;
        _claude = claude;
        _keyHealth = keyHealth;
        _httpFactory = httpFactory;
    }

    [HttpGet("claude-key-status")]
    public IActionResult GetClaudeKeyStatus([FromHeader(Name = "X-Admin-Token")] string? token)
    {
        if (!_tokenService.IsValid(token))
            return Unauthorized(new { error = "Ogiltig eller saknad admin-token." });

        var (healthy, lastFailureAt, lastFailureReason, consecutiveFailures) = _keyHealth.GetStatus();
        return Ok(new { healthy, lastFailureAt, lastFailureReason, consecutiveFailures });
    }

    [HttpPost("verify")]
    public IActionResult Verify([FromBody] VerifyRequest request)
    {
        if (!PinHasher.Verify(request.Pin, _config["ADMIN_PIN_HASH"]))
            return Unauthorized(new { error = "Fel PIN-kod." });

        return Ok(new { token = _tokenService.Issue() });
    }

    [HttpGet("companies")]
    public async Task<IActionResult> GetCompanies([FromHeader(Name = "X-Admin-Token")] string? token)
    {
        if (!_tokenService.IsValid(token))
            return Unauthorized(new { error = "Ogiltig eller saknad admin-token." });

        using var db = _dbFactory.CreateDbContext();
        var companies = await db.Companies
            .OrderBy(c => c.Id)
            .Select(c => new {
                c.Id, c.Name, c.ApiKey, c.IsActive, c.CreatedAt, c.LogoUrl, c.Website, c.PricingPlan, c.SupportEscalationUrl, c.EventsSearchUrl, c.DiscordNotifyWebhookUrl, c.SystemPrompt,
                KbCount = db.KbEntries.Count(k => k.CompanyId == c.Id)
            })
            .ToListAsync();

        return Ok(companies);
    }

    [HttpPost("companies")]
    public async Task<IActionResult> CreateCompany(
        [FromHeader(Name = "X-Admin-Token")] string? token,
        [FromBody] CreateCompanyRequest request)
    {
        if (!_tokenService.IsValid(token))
            return Unauthorized(new { error = "Ogiltig eller saknad admin-token." });

        if (string.IsNullOrWhiteSpace(request.Name))
            return BadRequest(new { error = "Namn krävs." });

        var apiKey = "lmb_" + Convert.ToHexString(RandomNumberGenerator.GetBytes(8)).ToLower();

        var company = new Company
        {
            Name = request.Name.Trim(),
            ApiKey = apiKey,
            SystemPrompt = request.SystemPrompt ?? "",
            IsActive = true,
            CreatedAt = DateTime.UtcNow,
            Website = string.IsNullOrWhiteSpace(request.Website) ? null : request.Website.Trim(),
            PricingPlan = string.IsNullOrWhiteSpace(request.PricingPlan) ? null : request.PricingPlan.Trim(),
            SupportEscalationUrl = string.IsNullOrWhiteSpace(request.SupportEscalationUrl) ? null : request.SupportEscalationUrl.Trim(),
            EventsSearchUrl = string.IsNullOrWhiteSpace(request.EventsSearchUrl) ? null : request.EventsSearchUrl.Trim(),
            DiscordNotifyWebhookUrl = string.IsNullOrWhiteSpace(request.DiscordNotifyWebhookUrl) ? null : request.DiscordNotifyWebhookUrl.Trim()
        };

        using var db = _dbFactory.CreateDbContext();
        db.Companies.Add(company);
        await db.SaveChangesAsync();

        return Ok(new { company.Id, company.Name, company.ApiKey, company.IsActive, company.CreatedAt, company.Website, company.PricingPlan, company.SupportEscalationUrl, company.EventsSearchUrl, company.DiscordNotifyWebhookUrl, company.SystemPrompt });
    }

    [HttpDelete("companies/{id:int}")]
    public async Task<IActionResult> DeleteCompany(
        int id,
        [FromHeader(Name = "X-Admin-Token")] string? token)
    {
        if (!_tokenService.IsValid(token))
            return Unauthorized(new { error = "Ogiltig eller saknad admin-token." });

        if (id == 1)
            return BadRequest(new { error = "Demo-tenanten kan inte tas bort." });

        using var db = _dbFactory.CreateDbContext();
        var company = await db.Companies.FindAsync(id);
        if (company == null)
            return NotFound(new { error = "Företag hittades inte." });

        db.Companies.Remove(company);
        await db.SaveChangesAsync();
        return Ok(new { deleted = id });
    }

    [HttpPatch("companies/{id:int}")]
    public async Task<IActionResult> UpdateCompany(
        int id,
        [FromHeader(Name = "X-Admin-Token")] string? token,
        [FromBody] UpdateCompanyRequest request)
    {
        if (!_tokenService.IsValid(token))
            return Unauthorized(new { error = "Ogiltig eller saknad admin-token." });

        using var db = _dbFactory.CreateDbContext();
        var company = await db.Companies.FindAsync(id);
        if (company == null)
            return NotFound(new { error = "Företag hittades inte." });

        if (request.IsActive.HasValue)
            company.IsActive = request.IsActive.Value;

        if (!string.IsNullOrWhiteSpace(request.Name))
            company.Name = request.Name.Trim();

        if (request.SystemPrompt is not null)
            company.SystemPrompt = request.SystemPrompt;

        if (request.LogoUrl is not null)
            company.LogoUrl = string.IsNullOrWhiteSpace(request.LogoUrl) ? null : request.LogoUrl;

        if (request.Website is not null)
            company.Website = string.IsNullOrWhiteSpace(request.Website) ? null : request.Website.Trim();

        if (request.PricingPlan is not null)
            company.PricingPlan = string.IsNullOrWhiteSpace(request.PricingPlan) ? null : request.PricingPlan.Trim();

        if (request.SupportEscalationUrl is not null)
            company.SupportEscalationUrl = string.IsNullOrWhiteSpace(request.SupportEscalationUrl) ? null : request.SupportEscalationUrl.Trim();

        if (request.EventsSearchUrl is not null)
            company.EventsSearchUrl = string.IsNullOrWhiteSpace(request.EventsSearchUrl) ? null : request.EventsSearchUrl.Trim();

        if (request.DiscordNotifyWebhookUrl is not null)
            company.DiscordNotifyWebhookUrl = string.IsNullOrWhiteSpace(request.DiscordNotifyWebhookUrl) ? null : request.DiscordNotifyWebhookUrl.Trim();

        await db.SaveChangesAsync();
        return Ok(new { company.Id, company.Name, company.ApiKey, company.IsActive, company.CreatedAt, company.LogoUrl, company.Website, company.PricingPlan, company.SupportEscalationUrl, company.EventsSearchUrl, company.DiscordNotifyWebhookUrl, company.SystemPrompt });
    }

    [HttpGet("kb/template")]
    public async Task<IActionResult> GetKbTemplate(
        [FromHeader(Name = "X-Admin-Token")] string? token,
        [FromQuery] int? companyId)
    {
        if (!_tokenService.IsValid(token))
            return Unauthorized(new { error = "Ogiltig eller saknad admin-token." });

        string companyName = "Företaget";
        if (companyId.HasValue)
        {
            using var db = _dbFactory.CreateDbContext();
            var company = await db.Companies.FindAsync(companyId.Value);
            if (company != null) companyName = company.Name;
        }

        var safeName = string.Concat(companyName.Where(ch => char.IsLetterOrDigit(ch) || ch == '-' || ch == '_')).ToLower();
        if (string.IsNullOrEmpty(safeName)) safeName = "foretaget";

        var csv =
            $"# KB-mall för {companyName} — fyll i egna frågor och svar, en rad per post\r\n" +
            "Kategori,Fråga,Svar\r\n" +
            $"Kontakt,Hur kontaktar jag {companyName}?,\"Ring oss på 010-123 45 67 eller skicka e-post till info@{safeName}.se. Vi svarar vardagar 09–18.\"\r\n" +
            $"Öppettider,Vilka är era öppettider?,\"Vi har öppet måndag–fredag 09–18 och lördag 10–15. Söndag stängt.\"\r\n" +
            $"Betalning,Vilka betalningssätt accepterar ni?,\"Vi tar emot kort (Visa/Mastercard), Swish och faktura via e-post.\"\r\n" +
            $"Leverans,Hur lång är leveranstiden?,\"Normalt 2–5 arbetsdagar inom Sverige. Expressleverans finns mot tillägg.\"\r\n" +
            $"Retur,Hur returnerar jag en vara?,\"Du har 30 dagars returrätt. Kontakta oss så skickar vi en retursedel.\"\r\n" +
            $"Konto,Hur skapar jag ett konto?,\"Gå till vår webbplats och klicka på Registrera. Det tar mindre än en minut.\"\r\n";

        var bytes = System.Text.Encoding.UTF8.GetPreamble().Concat(System.Text.Encoding.UTF8.GetBytes(csv)).ToArray();
        return File(bytes, "text/csv;charset=utf-8", $"kb-mall-{safeName}.csv");
    }

    [HttpDelete("kb/{companyId:int}")]
    public async Task<IActionResult> ClearKb(
        int companyId,
        [FromHeader(Name = "X-Admin-Token")] string? token)
    {
        if (!_tokenService.IsValid(token))
            return Unauthorized(new { error = "Ogiltig eller saknad admin-token." });

        using var db = _dbFactory.CreateDbContext();
        if (!await db.Companies.AnyAsync(c => c.Id == companyId))
            return NotFound(new { error = "Företag hittades inte." });

        var deleted = _kb.ClearEntries(companyId);
        return Ok(new { deleted });
    }

    [HttpGet("kb/{companyId:int}")]
    public async Task<IActionResult> GetKbEntries(
        int companyId,
        [FromHeader(Name = "X-Admin-Token")] string? token)
    {
        if (!_tokenService.IsValid(token))
            return Unauthorized(new { error = "Ogiltig eller saknad admin-token." });

        using var db = _dbFactory.CreateDbContext();
        if (!await db.Companies.AnyAsync(c => c.Id == companyId))
            return NotFound(new { error = "Företag hittades inte." });

        var entries = _kb.GetAll(companyId)
            .OrderBy(e => e.Category).ThenBy(e => e.Id)
            .Select(e => new { e.Id, e.CompanyId, e.Category, e.Question, e.Answer, e.Level });

        return Ok(entries);
    }

    [HttpPost("kb/{companyId:int}/entry")]
    public async Task<IActionResult> AddKbEntry(
        int companyId,
        [FromHeader(Name = "X-Admin-Token")] string? token,
        [FromBody] KbEntryRequest request)
    {
        if (!_tokenService.IsValid(token))
            return Unauthorized(new { error = "Ogiltig eller saknad admin-token." });

        using var db = _dbFactory.CreateDbContext();
        if (!await db.Companies.AnyAsync(c => c.Id == companyId))
            return NotFound(new { error = "Företag hittades inte." });

        if (string.IsNullOrWhiteSpace(request.Question) || string.IsNullOrWhiteSpace(request.Answer))
            return BadRequest(new { error = "Fråga och svar krävs." });

        var entry = _kb.AddManualEntry(companyId, string.IsNullOrWhiteSpace(request.Category) ? "Övrigt" : request.Category.Trim(), request.Question.Trim(), request.Answer.Trim());
        return Ok(new { entry.Id, entry.CompanyId, entry.Category, entry.Question, entry.Answer, entry.Level });
    }

    [HttpPut("kb/{companyId:int}/entry/{id:int}")]
    public IActionResult UpdateKbEntry(
        int companyId,
        int id,
        [FromHeader(Name = "X-Admin-Token")] string? token,
        [FromBody] KbEntryRequest request)
    {
        if (!_tokenService.IsValid(token))
            return Unauthorized(new { error = "Ogiltig eller saknad admin-token." });

        if (string.IsNullOrWhiteSpace(request.Question) || string.IsNullOrWhiteSpace(request.Answer))
            return BadRequest(new { error = "Fråga och svar krävs." });

        var entry = _kb.UpdateEntry(id, companyId, string.IsNullOrWhiteSpace(request.Category) ? "Övrigt" : request.Category.Trim(), request.Question.Trim(), request.Answer.Trim());
        if (entry == null)
            return NotFound(new { error = "Posten hittades inte." });

        return Ok(new { entry.Id, entry.CompanyId, entry.Category, entry.Question, entry.Answer, entry.Level });
    }

    [HttpDelete("kb/{companyId:int}/entry/{id:int}")]
    public IActionResult DeleteKbEntry(
        int companyId,
        int id,
        [FromHeader(Name = "X-Admin-Token")] string? token)
    {
        if (!_tokenService.IsValid(token))
            return Unauthorized(new { error = "Ogiltig eller saknad admin-token." });

        if (!_kb.DeleteEntry(id, companyId))
            return NotFound(new { error = "Posten hittades inte." });

        return Ok(new { deleted = id });
    }

    [HttpPost("kb/import/{companyId:int}")]
    [Consumes("multipart/form-data")]
    public async Task<IActionResult> ImportKb(
        int companyId,
        [FromHeader(Name = "X-Admin-Token")] string? token,
        IFormFile file)
    {
        if (!_tokenService.IsValid(token))
            return Unauthorized(new { error = "Ogiltig eller saknad admin-token." });

        using var db = _dbFactory.CreateDbContext();
        if (!await db.Companies.AnyAsync(c => c.Id == companyId))
            return NotFound(new { error = "Företag hittades inte." });

        if (file == null || file.Length == 0)
            return BadRequest(new { error = "Ingen fil skickades." });

        using var reader = new System.IO.StreamReader(file.OpenReadStream(), System.Text.Encoding.UTF8);
        var entries = new List<KbEntry>();
        var lineNum = 0;
        string? line;

        while ((line = await reader.ReadLineAsync()) != null)
        {
            lineNum++;
            if (string.IsNullOrWhiteSpace(line)) continue;
            if (line.StartsWith('#') || line.StartsWith("Kategori", StringComparison.OrdinalIgnoreCase)) continue;

            var fields = ParseCsvLine(line);
            if (fields.Count < 3) continue;

            var category = fields[0].Trim();
            var question = fields[1].Trim();
            var answer   = fields[2].Trim();
            if (string.IsNullOrEmpty(question) || string.IsNullOrEmpty(answer)) continue;

            entries.Add(new KbEntry
            {
                CompanyId = companyId,
                Category  = category,
                Question  = question,
                Answer    = answer,
                Level     = "B",
            });
        }

        if (entries.Count == 0)
            return BadRequest(new { error = "Inga giltiga rader hittades. Kontrollera att filen följer mallen." });

        var count = _kb.ImportEntries(entries);
        return Ok(new { imported = count });
    }

    [HttpPost("kb/scrape/{companyId:int}")]
    public async Task<IActionResult> ScrapeKb(
        int companyId,
        [FromHeader(Name = "X-Admin-Token")] string? token,
        [FromBody] ScrapeRequest request)
    {
        if (!_tokenService.IsValid(token))
            return Unauthorized(new { error = "Ogiltig eller saknad admin-token." });

        using var db = _dbFactory.CreateDbContext();
        if (!await db.Companies.AnyAsync(c => c.Id == companyId))
            return NotFound(new { error = "Företag hittades inte." });

        if (string.IsNullOrWhiteSpace(request.Url) ||
            !Uri.TryCreate(request.Url, UriKind.Absolute, out var uri) ||
            (uri.Scheme != "http" && uri.Scheme != "https"))
            return BadRequest(new { error = "Ogiltig URL. Ange en fullständig URL med http:// eller https://." });

        string html;
        try
        {
            var http = _httpFactory.CreateClient("scraper");
            html = await http.GetStringAsync(uri);
        }
        catch (Exception ex)
        {
            return BadRequest(new { error = $"Kunde inte hämta sidan: {ex.Message}" });
        }

        var content = StripHtml(html);
        if (content.Length < 100)
            return BadRequest(new { error = "Sidan verkade tom eller JavaScript-renderad. Prova en annan URL eller använd CSV-import." });

        const string systemPrompt =
            "Du är ett verktyg som extraherar FAQ-information från webbsideinnehåll.\n\n" +
            "Returnera ENBART ett JSON-array på detta format, utan förklaring, utan markdown-kodblock:\n" +
            "[{\"category\":\"Faktura\",\"question\":\"Hur betalar jag?\",\"answer\":\"Du betalar via autogiro.\"}]\n\n" +
            "Regler:\n" +
            "- Extrahera 10–30 relevanta frågor och svar\n" +
            "- Svaren ska vara kompletta och användbara som kundtjänstsvar på svenska\n" +
            "- Kategorier ska vara korta (1–3 ord) på svenska\n" +
            "- Om sidan saknar Q&A-material, returnera []\n" +
            "- Returnera BARA JSON-arrayen, absolut inget annat";

        var raw = await _claude.ExtractAsync(systemPrompt, content);

        // Strippa eventuella markdown-kodblock
        var json = System.Text.RegularExpressions.Regex
            .Replace(raw.Trim(), @"^```\w*\n?|```$", "", System.Text.RegularExpressions.RegexOptions.Multiline)
            .Trim();

        List<ScrapedEntry>? pairs;
        try
        {
            pairs = System.Text.Json.JsonSerializer.Deserialize<List<ScrapedEntry>>(json,
                new System.Text.Json.JsonSerializerOptions { PropertyNameCaseInsensitive = true });
        }
        catch
        {
            return StatusCode(500, new { error = "Claude returnerade ett oväntat format. Försök igen." });
        }

        if (pairs == null || pairs.Count == 0)
            return BadRequest(new { error = "Inga FAQ-par kunde extraheras från sidan. Prova en mer specifik URL (t.ex. /support eller /faq)." });

        var entries = pairs
            .Where(p => !string.IsNullOrWhiteSpace(p.Question) && !string.IsNullOrWhiteSpace(p.Answer))
            .Select(p => new KbEntry
            {
                CompanyId = companyId,
                Category  = p.Category?.Trim() ?? "Övrigt",
                Question  = p.Question!.Trim(),
                Answer    = p.Answer!.Trim(),
                Level     = "B",
            }).ToList();

        var count = _kb.ImportEntries(entries);
        return Ok(new { imported = count, url = uri.ToString() });
    }

    private static string StripHtml(string html)
    {
        // Ta bort script- och style-block helt
        html = System.Text.RegularExpressions.Regex.Replace(
            html, @"<(script|style)[^>]*>.*?</\1>", "",
            System.Text.RegularExpressions.RegexOptions.IgnoreCase | System.Text.RegularExpressions.RegexOptions.Singleline);
        // Ta bort alla HTML-taggar
        html = System.Text.RegularExpressions.Regex.Replace(html, @"<[^>]+>", " ");
        // Avkoda HTML-entiteter
        html = System.Net.WebUtility.HtmlDecode(html);
        // Normalisera whitespace
        html = System.Text.RegularExpressions.Regex.Replace(html, @"\s+", " ").Trim();
        // Begränsa till 12 000 tecken för att hålla tokenkostnaden nere
        return html.Length > 12000 ? html[..12000] : html;
    }

    private static List<string> ParseCsvLine(string line)
    {
        var fields  = new List<string>();
        var current = new System.Text.StringBuilder();
        bool inQuotes = false;
        foreach (char c in line)
        {
            if (c == '"')          { inQuotes = !inQuotes; }
            else if (c == ',' && !inQuotes) { fields.Add(current.ToString()); current.Clear(); }
            else                   { current.Append(c); }
        }
        fields.Add(current.ToString());
        return fields;
    }
}

public record CreateCompanyRequest(string Name, string SystemPrompt, string? Website = null, string? PricingPlan = null, string? SupportEscalationUrl = null, string? EventsSearchUrl = null, string? DiscordNotifyWebhookUrl = null);
public record UpdateCompanyRequest(bool? IsActive, string? Name, string? SystemPrompt, string? LogoUrl, string? Website = null, string? PricingPlan = null, string? SupportEscalationUrl = null, string? EventsSearchUrl = null, string? DiscordNotifyWebhookUrl = null);
public record ScrapeRequest(string Url);
public record ScrapedEntry(string? Category, string? Question, string? Answer);
public record KbEntryRequest(string? Category, string Question, string Answer);
