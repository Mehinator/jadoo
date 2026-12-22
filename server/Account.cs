using System.Text.Json;
using System.Text.RegularExpressions;
using Dapper;

namespace Jadoo;

/// <summary>What a signed-in reader can do: profile, saved fortunes, favorites and progress shared across devices, deleting the account.</summary>
public static partial class Account
{
    const int MaxSaved = 200;

    public record ProfileReq(string? Name, string? Birth);
    public record AddEmailReq(string? Email, string? Password);
    public record PasswordReq(string? Current, string? Password);
    public record StateReq(string[]? Favorites, string[]? Seen);
    public record SaveReq(string? Tool, string? Title, string? Text);

    [GeneratedRegex("^[a-z0-9]{1,24}$")] private static partial Regex ToolId();
    [GeneratedRegex(@"^1[2-4]\d\d-(1[0-2]|[1-9])-(3[01]|[12]\d|[1-9])$")] private static partial Regex JalaliDate();

    static string[] CleanIds(string[]? ids) => (ids ?? []).Where(id => id is not null && ToolId().IsMatch(id)).Distinct().Take(100).ToArray();

    public static void Map(WebApplication app)
    {
        var me = app.MapGroup("/api/me").RequireRateLimiting("api").AddEndpointFilter(async (ctx, next) =>
            Auth.FromRequest(ctx.HttpContext) is null ? Auth.Fail(401, "اول وارد حساب شو.") : await next(ctx));
        static UserRow U(HttpContext ctx) => Auth.FromRequest(ctx)!;

        me.MapGet("", (HttpContext ctx, Db db, Admins admins) =>
        {
            var u = U(ctx);
            using var c = db.Open();
            var state = c.QueryFirstOrDefault<StateRow>("SELECT favorites, seen FROM user_state WHERE user_id = @Id", u);
            return Results.Ok(new
            {
                user = Auth.Public(u, admins),
                state = new
                {
                    favorites = JsonSerializer.Deserialize<string[]>(state?.Favorites ?? "[]"),
                    seen = JsonSerializer.Deserialize<string[]>(state?.Seen ?? "[]"),
                    known = state is not null,
                },
            });
        });

        me.MapPatch("", (ProfileReq req, HttpContext ctx, Db db, Admins admins) =>
        {
            var u = U(ctx);
            if (req.Name is not null)
            {
                var name = Regex.Replace(req.Name.Trim(), @"\s+", " ");
                if (name.Length is < 1 or > 40) return Auth.Fail(400, "نام باید بین ۱ تا ۴۰ حرف باشد.");
                u.Name = name;
            }
            if (req.Birth is not null)
            {
                if (req.Birth.Length > 0 && !JalaliDate().IsMatch(req.Birth)) return Auth.Fail(400, "تاریخ تولد درست نیست.");
                u.Birth = req.Birth.Length > 0 ? req.Birth : null;
            }
            using var c = db.Open();
            c.Execute("UPDATE users SET name = @Name, birth = @Birth WHERE id = @Id", u);
            return Results.Ok(new { user = Auth.Public(u, admins) });
        });

        me.MapPost("/email", async (AddEmailReq req, HttpContext ctx, Db db, Mailer mail, Admins admins) =>
        {
            var u = U(ctx);
            if (u.Email is not null) return Auth.Fail(409, "این حساب ایمیل دارد.");
            var email = (req.Email ?? "").Trim().ToLowerInvariant();
            if (email.Length is < 6 or > 254 || !email.Contains('@') || !email[(email.IndexOf('@') + 1)..].Contains('.'))
                return Auth.Fail(400, "ایمیل درست به نظر نمی‌رسد. دوباره بررسی‌اش کن.");
            if ((req.Password ?? "").Length is < 8 or > 128) return Auth.Fail(400, "رمز باید بین ۸ تا ۱۲۸ حرف باشد.");
            using var c = db.Open();
            if (c.ExecuteScalar<long>("SELECT count(*) FROM users WHERE email = @email", new { email }) > 0)
                return Auth.Fail(409, "این ایمیل به حساب دیگری وصل است.");
            c.Execute("UPDATE users SET email = @email, email_verified = 0, pw_hash = @pw WHERE id = @id",
                new { email, pw = Passwords.Hash(req.Password!), id = u.Id });
            u.Email = email; u.PwHash = "set";
            await Auth.SendVerify(c, u, mail);
            return Results.Ok(new { user = Auth.Public(u, admins) });
        });

        me.MapPost("/password", (PasswordReq req, HttpContext ctx, Db db) =>
        {
            var u = U(ctx);
            if (u.PwHash is not null && !Passwords.Verify(req.Current ?? "", u.PwHash)) return Auth.Fail(400, "رمز فعلی درست نیست.");
            if ((req.Password ?? "").Length is < 8 or > 128) return Auth.Fail(400, "رمز تازه باید بین ۸ تا ۱۲۸ حرف باشد.");
            using var c = db.Open();
            c.Execute("UPDATE users SET pw_hash = @pw WHERE id = @id", new { pw = Passwords.Hash(req.Password!), id = u.Id });
            return Results.Ok(new { ok = true });
        });

        me.MapPost("/verify-email", async (HttpContext ctx, Db db, Mailer mail) =>
        {
            var u = U(ctx);
            if (!mail.Configured) return Auth.Fail(503, "فرستادن ایمیل هنوز راه نیفتاده است.");
            using var c = db.Open();
            await Auth.SendVerify(c, u, mail);
            return Results.Ok(new { ok = true });
        });

        me.MapPut("/state", (StateReq req, HttpContext ctx, Db db) =>
        {
            var u = U(ctx);
            using var c = db.Open();
            c.Execute("""
                INSERT INTO user_state(user_id, favorites, seen, updated) VALUES(@id, @f, @s, @now)
                ON CONFLICT(user_id) DO UPDATE SET favorites = @f, seen = @s, updated = @now
                """, new { id = u.Id, f = JsonSerializer.Serialize(CleanIds(req.Favorites)), s = JsonSerializer.Serialize(CleanIds(req.Seen)), now = Clock.NowStamp });
            return Results.NoContent();
        });

        me.MapGet("/saved", (HttpContext ctx, Db db) =>
        {
            using var c = db.Open();
            return Results.Ok(c.Query("SELECT id, tool, title, text, created FROM saved WHERE user_id = @Id ORDER BY id DESC LIMIT 200", U(ctx)));
        });

        me.MapPost("/saved", (SaveReq req, HttpContext ctx, Db db) =>
        {
            var u = U(ctx);
            var text = (req.Text ?? "").Trim();
            var title = (req.Title ?? "").Trim();
            if (req.Tool is null || !ToolId().IsMatch(req.Tool) || text.Length == 0 || title.Length is 0 or > 80)
                return Auth.Fail(400, "این فال ذخیره نشد. دوباره امتحان کن.");
            if (text.Length > 4000) text = text[..4000];
            using var c = db.Open();
            if (c.ExecuteScalar<long>("SELECT count(*) FROM saved WHERE user_id = @Id", u) >= MaxSaved)
                return Auth.Fail(409, "«فال‌های من» پر است (۲۰۰ فال). چند فال قدیمی را پاک کن و دوباره ذخیره کن.");
            var now = Clock.NowStamp;
            var id = c.ExecuteScalar<long>("INSERT INTO saved(user_id, tool, title, text, created) VALUES(@uid, @tool, @title, @text, @now) RETURNING id",
                new { uid = u.Id, tool = req.Tool, title, text, now });
            return Results.Ok(new { id, tool = req.Tool, title, text, created = now });
        });

        me.MapDelete("/saved/{id:long}", (long id, HttpContext ctx, Db db) =>
        {
            using var c = db.Open();
            c.Execute("DELETE FROM saved WHERE id = @id AND user_id = @uid", new { id, uid = U(ctx).Id });
            return Results.NoContent();
        });

        me.MapPost("/logout-all", (HttpContext ctx, Db db) =>
        {
            using var c = db.Open();
            c.Execute("DELETE FROM sessions WHERE user_id = @Id", U(ctx));
            return Results.NoContent();
        });

        me.MapDelete("", (HttpContext ctx, Db db) =>
        {
            using var c = db.Open();
            c.Execute("DELETE FROM users WHERE id = @Id", U(ctx)); // sessions, saved fortunes and state go with it
            return Results.NoContent();
        });
    }
}
