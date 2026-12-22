using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using System.Text.RegularExpressions;
using Dapper;

namespace Jadoo;

public sealed class UserRow
{
    public long Id { get; set; }
    public string Name { get; set; } = "";
    public string? Email { get; set; }
    public long EmailVerified { get; set; }
    public string? PwHash { get; set; }
    public long? TgId { get; set; }
    public string? Birth { get; set; }
    public long Failed { get; set; }
    public string? LockedUntil { get; set; }
    public string Created { get; set; } = "";
    public string LastSeen { get; set; } = "";
}

sealed class CodeRow
{
    public string Status { get; set; } = "";
    public string SecretHash { get; set; } = "";
    public long? LinkUser { get; set; }
    public long? UserId { get; set; }
    public string Expires { get; set; } = "";
}

sealed class StateRow
{
    public string Favorites { get; set; } = "[]";
    public string Seen { get; set; } = "[]";
}

public static class Tokens
{
    public static string New(int bytes = 32) => Convert.ToBase64String(RandomNumberGenerator.GetBytes(bytes)).TrimEnd('=').Replace('+', '-').Replace('/', '_');
    public static string Hash(string token) => Convert.ToHexStringLower(SHA256.HashData(Encoding.UTF8.GetBytes(token)));
}

/// <summary>PBKDF2-SHA512; the iteration count is stored with each hash so it can be raised later.</summary>
public static class Passwords
{
    const int Iterations = 210_000;
    public static string Hash(string password)
    {
        var salt = RandomNumberGenerator.GetBytes(16);
        var hash = Rfc2898DeriveBytes.Pbkdf2(password, salt, Iterations, HashAlgorithmName.SHA512, 32);
        return $"pbkdf2-sha512${Iterations}${Convert.ToBase64String(salt)}${Convert.ToBase64String(hash)}";
    }
    public static bool Verify(string password, string? stored)
    {
        var parts = (stored ?? "").Split('$');
        if (parts.Length != 4 || parts[0] != "pbkdf2-sha512" || !int.TryParse(parts[1], out var iterations))
        {
            Hash(password); // same work either way, so timing doesn't tell whether an account exists
            return false;
        }
        var expected = Convert.FromBase64String(parts[3]);
        var actual = Rfc2898DeriveBytes.Pbkdf2(password, Convert.FromBase64String(parts[2]), iterations, HashAlgorithmName.SHA512, expected.Length);
        return CryptographicOperations.FixedTimeEquals(actual, expected);
    }
}

/// <summary>Admins are named in the JADOO_ADMINS secret: Telegram numeric ids and/or emails. An email counts only once it is verified.</summary>
public sealed class Admins(IConfiguration config)
{
    readonly string[] entries = (config["Admins"] ?? "").Split([',', ' ', ';', '\n'], StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries);
    public bool Is(UserRow u) =>
        entries.Any(e => (u.TgId is { } tg && e == tg.ToString()) ||
                         (u.EmailVerified == 1 && u.Email is { } m && string.Equals(e, m, StringComparison.OrdinalIgnoreCase)));
}

public static partial class Auth
{
    public const int SessionDays = 90;
    static IResult Err(int status, string message) => Results.Json(new { error = message }, statusCode: status);
    public static IResult Fail(int status, string message) => Err(status, message);

    [GeneratedRegex(@"^[^@\s]{1,64}@[^@\s]{1,190}\.[^@\s.]{2,}$")]
    private static partial Regex EmailPattern();

    static string? CleanEmail(string? email)
    {
        var e = (email ?? "").Trim().ToLowerInvariant();
        return e.Length <= 254 && EmailPattern().IsMatch(e) ? e : null;
    }
    static string CleanName(string? name, string fallback)
    {
        var n = Regex.Replace((name ?? "").Trim(), @"\s+", " ");
        if (n.Length > 40) n = n[..40];
        return n.Length > 0 ? n : fallback;
    }
    static string? PasswordProblem(string? pw) =>
        pw is null || pw.Length < 8 ? "رمز باید دست‌کم ۸ حرف باشد." :
        pw.Length > 128 ? "رمز نباید بیشتر از ۱۲۸ حرف باشد." : null;

    /// <summary>Passwords travel only over https, except while developing on this computer.</summary>
    /// <summary>Passwords only travel over HTTPS (or while developing, or when Site:AllowHttpPasswords says so).</summary>
    public static bool PasswordsAllowed(HttpContext ctx)
    {
        var env = ctx.RequestServices.GetRequiredService<IWebHostEnvironment>();
        var config = ctx.RequestServices.GetRequiredService<IConfiguration>();
        return ctx.Request.IsHttps || env.IsDevelopment() || config.GetValue<bool>("Site:AllowHttpPasswords");
    }

    static IResult? NeedsHttps(HttpContext ctx) => PasswordsAllowed(ctx) ? null
        : Err(403, "ورود با ایمیل و رمز فقط روی نشانی امن (https) ممکن است و به‌زودی باز می‌شود.");

    public static string NewSession(System.Data.IDbConnection c, long userId)
    {
        var token = Tokens.New();
        c.Execute("INSERT INTO sessions(hash, user_id, created, expires) VALUES(@h, @userId, @now, @exp)",
            new { h = Tokens.Hash(token), userId, now = Clock.NowStamp, exp = Clock.Stamp(Clock.Now.AddDays(SessionDays)) });
        return token;
    }

    public static UserRow? FromRequest(HttpContext ctx)
    {
        if (ctx.Items.TryGetValue("user", out var cached)) return cached as UserRow;
        UserRow? user = null;
        var header = ctx.Request.Headers.Authorization.ToString();
        if (header.StartsWith("Bearer ", StringComparison.Ordinal) && header.Length < 200)
        {
            var db = ctx.RequestServices.GetRequiredService<Db>();
            using var c = db.Open();
            user = c.QueryFirstOrDefault<UserRow>(
                "SELECT u.* FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.hash = @h AND s.expires > @now",
                new { h = Tokens.Hash(header[7..].Trim()), now = Clock.NowStamp });
            if (user is not null && string.CompareOrdinal(user.LastSeen, Clock.Stamp(Clock.Now.AddHours(-1))) < 0)
                c.Execute("UPDATE users SET last_seen = @now WHERE id = @id", new { now = Clock.NowStamp, id = user.Id });
        }
        ctx.Items["user"] = user;
        return user;
    }

    public static object Public(UserRow u, Admins admins) => new
    {
        id = u.Id,
        name = u.Name,
        email = u.Email,
        emailVerified = u.EmailVerified == 1,
        telegram = u.TgId is not null,
        hasPassword = u.PwHash is not null,
        birth = u.Birth,
        created = u.Created,
        admin = admins.Is(u),
    };

    static UserRow Load(System.Data.IDbConnection c, long id) => c.QuerySingle<UserRow>("SELECT * FROM users WHERE id = @id", new { id });

    /// <summary>Moves everything from one account into another (used when a Telegram-only account is linked to an email account).</summary>
    public static void Merge(System.Data.IDbConnection c, long from, long into)
    {
        c.Execute("UPDATE saved SET user_id = @into WHERE user_id = @from", new { from, into });
        var add = c.QueryFirstOrDefault<StateRow>("SELECT favorites, seen FROM user_state WHERE user_id = @from", new { from });
        if (add is not null)
        {
            var b = c.QueryFirstOrDefault<StateRow>("SELECT favorites, seen FROM user_state WHERE user_id = @into", new { into });
            string Union(string x, string? y) => JsonSerializer.Serialize(
                JsonSerializer.Deserialize<string[]>(y ?? "[]")!.Union(JsonSerializer.Deserialize<string[]>(x)!).Take(100).ToArray());
            c.Execute("""
                INSERT INTO user_state(user_id, favorites, seen, updated) VALUES(@into, @f, @s, @now)
                ON CONFLICT(user_id) DO UPDATE SET favorites = @f, seen = @s, updated = @now
                """, new { into, f = Union(add.Favorites, b?.Favorites), s = Union(add.Seen, b?.Seen), now = Clock.NowStamp });
        }
        c.Execute("DELETE FROM users WHERE id = @from", new { from });
    }

    public record RegisterReq(string? Email, string? Password, string? Name);
    public record LoginReq(string? Email, string? Password);
    public record EmailReq(string? Email);
    public record TokenReq(string? Token, string? Password);
    public record TgStartReq(bool Link);
    public record TgPollReq(string? Code, string? Secret);

    public static void Map(WebApplication app)
    {
        var auth = app.MapGroup("/api/auth").RequireRateLimiting("auth");

        auth.MapPost("/register", async (RegisterReq req, HttpContext ctx, Db db, Mailer mail, Admins admins) =>
        {
            if (NeedsHttps(ctx) is { } https) return https;
            var email = CleanEmail(req.Email);
            if (email is null) return Err(400, "ایمیل درست به نظر نمی‌رسد. دوباره بررسی‌اش کن.");
            if (PasswordProblem(req.Password) is { } problem) return Err(400, problem);
            using var c = db.Open();
            if (c.ExecuteScalar<long>("SELECT count(*) FROM users WHERE email = @email", new { email }) > 0)
                return Err(409, "با این ایمیل قبلاً حساب ساخته شده است. وارد شو یا رمز را بازیابی کن.");
            var now = Clock.NowStamp;
            var id = c.ExecuteScalar<long>("""
                INSERT INTO users(name, email, pw_hash, created, last_seen) VALUES(@name, @email, @pw, @now, @now) RETURNING id
                """, new { name = CleanName(req.Name, email.Split('@')[0]), email, pw = Passwords.Hash(req.Password!), now });
            var token = NewSession(c, id);
            var user = Load(c, id);
            await SendVerify(c, user, mail);
            return Results.Ok(new { token, user = Public(user, admins) });
        });

        auth.MapPost("/login", (LoginReq req, HttpContext ctx, Db db, Admins admins) =>
        {
            if (NeedsHttps(ctx) is { } https) return https;
            var email = CleanEmail(req.Email);
            using var c = db.Open();
            var user = email is null ? null : c.QueryFirstOrDefault<UserRow>("SELECT * FROM users WHERE email = @email", new { email });
            if (user?.LockedUntil is { } until && string.CompareOrdinal(until, Clock.NowStamp) > 0)
                return Err(429, "چند بار رمز اشتباه وارد شد و ورود ۱۵ دقیقه بسته شد. کمی بعد دوباره امتحان کن یا رمز را بازیابی کن.");
            if (!Passwords.Verify(req.Password ?? "", user?.PwHash))
            {
                if (user is not null)
                {
                    var failed = user.Failed + 1;
                    c.Execute("UPDATE users SET failed = @f, locked_until = @lock WHERE id = @id", new
                    {
                        id = user.Id,
                        f = failed >= 5 ? 0 : failed,
                        @lock = failed >= 5 ? Clock.Stamp(Clock.Now.AddMinutes(15)) : null,
                    });
                }
                return Err(401, "ایمیل یا رمز درست نیست.");
            }
            c.Execute("UPDATE users SET failed = 0, locked_until = NULL, last_seen = @now WHERE id = @id", new { id = user!.Id, now = Clock.NowStamp });
            return Results.Ok(new { token = NewSession(c, user.Id), user = Public(user, admins) });
        });

        auth.MapPost("/logout", (HttpContext ctx, Db db) =>
        {
            var header = ctx.Request.Headers.Authorization.ToString();
            if (header.StartsWith("Bearer ", StringComparison.Ordinal))
            {
                using var c = db.Open();
                c.Execute("DELETE FROM sessions WHERE hash = @h", new { h = Tokens.Hash(header[7..].Trim()) });
            }
            return Results.NoContent();
        });

        auth.MapPost("/forgot", async (EmailReq req, Db db, Mailer mail, Telegram tg, IConfiguration config) =>
        {
            var email = CleanEmail(req.Email);
            if (email is null) return Err(400, "ایمیل درست به نظر نمی‌رسد. دوباره بررسی‌اش کن.");
            using var c = db.Open();
            var user = c.QueryFirstOrDefault<UserRow>("SELECT * FROM users WHERE email = @email", new { email });
            if (user is not null)
            {
                var link = ResetLink(c, user.Id, config);
                if (mail.Configured)
                    await mail.Send(email, "تغییر رمز جادو",
                        $"برای گذاشتن رمز تازه، این پیوند را باز کن (تا یک ساعت کار می‌کند):\n{link}\n\nاگر خودت درخواست نکرده‌ای، این ایمیل را نادیده بگیر.");
                if (user.TgId is { } chat && tg.Configured)
                    await tg.Call("sendMessage", new
                    {
                        chat_id = chat,
                        text = "کسی برای حساب جادوی تو «رمز را فراموش کرده‌ام» را زد. اگر خودت بودی، این پیوند تا یک ساعت کار می‌کند. اگر نه، کاری نکن.",
                        reply_markup = new { inline_keyboard = new[] { new[] { new { text = "گذاشتن رمز تازه", url = link } } } },
                    });
            }
            return Results.Ok(new { ok = true, mail = mail.Configured });
        });

        auth.MapPost("/reset", (TokenReq req, HttpContext ctx, Db db, Admins admins) =>
        {
            if (NeedsHttps(ctx) is { } https) return https;
            if (PasswordProblem(req.Password) is { } problem) return Err(400, problem);
            using var c = db.Open();
            var userId = UseEmailToken(c, req.Token, "reset");
            if (userId is null) return Err(400, "این پیوند دیگر کار نمی‌کند. از «رمز را فراموش کرده‌ام» یک پیوند تازه بگیر.");
            c.Execute("DELETE FROM sessions WHERE user_id = @userId", new { userId });
            c.Execute("UPDATE users SET pw_hash = @pw, failed = 0, locked_until = NULL WHERE id = @userId", new { userId, pw = Passwords.Hash(req.Password!) });
            return Results.Ok(new { token = NewSession(c, userId.Value), user = Public(Load(c, userId.Value), admins) });
        });

        auth.MapPost("/verify", (TokenReq req, Db db) =>
        {
            using var c = db.Open();
            var userId = UseEmailToken(c, req.Token, "verify");
            if (userId is null) return Err(400, "این پیوند تأیید دیگر کار نمی‌کند. از صفحه‌ی حساب یک پیوند تازه بگیر.");
            c.Execute("UPDATE users SET email_verified = 1 WHERE id = @userId", new { userId });
            return Results.Ok(new { ok = true });
        });

        // Telegram sign-in: the site gets a one-time code, the reader confirms it in the bot, the site polls for the session.
        auth.MapPost("/telegram/start", async (TgStartReq? req, HttpContext ctx, Db db, Telegram tg) =>
        {
            if (!tg.Configured) return Err(503, "ورود با تلگرام هنوز راه نیفتاده است.");
            var bot = await tg.Username();
            if (bot is null) return Err(503, "ربات جادو الان جواب نمی‌دهد. کمی بعد دوباره امتحان کن.");
            var link = req?.Link == true ? FromRequest(ctx) : null;
            if (req?.Link == true && link is null) return Err(401, "اول وارد حساب شو.");
            var code = Tokens.New(16);
            var secret = Tokens.New(24);
            using var c = db.Open();
            c.Execute("DELETE FROM login_codes WHERE expires < @now", new { now = Clock.NowStamp });
            c.Execute("INSERT INTO login_codes(code, secret_hash, link_user, expires) VALUES(@code, @h, @link, @exp)",
                new { code, h = Tokens.Hash(secret), link = link?.Id, exp = Clock.Stamp(Clock.Now.AddMinutes(5)) });
            return Results.Ok(new { code, secret, bot, expiresIn = 300 });
        });

        app.MapPost("/api/auth/telegram/poll", (TgPollReq req, Db db, Admins admins) =>
        {
            using var c = db.Open();
            var r = c.QueryFirstOrDefault<CodeRow>("SELECT * FROM login_codes WHERE code = @code", new { code = req.Code ?? "" });
            if (r is null || !CryptographicOperations.FixedTimeEquals(Encoding.ASCII.GetBytes(r.SecretHash), Encoding.ASCII.GetBytes(Tokens.Hash(req.Secret ?? ""))))
                return Results.Ok(new { status = "expired" });
            if (r.Status == "pending" && string.CompareOrdinal(r.Expires, Clock.NowStamp) < 0) return Results.Ok(new { status = "expired" });
            if (r.Status == "confirmed" && r.UserId is { } id)
            {
                c.Execute("UPDATE login_codes SET status = 'used' WHERE code = @code", new { code = req.Code });
                return Results.Ok(new { status = "done", token = NewSession(c, id), user = Public(Load(c, id), admins) });
            }
            return Results.Ok(new { status = r.Status == "used" ? "expired" : r.Status });
        }).RequireRateLimiting("poll");
    }

    /// <summary>Called by the bot when the reader presses «تأیید ورود». Returns what to tell them.</summary>
    public static string ConfirmTelegram(Db db, string code, long tgId, string firstName, bool approve)
    {
        using var c = db.Open();
        var r = c.QueryFirstOrDefault<CodeRow>("SELECT * FROM login_codes WHERE code = @code", new { code });
        if (r is null || r.Status != "pending" || string.CompareOrdinal(r.Expires, Clock.NowStamp) < 0)
            return "این درخواست ورود تمام شده است. اگر هنوز می‌خواهی وارد شوی، در سایت دوباره «ورود با تلگرام» را بزن.";
        if (!approve)
        {
            c.Execute("UPDATE login_codes SET status = 'denied' WHERE code = @code", new { code });
            return "باشد، ورود انجام نشد. اگر خودت دکمه‌ی ورود را نزده بودی، کار درستی کردی.";
        }
        var owner = c.QueryFirstOrDefault<UserRow>("SELECT * FROM users WHERE tg_id = @tgId", new { tgId });
        if (r.LinkUser is { } linkUser)
        {
            if (owner is not null && owner.Id != linkUser)
            {
                if (owner.Email is not null)
                {
                    c.Execute("UPDATE login_codes SET status = 'taken' WHERE code = @code", new { code });
                    return "این تلگرام به حساب دیگری در جادو وصل است. با همان حساب وارد شو.";
                }
                Merge(c, owner.Id, linkUser);
            }
            c.Execute("UPDATE users SET tg_id = @tgId WHERE id = @linkUser", new { tgId, linkUser });
            c.Execute("UPDATE login_codes SET status = 'linked', user_id = @linkUser WHERE code = @code", new { code, linkUser });
            return "تلگرام به حساب جادوی تو وصل شد. حالا می‌توانی به سایت برگردی.";
        }
        var id = owner?.Id ?? c.ExecuteScalar<long>(
            "INSERT INTO users(name, tg_id, created, last_seen) VALUES(@name, @tgId, @now, @now) RETURNING id",
            new { name = CleanName(firstName, "جادوگر"), tgId, now = Clock.NowStamp });
        c.Execute("UPDATE login_codes SET status = 'confirmed', user_id = @id WHERE code = @code", new { code, id });
        return "ورود تأیید شد. به سایت جادو برگرد؛ چند ثانیه بعد وارد می‌شوی.";
    }

    public static string ResetLink(System.Data.IDbConnection c, long userId, IConfiguration config)
        => $"{PublicUrl(config)}/#reset/{NewEmailToken(c, userId, "reset", TimeSpan.FromHours(1))}";

    public static string PublicUrl(IConfiguration config) => (config["Site:PublicUrl"] ?? "https://jadoo.tryasp.net").TrimEnd('/');

    static string NewEmailToken(System.Data.IDbConnection c, long userId, string kind, TimeSpan life)
    {
        var token = Tokens.New();
        c.Execute("DELETE FROM email_tokens WHERE expires < @now OR (user_id = @userId AND kind = @kind)", new { now = Clock.NowStamp, userId, kind });
        c.Execute("INSERT INTO email_tokens(hash, user_id, kind, expires) VALUES(@h, @userId, @kind, @exp)",
            new { h = Tokens.Hash(token), userId, kind, exp = Clock.Stamp(Clock.Now.Add(life)) });
        return token;
    }

    static long? UseEmailToken(System.Data.IDbConnection c, string? token, string kind)
    {
        if (string.IsNullOrEmpty(token) || token.Length > 100) return null;
        var h = Tokens.Hash(token);
        var userId = c.QueryFirstOrDefault<long?>("SELECT user_id FROM email_tokens WHERE hash = @h AND kind = @kind AND expires > @now",
            new { h, kind, now = Clock.NowStamp });
        if (userId is not null) c.Execute("DELETE FROM email_tokens WHERE hash = @h", new { h });
        return userId;
    }

    public static async Task SendVerify(System.Data.IDbConnection c, UserRow u, Mailer mail)
    {
        if (!mail.Configured || u.Email is null || u.EmailVerified == 1) return;
        var config = mail.Config;
        var link = $"{PublicUrl(config)}/#verify/{NewEmailToken(c, u.Id, "verify", TimeSpan.FromDays(3))}";
        await mail.Send(u.Email, "تأیید ایمیل در جادو",
            $"سلام {u.Name}،\nبرای تأیید ایمیلت در جادو این پیوند را باز کن (تا سه روز کار می‌کند):\n{link}\n\nاگر در جادو حساب نساخته‌ای، این ایمیل را نادیده بگیر.");
    }
}
