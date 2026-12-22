using System.Net.Http.Json;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using System.Text.Json.Nodes;

namespace Jadoo;

/// <summary>A thin Bot API client. The token comes from the TELEGRAM_BOT_TOKEN secret; Telegram:ApiBase points at a fake server in tests.</summary>
public sealed class Telegram(IConfiguration config, HttpClient http, ILogger<Telegram> log, IHostEnvironment env)
{
    string Token => config["Telegram:Token"] ?? "";
    string ApiBase => (config["Telegram:ApiBase"] ?? "https://api.telegram.org").TrimEnd('/');
    public bool Configured => Token.Contains(':');
    bool SiteHttps => Auth.PublicUrl(config).StartsWith("https://");
    /// <summary>"webhook" when the site has HTTPS: Telegram pushes each message to /api/telegram.
    /// Otherwise "poll": the server fetches new messages itself (BotPoller), which works over plain http. Telegram:Mode can force either.</summary>
    public string Mode => !Configured ? "off"
        : config["Telegram:Mode"] is "webhook" or "poll" ? config["Telegram:Mode"]!
        : SiteHttps ? "webhook" : "poll";
    /// <summary>Whether the bot can receive messages right now, and so whether sign-in through it can be offered.</summary>
    public bool Live => Mode == "poll" || (Mode == "webhook" && (SiteHttps || env.IsDevelopment()));
    /// <summary>When Telegram last answered a poll; shown in /api/health.</summary>
    public DateTime? LastPoll { get; private set; }

    readonly HttpClient longHttp = new() { Timeout = TimeSpan.FromSeconds(75) };
    /// <summary>Waits up to 50 seconds for new messages after offset (Telegram's long polling).</summary>
    public async Task<JsonArray> GetUpdates(long offset, CancellationToken stop)
    {
        using var res = await longHttp.PostAsJsonAsync($"{ApiBase}/bot{Token}/getUpdates",
            new { offset, timeout = 50, allowed_updates = new[] { "message", "callback_query" } }, Json, stop);
        var body = await res.Content.ReadFromJsonAsync<JsonNode>(stop);
        if (body?["ok"]?.GetValue<bool>() != true) throw new InvalidOperationException(body?["description"]?.ToString() ?? $"HTTP {(int)res.StatusCode}");
        LastPoll = DateTime.UtcNow;
        return body["result"] as JsonArray ?? [];
    }
    string? username = null;

    /// <summary>The webhook secret is derived from the token, so CI and the server agree without another secret.</summary>
    public string WebhookSecret => Convert.ToHexStringLower(HMACSHA256.HashData(Encoding.UTF8.GetBytes(Token), "jadoo-webhook"u8));

    /// <summary>CI proves it holds the token with this before the server registers its webhook and menu.</summary>
    string SetupSecret => Convert.ToHexStringLower(HMACSHA256.HashData(Encoding.UTF8.GetBytes(Token), "jadoo-setup"u8));

    public bool CheckSecret(HttpRequest req) => Matches(req.Headers["X-Telegram-Bot-Api-Secret-Token"].ToString(), WebhookSecret);
    public bool CheckSetup(HttpRequest req) => Matches(req.Headers["X-Jadoo-Setup"].ToString(), SetupSecret);
    bool Matches(string sent, string expected) =>
        Configured && CryptographicOperations.FixedTimeEquals(Encoding.ASCII.GetBytes(sent), Encoding.ASCII.GetBytes(expected));

    public async Task<string?> Username()
    {
        if (username is not null) return username;
        if (config["Telegram:Username"] is { Length: > 0 } known) return username = known.TrimStart('@');
        var me = await Call("getMe", new { });
        return username = me?["username"]?.GetValue<string>();
    }

    public async Task<JsonNode?> Call(string method, object payload)
    {
        if (!Configured) return null;
        try
        {
            using var res = await http.PostAsJsonAsync($"{ApiBase}/bot{Token}/{method}", payload, Json);
            var body = await res.Content.ReadFromJsonAsync<JsonNode>();
            if (body?["ok"]?.GetValue<bool>() != true) log.LogWarning("Telegram {Method} failed: {Body}", method, body?["description"]?.ToString());
            return body?["result"];
        }
        catch (Exception e)
        {
            log.LogWarning("Telegram {Method} failed: {Error}", method, e.Message);
            return null;
        }
    }

    static readonly JsonSerializerOptions Json = new() { DefaultIgnoreCondition = System.Text.Json.Serialization.JsonIgnoreCondition.WhenWritingNull };
}
