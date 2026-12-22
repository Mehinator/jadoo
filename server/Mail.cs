using MailKit.Net.Smtp;
using MailKit.Security;
using MimeKit;

namespace Jadoo;

/// <summary>Sends verify and reset emails over SMTP (Brevo, Gmail app password…). Without SMTP settings it is simply off.
/// While developing, Smtp:PickupDir writes each email to a file instead.</summary>
public sealed class Mailer(IConfiguration config, IWebHostEnvironment env, ILogger<Mailer> log)
{
    public IConfiguration Config => config;
    string? Host => config["Smtp:Host"];
    string? Pickup => config["Smtp:PickupDir"];
    public bool Configured => !string.IsNullOrWhiteSpace(Host) || !string.IsNullOrWhiteSpace(Pickup);

    public async Task Send(string to, string subject, string text)
    {
        var from = config["Smtp:From"] is { Length: > 0 } f ? f : config["Smtp:User"] ?? "jadoo@localhost";
        var message = new MimeMessage();
        message.From.Add(new MailboxAddress("جادو", from));
        message.To.Add(MailboxAddress.Parse(to));
        message.Subject = subject;
        var html = "<div dir=\"rtl\" style=\"font-family:Tahoma,sans-serif;font-size:15px;line-height:1.9\">" +
                   string.Join("<br>", text.Split('\n').Select(line => line.StartsWith("http", StringComparison.Ordinal)
                       ? $"<a href=\"{System.Net.WebUtility.HtmlEncode(line)}\">{System.Net.WebUtility.HtmlEncode(line)}</a>"
                       : System.Net.WebUtility.HtmlEncode(line))) +
                   "<br><br><span style=\"color:#777\">جادو · فقط برای سرگرمی</span></div>";
        message.Body = new BodyBuilder { TextBody = text, HtmlBody = html }.ToMessageBody();
        try
        {
            if (!string.IsNullOrWhiteSpace(Pickup))
            {
                var dir = Path.GetFullPath(Pickup, env.ContentRootPath);
                Directory.CreateDirectory(dir);
                await message.WriteToAsync(Path.Combine(dir, $"{DateTime.UtcNow:yyyyMMddHHmmssfff}-{to}.eml"));
                return;
            }
            using var smtp = new SmtpClient { Timeout = 15000 };
            var port = config.GetValue("Smtp:Port", 587);
            await smtp.ConnectAsync(Host!, port, port == 465 ? SecureSocketOptions.SslOnConnect : SecureSocketOptions.StartTls);
            if (config["Smtp:User"] is { Length: > 0 } user) await smtp.AuthenticateAsync(user, config["Smtp:Password"] ?? "");
            await smtp.SendAsync(new MailKit.SendRequest(message));
            await smtp.DisconnectAsync(true);
        }
        catch (Exception e) { log.LogError(e, "Email to {To} was not sent", to); }
    }
}
