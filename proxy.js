'use strict';
// bubbletea.fans – Proxy-Anbindung: lädt den Proxy-Kern (proxy-core.js) und setzt die Zugangsprüfung davor
const http = require('node:http');
const { AsyncLocalStorage } = require('node:async_hooks');

module.exports = function init(D) {
  const { db, getSession, esc, page, send, redirect } = D;
  const als = new AsyncLocalStorage();
  process.on('unhandledRejection', e => console.error('unhandledRejection:', e));

  /* ---------- Datenbank ---------- */
  db.exec(`
CREATE TABLE IF NOT EXISTS wl_groups (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL UNIQUE COLLATE NOCASE, enabled INTEGER NOT NULL DEFAULT 1);
CREATE TABLE IF NOT EXISTS wl_hosts (id INTEGER PRIMARY KEY AUTOINCREMENT, group_id INTEGER NOT NULL, pattern TEXT NOT NULL, UNIQUE(group_id, pattern));
CREATE TABLE IF NOT EXISTS blocklist (id INTEGER PRIMARY KEY AUTOINCREMENT, pattern TEXT NOT NULL UNIQUE);
CREATE TABLE IF NOT EXISTS blocked_hosts (host TEXT PRIMARY KEY, n INTEGER NOT NULL, last INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS settings (k TEXT PRIMARY KEY, v TEXT NOT NULL);
`);
  const SEED = {
    'Suche': ['duckduckgo.com'],
    'CrazyGames': ['crazygames.com'],
    'Poki': ['poki.com', 'poki-gdn.com'],
    'TikTok': ['tiktok.com', 'tiktokcdn.com', 'tiktokcdn-us.com', 'tiktokv.com', 'byteoversea.com', 'ibytedtos.com', 'muscdn.com', 'ttwstatic.com'],
    'Discord': ['discord.com', 'discordapp.com', 'discordapp.net', 'discord.gg', 'discord.media', 'discordcdn.com'],
    'OnlineGames.io': ['onlinegames.io']
  };
  if (!db.prepare('SELECT 1 AS x FROM wl_groups LIMIT 1').get()) {
    const gi = db.prepare('INSERT INTO wl_groups (name) VALUES (?)');
    const hi = db.prepare('INSERT OR IGNORE INTO wl_hosts (group_id, pattern) VALUES (?, ?)');
    for (const [name, hosts] of Object.entries(SEED)) {
      const r = gi.run(name);
      for (const h of hosts) hi.run(Number(r.lastInsertRowid), h);
    }
  }

  /* ---------- Regeln (im Speicher) ---------- */
  let WL = [], BL = [], GUEST = true;
  function loadPolicy() {
    WL = db.prepare('SELECT h.pattern FROM wl_hosts h JOIN wl_groups g ON g.id = h.group_id WHERE g.enabled = 1').all().map(r => r.pattern);
    BL = db.prepare('SELECT pattern FROM blocklist').all().map(r => r.pattern);
    const s = db.prepare("SELECT v FROM settings WHERE k = 'guests'").get();
    GUEST = !s || s.v !== '0';
  }
  loadPolicy();
  const match = (host, list) => list.some(p => host === p || host.endsWith('.' + p));
  function verdict(host, loggedIn) {
    host = String(host || '').toLowerCase().replace(/\.$/, '');
    if (!host) return 'bad';
    if (match(host, BL)) return 'blocklist';
    if (loggedIn) return 'ok';
    if (!GUEST) return 'guests_off';
    return match(host, WL) ? 'ok' : 'guest';
  }
  function noteBlocked(host) {
    if (!host || host.length > 253) return;
    try {
      db.prepare('INSERT INTO blocked_hosts (host, n, last) VALUES (?, 1, ?) ON CONFLICT(host) DO UPDATE SET n = n + 1, last = excluded.last').run(host, Date.now());
    } catch {}
  }
  setInterval(() => {
    try { db.prepare('DELETE FROM blocked_hosts WHERE host NOT IN (SELECT host FROM blocked_hosts ORDER BY last DESC LIMIT 500)').run(); } catch {}
  }, 60 * 60 * 1000).unref();

  /* ---------- Sperrseite ---------- */
  function blockedPage(host, v) {
    const msg = v === 'blocklist' ? 'Diese Seite ist gesperrt.'
      : v === 'guests_off' ? 'Der Gast-Zugang ist im Moment ausgeschaltet. Bitte melde dich an.'
      : v === 'bad' ? 'Ungültige Adresse.'
      : 'Diese Seite ist ohne Zugang nicht freigeschaltet.';
    const login = (v === 'guest' || v === 'guests_off') ? '<p><a href="/login">Mit Zugang anmelden</a></p>' : '';
    return page('Nicht verfügbar', `<div class="wrap"><h1>Nicht verfügbar</h1><p><code>${esc(host || '?')}</code></p><p>${msg}</p>${login}<p><a href="/">← Zur Startseite</a></p></div>`, true);
  }
  function deny(req, res, host, v) {
    if (v === 'guest') noteBlocked(host);
    const dest = req.headers['sec-fetch-dest'];
    const nav = !dest || dest === 'document' || dest === 'iframe' || dest === 'frame';
    res.writeHead(403, {
      'Content-Type': nav ? 'text/html; charset=utf-8' : 'text/plain; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Hhh-Blocked': '1'
    });
    res.end(nav ? blockedPage(host, v) : 'Blocked');
  }
  function blockedResponse(input, host, v) {
    if (v === 'guest') noteBlocked(host);
    const r = new Response(blockedPage(host, v), { status: 403, headers: { 'content-type': 'text/html; charset=utf-8', 'x-hhh-blocked': '1' } });
    try { Object.defineProperty(r, 'url', { value: String(typeof input === 'string' || input instanceof URL ? input : input.url) }); } catch {}
    return r;
  }

  /* ---------- Zweite Absicherung: jeder Abruf des Proxy-Kerns wird geprüft ---------- */
  const realFetch = globalThis.fetch;
  globalThis.fetch = async function (input, init) {
    const ctx = als.getStore();
    if (!ctx) return realFetch.call(undefined, input, init);
    let host = '';
    try { host = new URL(typeof input === 'string' || input instanceof URL ? input : input.url).hostname; } catch {}
    const v = verdict(host, ctx.loggedIn);
    if (v !== 'ok') return blockedResponse(input, host.toLowerCase(), v);
    const r = await realFetch.call(undefined, input, init);
    try {
      const h2 = new URL(r.url).hostname;
      if (h2 && h2 !== host) {
        const v2 = verdict(h2, ctx.loggedIn);
        if (v2 !== 'ok') { try { if (r.body) r.body.cancel(); } catch {} return blockedResponse(input, h2.toLowerCase(), v2); }
      }
    } catch {}
    return r;
  };

  /* ---------- Proxy-Kern laden, ohne dass er selbst einen Port öffnet ---------- */
  let core = null;
  const realCreate = http.createServer;
  http.createServer = function (...a) {
    const s = realCreate.apply(http, a);
    if (!core) { core = s; s.listen = function () { return s; }; }
    return s;
  };
  let CX = {};
  try { CX = require('./proxy-core.js') || {}; } finally { http.createServer = realCreate; }
  if (!core) throw new Error('proxy-core.js hat keinen http-Server erzeugt (http.createServer nicht gefunden).');

  /* ---------- Anfragen ---------- */
  const OWN = new Set(['/', '/login', '/logout', '/api/me', '/impressum', '/agb', '/datenschutz']);
  const PROXY_RE = /^\/p\/(https?)\/([^/?#]+)/;
  const hostOf = (proto, part) => { try { return new URL(proto + '://' + part).hostname.toLowerCase(); } catch { return ''; } };

  function resolveQuery(q) {
    if (!q) return null;
    if (/^[a-z][a-z0-9+.-]*:\/\//i.test(q)) return q;
    if (!/\s/.test(q) && /^[^\s/]+\.[a-z]{2,}(:\d+)?([/?#].*)?$/i.test(q)) return 'https://' + q;
    return 'https://duckduckgo.com/html/?q=' + encodeURIComponent(q);
  }
  function go(req, res, url, ctx) {
    const t = resolveQuery((url.searchParams.get('q') || '').trim().slice(0, 2000));
    let u = null;
    try { u = t ? new URL(t) : null; } catch {}
    if (!u || !/^https?:$/.test(u.protocol)) return redirect(res, '/');
    const host = u.hostname.toLowerCase();
    const v = verdict(host, ctx.loggedIn);
    if (v !== 'ok') return deny(req, res, host, v);
    res.writeHead(302, { Location: '/p/' + u.protocol.slice(0, -1) + '/' + u.host + u.pathname + u.search + u.hash, 'Cache-Control': 'no-store' });
    res.end();
  }
  const ctxOf = req => { const s = getSession(req, 'site'); return { loggedIn: !!s, admin: !!s && s.role === 'admin' }; };

  async function handle(req, res, url) {
    const p = url.pathname;
    const ctx = ctxOf(req);
    if (p === '/go') return go(req, res, url, ctx);
    if (p === '/__dbg' && !ctx.admin) return send(res, 404, 'Not found', 'text/plain; charset=utf-8');
    const m = PROXY_RE.exec(p);
    if (m) {
      const host = hostOf(m[1], m[2]);
      const v = verdict(host, ctx.loggedIn);
      if (v !== 'ok') return deny(req, res, host, v);
    }
    res.removeHeader('X-Content-Type-Options'); // der Kern liefert Skripte mit falschem Dateityp bewusst ohne nosniff
    als.run(ctx, () => { core.emit('request', req, res); });
  }
  function upgrade(req, socket, head) {
    try {
      const url = new URL(req.url, 'http://x');
      if (url.pathname !== '/__ws') return socket.destroy();
      const ctx = ctxOf(req);
      let host = '';
      try { host = new URL(url.searchParams.get('url') || '').hostname.toLowerCase(); } catch {}
      const v = verdict(host, ctx.loggedIn);
      if (v !== 'ok') {
        if (v === 'guest') noteBlocked(host);
        socket.write('HTTP/1.1 403 Forbidden\r\nConnection: close\r\nContent-Length: 0\r\n\r\n');
        return socket.destroy();
      }
      als.run(ctx, () => { core.emit('upgrade', req, socket, head); });
    } catch { try { socket.destroy(); } catch {} }
  }
  function tune(server) {
    server.keepAliveTimeout = core.keepAliveTimeout;
    server.headersTimeout = core.headersTimeout;
    if (core.requestTimeout === 0) server.requestTimeout = 0;
  }

  /* ---------- Admin-Oberfläche ---------- */
  const AMSG = {
    wl_ok: ['ok', 'Gespeichert.'],
    wl_bad: ['err', 'Ungültige Eingabe (z. B. example.com).'],
    wl_exists: ['err', 'Gibt es schon.'],
    wl_confirm: ['err', 'Zum Löschen bitte das Häkchen setzen.']
  };
  const notice = code => (code && Object.hasOwn(AMSG, code)) ? `<div class="${AMSG[code][0]}">${esc(AMSG[code][1])}</div>` : '';
  const PAT_RE = /^[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)*\.[a-z]{2,}$/;
  function cleanPat(s) {
    s = String(s || '').trim().toLowerCase().replace(/^https?:\/\//, '').replace(/^\*\./, '').replace(/[/?#].*$/, '').replace(/:\d+$/, '');
    return PAT_RE.test(s) && s.length <= 253 ? s : null;
  }
  const INP = 'style="width:230px;padding:8px 14px;border-radius:999px"';

  function adminHtml() {
    const groups = db.prepare('SELECT id, name, enabled FROM wl_groups ORDER BY name').all();
    const hostsOf = db.prepare('SELECT id, pattern FROM wl_hosts WHERE group_id = ? ORDER BY pattern');
    const gcards = groups.map(g => {
      const hs = hostsOf.all(g.id).map(h => `<form method="post" action="/wl/host/remove" style="display:inline-flex;margin:0 8px 8px 0"><input type="hidden" name="id" value="${h.id}"><button class="ghost" type="submit" title="Entfernen">${esc(h.pattern)} ✕</button></form>`).join('');
      return `<div style="border:1px solid var(--line);border-radius:14px;padding:16px;margin-bottom:14px;background:var(--card)">
<div class="top"><b>${esc(g.name)}${g.enabled ? '' : ' (aus)'}</b><div class="acts">
<form method="post" action="/wl/group/toggle"><input type="hidden" name="id" value="${g.id}"><button class="ghost" type="submit">${g.enabled ? 'Ausschalten' : 'Einschalten'}</button></form>
<form method="post" action="/wl/group/delete"><input type="hidden" name="id" value="${g.id}"><label class="chk"><input type="checkbox" name="confirm" value="yes"> sicher</label><button class="ghost" type="submit">Gruppe löschen</button></form></div></div>
<div style="margin:12px 0 4px">${hs || '<span style="color:var(--muted)">Keine Domains</span>'}</div>
<form method="post" action="/wl/host/add" class="acts"><input type="hidden" name="group_id" value="${g.id}"><input name="pattern" placeholder="domain.com" autocapitalize="none" required ${INP}><button class="ghost" type="submit">Hinzufügen</button></form></div>`;
    }).join('');
    const bl = db.prepare('SELECT id, pattern FROM blocklist ORDER BY pattern').all().map(b => `<form method="post" action="/bl/remove" style="display:inline-flex;margin:0 8px 8px 0"><input type="hidden" name="id" value="${b.id}"><button class="ghost" type="submit" title="Entfernen">${esc(b.pattern)} ✕</button></form>`).join('');
    const opts = groups.map(g => `<option value="${g.id}">${esc(g.name)}</option>`).join('');
    const seen = db.prepare('SELECT host, n, last FROM blocked_hosts ORDER BY n DESC, last DESC LIMIT 30').all();
    const seenRows = seen.map(s => `<tr><td>${esc(s.host)}</td><td>${s.n}</td><td>${new Date(s.last).toISOString().slice(0, 16).replace('T', ' ')}</td><td class="acts"><form method="post" action="/seen/allow"><input type="hidden" name="host" value="${esc(s.host)}"><select name="group_id" style="width:auto;padding:8px 12px;border-radius:999px">${opts}</select><button class="ghost" type="submit">Freigeben</button></form></td></tr>`).join('');
    return `<h2>Gast-Zugang</h2>
<p>Gäste (ohne Anmeldung) dürfen nur freigegebene Seiten öffnen. Status: <b>${GUEST ? 'an' : 'AUS (alle Gäste gesperrt)'}</b></p>
<form method="post" action="/guest/toggle"><button class="ghost" type="submit">${GUEST ? 'Gast-Zugang ausschalten' : 'Gast-Zugang einschalten'}</button></form>
<h2>Freigegebene Seiten für Gäste</h2>
<p>Eine Domain gilt mit allen Unterdomains (crazygames.com erlaubt auch games.crazygames.com). Viele Seiten brauchen zusätzlich CDN-Domains, die du unten bei „Blockierte Gast-Hosts“ freigeben kannst.</p>
${gcards || '<p>Noch keine Gruppen.</p>'}
<form method="post" action="/wl/group/create" class="acts"><input name="name" placeholder="Neue Gruppe, z. B. Spiele" required maxlength="40" ${INP}><button class="ghost" type="submit">Gruppe anlegen</button></form>
<h2>Gesperrte Seiten (für alle)</h2>
<div style="margin-bottom:8px">${bl || '<span style="color:var(--muted)">Keine</span>'}</div>
<form method="post" action="/bl/add" class="acts"><input name="pattern" placeholder="domain.com" autocapitalize="none" required ${INP}><button class="ghost" type="submit">Sperren</button></form>
<h2>Blockierte Gast-Hosts</h2>
<p>Hosts, die Gäste zuletzt vergeblich aufgerufen haben (nur Host und Anzahl, keine IP-Adressen).</p>
<div class="tbl"><table><tr><th>Host</th><th>Anzahl</th><th>Zuletzt (UTC)</th><th>Aktion</th></tr>${seenRows || '<tr><td colspan="4">Noch nichts blockiert.</td></tr>'}</table></div>
<form method="post" action="/seen/clear" style="margin-top:12px"><button class="ghost" type="submit">Liste leeren</button></form>`;
  }

  function adminPost(p, f) {
    const id = parseInt(f.get('id') || f.get('group_id') || '', 10);
    const group = () => (Number.isFinite(id) ? db.prepare('SELECT id FROM wl_groups WHERE id = ?').get(id) : null);
    const mut = c => { loadPolicy(); return c; };
    switch (p) {
      case '/guest/toggle':
        db.prepare("INSERT INTO settings (k, v) VALUES ('guests', ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v").run(GUEST ? '0' : '1');
        return mut('wl_ok');
      case '/wl/group/create': {
        const n = (f.get('name') || '').trim().slice(0, 40);
        if (!n) return 'wl_bad';
        try { db.prepare('INSERT INTO wl_groups (name) VALUES (?)').run(n); } catch { return 'wl_exists'; }
        return mut('wl_ok');
      }
      case '/wl/group/toggle':
        if (!group()) return 'wl_bad';
        db.prepare('UPDATE wl_groups SET enabled = 1 - enabled WHERE id = ?').run(id);
        return mut('wl_ok');
      case '/wl/group/delete':
        if (!group()) return 'wl_bad';
        if (f.get('confirm') !== 'yes') return 'wl_confirm';
        db.prepare('DELETE FROM wl_hosts WHERE group_id = ?').run(id);
        db.prepare('DELETE FROM wl_groups WHERE id = ?').run(id);
        return mut('wl_ok');
      case '/wl/host/add': {
        const pat = cleanPat(f.get('pattern'));
        if (!pat || !group()) return 'wl_bad';
        db.prepare('INSERT OR IGNORE INTO wl_hosts (group_id, pattern) VALUES (?, ?)').run(id, pat);
        return mut('wl_ok');
      }
      case '/wl/host/remove':
        if (!Number.isFinite(id)) return 'wl_bad';
        db.prepare('DELETE FROM wl_hosts WHERE id = ?').run(id);
        return mut('wl_ok');
      case '/bl/add': {
        const pat = cleanPat(f.get('pattern'));
        if (!pat) return 'wl_bad';
        db.prepare('INSERT OR IGNORE INTO blocklist (pattern) VALUES (?)').run(pat);
        return mut('wl_ok');
      }
      case '/bl/remove':
        if (!Number.isFinite(id)) return 'wl_bad';
        db.prepare('DELETE FROM blocklist WHERE id = ?').run(id);
        return mut('wl_ok');
      case '/seen/allow': {
        const pat = cleanPat(f.get('host'));
        if (!pat || !group()) return 'wl_bad';
        db.prepare('INSERT OR IGNORE INTO wl_hosts (group_id, pattern) VALUES (?, ?)').run(id, pat);
        db.prepare("DELETE FROM blocked_hosts WHERE host = ? OR substr(host, -(length(?) + 1)) = '.' || ?").run(pat, pat, pat);
        return mut('wl_ok');
      }
      case '/seen/clear':
        db.prepare('DELETE FROM blocked_hosts').run();
        return 'wl_ok';
      default:
        return null;
    }
  }

  // Startseite: Verlauf ("Zuletzt besucht") und Banner aus dem Proxy-Kern einsetzen
  function decorateIndex(html, req) {
    let hist = '';
    let banner = '';
    try {
      const m = /(?:^|;\s*)hhh_h=([^;]*)/.exec(req.headers.cookie || '');
      if (CX.histHtml) hist = CX.histHtml(m ? m[1] : '');
    } catch {}
    try { if (CX.bannerHtml) banner = CX.bannerHtml(); } catch {}
    return html.replace('<!--BANNER-->', () => banner).replace('<!--HISTORY-->', () => hist);
  }

  return { wants: (req, url) => !OWN.has(url.pathname), handle, upgrade, tune, notice, adminHtml, adminPost, decorateIndex };
};
