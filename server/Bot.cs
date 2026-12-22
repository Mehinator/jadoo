using System.Net;
using System.Text.Json;
using System.Text.Json.Nodes;
using Dapper;

namespace Jadoo;

/// <summary>The Telegram bot: fortunes inside Telegram, and confirming sign-ins to the site.</summary>
public sealed class Bot(Db db, Telegram tg, Fortunes f, IConfiguration config, ILogger<Bot> log)
{
    const string Hafez = "فال حافظ", Tarot = "کارت تاروت", Daily = "فال روزانه‌ی ماه تولد", Cookie = "کلوچه‌ی بخت", YesNo = "آره یا نه", Site = "رفتن به سایت جادو";
    const string ForFun = "<i>فقط برای سرگرمی</i>";

    static readonly object Menu = new
    {
        keyboard = new[] { new[] { new { text = Hafez }, new { text = Tarot } }, new[] { new { text = Daily } }, new[] { new { text = Cookie }, new { text = YesNo } }, new[] { new { text = Site } } },
        resize_keyboard = true,
        is_persistent = true,
    };

    public static readonly object[] Commands =
    [
        new { command = "hafez", description = "فال حافظ" },
        new { command = "tarot", description = "کارت تاروت" },
        new { command = "daily", description = "فال روزانه‌ی ماه تولد" },
        new { command = "cookie", description = "کلوچه‌ی بخت" },
        new { command = "yesno", description = "آره یا نه" },
        new { command = "site", description = "رفتن به سایت جادو" },
        new { command = "id", description = "شناسه‌ی عددی من" },
    ];

    string Link(string tool = "") => $"{Auth.PublicUrl(config)}/?src=bot{(tool.Length > 0 ? "#" + tool : "")}";
    // Telegram HTML needs only these four escaped; WebUtility.HtmlEncode would also turn « » into numeric entities.
    static string E(string s) => s.Replace("&", "&amp;").Replace("<", "&lt;").Replace(">", "&gt;").Replace("\"", "&quot;");
    static object Buttons(params (string text, string? data, string? url)[] row) => new
    {
        inline_keyboard = new[] { row.Select(b => b.url is not null ? (object)new { b.text, b.url } : new { b.text, callback_data = b.data }).ToArray() },
    };

    sealed class BotUser
    {
        public long TgId { get; set; }
        public long? Month { get; set; }
        public string Recent { get; set; } = "{}";
    }

    public async Task Handle(JsonNode update)
    {
        try
        {
            if (update["callback_query"] is { } q) await OnButton(q);
            else if (update["message"] is { } m && m["chat"]?["type"]?.GetValue<string>() == "private" && m["text"] is not null) await OnText(m);
        }
        catch (Exception e) { log.LogError(e, "Bot update failed"); }
    }

    (BotUser user, Dictionary<string, List<int>> recent) Remember(long tgId, string cmd)
    {
        using var c = db.Open();
        var now = Clock.NowStamp;
        c.Execute("INSERT INTO bot_users(tg_id, created, last_seen) VALUES(@tgId, @now, @now) ON CONFLICT(tg_id) DO UPDATE SET last_seen = @now", new { tgId, now });
        c.Execute("INSERT INTO bot_events(day, cmd, n) VALUES(@day, @cmd, 1) ON CONFLICT(day, cmd) DO UPDATE SET n = n + 1", new { day = Clock.Today, cmd });
        var user = c.QuerySingle<BotUser>("SELECT tg_id, month, recent FROM bot_users WHERE tg_id = @tgId", new { tgId });
        Dictionary<string, List<int>> recent;
        try { recent = JsonSerializer.Deserialize<Dictionary<string, List<int>>>(user.Recent) ?? []; } catch { recent = []; }
        return (user, recent);
    }

    void Save(long tgId, Dictionary<string, List<int>> recent, int? month = null)
    {
        using var c = db.Open();
        c.Execute("UPDATE bot_users SET recent = @r, month = coalesce(@month, month) WHERE tg_id = @tgId",
            new { tgId, r = JsonSerializer.Serialize(recent), month });
    }

    // Menu buttons send their whole label; commands may carry a payload ("/start login_…") or the bot name ("/hafez@jadoo_bot").
    static string CommandOf(string text) => (text.StartsWith('/') ? text.Split(' ', '@')[0] : text) switch
    {
        "/start" => "start",
        "/hafez" or Hafez => "hafez",
        "/tarot" or Tarot => "tarot",
        "/daily" or Daily => "daily",
        "/cookie" or Cookie => "cookie",
        "/yesno" or YesNo => "yesno",
        "/site" or Site => "site",
        "/id" => "id",
        "/help" => "help",
        _ => "other",
    };

    async Task OnText(JsonNode m)
    {
        var chat = m["chat"]!["id"]!.GetValue<long>();
        var from = m["from"]!["id"]!.GetValue<long>();
        var text = m["text"]!.GetValue<string>().Trim();
        var cmd = CommandOf(text);
        var payload = cmd == "start" && text.Contains(' ') ? text[(text.IndexOf(' ') + 1)..].Trim() : "";
        var (user, recent) = Remember(from, payload.StartsWith("login_", StringComparison.Ordinal) ? "login" : cmd);
        switch (cmd)
        {
            case "start" when payload.StartsWith("login_", StringComparison.Ordinal):
                var code = payload[6..];
                await Send(chat, "در سایت جادو کسی «ورود با تلگرام» یا «وصل کردن تلگرام» را زد.\n" +
                                 "اگر خودت همین الان این کار را کردی، «تأیید» را بزن. اگر نه، «من نبودم» را بزن تا کسی نتواند با تلگرام تو وارد شود.",
                    Buttons(("تأیید", $"login:{code}", null), ("من نبودم", $"deny:{code}", null)));
                break;
            case "start" or "help":
                var name = m["from"]?["first_name"]?.GetValue<string>() ?? "";
                await Send(chat, $"سلام{(name.Length > 0 ? " " + E(name) : "")}! به ربات جادو خوش آمدی.\n\n" +
                                 $"از دکمه‌های پایین یک فال انتخاب کن: {Hafez}، {Tarot}، {Daily}، {Cookie} یا {YesNo}.\n" +
                                 $"بیش از ۵۰ فال و بازی دیگر در سایت جادو منتظرت است.\n\n{ForFun}", Menu);
                break;
            case "hafez": await SendHafez(chat, from, recent); break;
            case "tarot": await SendTarot(chat, from, recent); break;
            case "cookie": await SendCookie(chat, from, recent); break;
            case "daily":
                if (user.Month is { } month) await SendDaily(chat, (int)month);
                else await AskMonth(chat);
                break;
            case "yesno": await AskYesNo(chat); break;
            case "site":
                await Send(chat, "در سایت جادو بیش از ۵۰ فال و بازی هست: حافظ، تاروت، قهوه، عشق، تعبیر خواب و ترفندهای ذهن‌خوانی.",
                    Buttons(("باز کردن سایت جادو", null, Link())));
                break;
            case "id":
                await Send(chat, $"شناسه‌ی عددی تو در تلگرام: <code>{from}</code>");
                break;
            default:
                await Send(chat, "از دکمه‌های پایین صفحه یک فال انتخاب کن.", Menu);
                break;
        }
    }

    async Task OnButton(JsonNode q)
    {
        var id = q["id"]!.GetValue<string>();
        var from = q["from"]!["id"]!.GetValue<long>();
        var data = q["data"]?.GetValue<string>() ?? "";
        var chat = q["message"]?["chat"]?["id"]?.GetValue<long>() ?? from;
        var messageId = q["message"]?["message_id"]?.GetValue<long>();
        var kind = data.Split(':')[0];
        var (_, recent) = Remember(from, kind switch { "login" or "deny" => "login", "m" => "daily", "yn" => "yesno", "again" => data[6..], _ => "other" });
        await tg.Call("answerCallbackQuery", new { callback_query_id = id });
        switch (kind)
        {
            case "login" or "deny":
                var answer = Auth.ConfirmTelegram(db, data[(data.IndexOf(':') + 1)..], from, q["from"]?["first_name"]?.GetValue<string>() ?? "", kind == "login");
                if (messageId is { } mid) await tg.Call("editMessageText", new { chat_id = chat, message_id = mid, text = answer });
                else await Send(chat, E(answer));
                break;
            case "m" when data == "m:?":
                await AskMonth(chat);
                break;
            case "m" when int.TryParse(data[2..], out var month) && month is >= 1 and <= 12:
                Save(from, recent, month);
                await SendDaily(chat, month);
                break;
            case "yn":
                await SendYesNo(chat, from, recent);
                break;
            case "again":
                switch (data[6..])
                {
                    case "hafez": await SendHafez(chat, from, recent); break;
                    case "tarot": await SendTarot(chat, from, recent); break;
                    case "cookie": await SendCookie(chat, from, recent); break;
                }
                break;
        }
    }

    Task<JsonNode?> Send(long chat, string html, object? markup = null) =>
        tg.Call("sendMessage", new { chat_id = chat, text = html, parse_mode = "HTML", reply_markup = markup, link_preview_options = new { is_disabled = true } });

    async Task SendHafez(long chat, long from, Dictionary<string, List<int>> recent)
    {
        var g = f.D.Divan[Fortunes.PickIndex(f.D.Divan.Length, "divan", recent)];
        var n = g[0].GetInt32();
        var text = g[1].GetString() ?? "";
        var lines = text.Split('\n', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries);
        var beyts = lines.Chunk(2).Select(b => string.Join("\n", b.Select(E)));
        var reading = f.HafezReading(text, recent);
        Save(from, recent);
        await Send(chat, $"<b>فال حافظ · غزل شماره‌ی {Fortunes.Fa(n)}</b>\n\n{string.Join("\n\n", beyts)}\n\n<b>برداشت کوتاه:</b> {E(reading)}\n\n{ForFun} · متن غزل از گنجور",
            Buttons(("یک فال دیگر", "again:hafez", null), ("فال حافظ در سایت", null, Link("hafez"))));
    }

    async Task SendTarot(long chat, long from, Dictionary<string, List<int>> recent)
    {
        var card = f.D.Tarot[Fortunes.PickIndex(f.D.Tarot.Length, "tarot", recent)];
        var rev = Fortunes.Rand(4) == 0;
        Save(from, recent);
        await Send(chat, $"<b>کارت تاروت تو: {E(card.Fa)}</b>{(rev ? " (وارونه)" : "")}\n{E(card.En)} · {E(card.Key)}\n\n{E(rev ? card.Rev : card.Up)}\n\n{ForFun}",
            Buttons(("یک کارت دیگر", "again:tarot", null), ("فال سه‌کارتی در سایت", null, Link("tarot"))));
    }

    async Task SendCookie(long chat, long from, Dictionary<string, List<int>> recent)
    {
        var msg = f.D.Cookies[Fortunes.PickIndex(f.D.Cookies.Length, "cookie", recent)];
        var nums = Enumerable.Range(0, 8).Select(_ => 1 + Fortunes.Rand(49)).Distinct().Take(5).Order().Select(x => Fortunes.Fa(x));
        Save(from, recent);
        await Send(chat, $"<b>کلوچه‌ی بخت را شکستی.</b>\nروی کاغذ کوچکش نوشته:\n\n«{E(msg)}»\n\nعددهای شانس: {string.Join(" · ", nums)}\n\n{ForFun}",
            Buttons(("یک کلوچه‌ی دیگر", "again:cookie", null), ("کلوچه در سایت", null, Link("cookie"))));
    }

    Task AskMonth(long chat)
    {
        var rows = f.D.Months.Select((m, i) => new { text = $"{m} ({f.D.Signs[i]})", callback_data = $"m:{i + 1}" }).Chunk(3).ToArray();
        return Send(chat, "ماه تولدت (شمسی) کدام است؟ یک بار انتخاب کنی، دفعه‌های بعد یادم می‌ماند.", new { inline_keyboard = rows });
    }

    async Task SendDaily(long chat, int month)
    {
        var d = f.DailyReading($"sign:{Clock.JalaliKey()}", month);
        await Send(chat, $"<b>فال امروز متولدین {f.D.Months[month - 1]} ({f.D.Signs[month - 1]})</b>\n{f.TodayLabel()}\n\n{E(d.Msg)}\n\n" +
                         $"<b>عشق:</b> {E(d.Love)}\n<b>کار و پول:</b> {E(d.Work)}\n<b>سلامتی:</b> {E(d.Health)}\n\n" +
                         $"عدد شانس: {Fortunes.Fa(d.Number)} · رنگ امروز: {E(d.Color)} · ساعت خوب: {E(d.Hour)}\n\n{ForFun}",
            Buttons(("عوض کردن ماه", "m:?", null), ("فال کامل در سایت", null, Link("horoscope"))));
    }

    Task AskYesNo(long chat) =>
        Send(chat, "سؤالت را در دلت نگه دار؛ سؤالی که جوابش «آره» یا «نه» باشد. بعد دکمه را بزن.", Buttons(("جواب گوی بلورین", "yn", null)));

    async Task SendYesNo(long chat, long from, Dictionary<string, List<int>> recent)
    {
        var r = Fortunes.Rand(18);
        var v = r < 8 ? "yes" : r < 13 ? "no" : "maybe";
        var list = f.D.Orb[v];
        var text = list[Fortunes.PickIndex(list.Length, "orb-" + v, recent)];
        Save(from, recent);
        var verdict = v switch { "yes" => "آره", "no" => "نه", _ => "شاید" };
        await Send(chat, $"<b>گوی بلورین می‌گوید: {verdict}</b>\n«{E(text)}»\n\n{E(f.D.OrbSecret)}\n\n{ForFun}",
            Buttons(("یک سؤال دیگر", "yn", null), ("تصمیم‌ساز در سایت", null, Link("decide"))));
    }

    /// <summary>The Persian command menu and the text Telegram shows before the first /start.</summary>
    public static async Task<JsonNode?> SetMenu(Telegram tg)
    {
        var commands = await tg.Call("setMyCommands", new { commands = Commands });
        await tg.Call("setMyDescription", new { description = "فال حافظ، کارت تاروت، فال روزانه‌ی ماه تولد، کلوچه‌ی بخت و گوی آره یا نه؛ همه فقط برای سرگرمی. با این ربات می‌توانی وارد سایت جادو هم بشوی." });
        await tg.Call("setMyShortDescription", new { short_description = "فال حافظ، تاروت و فال روزانه؛ فقط برای سرگرمی." });
        return commands;
    }

    public static void Map(WebApplication app)
    {
        app.MapPost("/api/telegram", async (HttpContext ctx, Telegram tg, Bot bot) =>
        {
            if (!tg.CheckSecret(ctx.Request)) return Results.Unauthorized();
            JsonNode? update;
            try { update = await JsonNode.ParseAsync(ctx.Request.Body); } catch { return Results.BadRequest(); }
            if (update is not null) await bot.Handle(update);
            return Results.Ok();
        });

        // Called by CI after each deploy: points Telegram at this server and sets the Persian menu and description.
        app.MapPost("/api/telegram/setup", async (HttpContext ctx, Telegram tg, IConfiguration config) =>
        {
            if (!tg.CheckSetup(ctx.Request)) return Results.Unauthorized();
            var site = Auth.PublicUrl(config);
            if (!site.StartsWith("https://")) return Results.Problem("Telegram only calls HTTPS addresses: turn on HTTPS for the site first.", statusCode: 409);
            var hook = await tg.Call("setWebhook", new
            {
                url = site + "/api/telegram",
                secret_token = tg.WebhookSecret,
                allowed_updates = new[] { "message", "callback_query" },
                max_connections = 10,
            });
            var commands = await SetMenu(tg);
            var info = await tg.Call("getWebhookInfo", new { }) as JsonObject;
            return Results.Json(new
            {
                webhook = hook?.GetValueKind() == System.Text.Json.JsonValueKind.True,
                commands = commands?.GetValueKind() == System.Text.Json.JsonValueKind.True,
                bot = await tg.Username(),
                url = info?["url"]?.ToString(),
                pending = info?["pending_update_count"]?.ToString(),
                lastError = info?["last_error_message"]?.ToString(),
            });
        }).RequireRateLimiting("auth");
    }
}
