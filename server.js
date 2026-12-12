import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { Readable } from 'node:stream';
import { fileURLToPath } from 'node:url';
import * as official from './providers/official.js';
import * as apify from './providers/apify.js';
import * as demo from './providers/demo.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// --- .env ---
function loadEnv() {
  const file = path.join(__dirname, '.env');
  if (!fs.existsSync(file)) return;
  for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/i);
    if (m && !line.trim().startsWith('#') && process.env[m[1]] === undefined) {
      process.env[m[1]] = m[2].replace(/^['"]|['"]$/g, '');
    }
  }
}
loadEnv();
const env = process.env;
const PORT = Number(env.PORT) || 5173;
const HOST = env.HOST || '127.0.0.1';

const PROVIDERS = {
  official: { mod: official, label: 'TikTok Commercial Content API (zyrtare)', ok: () => official.isConfigured(env) },
  'creative-center': { mod: apify, label: 'Creative Center Top Ads (Apify)', ok: () => apify.isConfigured(env) },
  demo: { mod: demo, label: 'Demo (të dhëna shembull)', ok: () => true },
};

// Video shkarkohet vetëm nga CDN-të e TikTok (mbrojtje që serveri të mos përdoret si proxy i hapur)
const ALLOWED_HOSTS = [
  'tiktokcdn.com', 'tiktokcdn-us.com', 'tiktokcdn-eu.com', 'tiktokv.com', 'tiktokv.us', 'tiktokv.eu', 'tiktok.com',
  'byteoversea.com', 'ibyteimg.com', 'ibytedtos.com', 'bytedance.net', 'muscdn.com', 'ttwstatic.com', 'tiktok-row.net',
  'byteicdn.com', 'bytecdn.cn', 'tiktokcdn.eu',
  ...String(process.env.EXTRA_DOWNLOAD_HOSTS || '').split(',').map((s) => s.trim()).filter(Boolean),
];
const hostAllowed = (u) => {
  try {
    const { hostname, protocol } = new URL(u);
    return protocol === 'https:' && ALLOWED_HOSTS.some((h) => hostname === h || hostname.endsWith('.' + h));
  } catch { return false; }
};

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon', '.json': 'application/json' };

function sendJson(res, status, data) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(data));
}

function serveStatic(req, res, pathname) {
  const rel = pathname === '/' ? 'index.html' : decodeURIComponent(pathname).replace(/^\/+/, '');
  const file = path.normalize(path.join(__dirname, 'public', rel));
  if (!file.startsWith(path.join(__dirname, 'public'))) return sendJson(res, 403, { error: 'forbidden' });
  fs.stat(file, (err, st) => {
    if (err || !st.isFile()) return sendJson(res, 404, { error: 'not found' });
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream' });
    fs.createReadStream(file).pipe(res);
  });
}

async function fetchVideo(url, range) {
  let current = url;
  for (let hop = 0; hop < 5; hop++) {
    if (!hostAllowed(current)) throw new Error('Host i palejuar për shkarkim');
    const headers = {
      'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124 Safari/537.36',
      Referer: 'https://ads.tiktok.com/',
      'Accept-Encoding': 'identity',
    };
    if (range) headers.Range = range;
    const r = await fetch(current, { redirect: 'manual', headers });
    if (r.status >= 300 && r.status < 400 && r.headers.get('location')) {
      current = new URL(r.headers.get('location'), current).toString();
      continue;
    }
    return r;
  }
  throw new Error('Shumë ridrejtime');
}

const safeName = (s) => String(s || 'tiktok-ad').replace(/[^\p{L}\p{N}._ -]+/gu, '').trim().slice(0, 120) || 'tiktok-ad';

const server = http.createServer(async (req, res) => {
  const u = new URL(req.url, `http://${req.headers.host}`);
  const q = Object.fromEntries(u.searchParams);
  try {
    if (u.pathname === '/api/status') {
      return sendJson(res, 200, {
        providers: Object.entries(PROVIDERS).map(([id, p]) => ({ id, label: p.label, configured: p.ok() })),
        meta: demo.meta,
      });
    }
    if (u.pathname === '/api/ads') {
      const p = PROVIDERS[q.source || 'demo'];
      const en = q.lang === 'en';
      if (!p) return sendJson(res, 400, { error: en ? 'Unknown source' : 'Burim i panjohur' });
      if (!p.ok()) return sendJson(res, 400, { error: en ? `Source "${p.label}" is not configured. Add the keys to the .env file.` : `Burimi "${p.label}" nuk është konfiguruar. Shto çelësat te skedari .env.` });
      const out = await p.mod.search(env, q);
      return sendJson(res, 200, out);
    }
    if (u.pathname === '/api/advertisers') {
      if (!official.isConfigured(env)) return sendJson(res, 200, { advertisers: [] });
      const term = String(q.q || '').trim();
      if (term.length < 2) return sendJson(res, 200, { advertisers: [] });
      return sendJson(res, 200, { advertisers: await official.advertisers(env, term) });
    }
    if (u.pathname === '/api/detail') {
      if (q.source !== 'official' || !official.isConfigured(env)) return sendJson(res, 200, {});
      return sendJson(res, 200, await official.detail(env, q.id));
    }
    if (u.pathname === '/api/download' || u.pathname === '/api/stream') {
      if (!q.url || !hostAllowed(q.url)) return sendJson(res, 400, { error: 'URL e videos nuk lejohet' });
      const upstream = await fetchVideo(q.url, req.headers.range);
      if (!upstream.ok && upstream.status !== 206) return sendJson(res, 502, { error: `CDN ${upstream.status}: link may have expired, refresh the search / linku mund të ketë skaduar, rifresko kërkimin.` });
      const headers = {
        'Content-Type': upstream.headers.get('content-type') || 'video/mp4',
        'Accept-Ranges': 'bytes',
        'Cache-Control': 'no-store',
      };
      for (const h of ['content-length', 'content-range']) if (upstream.headers.get(h)) headers[h] = upstream.headers.get(h);
      if (u.pathname === '/api/download') {
        const name = safeName(q.name) + '.mp4';
        headers['Content-Disposition'] = `attachment; filename="${name.replace(/[^\x20-\x7e]/g, '_')}"; filename*=UTF-8''${encodeURIComponent(name)}`;
      }
      res.writeHead(upstream.status, headers);
      return Readable.fromWeb(upstream.body).pipe(res);
    }
    if (u.pathname.startsWith('/api/')) return sendJson(res, 404, { error: 'not found' });
    return serveStatic(req, res, u.pathname);
  } catch (e) {
    console.error(e);
    if (!res.headersSent) sendJson(res, 500, { error: e.message || 'Gabim' });
    else res.end();
  }
});

server.listen(PORT, HOST, () => {
  console.log(`\n  TikTok Ads Library Pro po punon:  http://localhost:${PORT}\n`);
  for (const [id, p] of Object.entries(PROVIDERS)) console.log(`  ${p.ok() ? '✓' : '✗'} ${p.label}`);
  console.log('');
});
