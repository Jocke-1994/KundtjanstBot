using Microsoft.Extensions.Caching.Memory;

namespace Backend.Services;

public class CacheService
{
    private readonly IMemoryCache _cache;

    public CacheService(IMemoryCache cache)
    {
        _cache = cache;
    }

    public string? Get(string key)
    {
        _cache.TryGetValue(NormalizeKey(key), out string? value);
        return value;
    }

    public void Set(string key, string value)
    {
        _cache.Set(NormalizeKey(key), value, TimeSpan.FromHours(24));
    }

    private static string NormalizeKey(string key) => key.Trim().ToLower();
}
