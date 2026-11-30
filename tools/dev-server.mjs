// Local development server (optional). Runs the real /functions code against a SQLite file that
// mimics Cloudflare D1, so you can try the whole site offline.   node tools/dev-server.mjs
// Real deployments use Cloudflare Pages + D1 instead (see README.md).
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { DatabaseSync } from 'node:sqlite';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PUB = path.join(ROOT, 'public');
const PORT = Number(process.env.PORT || 8788);
const DBFILE = process.env.DB_FILE || path.join(ROOT, '.dev.sqlite');

// ---------- minimal D1 emulation ----------
const sqlite = new DatabaseSync(DBFILE);
sqlite.exec('PRAGMA foreign_keys=ON');
sqlite.exec(fs.readFileSync(path.join(ROOT, 'schema.sql'), 'utf8'));
const norm = a => a.map(v => (v === undefined ? null : v));
class Stmt {
  constructor(sql) { this.sql = sql; this.args = []; }
  bind(...a) { const s = new Stmt(this.sql); s.args = norm(a); return s; }
  _run() { return sqlite.prepare(this.sql).run(...this.args); }
  async first() { return sqlite.prepare(this.sql).get(...this.args) ?? null; }
  async all() { return { results: sqlite.prepare(this.sql).all(...this.args), success: true }; }
  async run() { const r = this._run(); return { success: true, meta: { changes: Number(r.changes) } }; }
}
const DB = {
  prepare: sql => new Stmt(sql),
  async batch(stmts) {
    sqlite.exec('BEGIN');
    try { const out = stmts.map(s => { const r = s._run(); return { success: true, meta: { changes: Number(r.changes) } }; }); sqlite.exec('COMMIT'); return out; }
    catch (e) { sqlite.exec('ROLLBACK'); throw e; }
  }
};

// ---------- static files (acts like Pages ASSETS) ----------
const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png', '.ico': 'image/x-icon', '.txt': 'text/plain', '.xml': 'application/xml' };
const BLOCK = /^\/\./;
function serveStatic(u) {
  let p = decodeURIComponent(u.pathname);
  if (BLOCK.test(p)) return new Response('Not found', { status: 404 });
  let f = path.join(PUB, p);
  if (!f.startsWith(PUB)) return new Response('Not found', { status: 404 });
  if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
  if (!fs.existsSync(f)) return null;
  return new Response(fs.readFileSync(f), { headers: { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' } });
}
const ASSETS = { async fetch(x) { const u = new URL(x.url || x); return serveStatic(u) || new Response('Not found', { status: 404 }); } };

// ---------- file-based routes from /functions ----------
const routes = [];
function scan(dir, base = '') {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.name.startsWith('_')) continue;
    const full = path.join(dir, e.name);
    if (e.isDirectory()) { scan(full, base + '/' + e.name); continue; }
    if (!e.name.endsWith('.js')) continue;
    let seg = e.name.replace(/\.js$/, ''), route = base;
    if (seg !== 'index') route += '/' + seg;
    const keys = [];
    const re = route.split('/').map(s => { const m = s.match(/^\[(\[)?\.\.\.?(\w+)\]?\]$/) || s.match(/^\[\[(\w+)\]\]$/); if (/^\[\[/.test(s)) { keys.push(s.slice(2, -2)); return '(.*)'; } const d = s.match(/^\[(\w+)\]$/); if (d) { keys.push(d[1]); return '([^/]+)'; } return s.replace(/[.*+?^${}()|\\]/g, '\\$&'); }).join('/');
    routes.push({ re: new RegExp('^' + (re || '') + '/?$'), keys, file: full, catchAll: /\[\[/.test(e.name), spec: (route.match(/\[/g) || []).length });
  }
}
scan(path.join(ROOT, 'functions'));
routes.sort((a, b) => Number(a.catchAll) - Number(b.catchAll) || a.spec - b.spec);

http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, `http://localhost:${PORT}`);
    const chunks = []; for await (const c of req) chunks.push(c);
    const body = Buffer.concat(chunks);
    const request = new Request(url, { method: req.method, headers: req.headers, body: ['GET', 'HEAD'].includes(req.method) ? undefined : body });
    const env = { DB: process.env.NO_DB ? undefined : DB, ASSETS, ADMIN_PASSWORD: process.env.ADMIN_PASSWORD ?? 'dev-password', SESSION_SECRET: process.env.SESSION_SECRET ?? 'dev-secret-change-me' };
    let out = null;
    for (const r of routes) {
      const m = r.re.exec(url.pathname); if (!m) continue;
      const mod = await import(pathToFileURL(r.file).href);
      const h = mod['onRequest' + req.method[0] + req.method.slice(1).toLowerCase()] || mod.onRequest;
      if (!h) continue;
      const params = Object.fromEntries(r.keys.map((k, i) => [k, decodeURIComponent(m[i + 1])]));
      out = await h({ request, env, params, next: async () => serveStatic(url) || (await ASSETS.fetch(new URL('/', url))) });
      break;
    }
    if (!out) out = serveStatic(url) || new Response('Not found', { status: 404 });
    const headers = {}; out.headers.forEach((v, k) => { headers[k] = v; });
    const sc = out.headers.getSetCookie?.(); if (sc?.length) headers['set-cookie'] = sc;
    res.writeHead(out.status, headers); res.end(Buffer.from(await out.arrayBuffer()));
  } catch (e) { console.error(e); res.writeHead(500); res.end('Dev server error: ' + e.message); }
}).listen(PORT, () => console.log(`BioTouch dev server: http://localhost:${PORT}   (admin: /admin/  password: ${process.env.ADMIN_PASSWORD ?? 'dev-password'})`));
