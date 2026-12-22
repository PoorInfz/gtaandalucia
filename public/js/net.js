// Red con dos transportes y una misma interfaz: servidor Node propio (WebSocket) o la sala
// de la página publicada. Cada jugador emite su estado absoluto; los sucesos (disparos, chat,
// carreras) viajan en un anillo numerado dentro de ese estado, así sobreviven a pérdidas.
export class Net {
  constructor() { this.peers = new Map(); this.me = null; this.mode = 'solo'; this.seq = 0; this.ring = []; this.on = () => {}; this.status = () => {}; this.last = 0; }
  async connect(room) {
    if (window.claude?.use) {
      this.mode = 'espera'; this.status();
      let r = null; try { r = await window.claude.use('room'); } catch { /* sin sala */ }
      if (!r) { this.mode = 'solo'; this.status(); return; }
      this.room = r; r.onConnection(ok => { this.mode = ok ? 'sala' : 'reconectando'; this.status(); }, () => { this.mode = 'solo'; this.peers.clear(); this.status(); });
      r.onPeers(c => { for (const p of c.left) this.drop(p.peer); for (const p of c.peers) { if (p.sameTab) this.me = p.peer; else if (p.kind === 'viewer' && p.presence.s) this.recv(p.peer, p.presence.s); } }, () => {});
      return;
    }
    if (location.protocol === 'file:') { this.status(); return; }
    this.ws(room);
  }
  ws(room) {
    let w; try { w = new WebSocket((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/ws?sala=' + encodeURIComponent(room)); } catch { return; }
    w.onmessage = e => { let m; try { m = JSON.parse(e.data); } catch { return; } if (m.t === 'hola') { this.me = m.id; this.mode = 'servidor'; this.status(); } else if (m.t === 's') { for (const [id, s] of m.p) if (id !== this.me) this.recv(id, s); } else if (m.t === 'adios') this.drop(m.id); else if (m.t === 'lleno') { this.full = true; } };
    w.onclose = () => { const was = this.mode; this.sock = null; this.mode = this.full ? 'llena' : 'solo'; for (const id of [...this.peers.keys()]) this.drop(id); if (was !== this.mode) this.status(); if (!this.full) setTimeout(() => this.ws(room), 4000); };
    w.onopen = () => { this.sock = w; };
  }
  drop(id) { const p = this.peers.get(id); if (p) { this.peers.delete(id); this.on('leave', p); } }
  recv(id, s) {
    if (!s || typeof s !== 'object' || !Array.isArray(s.p) || s.p.length < 4 || !s.p.every(Number.isFinite)) return;
    let p = this.peers.get(id); const now = performance.now();
    if (!p) { p = { id, buf: [], seen: null }; this.peers.set(id, p); p.s = s; this.on('join', p); }
    if (p.s === s && p.buf.length) return;
    p.s = s; p.name = clean(s.n, 16) || 'Anónimo'; p.t = now; p.buf.push({ t: now, p: s.p }); if (p.buf.length > 12) p.buf.shift();
    const ev = Array.isArray(s.e) ? s.e.filter(e => Array.isArray(e) && Number.isFinite(e[0])) : [];
    if (p.seen === null) p.seen = ev.reduce((a, e) => Math.max(a, e[0]), 0); else for (const e of ev) if (e[0] > p.seen) { p.seen = e[0]; this.on('ev', p, e.slice(1)); }
  }
  emit(...e) { this.ring.push({ t: performance.now(), e: [++this.seq, ...e] }); if (this.ring.length > 10) this.ring.shift(); }
  send(state) {
    const now = performance.now(); if (now - this.last < 66) return; this.last = now; this.ring = this.ring.filter(r => now - r.t < 2500); const s = { ...state, e: this.ring.map(r => r.e) };
    if (this.room) this.room.presence({ s }).catch(() => {}); else if (this.sock?.readyState === 1) this.sock.send(JSON.stringify(s));
  }
  // posición interpolada con ~130 ms de retardo
  sample(p) {
    const t = performance.now() - 130, b = p.buf; let i = b.length - 1; while (i > 0 && b[i].t > t) i--; const a = b[i], c = b[i + 1]; if (!c) return a.p; const k = Math.max(0, Math.min(1, (t - a.t) / (c.t - a.t || 1)));
    if (Math.hypot(a.p[0] - c.p[0], a.p[2] - c.p[2]) > 60) return c.p; let d = c.p[3] - a.p[3]; d = Math.atan2(Math.sin(d), Math.cos(d)); return [a.p[0] + (c.p[0] - a.p[0]) * k, a.p[1] + (c.p[1] - a.p[1]) * k, a.p[2] + (c.p[2] - a.p[2]) * k, a.p[3] + d * k];
  }
}
export const clean = (s, n) => typeof s === 'string' ? s.replace(/[^\p{L}\p{N}\p{P}\p{Zs}\p{Sm}\p{Sc}]/gu, '').trim().slice(0, n) : '';
