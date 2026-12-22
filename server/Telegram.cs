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
    /// <summary>Telegram delivers updates only to an HTTPS webhook, so sign-in through the bot waits for HTTPS (a local test bot needs none).</summary>
    public bool Live => Configured && (Auth.PublicUrl(config).StartsWith("https://") || env.IsDevelopment());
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
