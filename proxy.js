'use strict';
// bubbletea.fans – Proxy-Anbindung: lädt den Proxy-Kern (proxy-core.js) und setzt die Zugangsprüfung davor
const http = require('node:http');
const { AsyncLocalStorage } = require('node:async_hooks');
const theme = require('./theme.js');
const games = require('./games.js');
const { esc } = theme;

module.exports = function init(D) {
  const { db, getSession, send, redirect, content } = D;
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

  /* ---------- Namen, technische Domains, weitere beliebte Seiten, Wünsche ---------- */
  db.exec('CREATE TABLE IF NOT EXISTS site_requests (host TEXT PRIMARY KEY, n INTEGER NOT NULL, last INTEGER NOT NULL)');
  const cols = db.prepare('PRAGMA table_info(wl_hosts)').all().map(c => c.name);
  if (!cols.includes('label')) db.exec("ALTER TABLE wl_hosts ADD COLUMN label TEXT NOT NULL DEFAULT ''");
  if (!cols.includes('hidden')) db.exec('ALTER TABLE wl_hosts ADD COLUMN hidden INTEGER NOT NULL DEFAULT 0');
  const once = (key, fn) => {
    if (db.prepare('SELECT 1 AS x FROM settings WHERE k = ?').get(key)) return;
    fn();
    db.prepare("INSERT INTO settings (k, v) VALUES (?, '1')").run(key);
  };
  // technische Domains (Bilder, Videos, CDN) werden nicht als Vorschlag gezeigt
  once('wl_mark_technical', () => {
    const hide = db.prepare('UPDATE wl_hosts SET hidden = 1 WHERE pattern = ?');
    for (const h of ['poki-gdn.com', 'tiktokcdn.com', 'tiktokcdn-us.com', 'tiktokv.com', 'byteoversea.com', 'ibytedtos.com', 'muscdn.com', 'ttwstatic.com', 'discordapp.com', 'discordapp.net', 'discord.gg', 'discord.media', 'discordcdn.com']) hide.run(h);
  });
  // "Name=domain" = wird vorgeschlagen, nur "domain" = technisch nötig
  once('wl_popular_1', () => {
    const MORE = {
      'Videos & Musik': ['YouTube=youtube.com', 'youtu.be', 'googlevideo.com', 'ytimg.com', 'ggpht.com', 'Twitch=twitch.tv', 'ttvnw.net', 'jtvnw.net', 'Spotify=open.spotify.com', 'spotifycdn.com', 'scdn.co', 'SoundCloud=soundcloud.com', 'sndcdn.com'],
      'Wissen & Lernen': ['Wikipedia=wikipedia.org', 'wikimedia.org', 'Duolingo=duolingo.com', 'Quizlet=quizlet.com', 'Kahoot=kahoot.it', 'kahoot.com', 'GeoGebra=geogebra.org', 'Scratch=scratch.mit.edu', 'DeepL=deepl.com', 'LEO Wörterbuch=leo.org', 'Khan Academy=khanacademy.org', 'WolframAlpha=wolframalpha.com', 'GitHub=github.com', 'githubassets.com', 'githubusercontent.com', 'Stack Overflow=stackoverflow.com', 'sstatic.net'],
      'Mehr Spiele': ['Chess.com=chess.com', 'chesscomfiles.com', 'Lichess=lichess.org', 'GeoGuessr=geoguessr.com', 'GeoFS=geo-fs.com', 'Y8=y8.com', 'Miniclip=miniclip.com', 'Coolmath Games=coolmathgames.com', 'Newgrounds=newgrounds.com', 'ngfiles.com', 'itch.io=itch.io', 'itch.zone', 'Krunker=krunker.io', 'Slither.io=slither.io', 'Agar.io=agar.io', 'Skribbl=skribbl.io', 'Gartic Phone=garticphone.com', 'Shell Shockers=shellshock.io', 'Bloxd.io=bloxd.io', '1v1.LOL=1v1.lol'],
      'Social & Stöbern': ['Reddit=reddit.com', 'redd.it', 'redditstatic.com', 'redditmedia.com', 'Pinterest=pinterest.com', 'pinimg.com']
    };
    const group = db.prepare('INSERT OR IGNORE INTO wl_groups (name) VALUES (?)');
    const gid = db.prepare('SELECT id FROM wl_groups WHERE name = ?');
    const exists = db.prepare('SELECT 1 AS x FROM wl_hosts WHERE pattern = ?');
    const add = db.prepare('INSERT INTO wl_hosts (group_id, pattern, label, hidden) VALUES (?,?,?,?)');
    for (const [name, list] of Object.entries(MORE)) {
      group.run(name);
      for (const entry of list) {
        const [label, host] = entry.includes('=') ? entry.split('=') : ['', entry];
        if (!exists.get(host)) add.run(gid.get(name).id, host, label, label ? 0 : 1);
      }
    }
  });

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
  // Erlaubt- und Sperrliste gelten nur für das, was ein Nutzer selbst aufruft (Adressleiste, Link, Weiterleitung im Hauptfenster).
  // Was eine geöffnete Seite nachlädt (CDN, Skripte, Bilder, Frames, API, WebSocket), wird nicht dagegen geprüft (nav = false).
  // Der Schalter "Gast-Zugang aus" gilt weiterhin für alles.
  function verdict(host, loggedIn, nav = true) {
    host = String(host || '').toLowerCase().replace(/\.$/, '');
    if (!host) return 'bad';
    if (nav && match(host, BL)) return 'blocklist';
    if (loggedIn) return 'ok';
    if (!GUEST) return 'guests_off';
    if (!nav) return 'ok';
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
  function blockedPage(host, v, cookie) {
    const msg = v === 'bad' ? 'Ungültige Adresse.' : 'Diese Seite ist hier nicht verfügbar.';
    const wish = v === 'guest' ? `<a class="btn ghost" href="/vorschlagen?s=${encodeURIComponent(host)}">Seite vorschlagen</a>` : '';
    return theme.sitePage({
      title: 'Nicht verfügbar', noindex: true, cookie,
      body: `<div class="box center"><h1>Nicht verfügbar</h1><p><code>${esc(host || '?')}</code></p><p style="margin-top:12px">${msg}</p><div class="row"><a class="btn" href="/?hub=1">Zur Startseite</a>${wish}</div></div>`
    });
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
    res.end(nav ? blockedPage(host, v, req.headers.cookie) : 'Blocked');
  }
  function blockedResponse(input, host, v, cookie) {
    if (v === 'guest') noteBlocked(host);
    const r = new Response(blockedPage(host, v, cookie), { status: 403, headers: { 'content-type': 'text/html; charset=utf-8', 'x-hhh-blocked': '1' } });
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
    const v = verdict(host, ctx.loggedIn, ctx.nav);
    if (v !== 'ok') return blockedResponse(input, host.toLowerCase(), v, ctx.cookie);
    const r = await realFetch.call(undefined, input, init);
    try {
      const h2 = new URL(r.url).hostname;
      if (h2 && h2 !== host) {
        const v2 = verdict(h2, ctx.loggedIn, ctx.nav);
        if (v2 !== 'ok') { try { if (r.body) r.body.cancel(); } catch {} return blockedResponse(input, h2.toLowerCase(), v2, ctx.cookie); }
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
  const OWN = new Set(['/', '/login', '/logout', '/api/me', '/konto/passwort', '/impressum', '/agb', '/datenschutz', '/vorschlagen']);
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
  // Nutzer-Navigation = oberstes Fenster (Sec-Fetch-Dest: document). Frames, Skripte, Bilder, fetch/XHR und WebSockets sind Seiten-Abrufe.
  // Fehlt der Header (alte Browser, einfache Clients), wird vorsichtshalber wie eine Nutzer-Navigation geprüft.
  const isUserNav = req => { const d = req.headers['sec-fetch-dest']; return !d || d === 'document'; };
  const ctxOf = req => { const s = getSession(req, 'site'); return { loggedIn: !!s, admin: !!s && s.role === 'admin', cookie: req.headers.cookie, nav: isUserNav(req) }; };

  /* ---------- Lade-Protokoll /__laden: nur eigene Anfragen von Admins, nur im Arbeitsspeicher, ohne ?-Teil ---------- */
  const LOADS = [];
  function track(req, res, path) {
    const e = { t: Date.now(), path: path.slice(0, 220), dest: req.headers['sec-fetch-dest'] || '?', bytes: 0, end: 0, status: 0, state: 'offen' };
    LOADS.push(e);
    if (LOADS.length > 800) LOADS.shift();
    for (const k of ['write', 'end']) {
      const orig = res[k];
      res[k] = function (chunk, ...a) {
        if (chunk && typeof chunk !== 'function') e.bytes += Buffer.byteLength(chunk);
        return orig.call(this, chunk, ...a);
      };
    }
    res.on('close', () => { e.end = Date.now(); e.status = res.headersSent ? res.statusCode : 0; e.state = res.writableFinished ? 'fertig' : 'ABGEBROCHEN'; });
  }
  // WebSocket-Verbindungen: Antwort des Zielservers, Datenmenge und Dauer (ohne ?-Teil der Adresse)
  function trackWs(socket, target) {
    const u = new URL(target);
    const e = { t: Date.now(), path: 'WS ' + u.host + u.pathname.slice(0, 150), dest: 'websocket', bytes: 0, end: 0, status: 0, state: 'offen' };
    LOADS.push(e);
    if (LOADS.length > 800) LOADS.shift();
    const orig = socket.write;
    socket.write = function (chunk, ...a) {
      if (chunk && typeof chunk !== 'function') {
        if (!e.status) e.status = Number((/^HTTP\/1\.1 (\d{3})/.exec(String(chunk.slice(0, 20))) || [])[1]) || 0;
        e.bytes += Buffer.byteLength(chunk);
      }
      return orig.call(this, chunk, ...a);
    };
    socket.on('close', () => { e.end = Date.now(); e.state = e.status === 101 ? 'beendet' : 'ABGEBROCHEN'; });
  }
  function loadReport(res) {
    const now = Date.now();
    const line = e => [e.state === 'offen' && res ? 'OFFEN' : e.state, e.status || '-', (e.bytes / 1048576).toFixed(2) + ' MB', (((e.end || now) - e.t) / 1000).toFixed(1) + ' s', e.dest, e.path].join(' | ');
    const bad = LOADS.filter(e => (e.state !== 'fertig' || e.status >= 400) && e.dest !== 'websocket');
    const ws = LOADS.filter(e => e.dest === 'websocket');
    const big = LOADS.filter(e => e.bytes > 500000);
    const text = ['Stand | Status | Größe | Dauer | Art | Adresse', '', '== WebSockets ==', ...ws.map(line), '', '== Offen, abgebrochen oder Fehler ==', ...bad.map(line), '', '== Große Dateien ==', ...big.map(line), '', '== Letzte 150 ==', ...LOADS.slice(-150).map(line)].join('\n');
    send(res, 200, text, 'text/plain; charset=utf-8');
  }

  async function handle(req, res, url) {
    const p = url.pathname;
    const ctx = ctxOf(req);
    if (p === '/go') return go(req, res, url, ctx);
    if (p === '/__laden') {
      if (!ctx.admin) return send(res, 404, 'Not found', 'text/plain; charset=utf-8');
      if (url.searchParams.has('neu')) { LOADS.length = 0; return send(res, 200, 'Protokoll geleert. Jetzt das Spiel neu laden.', 'text/plain; charset=utf-8'); }
      return loadReport(res);
    }
    if (p === '/__dbg' && !ctx.admin) return send(res, 404, 'Not found', 'text/plain; charset=utf-8');
    const m = PROXY_RE.exec(p);
    if (m) {
      const host = hostOf(m[1], m[2]);
      const v = verdict(host, ctx.loggedIn, ctx.nav);
      if (v !== 'ok') return deny(req, res, host, v);
    }
    // Angaben für die Menüleiste, die der Kern in geöffnete Seiten einsetzt
    req.hhhBar = { ...theme.prefs(req.headers.cookie), guest: !ctx.loggedIn };
    if (!ctx.loggedIn) req.hhhBar.items = guestSuggestions().map(i => [i.name, i.host, i.url]);
    res.removeHeader('X-Content-Type-Options'); // der Kern liefert Skripte mit falschem Dateityp bewusst ohne nosniff
    if (ctx.admin && m) track(req, res, p);
    als.run(ctx, () => { core.emit('request', req, res); });
  }
  function upgrade(req, socket, head) {
    try {
      const url = new URL(req.url, 'http://x');
      if (url.pathname !== '/__ws') return socket.destroy();
      const ctx = ctxOf(req);
      let host = '';
      try { host = new URL(url.searchParams.get('url') || '').hostname.toLowerCase(); } catch {}
      const v = verdict(host, ctx.loggedIn, ctx.nav);
      if (v !== 'ok') {
        if (v === 'guest') noteBlocked(host);
        socket.write('HTTP/1.1 403 Forbidden\r\nConnection: close\r\nContent-Length: 0\r\n\r\n');
        return socket.destroy();
      }
      if (ctx.admin) trackWs(socket, url.searchParams.get('url'));
      als.run(ctx, () => { core.emit('upgrade', req, socket, head); });
    } catch { try { socket.destroy(); } catch {} }
  }
  function tune(server) {
    server.keepAliveTimeout = core.keepAliveTimeout;
    server.headersTimeout = core.headersTimeout;
    if (core.requestTimeout === 0) server.requestTimeout = 0;
  }

  /* ---------- Vorschläge für Gäste ---------- */
  function guestAllowed(u) {
    try { return verdict(new URL(u).hostname, false) === 'ok'; } catch { return false; }
  }
  // gepflegte Einträge plus automatisch jede freigegebene Domain, für die es noch keinen Eintrag gibt
  const bare = h => h.replace(/^www\./, '');
  const nameOf = host => { const p = host.split('.'); const n = p.length > 1 ? p[p.length - 2] : p[0]; return n.charAt(0).toUpperCase() + n.slice(1); };
  // Pro Seite (Host) gibt es nur einen Vorschlag: den mit dem kürzesten Pfad, also die Startseite.
  // Weitere Einträge derselben Seite (z. B. je Spielekategorie) bleiben gespeichert, werden aber nicht angezeigt.
  const pathWeight = u => { try { const x = new URL(u); return (x.pathname + x.search).replace(/\/+$/, '').length; } catch { return Infinity; } };
  function guestSuggestions() {
    const all = content.suggestions().filter(s => guestAllowed(s.url)).map(s => ({ name: s.name, url: s.url, category: s.category, host: bare(new URL(s.url).hostname) }));
    const best = new Map();
    for (const s of all) { const cur = best.get(s.host); if (!cur || pathWeight(s.url) < pathWeight(cur.url)) best.set(s.host, s); }
    const list = all.filter(s => best.get(s.host) === s);
    const have = new Set(list.map(i => i.host));
    const rows = db.prepare('SELECT h.pattern, h.label, g.name AS category FROM wl_hosts h JOIN wl_groups g ON g.id = h.group_id WHERE g.enabled = 1 AND h.hidden = 0 ORDER BY g.name, h.id').all();
    for (const r of rows) {
      const host = bare(r.pattern), url = 'https://' + r.pattern + '/';
      if (have.has(host) || !guestAllowed(url)) continue;
      have.add(host);
      list.push({ name: r.label || nameOf(host), url, category: r.category, host });
    }
    return list;
  }

  /* ---------- Seitenwünsche ---------- */
  // speichert nur die Domain und wie oft sie gewünscht wurde
  function requestSite(raw) {
    const host = cleanPat(raw);
    if (!host) return 'bad';
    const h = bare(host);
    if (match(h, BL)) return 'ok';
    if (match(h, WL)) return 'known';
    if (!db.prepare('SELECT 1 AS x FROM site_requests WHERE host = ?').get(h) && db.prepare('SELECT COUNT(*) AS c FROM site_requests').get().c >= 300) return 'ok';
    db.prepare('INSERT INTO site_requests (host, n, last) VALUES (?, 1, ?) ON CONFLICT(host) DO UPDATE SET n = n + 1, last = excluded.last').run(h, Date.now());
    return 'ok';
  }

  /* ---------- Regeln fürs Admin-Panel ---------- */
  const rules = {
    guestsOn: () => GUEST,
    guestAllowed,
    groups() {
      const hosts = db.prepare('SELECT id, pattern, hidden FROM wl_hosts WHERE group_id = ? ORDER BY pattern');
      return db.prepare('SELECT id, name, enabled FROM wl_groups ORDER BY name').all().map(g => ({ ...g, hosts: hosts.all(g.id) }));
    },
    blocklist: () => db.prepare('SELECT id, pattern FROM blocklist ORDER BY pattern').all(),
    requests: () => db.prepare('SELECT host, n, last FROM site_requests ORDER BY n DESC, last DESC').all(),
    visibleSuggestions: guestSuggestions
  };
  const PAT_RE = /^[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)*\.[a-z]{2,}$/;
  function cleanPat(s) {
    s = String(s || '').trim().toLowerCase().replace(/^https?:\/\//, '').replace(/^\*\./, '').replace(/[/?#].*$/, '').replace(/:\d+$/, '');
    return PAT_RE.test(s) && s.length <= 253 ? s : null;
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
        db.prepare('INSERT OR IGNORE INTO wl_hosts (group_id, pattern, hidden) VALUES (?, ?, ?)').run(id, pat, f.get('technical') === 'yes' ? 1 : 0);
        return mut('wl_ok');
      }
      case '/wl/host/remove':
        if (!Number.isFinite(id)) return 'wl_bad';
        db.prepare('DELETE FROM wl_hosts WHERE id = ?').run(id);
        return mut('wl_ok');
      case '/wl/host/show':
        // "technisch" nachträglich entfernen: die Domain erscheint dann auch bei den Vorschlägen
        if (!Number.isFinite(id)) return 'wl_bad';
        db.prepare('UPDATE wl_hosts SET hidden = 0 WHERE id = ?').run(id);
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
        db.prepare('INSERT OR IGNORE INTO wl_hosts (group_id, pattern, hidden) VALUES (?, ?, 1)').run(id, pat); // meist CDN-Domains
        db.prepare("DELETE FROM blocked_hosts WHERE host = ? OR substr(host, -(length(?) + 1)) = '.' || ?").run(pat, pat, pat);
        return mut('wl_ok');
      }
      case '/req/allow': {
        const pat = cleanPat(f.get('host'));
        if (!pat || !group()) return 'wl_bad';
        db.prepare('INSERT OR IGNORE INTO wl_hosts (group_id, pattern) VALUES (?, ?)').run(id, pat);
        db.prepare('DELETE FROM site_requests WHERE host = ?').run(pat);
        return mut('wl_ok');
      }
      case '/req/remove':
        db.prepare('DELETE FROM site_requests WHERE host = ?').run(String(f.get('host') || ''));
        return 'removed';
      case '/seen/clear':
        db.prepare('DELETE FROM blocked_hosts').run();
        return 'wl_ok';
      default:
        return null;
    }
  }

  // Vorschlagsliste: Kreis mit Buchstabe als Platzhalter, darüber das Favicon der Seite.
  // Das Favicon wird über den eigenen Proxy geladen (nicht direkt von der Zielseite oder einem Favicon-Dienst),
  // und die Seite blendet es erst ein, wenn es wirklich geladen ist.
  function suggestionList(emptyHtml) {
    const items = guestSuggestions().map(i => {
      let fav = '';
      try { const u = new URL(i.url); fav = `<img src="/p/${u.protocol.slice(0, -1)}/${esc(u.host)}/favicon.ico" alt="" loading="lazy" decoding="async">`; } catch {}
      return `<a class="gs-item" href="/go?q=${encodeURIComponent(i.url)}" data-s="${esc((i.name + ' ' + i.host + ' ' + i.category).toLowerCase())}"><i>${esc(i.name.charAt(0).toUpperCase())}${fav}</i><span><b>${esc(i.name)}</b><small>${esc(i.host)}</small></span></a>`;
    }).join('');
    return `<div class="gs-list" id="gl" hidden>${items}<p class="gs-empty" id="ge" hidden>${emptyHtml}</p></div>`;
  }
  // Gäste bekommen statt der freien Suchleiste eine Auswahl freigegebener Seiten (Enter tut dort nichts)
  function guestSearch() {
    if (!GUEST) return '<div class="gs"><p class="gs-note">Die Suche ist gerade nicht verfügbar.</p></div>';
    return `<div class="gs" id="gs"><input class="search" id="gq" type="text" placeholder="Seite suchen und auswählen" autocomplete="off" spellcheck="false" autocapitalize="none" aria-controls="gl" aria-expanded="false">
${suggestionList('Nichts gefunden. <a href="/vorschlagen">Seite vorschlagen</a>')}</div>`;
  }
  // Angemeldete behalten die echte Suchleiste (Adresse oder Suchbegriff, Enter öffnet), bekommen aber dieselben Vorschläge dazu
  function memberSearch(form) {
    return `<div class="gs" id="gs">${form}
${suggestionList('Keine passende Vorschlagsseite. Enter öffnet deine Eingabe.')}</div>`;
  }

  // Konto-Menü oben rechts: angemeldet = Benutzername mit Menü (Passwort ändern, Abmelden)
  function userMenu(name) {
    const n = esc(name);
    return `<div class="um"><button class="hbtn" id="ubtn" type="button" aria-haspopup="menu" aria-expanded="false" aria-controls="umenu"><span>${n}</span><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button>
<div class="menu" id="umenu" role="menu" hidden><div class="who"><small>Angemeldet als</small><b>${n}</b></div><a href="/konto/passwort" role="menuitem">Passwort ändern</a><form id="lo" method="post" action="/logout"><button type="submit" role="menuitem">Abmelden</button></form></div></div>`;
  }

  // Startseite: passende Suchleiste, Verlauf ("Zuletzt besucht"), Banner und Konto-Menü einsetzen
  function decorateIndex(html, req) {
    const ctx = ctxOf(req);
    const sess = getSession(req, 'site');
    if (sess) {
      const menu = userMenu(sess.name);
      html = html.replace(/<!--ACCOUNT-->[\s\S]*?<!--\/ACCOUNT-->/, () => menu);
    }
    let hist = '';
    try {
      const m = /(?:^|;\s*)hhh_h=([^;]*)/.exec(req.headers.cookie || '');
      if (CX.histHtml) hist = CX.histHtml(m ? m[1] : '');
    } catch {}
    if (!ctx.loggedIn) {
      const form = guestSearch();
      html = html.replace(/<!--SEARCH-->[\s\S]*?<!--\/SEARCH-->/, () => form);
    } else {
      html = html.replace(/<!--SEARCH-->([\s\S]*?)<!--\/SEARCH-->/, (_, form) => memberSearch(form));
    }
    const banner = content.bannerHtml(ctx.loggedIn);
    const gameRow = ctx.loggedIn || GUEST ? games.sectionHtml() : '';
    html = html.replace('<!--GAMES-->', () => gameRow);
    return html.replace('<!--BANNER-->', () => (banner ? `<div class="banners">${banner}</div>` : '')).replace('<!--HISTORY-->', () => hist);
  }

  return { wants: (req, url) => !OWN.has(url.pathname) && !games.owns(req, url), handle, upgrade, tune, rules, adminPost, decorateIndex, requestSite };
};
