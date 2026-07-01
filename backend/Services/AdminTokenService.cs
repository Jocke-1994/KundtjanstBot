using System.Security.Cryptography;
using System.Text;

namespace Backend.Services;

// Token-format: "{ticks}.{hmac_hex}" — stateless, överlever omstarter, utgår efter 8 timmar
public class AdminTokenService
{
    private const int ExpiryHours = 8;
    private readonly IConfiguration _config;

    public AdminTokenService(IConfiguration config)
    {
        _config = config;
    }

    public string Issue()
    {
        var ticks = DateTimeOffset.UtcNow.Ticks.ToString();
        return $"{ticks}.{ComputeHmac(ticks)}";
    }

    public bool IsValid(string? token)
    {
        if (string.IsNullOrEmpty(token)) return false;

        var parts = token.Split('.', 2);
        if (parts.Length != 2) return false;
        if (!long.TryParse(parts[0], out var ticks)) return false;

        var issued = new DateTimeOffset(ticks, TimeSpan.Zero);
        if (DateTimeOffset.UtcNow - issued > TimeSpan.FromHours(ExpiryHours)) return false;

        try
        {
            var expected = Convert.FromHexString(ComputeHmac(parts[0]));
            var actual   = Convert.FromHexString(parts[1]);
            return CryptographicOperations.FixedTimeEquals(expected, actual);
        }
        catch
        {
            return false;
        }
    }

    private string ComputeHmac(string data)
    {
        var key   = Encoding.UTF8.GetBytes(_config["ADMIN_TOKEN_SECRET"] ?? "");
        var bytes = Encoding.UTF8.GetBytes(data);
        return Convert.ToHexString(HMACSHA256.HashData(key, bytes)).ToLower();
    }
}
