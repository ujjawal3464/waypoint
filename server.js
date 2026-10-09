// Waypoint demo server: static pages + a small AI proxy so no API key ever reaches the browser.
const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = process.env.PORT || 3000;
const KEY = process.env.GEMINI_API_KEY || '';
const MODEL = process.env.GEMINI_MODEL || 'gemini-2.5-flash-lite';
const PUBLIC = path.join(__dirname, 'public');

const ROUTES = { '/': 'index.html', '/app': 'app.html', '/intake': 'intake.html' };
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon', '.json': 'application/json' };

// Simple per-IP rate limit for the AI endpoint: 20 calls per 10 minutes.
const hits = new Map();
function allowed(ip) {
  const now = Date.now(), win = 10 * 60 * 1000;
  const list = (hits.get(ip) || []).filter((t) => now - t < win);
  if (list.length >= 20) { hits.set(ip, list); return false; }
  list.push(now); hits.set(ip, list); return true;
}

function send(res, code, body, type) {
  res.writeHead(code, { 'Content-Type': type || 'application/json', 'Cache-Control': type && type.startsWith('text/html') ? 'no-cache' : 'public, max-age=300', 'X-Content-Type-Options': 'nosniff' });
  res.end(body);
}

async function ai(req, res) {
  const ip = (req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0].trim();
  if (!KEY) return send(res, 503, JSON.stringify({ error: 'The AI assistant is switched off in this demo. Every other feature, including the risk model and recommendations, works without it.' }));
  if (!allowed(ip)) return send(res, 429, JSON.stringify({ error: 'Too many AI requests from this browser. Try again in a few minutes.' }));
  let raw = '';
  for await (const chunk of req) { raw += chunk; if (raw.length > 60000) return send(res, 413, JSON.stringify({ error: 'Prompt too long.' })); }
  let prompt = '';
  try { prompt = String(JSON.parse(raw).prompt || '').slice(0, 24000); } catch { return send(res, 400, JSON.stringify({ error: 'Bad request.' })); }
  if (!prompt) return send(res, 400, JSON.stringify({ error: 'Empty prompt.' }));
  try {
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': KEY },
      body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], generationConfig: { maxOutputTokens: 2048, temperature: 0.6 } }),
    });
    const d = await r.json();
    const text = d && d.candidates && d.candidates[0] && d.candidates[0].content ? d.candidates[0].content.parts.map((p) => p.text || '').join('') : '';
    if (!text) return send(res, 502, JSON.stringify({ error: 'The AI service did not return an answer. Try again.' }));
    send(res, 200, JSON.stringify({ text }));
  } catch {
    send(res, 502, JSON.stringify({ error: 'Could not reach the AI service.' }));
  }
}

http.createServer((req, res) => {
  const url = new URL(req.url, 'http://x');
  if (url.pathname === '/api/ai' && req.method === 'POST') return ai(req, res);
  if (url.pathname === '/healthz') return send(res, 200, JSON.stringify({ ok: true, ai: !!KEY }));
  const file = ROUTES[url.pathname] || url.pathname.replace(/^\/+/, '');
  const full = path.join(PUBLIC, path.normalize(file));
  if (!full.startsWith(PUBLIC)) return send(res, 403, 'Forbidden', 'text/plain');
  fs.readFile(full, (err, data) => {
    if (err) return fs.readFile(path.join(PUBLIC, 'index.html'), (e2, d2) => send(res, e2 ? 404 : 200, e2 ? 'Not found' : d2, 'text/html; charset=utf-8'));
    send(res, 200, data, TYPES[path.extname(full)] || 'application/octet-stream');
  });
}).listen(PORT, '0.0.0.0', () => console.log(`Waypoint running on :${PORT} (AI ${KEY ? 'on' : 'off'})`));
