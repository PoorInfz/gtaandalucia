// Servidor de Sur Sin Ley: sirve los archivos de public/ y reparte el estado de los jugadores por salas.
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { WebSocketServer } from 'ws';

const PUB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../public');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.txt': 'text/plain; charset=utf-8', '.json': 'application/json', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.bin': 'application/octet-stream' };
const MAX = 48, TICK = 66;

export function validState(s) {
  return !!s && typeof s === 'object' && !Array.isArray(s) && Array.isArray(s.p) && s.p.length === 4 && s.p.every(v => Number.isFinite(v) && Math.abs(v) < 20000) && (s.e === undefined || Array.isArray(s.e) && s.e.length <= 10) && (s.n === undefined || typeof s.n === 'string');
}
export function createServer() {
  const srv = http.createServer(async (q, r) => {
    let p; try { p = decodeURIComponent(new URL(q.url, 'http://x').pathname); } catch { r.writeHead(400).end(); return; }
    if (p === '/salud') { r.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify({ ok: true, salas: Object.fromEntries([...rooms].map(([k, v]) => [k, v.size])) })); return; }
    const f = path.resolve(PUB, '.' + (p.endsWith('/') ? p + 'index.html' : p));
    if (!f.startsWith(PUB + path.sep)) { r.writeHead(403).end(); return; }
    try { const d = await readFile(f); r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-cache', 'x-content-type-options': 'nosniff' }).end(d); } catch { r.writeHead(404).end('No encontrado'); }
  });
  const rooms = new Map(), wss = new WebSocketServer({ server: srv, path: '/ws', maxPayload: 4096 }); let next = 1;
  wss.on('connection', (ws, q) => {
    const name = (new URL(q.url, 'http://x').searchParams.get('sala') || 'publica').toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 24) || 'publica';
    const room = rooms.get(name) || rooms.set(name, new Map()).get(name);
    if (room.size >= MAX) { ws.send('{"t":"lleno"}'); ws.close(); return; }
    const c = { id: 'j' + next++, ws, s: null, dirty: false, tokens: 40, last: Date.now(), alive: true }; room.set(c.id, c);
    ws.send(JSON.stringify({ t: 'hola', id: c.id })); const others = [...room.values()].filter(o => o !== c && o.s).map(o => [o.id, o.s]); if (others.length) ws.send(JSON.stringify({ t: 's', p: others }));
    ws.on('message', raw => {
      const now = Date.now(); c.tokens = Math.min(40, c.tokens + (now - c.last) * .03); c.last = now; if (c.tokens < 1) return; c.tokens--;
      let s; try { s = JSON.parse(raw); } catch { return; } if (validState(s)) { c.s = s; c.dirty = true; }
    });
    ws.on('pong', () => { c.alive = true; }); ws.on('error', () => {});
    ws.on('close', () => { room.delete(c.id); const m = JSON.stringify({ t: 'adios', id: c.id }); for (const o of room.values()) o.ws.send(m); if (!room.size && rooms.get(name) === room) rooms.delete(name); });
  });
  const tick = setInterval(() => { for (const room of rooms.values()) { const d = []; for (const c of room.values()) if (c.dirty) { d.push([c.id, c.s]); c.dirty = false; } if (!d.length) continue; const m = JSON.stringify({ t: 's', p: d }); for (const c of room.values()) if (c.ws.readyState === 1 && c.ws.bufferedAmount < 1e6) c.ws.send(m); } }, TICK);
  const ping = setInterval(() => { for (const room of rooms.values()) for (const c of room.values()) { if (!c.alive) { c.ws.terminate(); continue; } c.alive = false; c.ws.ping(); } }, 20000);
  srv.on('close', () => { clearInterval(tick); clearInterval(ping); });
  srv.stop = () => { for (const c of wss.clients) c.terminate(); wss.close(); srv.close(); };
  return srv;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) { const port = +process.env.PORT || 3000; createServer().listen(port, () => console.log(`Sur Sin Ley en http://localhost:${port}`)); }
