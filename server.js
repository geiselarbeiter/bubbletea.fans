'use strict';
// bubbletea.fans – Grundgerüst v1 (Seiten, Login, Sessions, Admin-Panel)
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { DatabaseSync } = require('node:sqlite');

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
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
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
  const valid = u && ok && u.active && (!u.expires_at || u.expires_at > Date.now()) && (scope !== 'admin' || u.role === 'admin');
  if (!valid) { addFail(k1); addFail(k2); return { error: 'Name oder Passwort falsch.' }; }
  fails.delete(k2);
  return { userId: u.id };
}

/* ---------- Seiten-Vorlagen ---------- */
const CSS = `
:root{--bg:#fafaf8;--ink:#111;--muted:#7a7a75;--line:#e6e6e1;--card:#fff}
@media(prefers-color-scheme:dark){:root{--bg:#0e0e0d;--ink:#f2f2ee;--muted:#8a8a84;--line:#242422;--card:#141413}}
*{box-sizing:border-box;margin:0;padding:0}
body{font-family:Inter,"Helvetica Neue",Helvetica,Arial,system-ui,sans-serif;background:var(--bg);color:var(--ink);min-height:100vh;padding:32px 20px;-webkit-font-smoothing:antialiased}
.wrap{max-width:520px;margin:8vh auto}
.wrap.wide{max-width:1040px;margin:3vh auto}
h1{font-weight:500;letter-spacing:-.03em;font-size:1.8rem;margin-bottom:10px}
h2{font-weight:500;font-size:1.1rem;margin:34px 0 12px}
p{color:var(--muted);margin-bottom:16px;line-height:1.55}
a{color:var(--ink)}
label{display:block;font-size:.72rem;letter-spacing:.08em;text-transform:uppercase;color:var(--muted);margin:16px 0 8px}
input,select{width:100%;font:inherit;color:var(--ink);background:var(--card);border:1px solid var(--line);border-radius:14px;padding:13px 16px;outline:none}
input:focus,select:focus{border-color:var(--ink)}
input[type=checkbox]{width:auto;padding:0}
button{font:inherit;font-size:.9rem;padding:12px 22px;border-radius:999px;border:1px solid var(--ink);background:var(--ink);color:var(--bg);cursor:pointer;margin-top:20px}
button.ghost{background:var(--card);color:var(--ink);border-color:var(--line);margin-top:0;padding:8px 14px}
button.ghost:hover{border-color:var(--ink)}
.err,.ok{background:var(--card);border-radius:14px;padding:12px 16px;margin-bottom:16px;border:1px solid}
.err{border-color:#c0392b;color:#c0392b}
.ok{border-color:#2e8b57;color:#2e8b57}
.top{display:flex;justify-content:space-between;align-items:center;gap:12px}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:0 14px;align-items:end}
.tbl{overflow-x:auto}
table{width:100%;border-collapse:collapse;font-size:.9rem}
th,td{text-align:left;padding:12px 10px;border-bottom:1px solid var(--line);vertical-align:top;white-space:nowrap}
th{color:var(--muted);font-weight:500;font-size:.72rem;letter-spacing:.08em;text-transform:uppercase}
.acts form{display:inline-flex;gap:6px;align-items:center;margin:0 10px 6px 0}
.acts input[type=password]{width:170px;padding:8px 14px;border-radius:999px}
.chk{display:inline-flex;align-items:center;gap:6px;margin:0;text-transform:none;letter-spacing:0;font-size:.85rem}
code{background:var(--card);border:1px solid var(--line);border-radius:8px;padding:2px 8px;word-break:break-all}
`;
function page(title, body, noindex) {
  return `<!doctype html><html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">${noindex ? '<meta name="robots" content="noindex,nofollow">' : ''}<title>${esc(title)}</title><style>${CSS}</style></head><body>${body}</body></html>`;
}
function loginPage(title, intro, error, noindex) {
  return page(title, `<div class="wrap"><h1>${esc(title)}</h1><p>${intro}</p>${error ? `<div class="err">${esc(error)}</div>` : ''}
<form method="post" action="/login"><label for="n">Name</label><input id="n" name="name" autocomplete="username" autocapitalize="none" required>
<label for="p">Passwort</label><input id="p" name="password" type="password" autocomplete="current-password" required>
<button type="submit">Anmelden</button></form><p style="margin-top:28px"><a href="/">← Zurück</a></p></div>`, noindex);
}
const notFound = () => page('Nicht gefunden', '<div class="wrap"><h1>Nicht gefunden</h1><p><a href="/">← Zur Startseite</a></p></div>');
const legalPage = t => page(t, `<div class="wrap"><h1>${esc(t)}</h1><p>Dieser Text wird noch erstellt und muss vor dem öffentlichen Start vorhanden sein.</p><p><a href="/">← Zurück</a></p></div>`);

/* ---------- Haupt-Seite (bubbletea.fans) ---------- */
async function siteApp(req, res, url) {
  const p = url.pathname;
  const sess = getSession(req, 'site');

  if (req.method === 'POST') {
    if (!sameOrigin(req)) return send(res, 403, page('Abgelehnt', '<div class="wrap"><h1>Abgelehnt</h1></div>'));
    if (p === '/login') {
      const r = await checkLogin(req, 'site');
      if (r.error) return send(res, 401, loginPage('Anmelden', 'Melde dich mit deinem Zugang an.', r.error));
      return startSession(req, res, 'site', r.userId);
    }
    if (p === '/logout') return endSession(req, res, 'site');
    return send(res, 404, notFound());
  }

  if (req.method !== 'GET' && req.method !== 'HEAD') return send(res, 405, 'Method Not Allowed', 'text/plain');

  if (p === '/') {
    let html;
    try { html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8'); }
    catch { return send(res, 500, page('Fehler', '<div class="wrap"><h1>index.html fehlt</h1></div>')); }
    res.setHeader('Cache-Control', 'no-store');
    return send(res, 200, proxy.decorateIndex(html, req));
  }
  if (p === '/api/me') {
    res.setHeader('Cache-Control', 'no-store');
    return send(res, 200, JSON.stringify(sess ? { loggedIn: true, name: sess.name } : { loggedIn: false }), 'application/json');
  }
  if (p === '/login') {
    if (sess) return send(res, 200, page('Angemeldet', `<div class="wrap"><h1>Angemeldet</h1><p>Du bist als <b>${esc(sess.name)}</b> angemeldet und hast vollen Zugriff.</p>
<form method="post" action="/logout"><button type="submit">Abmelden</button></form><p style="margin-top:28px"><a href="/">← Zurück</a></p></div>`));
    return send(res, 200, loginPage('Anmelden', 'Mit einem Zugang kannst du das ganze Internet über bubbletea.fans öffnen. Ohne Zugang sind nur ausgewählte Seiten verfügbar.'));
  }
  if (p === '/go') {
    const q = (url.searchParams.get('q') || '').slice(0, 500);
    const who = sess ? `Du bist als <b>${esc(sess.name)}</b> angemeldet (voller Zugriff).` : 'Du bist als Gast unterwegs (nur ausgewählte Seiten).';
    return send(res, 200, page('Proxy', `<div class="wrap"><h1>Proxy folgt</h1><p>${who}</p><p>Eingabe: <code>${esc(q)}</code></p><p>Der Proxy-Kern kommt im nächsten Schritt.</p><p><a href="/">← Zurück</a></p></div>`));
  }
  if (p === '/impressum') return send(res, 200, legalPage('Impressum'));
  if (p === '/agb') return send(res, 200, legalPage('AGB'));
  if (p === '/datenschutz') return send(res, 200, legalPage('Datenschutz'));
  return send(res, 404, notFound());
}

/* ---------- Admin-Panel (admin.bubbletea.fans) ---------- */
const MSG = {
  created: ['ok', 'Zugang angelegt.'],
  exists: ['err', 'Dieser Name ist schon vergeben.'],
  badname: ['err', 'Name: 3–32 Zeichen (Buchstaben, Zahlen, _ . -).'],
  badpw: ['err', 'Passwort zu kurz (Nutzer mind. 8, Admins mind. 12 Zeichen).'],
  toggled: ['ok', 'Status geändert.'],
  deleted: ['ok', 'Zugang gelöscht.'],
  pwset: ['ok', 'Passwort geändert, alte Sitzungen beendet.'],
  self: ['err', 'Das geht bei deinem eigenen Konto nicht.'],
  confirm: ['err', 'Zum Löschen bitte das Häkchen setzen.'],
  bad: ['err', 'Ungültige Anfrage.']
};
function dashboard(sess, code) {
  const m = MSG[code];
  const users = db.prepare('SELECT id,name,role,active,created_at,expires_at FROM users ORDER BY id').all();
  const now = Date.now();
  const day = ms => new Date(ms).toISOString().slice(0, 10);
  const rows = users.map(u => {
    const self = u.id === sess.userId;
    const status = !u.active ? 'gesperrt' : (u.expires_at && u.expires_at < now ? 'abgelaufen' : 'aktiv');
    const idf = `<input type="hidden" name="id" value="${u.id}">`;
    let acts = `<form method="post" action="/users/password">${idf}<input name="password" type="password" placeholder="neues Passwort" autocomplete="new-password" required><button class="ghost" type="submit">Passwort setzen</button></form>`;
    if (!self) {
      acts += `<form method="post" action="/users/toggle">${idf}<button class="ghost" type="submit">${u.active ? 'Sperren' : 'Entsperren'}</button></form>`;
      acts += `<form method="post" action="/users/delete">${idf}<label class="chk"><input type="checkbox" name="confirm" value="yes"> sicher</label><button class="ghost" type="submit">Löschen</button></form>`;
    }
    return `<tr><td>${esc(u.name)}${self ? ' (du)' : ''}</td><td>${esc(u.role)}</td><td>${status}</td><td>${day(u.created_at)}</td><td>${u.expires_at ? day(u.expires_at) : '–'}</td><td class="acts">${acts}</td></tr>`;
  }).join('');
  return page('Admin', `<div class="wrap wide">
<div class="top"><h1>🧋 Admin</h1><form method="post" action="/logout"><button class="ghost" type="submit">Abmelden (${esc(sess.name)})</button></form></div>
${m ? `<div class="${m[0]}">${esc(m[1])}</div>` : ''}
${proxy.notice(code)}<h2>Neuer Zugang</h2>
<form method="post" action="/users/create"><div class="grid">
<div><label for="cn">Name</label><input id="cn" name="name" autocapitalize="none" required></div>
<div><label for="cp">Passwort</label><input id="cp" name="password" type="password" autocomplete="new-password" required></div>
<div><label for="cr">Rolle</label><select id="cr" name="role"><option value="user">Nutzer</option><option value="admin">Admin</option></select></div>
<div><label for="cd">Gültig (Tage, leer = unbegrenzt)</label><input id="cd" name="days" type="number" min="1" max="3650"></div>
</div><button type="submit">Zugang anlegen</button></form>
<h2>Zugänge (${users.length})</h2>
<div class="tbl"><table><tr><th>Name</th><th>Rolle</th><th>Status</th><th>Erstellt</th><th>Läuft ab</th><th>Aktionen</th></tr>${rows}</table></div>
${proxy.adminHtml()}
</div>`, true);
}
async function adminApp(req, res, url) {
  res.setHeader('Content-Security-Policy', "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'");
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Referrer-Policy', 'same-origin');
  const p = url.pathname;
  const sess = getSession(req, 'admin');
  const LOGIN_INTRO = 'Nur für Administratoren.';

  if (req.method === 'POST') {
    if (!sameOrigin(req)) return send(res, 403, page('Abgelehnt', '<div class="wrap"><h1>Abgelehnt</h1></div>', true));
    if (p === '/login') {
      const r = await checkLogin(req, 'admin');
      if (r.error) return send(res, 401, loginPage('Admin-Login', LOGIN_INTRO, r.error, true));
      return startSession(req, res, 'admin', r.userId);
    }
    if (!sess) return redirect(res, '/');
    if (p === '/logout') return endSession(req, res, 'admin');

    const f = await readForm(req);
    const pc = proxy.adminPost(p, f);
    if (pc) return redirect(res, '/?m=' + pc);
    if (p === '/users/create') {
      const name = (f.get('name') || '').trim();
      const pw = f.get('password') || '';
      const role = f.get('role') === 'admin' ? 'admin' : 'user';
      const days = parseInt(f.get('days') || '', 10);
      if (!NAME_RE.test(name)) return redirect(res, '/?m=badname');
      if (!pwOk(pw, role)) return redirect(res, '/?m=badpw');
      const exp = Number.isFinite(days) && days > 0 && days <= 3650 ? Date.now() + days * DAY : null;
      try {
        db.prepare('INSERT INTO users (name,pass_hash,role,active,created_at,expires_at) VALUES (?,?,?,1,?,?)')
          .run(name, hashPw(pw), role, Date.now(), exp);
      } catch (e) {
        if (/UNIQUE/i.test(String(e.message))) return redirect(res, '/?m=exists');
        throw e;
      }
      return redirect(res, '/?m=created');
    }
    if (p === '/users/toggle' || p === '/users/delete' || p === '/users/password') {
      const id = parseInt(f.get('id') || '', 10);
      const u = Number.isFinite(id) ? db.prepare('SELECT id,role,active FROM users WHERE id = ?').get(id) : null;
      if (!u) return redirect(res, '/?m=bad');
      const self = u.id === sess.userId;
      if (p === '/users/toggle') {
        if (self) return redirect(res, '/?m=self');
        db.prepare('UPDATE users SET active = ? WHERE id = ?').run(u.active ? 0 : 1, u.id);
        if (u.active) killSessions(u.id);
        return redirect(res, '/?m=toggled');
      }
      if (p === '/users/delete') {
        if (self) return redirect(res, '/?m=self');
        if (f.get('confirm') !== 'yes') return redirect(res, '/?m=confirm');
        killSessions(u.id);
        db.prepare('DELETE FROM users WHERE id = ?').run(u.id);
        return redirect(res, '/?m=deleted');
      }
      const pw = f.get('password') || '';
      if (!pwOk(pw, u.role)) return redirect(res, '/?m=badpw');
      db.prepare('UPDATE users SET pass_hash = ? WHERE id = ?').run(hashPw(pw), u.id);
      killSessions(u.id, self ? sess.tokenHash : null);
      return redirect(res, '/?m=pwset');
    }
    return send(res, 404, notFound());
  }

  if (req.method !== 'GET' && req.method !== 'HEAD') return send(res, 405, 'Method Not Allowed', 'text/plain');
  if (p === '/') {
    if (!sess) return send(res, 200, loginPage('Admin-Login', LOGIN_INTRO, '', true));
    return send(res, 200, dashboard(sess, url.searchParams.get('m')));
  }
  return send(res, 404, notFound());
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
const proxy = require('./proxy.js')({ db, getSession, esc, page, send, redirect });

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
    if (!res.headersSent) send(res, 500, page('Fehler', '<div class="wrap"><h1>Fehler</h1><p>Etwas ist schiefgelaufen.</p></div>', true));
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
