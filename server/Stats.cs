using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using System.Text.RegularExpressions;
using Dapper;

namespace Jadoo;

/// <summary>Anonymous visit counts. No cookies and no IPs are kept: a visitor is a hash of IP and browser with a salt
/// that changes every day and is then deleted, so nobody can be followed from one day to the next.</summary>
public static partial class Stats
{
    static readonly HashSet<string> Sources = ["direct", "google", "search", "telegram", "instagram", "bot", "internal", "other"];
    static string? saltDay, salt, rolledUp;
    static readonly Lock gate = new();

    [GeneratedRegex("^[a-z0-9/]{0,32}$")] private static partial Regex PathPattern();

    public static string SiteOf(HttpRequest req)
    {
        var from = req.Headers.Origin.ToString();
        if (from.Length == 0) from = req.Headers.Referer.ToString();
        var host = Uri.TryCreate(from, UriKind.Absolute, out var uri) ? uri.Host : "";
        return host switch
        {
            "mehinator.github.io" => "pages",
            "jadoo.tryasp.net" => "main",
            "localhost" or "127.0.0.1" => "dev",
            "" => "main",
            _ => "other",
        };
    }

    public static void Map(WebApplication app)
    {
        app.MapPost("/api/hit", async (HttpContext ctx, Db db) =>
        {
            // Sent with navigator.sendBeacon as text/plain, so it needs no CORS preflight from the GitHub Pages copy.
            if (ctx.Request.ContentLength is > 1024) return Results.StatusCode(413);
            using var reader = new StreamReader(ctx.Request.Body, Encoding.UTF8);
            var body = await reader.ReadToEndAsync();
            JsonElement j;
            try { j = JsonDocument.Parse(body.Length > 0 ? body : "{}").RootElement; } catch { return Results.BadRequest(); }
            string Str(string name) => j.ValueKind == JsonValueKind.Object && j.TryGetProperty(name, out var v) && v.ValueKind == JsonValueKind.String ? v.GetString()! : "";
            var path = Str("p").ToLowerInvariant();
            if (!PathPattern().IsMatch(path)) return Results.BadRequest();
            if (path.Length == 0) path = "home";
            var kind = Str("k") == "r" ? "r" : "v";
            var source = Sources.Contains(Str("s")) ? Str("s") : "other";
            var device = Str("d") == "m" ? "m" : "d";
            Record(db, kind, path, source, device, SiteOf(ctx.Request),
                ctx.Connection.RemoteIpAddress?.ToString() ?? "", ctx.Request.Headers.UserAgent.ToString());
            return Results.NoContent();
        }).RequireRateLimiting("hit");
    }

    public static void Record(Db db, string kind, string path, string source, string device, string site, string ip, string agent)
    {
        var today = Clock.Today;
        using var c = db.Open();
        string daySalt;
        lock (gate)
        {
            if (saltDay != today)
            {
                c.Execute("INSERT OR IGNORE INTO salts(day, salt) VALUES(@today, @s)", new { today, s = Tokens.New() });
                salt = c.ExecuteScalar<string>("SELECT salt FROM salts WHERE day = @today", new { today });
                saltDay = today;
            }
            daySalt = salt!;
        }
        if (rolledUp != today) RollUp(c, today);
        c.Execute("""
            INSERT INTO hits(day, kind, path, source, device, site, n) VALUES(@today, @kind, @path, @source, @device, @site, 1)
            ON CONFLICT(day, kind, path, source, device, site) DO UPDATE SET n = n + 1
            """, new { today, kind, path, source, device, site });
        if (kind == "v")
        {
            var visitor = Convert.ToHexStringLower(SHA256.HashData(Encoding.UTF8.GetBytes($"{daySalt}|{ip}|{agent}")))[..32];
            c.Execute("INSERT OR IGNORE INTO visitors(day, hash) VALUES(@today, @visitor)", new { today, visitor });
        }
    }

    /// <summary>Past days keep only their visitor count; their hashes and salts are deleted.</summary>
    static void RollUp(System.Data.IDbConnection c, string today)
    {
        using var tx = c.BeginTransaction();
        c.Execute("""
            INSERT OR REPLACE INTO daily_visitors(day, n) SELECT day, count(*) FROM visitors WHERE day < @today GROUP BY day;
            DELETE FROM visitors WHERE day < @today;
            DELETE FROM salts WHERE day < @today;
            """, new { today }, tx);
        tx.Commit();
        rolledUp = today;
    }

    public static object Report(System.Data.IDbConnection c, int days)
    {
        var from = Clock.DaysAgo(days - 1);
        var visitors = c.Query<(string day, long n)>("""
            SELECT day, n FROM daily_visitors WHERE day >= @from
            UNION ALL SELECT day, count(*) FROM visitors WHERE day >= @from GROUP BY day
            """, new { from }).GroupBy(r => r.day).ToDictionary(g => g.Key, g => g.Sum(r => r.n));
        var traffic = c.Query<(string day, long views, long results)>("""
            SELECT day, sum(CASE WHEN kind = 'v' THEN n ELSE 0 END), sum(CASE WHEN kind = 'r' THEN n ELSE 0 END)
            FROM hits WHERE day >= @from GROUP BY day
            """, new { from }).ToDictionary(r => r.day);
        var list = Enumerable.Range(0, days).Select(i => Clock.DaysAgo(days - 1 - i)).Select(day => new
        {
            day,
            visitors = visitors.GetValueOrDefault(day),
            views = traffic.TryGetValue(day, out var t) ? t.views : 0,
            results = traffic.TryGetValue(day, out var t2) ? t2.results : 0,
        }).ToArray();
        object Top(string sql) => c.Query<(string key, long n)>(sql, new { from }).Select(r => new { r.key, r.n }).ToArray();
        return new
        {
            days = list,
            views = Top("SELECT path, sum(n) FROM hits WHERE kind = 'v' AND day >= @from GROUP BY path ORDER BY 2 DESC LIMIT 15"),
            results = Top("SELECT path, sum(n) FROM hits WHERE kind = 'r' AND day >= @from GROUP BY path ORDER BY 2 DESC LIMIT 15"),
            sources = Top("SELECT source, sum(n) FROM hits WHERE kind = 'v' AND source <> 'internal' AND day >= @from GROUP BY source ORDER BY 2 DESC"),
            devices = Top("SELECT device, sum(n) FROM hits WHERE kind = 'v' AND source <> 'internal' AND day >= @from GROUP BY device ORDER BY 2 DESC"),
            sites = Top("SELECT site, sum(n) FROM hits WHERE kind = 'v' AND source <> 'internal' AND day >= @from GROUP BY site ORDER BY 2 DESC"),
        };
    }
}
