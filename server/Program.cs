// Jadoo's small server: serves the site, counts anonymous visits, signs readers in, keeps their saved fortunes,
// runs the Telegram bot and the admin panel. Runs on MonsterASP (IIS) at jadoo.tryasp.net.
using System.Threading.RateLimiting;
using Jadoo;
using Microsoft.AspNetCore.StaticFiles;
using Microsoft.Extensions.FileProviders;

var builder = WebApplication.CreateBuilder(args);
// CI writes secrets.json from the repository secrets (bot token, admins, SMTP). It sits beside the DLLs, never under the web root.
builder.Configuration.AddJsonFile("secrets.json", optional: true, reloadOnChange: false);
var config = builder.Configuration;

builder.Services.AddSingleton<Db>();
builder.Services.AddSingleton<Admins>();
builder.Services.AddSingleton<Mailer>();
builder.Services.AddSingleton<Fortunes>();
builder.Services.AddSingleton<Bot>();
builder.Services.AddHostedService<BotPoller>();
builder.Services.AddSingleton(sp => new Telegram(config, new HttpClient { Timeout = TimeSpan.FromSeconds(10) }, sp.GetRequiredService<ILogger<Telegram>>(), sp.GetRequiredService<IHostEnvironment>()));
builder.Services.ConfigureHttpJsonOptions(o => o.SerializerOptions.Encoder = System.Text.Encodings.Web.JavaScriptEncoder.UnsafeRelaxedJsonEscaping);

var origins = config.GetSection("Cors:Origins").Get<string[]>() ?? [];
builder.Services.AddCors(o => o.AddDefaultPolicy(p => p.WithOrigins(origins)
    .WithHeaders("Authorization", "Content-Type").WithMethods("GET", "POST", "PUT", "PATCH", "DELETE")
    .SetPreflightMaxAge(TimeSpan.FromHours(1))));

builder.Services.AddRateLimiter(o =>
{
    o.RejectionStatusCode = 429;
    o.OnRejected = (ctx, _) => new ValueTask(ctx.HttpContext.Response.WriteAsJsonAsync(new { error = "درخواست‌ها زیاد شد. یک دقیقه صبر کن و دوباره امتحان کن." }));
    void PerIp(string name, int perMinute) => o.AddPolicy(name, ctx => RateLimitPartition.GetFixedWindowLimiter(
        ctx.Connection.RemoteIpAddress?.ToString() ?? "?", _ => new FixedWindowRateLimiterOptions { PermitLimit = perMinute, Window = TimeSpan.FromMinutes(1) }));
    // Requests per minute from one IP. Tests on this computer raise them in appsettings.Development.json.
    PerIp("auth", config.GetValue("RateLimits:Auth", 12));
    PerIp("poll", config.GetValue("RateLimits:Poll", 45));
    PerIp("hit", config.GetValue("RateLimits:Hit", 120));
    PerIp("api", config.GetValue("RateLimits:Api", 240));
});
if (config.GetValue<bool>("Site:ForceHttps")) builder.Services.AddHttpsRedirection(o => o.HttpsPort = 443);

var app = builder.Build();
_ = app.Services.GetRequiredService<Db>(); // create or upgrade the database at start-up, not on the first visitor

if (config.GetValue<bool>("Site:ForceHttps")) app.UseHttpsRedirection();
app.Use(async (ctx, next) =>
{
    var h = ctx.Response.Headers;
    h.XContentTypeOptions = "nosniff";
    h["Referrer-Policy"] = "strict-origin-when-cross-origin";
    var path = ctx.Request.Path.Value ?? "";
    if (path.StartsWith("/api/", StringComparison.Ordinal)) h.CacheControl = "no-store";
    // While developing, the web root is the repository itself: never serve the server folder or dot-files from it.
    else if (app.Environment.IsDevelopment() && (path.StartsWith("/server", StringComparison.OrdinalIgnoreCase) || path.Contains("/.")))
    {
        ctx.Response.StatusCode = 404;
        return;
    }
    await next();
});
app.UseCors();
app.UseRateLimiter();

var webRoot = Path.GetFullPath(config["Site:Root"] ?? "wwwroot", app.Environment.ContentRootPath);
if (Directory.Exists(webRoot))
{
    var files = new PhysicalFileProvider(webRoot);
    var types = new FileExtensionContentTypeProvider();
    types.Mappings[".webmanifest"] = "application/manifest+json";
    app.UseDefaultFiles(new DefaultFilesOptions { FileProvider = files });
    app.UseStaticFiles(new StaticFileOptions
    {
        FileProvider = files,
        ContentTypeProvider = types,
        OnPrepareResponse = f =>
        {
            var name = f.File.Name;
            f.Context.Response.Headers.CacheControl = name.EndsWith(".webp") || name.EndsWith(".woff2") ? "public, max-age=604800" : "no-cache";
        },
    });
}

app.MapGet("/api/health", (HttpContext ctx, Telegram tg, Fortunes f, Mailer mail, Db db) => Results.Ok(new
{
    ok = true,
    version = typeof(Db).Assembly.GetName().Version?.ToString(),
    https = ctx.Request.IsHttps,
    bot = tg.Configured,
    botMode = tg.Mode,
    lastPoll = tg.LastPoll,
    botData = f.Loaded,
    mail = mail.Configured,
    data = Path.GetFileName(Path.GetDirectoryName(db.Path)),
}));
app.MapGet("/api/info", async (HttpContext ctx, Telegram tg, Mailer mail) =>
        Results.Ok(new { bot = tg.Live ? await tg.Username() : null, mail = mail.Configured, passwords = Auth.PasswordsAllowed(ctx) }))
    .RequireRateLimiting("api");

Stats.Map(app);
Auth.Map(app);
Account.Map(app);
Admin.Map(app);
Bot.Map(app);

app.Run();
