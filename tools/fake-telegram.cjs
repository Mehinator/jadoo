// A stand-in for api.telegram.org while testing the bot on this computer: it answers every Bot API call
// and keeps what the server sent. Run: node tools/fake-telegram.cjs   (the server's Development settings point here)
//   GET  /calls        → everything sent since the last read, then forgets it
//   POST /bot<token>/<method> → { ok: true, result: … }
//   POST /updates      → queues one update (JSON body) for a server that polls with getUpdates
const http = require('http');
const port = process.env.PORT || 5099;
let calls = [], nextId = 1, webhook = '';
let queue = [], lastUpdate = 0, waiting = [];
const deliver = () => { for (const w of waiting.splice(0)) w(); };

http.createServer((req, res) => {
  let body = '';
  req.on('data', d => (body += d)).on('end', () => {
    const send = (code, data) => { res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8' }); res.end(JSON.stringify(data)); };
    if (req.method === 'GET' && req.url === '/calls') { const out = calls; calls = []; return send(200, out); }
    if (req.method === 'POST' && req.url === '/updates') {
      const update = JSON.parse(body);
      update.update_id = ++lastUpdate;
      queue.push(update); deliver();
      return send(200, { ok: true, update_id: update.update_id });
    }
    const m = req.url.match(/^\/bot([^/]+)\/(\w+)$/);
    if (!m) return send(404, { ok: false, description: 'Not Found' });
    let payload = {};
    try { payload = body ? JSON.parse(body) : {}; } catch { return send(400, { ok: false, description: 'Bad JSON' }); }
    const method = m[2];
    if (method === 'getUpdates') {
      // Long polling: answer at once when updates are queued, otherwise after a short wait (real Telegram waits up to timeout).
      queue = queue.filter(u => u.update_id >= (payload.offset || 0));
      if (queue.length) return send(200, { ok: true, result: queue });
      const timer = setTimeout(() => { waiting = waiting.filter(w => w !== reply); send(200, { ok: true, result: queue }); }, Math.min(payload.timeout || 0, 3) * 1000);
      const reply = () => { clearTimeout(timer); send(200, { ok: true, result: queue }); };
      return waiting.push(reply);
    }
    calls.push({ method, payload });
    if (method === 'getMe') return send(200, { ok: true, result: { id: 1, is_bot: true, first_name: 'جادو', username: 'jadoo_dev_bot' } });
    if (method === 'setWebhook') webhook = payload.url;
    if (method === 'getWebhookInfo') return send(200, { ok: true, result: { url: webhook, pending_update_count: 0 } });
    if (method === 'sendMessage') return send(200, { ok: true, result: { message_id: nextId++, chat: { id: payload.chat_id }, text: payload.text } });
    send(200, { ok: true, result: true });
  });
}).listen(port, () => console.log(`fake Telegram: http://localhost:${port}`));
