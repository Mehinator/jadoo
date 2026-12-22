namespace Jadoo;

/// <summary>Without HTTPS, Telegram cannot push messages to the server, so in "poll" mode the server fetches them itself.
/// It also calls its own address every 15 minutes: the free plan stops an app after a few idle hours, and a stopped app answers no one.</summary>
public sealed class BotPoller(Telegram tg, Bot bot, IConfiguration config, ILogger<BotPoller> log) : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken stop)
    {
        if (tg.Mode != "poll") return;
        _ = KeepAwake(stop);
        await tg.Call("deleteWebhook", new { drop_pending_updates = false }); // polling and a webhook cannot both be on
        await Bot.SetMenu(tg);
        long offset = 0;
        var wait = 2;
        while (!stop.IsCancellationRequested)
        {
            try
            {
                foreach (var update in await tg.GetUpdates(offset, stop))
                {
                    if (update is null) continue;
                    offset = Math.Max(offset, (update["update_id"]?.GetValue<long>() ?? 0) + 1);
                    try { await bot.Handle(update); }
                    catch (Exception e) { log.LogWarning(e, "A bot message could not be answered"); }
                }
                wait = 2;
            }
            catch (OperationCanceledException) when (stop.IsCancellationRequested) { break; }
            catch (Exception e)
            {
                // Telegram out of reach, or a second copy of the app polling during a restart (409): wait and try again.
                log.LogWarning("Telegram polling failed: {Error}", e.Message);
                try { await Task.Delay(TimeSpan.FromSeconds(wait), stop); } catch (OperationCanceledException) { break; }
                wait = Math.Min(wait * 2, 60);
            }
        }
    }

    async Task KeepAwake(CancellationToken stop)
    {
        var url = Auth.PublicUrl(config) + "/api/health";
        using var http = new HttpClient { Timeout = TimeSpan.FromSeconds(30) };
        while (!stop.IsCancellationRequested)
        {
            try
            {
                await Task.Delay(TimeSpan.FromMinutes(15), stop);
                using var _ = await http.GetAsync(url, stop);
            }
            catch (OperationCanceledException) { break; }
            catch (Exception e) { log.LogInformation("Keep-awake call failed: {Error}", e.Message); }
        }
    }
}
