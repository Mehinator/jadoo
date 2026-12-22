using System.Globalization;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using System.Text.RegularExpressions;

namespace Jadoo;

/// <summary>The bot's fortunes, read from bot-data.json, which tools/bot-data.mjs makes from the site's own lists.
/// Seeded() and DailyReading() are exact ports of js/core.js and js/data/daily.js, so the bot and the site agree each day.</summary>
public sealed partial class Fortunes
{
    public sealed record Theme(string[] K, string[] M);
    public sealed record Card(string R, string G, string Fa, string En, string Key, string Up, string Rev);
    public sealed record Pools(string[] Love, string[] Work, string[] Health, string[] Msg, string[][] Colors, string[] Hours);
    public sealed record Data(Theme[] HafezThemes, string[] HafezOther, JsonElement[][] Divan, Card[] Tarot, string[] Cookies,
        Dictionary<string, string[]> Orb, string OrbSecret, Pools Daily, string[] Months, string[] Signs, string[] MonthTraits);

    public Data D { get; }
    public bool Loaded { get; }
    readonly string[][] themeWords;

    public Fortunes(IWebHostEnvironment env, ILogger<Fortunes> log)
    {
        var file = Path.Combine(env.ContentRootPath, "Data", "bot-data.json");
        try
        {
            D = JsonSerializer.Deserialize<Data>(File.ReadAllText(file), new JsonSerializerOptions { PropertyNameCaseInsensitive = true })!;
            Loaded = D.Divan.Length > 0 && D.Tarot.Length > 0;
        }
        catch (Exception e)
        {
            log.LogError("bot-data.json not loaded ({Error}). Run: node tools/bot-data.mjs", e.Message);
            D = new([], [], [], [], [], [], "", new([], [], [], [], [], []), [], [], []);
        }
        themeWords = D.HafezThemes.Select(t => t.K.Select(NormalizeFa).ToArray()).ToArray();
    }

    /* ── Randomness ── */
    public static int Rand(int n) => RandomNumberGenerator.GetInt32(n);

    /// <summary>A pick that skips what this reader got most recently from the same list (like pick() on the site).</summary>
    public static int PickIndex(int count, string key, Dictionary<string, List<int>> recent)
    {
        var keep = Math.Min((count - 1) >> 1, 60);
        var last = recent.GetValueOrDefault(key) ?? [];
        var free = Enumerable.Range(0, count).Where(i => !last.Contains(i)).ToArray();
        var i = free.Length > 0 ? free[Rand(free.Length)] : Rand(count);
        recent[key] = keep > 0 ? last.Append(i).TakeLast(keep).ToList() : [];
        return i;
    }

    /// <summary>Port of seeded() in js/core.js: same string → same sequence.</summary>
    public static Func<double> Seeded(string str)
    {
        uint x = 1779033703u ^ (uint)str.Length;
        foreach (var ch in str) { x = (x ^ ch) * 3432918353u; x = (x << 13) | (x >> 19); }
        var s = x;
        return () =>
        {
            s += 0x6D2B79F5u;
            var t = (s ^ (s >> 15)) * (1u | s);
            t = (t + (t ^ (t >> 7)) * (61u | t)) ^ t;
            return (t ^ (t >> 14)) / 4294967296.0;
        };
    }

    public sealed record Reading(string Love, string Work, string Health, string Msg, int Number, string Color, string Hour, int Stars);

    /// <summary>Port of dailyReading() in js/data/daily.js.</summary>
    public Reading DailyReading(string seed, int slot = 0)
    {
        var r = Seeded(seed);
        T At<T>(T[] arr) => arr[((int)Math.Floor(r() * arr.Length) + slot) % arr.Length];
        var p = D.Daily;
        var love = At(p.Love); var work = At(p.Work); var health = At(p.Health); var msg = At(p.Msg);
        var number = 1 + ((int)Math.Floor(r() * 40) + slot * 7) % 40;
        var color = At(p.Colors)[0]; var hour = At(p.Hours);
        var stars = 2 + ((int)Math.Floor(r() * 4) + slot) % 4;
        return new(love, work, health, msg, number, color, hour, stars);
    }

    /* ── Hafez ── */
    [GeneratedRegex("[يىئ]")] private static partial Regex Ye();
    [GeneratedRegex("[أإآ]")] private static partial Regex Alef();
    [GeneratedRegex("[ةۀ]")] private static partial Regex He();
    [GeneratedRegex("[\u064B-\u065F\u0670ـ]")] private static partial Regex Marks();
    [GeneratedRegex(@"[^\p{L}\p{N}]+")] private static partial Regex NotWord();

    /// <summary>Port of normalizeFa() in js/core.js.</summary>
    public static string NormalizeFa(string text)
    {
        var s = text.ToLowerInvariant().Normalize(NormalizationForm.FormKC);
        s = Ye().Replace(s, "ی").Replace('ك', 'ک');
        s = Alef().Replace(s, "ا");
        s = He().Replace(s, "ه");
        s = Marks().Replace(s, "");
        return NotWord().Replace(s, " ").Trim();
    }

    /// <summary>Port of hafezTheme(): a theme the ghazal mentions more often is likelier to be its reading.</summary>
    public string HafezReading(string text, Dictionary<string, List<int>> recent)
    {
        var words = NormalizeFa(text).Split(' ');
        var hits = themeWords.Select(k => words.Count(w => k.Contains(w))).ToArray();
        var total = hits.Sum();
        if (total == 0) return D.HafezOther[PickIndex(D.HafezOther.Length, "hafez-other", recent)];
        var r = Rand(total);
        var t = 0;
        while ((r -= hits[t]) >= 0) t++;
        var m = D.HafezThemes[t].M;
        return m[PickIndex(m.Length, $"hafez-t{t}", recent)];
    }

    /* ── Persian text ── */
    public static string Fa(object x) => string.Concat(x.ToString()!.Select(c => c is >= '0' and <= '9' ? (char)('۰' + (c - '0')) : c));

    public string TodayLabel()
    {
        var pc = new PersianCalendar();
        var d = Clock.Local;
        return $"{Fa(pc.GetDayOfMonth(d))} {D.Months[pc.GetMonth(d) - 1]} {Fa(pc.GetYear(d))}";
    }
}
