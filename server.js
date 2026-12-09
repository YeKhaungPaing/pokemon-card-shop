// Tiny zero-dependency web server: serves /public and forwards alerts to Telegram.
// Works on Railway, Render, Fly.io or any host that runs `npm start` and sets PORT.
const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = process.env.PORT || 3000;
const PUBLIC = path.join(__dirname, 'public');
const TG_TOKEN = process.env.TELEGRAM_BOT_TOKEN || '';
const TG_CHAT = process.env.TELEGRAM_CHAT_ID || '';

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript',
  '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon', '.webp': 'image/webp'
};

// very small rate limit for the notify endpoint: 10 messages per minute per IP
const hits = new Map();
function limited(ip) {
  const now = Date.now();
  const list = (hits.get(ip) || []).filter(t => now - t < 60000);
  list.push(now);
  hits.set(ip, list);
  return list.length > 10;
}

function send(res, code, body, type = 'application/json') {
  res.writeHead(code, { 'Content-Type': type, 'X-Content-Type-Options': 'nosniff' });
    res.end(typeof body === 'string' || Buffer.isBuffer(body) ? body : JSON.stringify(body));
}

async function notify(req, res) {
  const ip = req.headers['x-forwarded-for']?.split(',')[0] || req.socket.remoteAddress;
  if (limited(ip)) return send(res, 429, { ok: false, error: 'Too many messages' });
  let raw = '';
  req.on('data', c => { raw += c; if (raw.length > 8000) req.destroy(); });
  req.on('end', async () => {
    let text = '';
    try { text = String(JSON.parse(raw).text || '').slice(0, 1500); } catch { return send(res, 400, { ok: false }); }
    if (!text) return send(res, 400, { ok: false });
    if (!TG_TOKEN || !TG_CHAT) return send(res, 200, { ok: true, sent: false, reason: 'Telegram not configured' });
    try {
      const r = await fetch(`https://api.telegram.org/bot${TG_TOKEN}/sendMessage`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ chat_id: TG_CHAT, text })
      });
      send(res, 200, { ok: r.ok, sent: r.ok });
    } catch (e) {
      send(res, 502, { ok: false, sent: false });
    }
  });
}

http.createServer((req, res) => {
  const url = new URL(req.url, 'http://x');
  if (url.pathname === '/api/notify' && req.method === 'POST') return notify(req, res);
  if (url.pathname === '/health') return send(res, 200, { ok: true });

  let file = path.normalize(path.join(PUBLIC, decodeURIComponent(url.pathname)));
  if (!file.startsWith(PUBLIC)) return send(res, 403, 'Forbidden', 'text/plain');
  fs.stat(file, (err, st) => {
    if (!err && st.isDirectory()) file = path.join(file, 'index.html');
    fs.readFile(file, (err2, data) => {
      if (err2) {
        // fall back to the single-page app
        return fs.readFile(path.join(PUBLIC, 'index.html'), (e3, html) =>
          e3 ? send(res, 404, 'Not found', 'text/plain') : send(res, 200, html, TYPES['.html']));
      }
      send(res, 200, data, TYPES[path.extname(file)] || 'application/octet-stream');
    });
  });
}).listen(PORT, () => console.log(`Running on http://localhost:${PORT}`));
