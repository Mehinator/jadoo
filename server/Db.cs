using Dapper;
using Microsoft.Data.Sqlite;

namespace Jadoo;

/// <summary>The SQLite file lives outside the web root (the host's private folder), so publishing never touches it.</summary>
public sealed class Db
{
    public string Path { get; }
    readonly string connectionString;

    public Db(IConfiguration config, IWebHostEnvironment env, ILogger<Db> log)
    {
        Path = System.IO.Path.Combine(PickFolder(config, env, log), "jadoo.db");
        connectionString = new SqliteConnectionStringBuilder { DataSource = Path, ForeignKeys = true }.ToString();
        DefaultTypeMap.MatchNamesWithUnderscores = true;
        Migrate();
    }

    /// <summary>The first folder that can be written to: the configured one, the host's private folder beside the site, then App_Data.</summary>
    static string PickFolder(IConfiguration config, IWebHostEnvironment env, ILogger log)
    {
        var tries = new List<string>();
        if (config["Data:Dir"] is { Length: > 0 } dir) tries.Add(System.IO.Path.GetFullPath(dir, env.ContentRootPath));
        tries.Add(System.IO.Path.GetFullPath(System.IO.Path.Combine(env.ContentRootPath, "..", "private")));
        tries.Add(System.IO.Path.Combine(env.ContentRootPath, "App_Data"));
        foreach (var folder in tries)
        {
            try
            {
                Directory.CreateDirectory(folder);
                var probe = System.IO.Path.Combine(folder, ".write-test");
                File.WriteAllText(probe, "ok");
                File.Delete(probe);
                return folder;
            }
            catch (Exception e) { log.LogWarning("Data folder {Folder} is not writable: {Error}", folder, e.Message); }
        }
        throw new InvalidOperationException("No writable data folder");
    }

    public SqliteConnection Open()
    {
        var c = new SqliteConnection(connectionString);
        c.Open();
        c.Execute("PRAGMA busy_timeout = 5000;");
        return c;
    }

    static readonly string[] Steps =
    [
        """
        CREATE TABLE users(
          id INTEGER PRIMARY KEY,
          name TEXT NOT NULL,
          email TEXT UNIQUE COLLATE NOCASE,
          email_verified INTEGER NOT NULL DEFAULT 0,
          pw_hash TEXT,
          tg_id INTEGER UNIQUE,
          birth TEXT,
          failed INTEGER NOT NULL DEFAULT 0,
          locked_until TEXT,
          created TEXT NOT NULL,
          last_seen TEXT NOT NULL);
        CREATE TABLE sessions(
          hash TEXT PRIMARY KEY,
          user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          created TEXT NOT NULL,
          expires TEXT NOT NULL);
        CREATE INDEX sessions_user ON sessions(user_id);
        CREATE TABLE login_codes(
          code TEXT PRIMARY KEY,
          secret_hash TEXT NOT NULL,
          link_user INTEGER,
          user_id INTEGER,
          status TEXT NOT NULL DEFAULT 'pending',
          expires TEXT NOT NULL);
        CREATE TABLE email_tokens(
          hash TEXT PRIMARY KEY,
          user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          kind TEXT NOT NULL,
          expires TEXT NOT NULL);
        CREATE TABLE saved(
          id INTEGER PRIMARY KEY,
          user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          tool TEXT NOT NULL,
          title TEXT NOT NULL,
          text TEXT NOT NULL,
          created TEXT NOT NULL);
        CREATE INDEX saved_user ON saved(user_id, id);
        CREATE TABLE user_state(
          user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
          favorites TEXT NOT NULL DEFAULT '[]',
          seen TEXT NOT NULL DEFAULT '[]',
          updated TEXT NOT NULL);
        CREATE TABLE hits(
          day TEXT NOT NULL, kind TEXT NOT NULL, path TEXT NOT NULL,
          source TEXT NOT NULL, device TEXT NOT NULL, site TEXT NOT NULL,
          n INTEGER NOT NULL,
          PRIMARY KEY(day, kind, path, source, device, site));
        CREATE TABLE visitors(day TEXT NOT NULL, hash TEXT NOT NULL, PRIMARY KEY(day, hash));
        CREATE TABLE daily_visitors(day TEXT PRIMARY KEY, n INTEGER NOT NULL);
        CREATE TABLE salts(day TEXT PRIMARY KEY, salt TEXT NOT NULL);
        CREATE TABLE bot_users(
          tg_id INTEGER PRIMARY KEY,
          month INTEGER,
          recent TEXT NOT NULL DEFAULT '{}',
          created TEXT NOT NULL,
          last_seen TEXT NOT NULL);
        CREATE TABLE bot_events(day TEXT NOT NULL, cmd TEXT NOT NULL, n INTEGER NOT NULL, PRIMARY KEY(day, cmd));
        """,
    ];

    void Migrate()
    {
        using var c = Open();
        c.Execute("PRAGMA journal_mode = WAL;");
        var version = c.ExecuteScalar<int>("PRAGMA user_version;");
        for (var i = version; i < Steps.Length; i++)
        {
            using var tx = c.BeginTransaction();
            c.Execute(Steps[i], transaction: tx);
            c.Execute($"PRAGMA user_version = {i + 1};", transaction: tx);
            tx.Commit();
        }
    }

    /// <summary>A consistent copy of the whole database, for the admin's backup button.</summary>
    public string Snapshot()
    {
        var copy = System.IO.Path.Combine(System.IO.Path.GetTempPath(), $"jadoo-backup-{Guid.NewGuid():N}.db");
        using var c = Open();
        c.Execute("VACUUM INTO @copy;", new { copy });
        return copy;
    }
}

/// <summary>Days are counted in Iran time, where the readers and the admin are.</summary>
public static class Clock
{
    static readonly TimeZoneInfo Tehran = FindTehran();
    static TimeZoneInfo FindTehran()
    {
        foreach (var id in new[] { "Asia/Tehran", "Iran Standard Time" })
            try { return TimeZoneInfo.FindSystemTimeZoneById(id); } catch { /* try the next name */ }
        return TimeZoneInfo.CreateCustomTimeZone("Tehran", TimeSpan.FromMinutes(210), "Tehran", "Tehran");
    }
    public static DateTime Now => DateTime.UtcNow;
    public static string Stamp(DateTime utc) => utc.ToString("yyyy-MM-ddTHH:mm:ssZ");
    public static string NowStamp => Stamp(Now);
    public static DateTime Local => TimeZoneInfo.ConvertTimeFromUtc(DateTime.UtcNow, Tehran);
    public static string Today => Local.ToString("yyyy-MM-dd");
    public static string DaysAgo(int n) => Local.AddDays(-n).ToString("yyyy-MM-dd");

    /// <summary>The same key the site makes with todayKey(): Jalali year-month-day, unpadded.</summary>
    public static string JalaliKey()
    {
        var pc = new System.Globalization.PersianCalendar();
        var d = Local;
        return $"{pc.GetYear(d)}-{pc.GetMonth(d)}-{pc.GetDayOfMonth(d)}";
    }
}
