using Dapper;

namespace Jadoo;

/// <summary>The admin panel's data. Only accounts named in JADOO_ADMINS get past the filter.</summary>
public static class Admin
{
    public record ResetReq(string? Email);

    sealed class LatestUser
    {
        public long Id { get; set; }
        public string Name { get; set; } = "";
        public string? Email { get; set; }
        public long? TgId { get; set; }
        public string Created { get; set; } = "";
        public string LastSeen { get; set; } = "";
    }

    /// <summary>Enough of an email to recognise it, not enough to copy it off a screen.</summary>
    static string? Mask(string? email)
    {
        if (email is null) return null;
        var at = email.IndexOf('@');
        return at <= 2 ? "***" + email[at..] : email[..2] + "***" + email[at..];
    }

    public static void Map(WebApplication app)
    {
        var admin = app.MapGroup("/api/admin").RequireRateLimiting("api").AddEndpointFilter(async (ctx, next) =>
        {
            var u = Auth.FromRequest(ctx.HttpContext);
            if (u is null) return Auth.Fail(401, "اول وارد حساب شو.");
            if (!ctx.HttpContext.RequestServices.GetRequiredService<Admins>().Is(u)) return Auth.Fail(403, "این بخش فقط برای مدیر جادو است.");
            return await next(ctx);
        });

        admin.MapGet("/stats", (int? days, Db db, Telegram tg, Mailer mail) =>
        {
            var n = Math.Clamp(days ?? 30, 7, 90);
            using var c = db.Open();
            var from = Clock.DaysAgo(n - 1);
            var weekAgo = Clock.Stamp(Clock.Now.AddDays(-7));
            return Results.Ok(new
            {
                traffic = Stats.Report(c, n),
                users = new
                {
                    total = c.ExecuteScalar<long>("SELECT count(*) FROM users"),
                    telegram = c.ExecuteScalar<long>("SELECT count(*) FROM users WHERE tg_id IS NOT NULL"),
                    email = c.ExecuteScalar<long>("SELECT count(*) FROM users WHERE email IS NOT NULL"),
                    active7 = c.ExecuteScalar<long>("SELECT count(*) FROM users WHERE last_seen >= @weekAgo", new { weekAgo }),
                    saved = c.ExecuteScalar<long>("SELECT count(*) FROM saved"),
                    newByDay = c.Query<(string key, long n)>("SELECT substr(created, 1, 10), count(*) FROM users WHERE created >= @from GROUP BY 1", new { from })
                        .Select(r => new { day = r.key, r.n }),
                    latest = c.Query<LatestUser>("SELECT id, name, email, tg_id, created, last_seen FROM users ORDER BY id DESC LIMIT 20")
                        .Select(u => new { u.Id, u.Name, email = Mask(u.Email), telegram = u.TgId is not null, u.Created, u.LastSeen }),
                },
                bot = new
                {
                    on = tg.Configured,
                    users = c.ExecuteScalar<long>("SELECT count(*) FROM bot_users"),
                    active7 = c.ExecuteScalar<long>("SELECT count(*) FROM bot_users WHERE last_seen >= @weekAgo", new { weekAgo }),
                    byDay = c.Query<(string key, long n)>("SELECT day, sum(n) FROM bot_events WHERE day >= @from GROUP BY day", new { from })
                        .Select(r => new { day = r.key, r.n }),
                    commands = c.Query<(string key, long n)>("SELECT cmd, sum(n) FROM bot_events WHERE day >= @from GROUP BY cmd ORDER BY 2 DESC", new { from })
                        .Select(r => new { r.key, r.n }),
                },
                mail = mail.Configured,
            });
        });

        admin.MapGet("/backup", (Db db) =>
        {
            var copy = db.Snapshot();
            var stream = new FileStream(copy, FileMode.Open, FileAccess.Read, FileShare.Read, 4096, FileOptions.DeleteOnClose);
            return Results.File(stream, "application/vnd.sqlite3", $"jadoo-{Clock.Today}.db");
        });

        admin.MapPost("/reset-link", (ResetReq req, Db db, IConfiguration config) =>
        {
            var email = (req.Email ?? "").Trim().ToLowerInvariant();
            using var c = db.Open();
            var id = c.QueryFirstOrDefault<long?>("SELECT id FROM users WHERE email = @email", new { email });
            return id is null
                ? Auth.Fail(404, "حسابی با این ایمیل پیدا نشد.")
                : Results.Ok(new { url = Auth.ResetLink(c, id.Value, config) });
        });
    }
}
