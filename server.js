'use strict';
// bubbletea.fans – Grundgerüst v1 (Seiten, Login, Sessions, Admin-Panel)
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { DatabaseSync } = require('node:sqlite');
const theme = require('./theme.js');
const games = require('./games.js');
const { esc } = theme;

const PORT = Number(process.env.PORT || 3000);
const BASE = process.env.BASE_DOMAIN || 'bubbletea.fans';
const ADMIN_HOST = 'admin.' + BASE;
const ROOT = __dirname;
const DAY = 24 * 60 * 60 * 1000;
const SESSION_MS = 14 * DAY;
const ADMIN_SESSION_MS = 12 * 60 * 60 * 1000;
const COOKIE = 'bt_session';
const NAME_RE = /^[A-Za-z0-9_.-]{3,32}$/;

/* ---------- Datenbank ---------- */
const DATA_DIR = path.join(ROOT, 'data');
fs.mkdirSync(DATA_DIR, { recursive: true });
const db = new DatabaseSync(path.join(DATA_DIR, 'bubbletea.db'));
db.exec(`
PRAGMA journal_mode = WAL;
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL UNIQUE COLLATE NOCASE,
  pass_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'user',
  active INTEGER NOT NULL DEFAULT 1,
  created_at INTEGER NOT NULL,
  expires_at INTEGER
);
CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL,
  scope TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);
`);

/* ---------- Helfer ---------- */
const sha = s => crypto.createHash('sha256').update(s).digest('hex');
const pwOk = (pw, role) => pw.length >= (role === 'admin' ? 12 : 8) && pw.length <= 200;

function hashPw(pw) {
  const salt = crypto.randomBytes(16);
  return salt.toString('hex') + ':' + crypto.scryptSync(pw, salt, 64).toString('hex');
}
function checkPw(pw, stored) {
  const [s, h] = stored.split(':');
  const calc = crypto.scryptSync(pw, Buffer.from(s, 'hex'), 64);
  const exp = Buffer.from(h, 'hex');
  return exp.length === calc.length && crypto.timingSafeEqual(calc, exp);
}
const DUMMY_HASH = hashPw('dummy-passwort-fuer-gleiche-laufzeit');

function parseCookies(h) {
  const o = {};
  if (!h) return o;
  for (const part of h.split(';')) {
    const i = part.indexOf('=');
    if (i < 0) continue;
    o[part.slice(0, i).trim()] = part.slice(i + 1).trim();
  }
  return o;
}
function clientIp(req) {
  const x = req.headers['x-forwarded-for'];
  if (x) return x.split(',')[0].trim();
  return req.socket.remoteAddress || '?';
}
function readForm(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', c => {
      size += c.length;
      if (size > 10240) { reject(new Error('Anfrage zu groß')); req.destroy(); return; }
      chunks.push(c);
    });
    req.on('end', () => resolve(new URLSearchParams(Buffer.concat(chunks).toString('utf8'))));
    req.on('error', reject);
  });
}
function sameOrigin(req) {
  const host = (req.headers.host || '').toLowerCase();
  const src = req.headers.origin || req.headers.referer;
  if (!src) return false;
  try { return new URL(src).host.toLowerCase() === host; } catch { return false; }
}
function send(res, status, body, type = 'text/html; charset=utf-8') {
  res.writeHead(status, { 'Content-Type': type });
  res.end(body);
}
function redirect(res, loc) { res.writeHead(303, { Location: loc }); res.end(); }

/* ---------- Login-Bremse ---------- */
const FAIL_WINDOW = 10 * 60 * 1000;
const fails = new Map();
const limited = (key, max) => { const e = fails.get(key); return !!e && Date.now() - e.t < FAIL_WINDOW && e.n >= max; };
function addFail(key) {
  const e = fails.get(key);
  if (!e || Date.now() - e.t >= FAIL_WINDOW) fails.set(key, { n: 1, t: Date.now() });
  else e.n++;
}

/* ---------- Sessions ---------- */
function cookieHeader(req, scope, value, maxAgeSec) {
  const secure = req.headers['x-forwarded-proto'] === 'https' ? '; Secure' : '';
  return `${COOKIE}=${value}; Path=/; HttpOnly; SameSite=${scope === 'admin' ? 'Strict' : 'Lax'}; Max-Age=${maxAgeSec}${secure}`;
}
function getSession(req, scope) {
  const token = parseCookies(req.headers.cookie)[COOKIE];
  if (!token || token.length > 100) return null;
  const th = sha(token);
  const r = db.prepare(`SELECT s.expires_at AS sexp, u.id, u.name, u.role, u.active, u.expires_at AS uexp
    FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = ? AND s.scope = ?`).get(th, scope);
  if (!r) return null;
  const now = Date.now();
  if (r.sexp < now || !r.active || (r.uexp && r.uexp < now)) return null;
  if (scope === 'admin' && r.role !== 'admin') return null;
  return { userId: r.id, name: r.name, role: r.role, tokenHash: th };
}
function startSession(req, res, scope, userId) {
  const token = crypto.randomBytes(32).toString('base64url');
  const now = Date.now();
  const ttl = scope === 'admin' ? ADMIN_SESSION_MS : SESSION_MS;
  db.prepare('INSERT INTO sessions (token_hash,user_id,scope,created_at,expires_at) VALUES (?,?,?,?,?)')
    .run(sha(token), userId, scope, now, now + ttl);
  res.writeHead(303, { Location: '/', 'Set-Cookie': cookieHeader(req, scope, token, Math.floor(ttl / 1000)) });
  res.end();
}
function endSession(req, res, scope) {
  const token = parseCookies(req.headers.cookie)[COOKIE];
  if (token) db.prepare('DELETE FROM sessions WHERE token_hash = ? AND scope = ?').run(sha(token), scope);
  res.writeHead(303, { Location: '/', 'Set-Cookie': cookieHeader(req, scope, '', 0) });
  res.end();
}
function killSessions(userId, exceptHash) {
  if (exceptHash) db.prepare('DELETE FROM sessions WHERE user_id = ? AND token_hash <> ?').run(userId, exceptHash);
  else db.prepare('DELETE FROM sessions WHERE user_id = ?').run(userId);
}
// prüft Name + Passwort, liefert {userId} oder {error}
async function checkLogin(req, scope) {
  const f = await readForm(req);
  const name = (f.get('name') || '').trim().slice(0, 64);
  const pw = (f.get('password') || '').slice(0, 200);
  const ip = clientIp(req);
  const k1 = 'ip:' + ip, k2 = 'u:' + ip + '|' + name.toLowerCase();
  if (limited(k1, 20) || limited(k2, 5)) return { error: 'Zu viele Versuche. Bitte in 10 Minuten erneut versuchen.' };
  const u = db.prepare('SELECT * FROM users WHERE name = ?').get(name);
  const ok = checkPw(pw, u ? u.pass_hash : DUMMY_HASH);
  const valid = u && ok && (scope !== 'admin' || u.role === 'admin');
  if (!valid) { addFail(k1); addFail(k2); return { error: 'Name oder Passwort falsch.' }; }
  // Kontostatus erst nach richtigem Passwort verraten, sonst ließen sich Namen ausprobieren
  if (!u.active) return { error: 'Dein Konto ist gesperrt.' };
  if (u.expires_at && u.expires_at <= Date.now()) {
    const seit = new Date(u.expires_at).toLocaleDateString('de-DE', { timeZone: 'Europe/Berlin', day: '2-digit', month: '2-digit', year: 'numeric' });
    return { error: `Dein Konto ist seit dem ${seit} ungültig.` };
  }
  fails.delete(k2);
  return { userId: u.id };
}

/* ---------- Seiten-Vorlagen ---------- */
const page = (req, title, body, noindex) => theme.sitePage({ title, body, noindex, cookie: req.headers.cookie });
const message = (req, title, text, noindex) => page(req, title, `<div class="box center"><h1>${esc(title)}</h1>${text ? `<p>${text}</p>` : ''}<div class="row"><a class="btn" href="/?hub=1">Zur Startseite</a></div></div>`, noindex);
// Design-Umschalter auf der Login-Seite: speichert in denselben Einstellungen wie die Startseite
const THEME_SWITCH = `<div class="seg" id="th"><button type="button" data-v="light">Hell</button><button type="button" data-v="dark">Dunkel</button><button type="button" data-v="auto">Auto</button></div>
<script>(function(){var K="hhh_set",r=document.documentElement,S={},bs=[].slice.call(document.querySelectorAll("#th button"));
try{S=JSON.parse(localStorage.getItem(K)||"{}")}catch(e){}
function apply(v){if(v==="light"||v==="dark")r.setAttribute("data-theme",v);else r.removeAttribute("data-theme");bs.forEach(function(b){b.className=b.dataset.v===v?"on":""})}
function cookie(v){var c={};try{var m=/(?:^|; )hhh_cfg=([^;]*)/.exec(document.cookie);if(m)c=JSON.parse(decodeURIComponent(m[1]))}catch(e){}c.theme=v;document.cookie="hhh_cfg="+encodeURIComponent(JSON.stringify(c))+"; Path=/; Max-Age=31536000; SameSite=Lax"+(location.protocol==="https:"?"; Secure":"")}
bs.forEach(function(b){b.onclick=function(){S.theme=b.dataset.v;try{localStorage.setItem(K,JSON.stringify(S))}catch(e){}cookie(S.theme);apply(S.theme)}});
var cur=S.theme||r.getAttribute("data-theme")||"auto";apply(cur);
if(S.accent&&/^#[0-9a-f]{6}$/i.test(S.accent)){r.style.setProperty("--accent",S.accent);r.style.setProperty("--accent-ink","#111")}
})();</script>`;
function loginPage(req, title, intro, error, admin) {
  return theme.sitePage({
    title, noindex: admin, cookie: req.headers.cookie, headerRight: admin ? '' : THEME_SWITCH,
    body: `<div class="box">${admin ? '' : content.bannerHtml(false)}<h1>${esc(title)}</h1>${intro ? `<p>${intro}</p>` : ''}${error ? `<div class="err">${esc(error)}</div>` : ''}
<form class="panel" method="post" action="/login"><label for="n">Name</label><input id="n" name="name" autocomplete="username" autocapitalize="none" required autofocus>
<label for="p">Passwort</label><input id="p" name="password" type="password" autocomplete="current-password" required>
<button type="submit">Anmelden</button></form><p class="back"><a href="/?hub=1">← Zurück</a></p></div>`
  });
}
const notFound = req => message(req, 'Nicht gefunden', 'Diese Seite gibt es hier nicht.');
const LEGAL = require('./legal.js');
const legalPage = (req, t) => page(req, t, LEGAL[t]());
const LOGIN_TEXT = 'Noch keinen Zugang? Frag einen Administrator, um einen zu bekommen.';
// Seite "Passwort ändern" (nur angemeldet)
function passwordPage(req, sess, state) {
  const min = sess.role === 'admin' ? 12 : 8;
  const note = {
    ok: ['ok', 'Passwort geändert. Auf anderen Geräten wurdest du abgemeldet.'],
    wrong: ['err', 'Das aktuelle Passwort stimmt nicht.'],
    short: ['err', `Das neue Passwort braucht mindestens ${min} Zeichen.`],
    mismatch: ['err', 'Die beiden neuen Passwörter sind nicht gleich.'],
    same: ['err', 'Das neue Passwort muss sich vom aktuellen unterscheiden.'],
    limit: ['err', 'Zu viele Versuche. Bitte in 10 Minuten erneut versuchen.']
  }[state];
  return page(req, 'Passwort ändern', `<div class="box"><h1>Passwort ändern</h1><p>Angemeldet als <b>${esc(sess.name)}</b>.</p>${note ? `<div class="${note[0]}">${note[1]}</div>` : ''}
<form class="panel" method="post" action="/konto/passwort"><label for="cur">Aktuelles Passwort</label><input id="cur" name="current" type="password" autocomplete="current-password" required autofocus>
<label for="new">Neues Passwort</label><input id="new" name="password" type="password" autocomplete="new-password" minlength="${min}" required>
<label for="rep">Neues Passwort wiederholen</label><input id="rep" name="repeat" type="password" autocomplete="new-password" minlength="${min}" required>
<button type="submit">Passwort ändern</button></form><p class="back"><a href="/?hub=1">← Zurück</a></p></div>`, true);
}
// Formular "Seite vorschlagen"
function wishPage(req, value, state) {
  const note = { ok: ['ok', 'Danke, dein Vorschlag ist angekommen.'], known: ['ok', 'Diese Seite ist schon verfügbar.'], bad: ['err', 'Bitte eine Adresse wie beispiel.de eingeben.'], limit: ['err', 'Gerade zu viele Vorschläge. Versuch es später nochmal.'] }[state];
  return page(req, 'Seite vorschlagen', `<div class="box"><h1>Seite vorschlagen</h1><p>Welche Seite fehlt dir?</p>${note ? `<div class="${note[0]}">${note[1]}</div>` : ''}
<form class="panel" method="post" action="/vorschlagen"><label for="s">Adresse</label><input id="s" name="site" placeholder="beispiel.de" maxlength="253" autocapitalize="none" autocomplete="off" value="${esc(value)}" required>
<button type="submit">Absenden</button></form><p class="back"><a href="/?hub=1">← Zurück</a></p></div>`, true);
}

/* ---------- Haupt-Seite (bubbletea.fans) ---------- */
async function siteApp(req, res, url) {
  const p = url.pathname;
  const sess = getSession(req, 'site');

  if (req.method === 'POST') {
    if (!sameOrigin(req)) return send(res, 403, message(req, 'Abgelehnt'));
    if (p === '/login') {
      const r = await checkLogin(req, 'site');
      if (r.error) return send(res, 401, loginPage(req, 'Anmelden', LOGIN_TEXT, r.error));
      return startSession(req, res, 'site', r.userId);
    }
    if (p === '/logout') return endSession(req, res, 'site');
    if (p === '/konto/passwort') {
      if (!sess) return redirect(res, '/login');
      const f = await readForm(req);
      const cur = (f.get('current') || '').slice(0, 200);
      const pw = (f.get('password') || '').slice(0, 200);
      const rep = (f.get('repeat') || '').slice(0, 200);
      const key = 'pw:' + sess.userId;
      if (limited(key, 5)) return send(res, 429, passwordPage(req, sess, 'limit'));
      const u = db.prepare('SELECT pass_hash FROM users WHERE id = ?').get(sess.userId);
      if (!u || !checkPw(cur, u.pass_hash)) { addFail(key); return send(res, 401, passwordPage(req, sess, 'wrong')); }
      if (pw !== rep) return send(res, 400, passwordPage(req, sess, 'mismatch'));
      if (!pwOk(pw, sess.role)) return send(res, 400, passwordPage(req, sess, 'short'));
      if (pw === cur) return send(res, 400, passwordPage(req, sess, 'same'));
      db.prepare('UPDATE users SET pass_hash = ? WHERE id = ?').run(hashPw(pw), sess.userId);
      killSessions(sess.userId, sess.tokenHash);
      fails.delete(key);
      return send(res, 200, passwordPage(req, sess, 'ok'));
    }
    if (p === '/vorschlagen') {
      const value = ((await readForm(req)).get('site') || '').trim().slice(0, 300);
      const key = 'wish:' + clientIp(req);
      if (limited(key, 5)) return send(res, 429, wishPage(req, value, 'limit'));
      const state = proxy.requestSite(value);
      if (state !== 'bad') addFail(key);
      return send(res, 200, wishPage(req, state === 'bad' ? value : '', state));
    }
    return send(res, 404, notFound(req));
  }

  if (req.method !== 'GET' && req.method !== 'HEAD') return send(res, 405, 'Method Not Allowed', 'text/plain');

  if (p === '/') {
    let html;
    try { html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8'); }
    catch { return send(res, 500, message(req, 'Fehler', 'index.html fehlt')); }
    res.setHeader('Cache-Control', 'no-store');
    return send(res, 200, proxy.decorateIndex(html, req));
  }
  if (p === '/games' || p.startsWith('/games/')) {
    res.setHeader('Cache-Control', 'no-store');
    // Ist der Gast-Zugang aus, lädt der Proxy für Gäste nichts – dann direkt zur Anmeldung
    if (!sess && !proxy.rules.guestsOn()) return redirect(res, '/login');
    if (p === '/games') return send(res, 200, games.overview(req));
    const game = games.get(p.slice(7));
    return game ? send(res, 200, games.play(req, game)) : send(res, 404, notFound(req));
  }
  if (p === '/api/me') {
    res.setHeader('Cache-Control', 'no-store');
    return send(res, 200, JSON.stringify(sess ? { loggedIn: true, name: sess.name } : { loggedIn: false }), 'application/json');
  }
  if (p === '/konto/passwort') {
    if (!sess) return redirect(res, '/login');
    res.setHeader('Cache-Control', 'no-store');
    return send(res, 200, passwordPage(req, sess, ''));
  }
  if (p === '/login') {
    if (sess) return send(res, 200, page(req, 'Angemeldet', `<div class="box center">${content.bannerHtml(true)}<h1>Angemeldet</h1><p>Du bist als <b>${esc(sess.name)}</b> angemeldet.</p>
<div class="row"><a class="btn" href="/?hub=1">Zur Startseite</a><a class="btn ghost" href="/konto/passwort">Passwort ändern</a><form method="post" action="/logout"><button class="ghost" type="submit">Abmelden</button></form></div></div>`));
    return send(res, 200, loginPage(req, 'Anmelden', LOGIN_TEXT));
  }
  if (p === '/vorschlagen') return send(res, 200, wishPage(req, (url.searchParams.get('s') || '').slice(0, 253), ''));
  if (p === '/impressum') return send(res, 200, legalPage(req, 'Impressum'));
  if (p === '/agb') return send(res, 200, legalPage(req, 'AGB'));
  if (p === '/datenschutz') return send(res, 200, legalPage(req, 'Datenschutz'));
  return send(res, 404, notFound(req));
}

/* ---------- Admin-Panel (admin.bubbletea.fans) ---------- */
async function adminApp(req, res, url) {
  res.setHeader('Content-Security-Policy', "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'");
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Referrer-Policy', 'same-origin');
  const p = url.pathname;
  const sess = getSession(req, 'admin');
  const LOGIN_INTRO = 'Nur für Administratoren.';

  if (req.method === 'POST') {
    if (!sameOrigin(req)) return send(res, 403, message(req, 'Abgelehnt', '', true));
    if (p === '/login') {
      const r = await checkLogin(req, 'admin');
      if (r.error) return send(res, 401, loginPage(req, 'Admin-Login', LOGIN_INTRO, r.error, true));
      return startSession(req, res, 'admin', r.userId);
    }
    if (!sess) return redirect(res, '/');
    if (p === '/logout') return endSession(req, res, 'admin');

    const f = await readForm(req);
    const done = code => redirect(res, admin.back(p, code));
    const code = proxy.adminPost(p, f) || content.adminPost(p, f);
    if (code) return done(code);
    if (p === '/users/create') {
      const name = (f.get('name') || '').trim();
      const pw = f.get('password') || '';
      const role = f.get('role') === 'admin' ? 'admin' : 'user';
      const days = parseInt(f.get('days') || '', 10);
      if (!NAME_RE.test(name)) return done('badname');
      if (!pwOk(pw, role)) return done('badpw');
      const exp = Number.isFinite(days) && days > 0 && days <= 3650 ? Date.now() + days * DAY : null;
      try {
        db.prepare('INSERT INTO users (name,pass_hash,role,active,created_at,expires_at) VALUES (?,?,?,1,?,?)')
          .run(name, hashPw(pw), role, Date.now(), exp);
      } catch (e) {
        if (/UNIQUE/i.test(String(e.message))) return done('exists');
        throw e;
      }
      return done('created');
    }
    if (p === '/users/toggle' || p === '/users/delete' || p === '/users/password') {
      const id = parseInt(f.get('id') || '', 10);
      const u = Number.isFinite(id) ? db.prepare('SELECT id,role,active FROM users WHERE id = ?').get(id) : null;
      if (!u) return done('bad');
      const self = u.id === sess.userId;
      if (p === '/users/toggle') {
        if (self) return done('self');
        db.prepare('UPDATE users SET active = ? WHERE id = ?').run(u.active ? 0 : 1, u.id);
        if (u.active) killSessions(u.id);
        return done('toggled');
      }
      if (p === '/users/delete') {
        if (self) return done('self');
        if (f.get('confirm') !== 'yes') return done('confirm');
        killSessions(u.id);
        db.prepare('DELETE FROM users WHERE id = ?').run(u.id);
        return done('deleted');
      }
      const pw = f.get('password') || '';
      if (!pwOk(pw, u.role)) return done('badpw');
      db.prepare('UPDATE users SET pass_hash = ? WHERE id = ?').run(hashPw(pw), u.id);
      killSessions(u.id, self ? sess.tokenHash : null);
      return done('pwset');
    }
    return send(res, 404, notFound(req));
  }

  if (req.method !== 'GET' && req.method !== 'HEAD') return send(res, 405, 'Method Not Allowed', 'text/plain');
  if (p === '/theme') {
    const v = ['light', 'dark'].includes(url.searchParams.get('v')) ? url.searchParams.get('v') : 'auto';
    const to = url.searchParams.get('back') || '/';
    const secure = req.headers['x-forwarded-proto'] === 'https' ? '; Secure' : '';
    res.writeHead(303, { Location: admin.isPage(to) ? to : '/', 'Set-Cookie': `hhh_cfg=${encodeURIComponent(JSON.stringify({ theme: v }))}; Path=/; Max-Age=31536000; SameSite=Lax${secure}` });
    return res.end();
  }
  if (admin.isPage(p)) {
    if (!sess) return p === '/' ? send(res, 200, loginPage(req, 'Admin-Login', LOGIN_INTRO, '', true)) : redirect(res, '/');
    return send(res, 200, admin.render(req, sess, url));
  }
  return send(res, 404, notFound(req));
}

/* ---------- Kommandozeile: node server.js adduser <name> <passwort> [user|admin] ---------- */
if (process.argv[2] === 'adduser') {
  const [name, pw, role = 'user'] = process.argv.slice(3);
  if (!name || !pw || !['user', 'admin'].includes(role) || !NAME_RE.test(name) || !pwOk(pw, role)) {
    console.error('Aufruf: node server.js adduser <name> <passwort> [user|admin]');
    console.error('Name: 3-32 Zeichen (A-Z a-z 0-9 _ . -). Passwort: mind. 8 Zeichen (Admin: mind. 12).');
    process.exit(1);
  }
  try {
    db.prepare('INSERT INTO users (name,pass_hash,role,active,created_at) VALUES (?,?,?,1,?)').run(name, hashPw(pw), role, Date.now());
    console.log('Benutzer ' + name + ' (' + role + ') angelegt.');
    process.exit(0);
  } catch (e) {
    console.error(/UNIQUE/i.test(String(e.message)) ? 'Name existiert bereits.' : e.message);
    process.exit(1);
  }
}

/* ---------- Proxy ---------- */
const content = require('./content.js')(db);
const proxy = require('./proxy.js')({ db, getSession, send, redirect, content });
const admin = require('./admin.js')({ db, content, rules: proxy.rules });

/* ---------- Server ---------- */
const server = http.createServer(async (req, res) => {
  try {
    const host = (req.headers.host || '').split(':')[0].toLowerCase();
    const url = new URL(req.url, 'http://x');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    if (req.headers['x-forwarded-proto'] === 'https') res.setHeader('Strict-Transport-Security', 'max-age=31536000');
    if (host === ADMIN_HOST) return await adminApp(req, res, url);
    if (proxy.wants(req, url)) return await proxy.handle(req, res, url);
    return await siteApp(req, res, url);
  } catch (e) {
    console.error(e);
    if (!res.headersSent) send(res, 500, message(req, 'Fehler', 'Etwas ist schiefgelaufen.', true));
    else res.end();
  }
});
setInterval(() => {
  db.prepare('DELETE FROM sessions WHERE expires_at < ?').run(Date.now());
  for (const [k, e] of fails) if (Date.now() - e.t >= FAIL_WINDOW) fails.delete(k);
}, 60 * 60 * 1000).unref();

proxy.tune(server);
server.on('upgrade', (req, socket, head) => {
  const host = (req.headers.host || '').split(':')[0].toLowerCase();
  if (host === ADMIN_HOST) return socket.destroy();
  proxy.upgrade(req, socket, head);
});
server.listen(PORT, '127.0.0.1', () => console.log('bubbletea.fans läuft auf 127.0.0.1:' + PORT));
