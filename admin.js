'use strict';
// bubbletea.fans – Oberfläche des Admin-Panels (Seitenmenü + ein Bereich pro Seite). Kommt ohne JavaScript aus.
const theme = require('./theme.js');
const { esc } = theme;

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
  bad: ['err', 'Ungültige Anfrage.'],
  saved: ['ok', 'Gespeichert.'],
  removed: ['ok', 'Entfernt.'],
  wl_ok: ['ok', 'Gespeichert.'],
  wl_bad: ['err', 'Ungültige Eingabe (z. B. example.com).'],
  wl_exists: ['err', 'Gibt es schon.'],
  wl_confirm: ['err', 'Zum Löschen bitte das Häkchen setzen.'],
  banner_empty: ['err', 'Bitte Titel oder Text angeben.'],
  banner_link: ['err', 'Der Link ist ungültig.'],
  sug_bad: ['err', 'Bitte Name und eine gültige Adresse angeben.'],
  sug_exists: ['err', 'Diese Adresse ist schon in den Vorschlägen.']
};

const NAV = [
  ['', [['/', 'Übersicht']]],
  ['Zugriff', [['/users', 'Zugänge'], ['/guests', 'Gast-Zugang'], ['/suggestions', 'Vorschläge'], ['/blocklist', 'Sperrliste'], ['/requests', 'Seitenwünsche'], ['/seen', 'Blockierte Anfragen']]],
  ['Inhalte', [['/banner', 'Infobanner']]]
];

const CSS = `
.adm{display:grid;grid-template-columns:248px minmax(0,1fr);min-height:100vh}
.side{border-right:1px solid var(--line);padding:26px 16px;display:flex;flex-direction:column;gap:4px;position:sticky;top:0;height:100vh;overflow:auto}
.side .logo{padding:0 12px;margin-bottom:18px}
.side nav{display:flex;flex-direction:column;gap:2px}
.side .grp{font-size:.68rem;letter-spacing:.12em;text-transform:uppercase;color:var(--muted);padding:18px 12px 6px}
.side nav a{display:flex;justify-content:space-between;align-items:center;gap:8px;padding:9px 12px;border-radius:999px;text-decoration:none;color:var(--muted);font-size:.9rem;white-space:nowrap}
.side nav a:hover{color:var(--ink);background:var(--card)}
.side nav a.on{background:var(--accent);color:var(--accent-ink)}
.side .foot{margin-top:auto;padding:18px 4px 0;display:flex;flex-direction:column;gap:12px;align-items:flex-start;font-size:.82rem;color:var(--muted)}
.content{padding:34px 40px 80px;width:100%;max-width:1080px}
.head{margin-bottom:24px}
.head p{margin-top:6px;max-width:68ch}
.card{background:var(--card);border:1px solid var(--line);border-radius:18px;padding:22px;margin-bottom:18px}
.card>h2{margin-bottom:14px}
.card input,.card select,.card textarea{background:var(--bg)}
.cardhead{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:14px}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:16px;margin-bottom:18px}
.stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:14px;margin-bottom:18px}
.stat{background:var(--card);border:1px solid var(--line);border-radius:18px;padding:18px 20px;text-decoration:none;color:var(--ink)}
.stat:hover{border-color:var(--ink)}
.stat b{display:block;font-size:2rem;font-weight:500;letter-spacing:-.04em;line-height:1.2}
.stat span{display:block;font-size:.72rem;letter-spacing:.08em;text-transform:uppercase;color:var(--muted)}
.stat small{color:var(--muted);font-size:.8rem}
.tbl{overflow-x:auto}
table{width:100%;border-collapse:collapse;font-size:.9rem}
th,td{text-align:left;padding:12px 10px;border-bottom:1px solid var(--line);vertical-align:top}
tr:last-child td{border-bottom:0}
th{color:var(--muted);font-weight:500;font-size:.68rem;letter-spacing:.08em;text-transform:uppercase}
.inline{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
.inline input,.inline select{width:auto;min-width:0;flex:1 1 170px;max-width:280px;padding:8px 15px;border-radius:999px}
.inline input[type=checkbox]{flex:none;width:auto}
.chips{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:14px}
.chips button{background:var(--bg)}
.chk{display:inline-flex;align-items:center;gap:6px;margin:0;text-transform:none;letter-spacing:0;font-size:.82rem;color:var(--muted)}
.pill{display:inline-block;font-size:.72rem;border:1px solid var(--line);border-radius:999px;padding:2px 10px;color:var(--muted);white-space:nowrap}
.pill.good{color:#2e8b57;border-color:#2e8b57}
.pill.bad{color:#c62828;border-color:#c62828}
td details{margin:0;font-size:.85rem}
td summary{padding:2px 0;color:var(--ink)}
td details .inline{margin-top:10px}
.empty{color:var(--muted);font-size:.9rem}
.muted{color:var(--muted);font-size:.82rem}
@media(max-width:820px){
  .adm{display:block}
  .side{position:static;height:auto;border-right:0;border-bottom:1px solid var(--line);padding:18px 14px 12px}
  .side nav{flex-direction:row;overflow-x:auto}
  .side .grp{display:none}
  .side .foot{margin-top:6px;flex-direction:row;flex-wrap:wrap;align-items:center}
  .content{padding:24px 16px 60px}
}
`;

module.exports = function init({ db, content, rules }) {
  const day = ms => new Date(ms).toISOString().slice(0, 10);
  const hidden = (n, v) => `<input type="hidden" name="${n}" value="${esc(v)}">`;
  const form = (action, inner, cls) => `<form method="post" action="${action}"${cls ? ` class="${cls}"` : ''}>${inner}</form>`;
  const btn = (action, fields, label, cls = 'ghost') => form(action, Object.entries(fields).map(([k, v]) => hidden(k, v)).join('') + `<button class="${cls}" type="submit">${label}</button>`);
  const delForm = (action, id, label = 'Löschen') => form(action, `${hidden('id', id)}<label class="chk"><input type="checkbox" name="confirm" value="yes"> sicher</label><button class="ghost danger" type="submit">${label}</button>`, 'inline');
  const head = (title, text) => `<div class="head"><h1>${title}</h1>${text ? `<p>${text}</p>` : ''}</div>`;
  const options = (map, sel) => Object.entries(map).map(([k, v]) => `<option value="${esc(k)}"${String(k) === String(sel) ? ' selected' : ''}>${esc(v)}</option>`).join('');
  const table = (cols, rows, empty) => rows.length
    ? `<div class="tbl"><table><tr>${cols.map(c => `<th>${c}</th>`).join('')}</tr>${rows.join('')}</table></div>`
    : `<p class="empty">${empty}</p>`;
  const allUsers = () => db.prepare('SELECT id,name,role,active,created_at,expires_at FROM users ORDER BY id').all();
  const status = u => !u.active ? ['bad', 'gesperrt'] : (u.expires_at && u.expires_at < Date.now() ? ['bad', 'abgelaufen'] : ['good', 'aktiv']);
  const seen = limit => db.prepare('SELECT host, n, last FROM blocked_hosts ORDER BY n DESC, last DESC LIMIT ?').all(limit);

  const PAGES = {
    '/'() {
      const users = allUsers();
      const live = content.banners().filter(content.isLive);
      const wishes = rules.requests();
      const stat = (href, label, value, sub) => `<a class="stat" href="${href}"><span>${label}</span><b>${value}</b><small>${sub}</small></a>`;
      const groups = rules.groups();
      const top = seen(5);
      return head('Übersicht', 'Der aktuelle Stand auf einen Blick.') + `<div class="stats">
${stat('/users', 'Zugänge', users.length, `${users.filter(u => status(u)[1] === 'aktiv').length} aktiv · ${users.filter(u => u.role === 'admin').length} Admin`)}
${stat('/guests', 'Gast-Zugang', rules.guestsOn() ? 'An' : 'Aus', `${groups.filter(g => g.enabled).length} von ${groups.length} Gruppen aktiv`)}
${stat('/suggestions', 'Vorschläge', rules.visibleSuggestions().length, 'für Gäste sichtbar')}
${stat('/requests', 'Seitenwünsche', wishes.length, 'offen')}
${stat('/banner', 'Infobanner', live.length, live.length === 1 ? 'wird angezeigt' : 'werden angezeigt')}
</div><div class="card"><div class="cardhead"><h2>Häufig blockiert</h2><a class="btn ghost" href="/seen">Alle ansehen</a></div>
${table(['Host', 'Anzahl'], top.map(s => `<tr><td>${esc(s.host)}</td><td>${s.n}</td></tr>`), 'Noch nichts blockiert.')}</div>`;
    },

    '/users'(sess, q) {
      const needle = (q.get('q') || '').trim().toLowerCase();
      const users = allUsers();
      const rows = users.filter(u => !needle || u.name.toLowerCase().includes(needle)).map(u => {
        const self = u.id === sess.userId;
        const [cls, label] = status(u);
        const manage = form('/users/password', `${hidden('id', u.id)}<input name="password" type="password" placeholder="neues Passwort" autocomplete="new-password" required><button class="ghost" type="submit">Passwort setzen</button>`, 'inline')
          + (self ? '' : `<div class="inline">${btn('/users/toggle', { id: u.id }, u.active ? 'Sperren' : 'Entsperren')}${delForm('/users/delete', u.id)}</div>`);
        return `<tr><td><b>${esc(u.name)}</b>${self ? ' <span class="muted">(du)</span>' : ''}<div class="muted">seit ${day(u.created_at)}</div></td><td>${u.role === 'admin' ? 'Admin' : 'Nutzer'}</td><td><span class="pill ${cls}">${label}</span></td><td>${u.expires_at ? day(u.expires_at) : '–'}</td><td><details><summary>Verwalten</summary>${manage}</details></td></tr>`;
      });
      return head('Zugänge', 'Wer sich anmelden darf. Angemeldete Nutzer erreichen alle Seiten außer den gesperrten.') + `
<div class="card"><h2>Neuer Zugang</h2><form method="post" action="/users/create"><div class="grid">
<div><label for="cn">Name</label><input id="cn" name="name" autocapitalize="none" required></div>
<div><label for="cp">Passwort</label><input id="cp" name="password" type="password" autocomplete="new-password" required></div>
<div><label for="cr">Rolle</label><select id="cr" name="role"><option value="user">Nutzer</option><option value="admin">Admin</option></select></div>
<div><label for="cd">Gültig (Tage, leer = immer)</label><input id="cd" name="days" type="number" min="1" max="3650"></div>
</div><button type="submit">Zugang anlegen</button></form></div>
<div class="card"><div class="cardhead"><h2>Alle Zugänge (${users.length})</h2><form method="get" action="/users" class="inline"><input name="q" placeholder="Name suchen" value="${esc(needle)}"><button class="ghost" type="submit">Suchen</button></form></div>
${table(['Name', 'Rolle', 'Status', 'Läuft ab', 'Aktionen'], rows, 'Kein passender Zugang.')}</div>`;
    },

    '/guests'() {
      const on = rules.guestsOn();
      const cards = rules.groups().map(g => `<div class="card"><div class="cardhead"><h2>${esc(g.name)} <span class="pill ${g.enabled ? 'good' : 'bad'}">${g.enabled ? 'an' : 'aus'}</span></h2>
<div class="inline">${btn('/wl/group/toggle', { id: g.id }, g.enabled ? 'Ausschalten' : 'Einschalten')}${delForm('/wl/group/delete', g.id, 'Gruppe löschen')}</div></div>
<div class="chips">${g.hosts.map(h => btn('/wl/host/remove', { id: h.id }, esc(h.pattern) + (h.hidden ? ' <span class="muted">· technisch</span>' : '') + ' ✕')).join('') || '<span class="empty">Keine Domains</span>'}</div>
${g.hosts.some(h => h.hidden) ? `<details><summary>Technische Domains als nicht-technisch markieren</summary><div class="chips">${g.hosts.filter(h => h.hidden).map(h => btn('/wl/host/show', { id: h.id }, esc(h.pattern))).join('')}</div></details>` : ''}
${form('/wl/host/add', `${hidden('group_id', g.id)}<input name="pattern" placeholder="domain.com" autocapitalize="none" required><button class="ghost" type="submit">Hinzufügen</button><label class="chk"><input type="checkbox" name="technical" value="yes"> nur technisch (nicht vorschlagen)</label>`, 'inline')}</div>`).join('');
      return head('Gast-Zugang', 'Welche Seiten Gäste ohne Anmeldung öffnen dürfen. Eine Domain gilt mit allen Unterdomains. Was eine erlaubte Seite selbst nachlädt (CDN, Skripte, Bilder, Frames), muss nicht eingetragen werden.') + `
<div class="card"><div class="cardhead" style="margin:0"><h2>Gäste sind <span class="pill ${on ? 'good' : 'bad'}">${on ? 'zugelassen' : 'alle gesperrt'}</span></h2>${btn('/guest/toggle', {}, on ? 'Gast-Zugang ausschalten' : 'Gast-Zugang einschalten')}</div></div>
${cards || '<p class="empty">Noch keine Gruppen.</p>'}
<div class="card"><h2>Neue Gruppe</h2>${form('/wl/group/create', '<input name="name" placeholder="z. B. Spiele" required maxlength="40"><button class="ghost" type="submit">Gruppe anlegen</button>', 'inline')}</div>`;
    },

    '/suggestions'() {
      const sugs = content.suggestions();
      const cats = [...new Set(sugs.map(s => s.category).filter(Boolean))];
      const shown = new Set(rules.visibleSuggestions().map(i => i.url));
      const rows = sugs.map(s => {
        const ok = rules.guestAllowed(s.url);
        const [cls, label] = !ok ? ['bad', 'nicht freigegeben'] : shown.has(s.url) ? ['good', 'sichtbar'] : ['', 'ausgeblendet (Seite schon vorhanden)'];
        return `<tr><td><b>${esc(s.name)}</b><div class="muted">${esc(s.url)}</div></td><td>${esc(s.category || '–')}</td><td><span class="pill ${cls}">${label}</span></td><td>${btn('/sug/remove', { id: s.id }, 'Entfernen', 'ghost danger')}</td></tr>`;
      });
      return head('Vorschläge', 'Jede freigegebene Domain erscheint automatisch unter der Suchleiste (außer „technisch“). Pro Seite wird nur ein Vorschlag gezeigt, nämlich der mit dem kürzesten Pfad (die Startseite). Hier ergänzt du zusätzliche Einträge mit eigenem Namen oder direktem Link.') + `
<div class="card"><h2>Neuer Vorschlag</h2><form method="post" action="/sug/add"><div class="grid">
<div><label for="sn">Name</label><input id="sn" name="name" maxlength="60" required></div>
<div><label for="su">Adresse</label><input id="su" name="url" placeholder="https://…" autocapitalize="none" required></div>
<div><label for="sc">Kategorie</label><input id="sc" name="category" maxlength="40" list="cats"><datalist id="cats">${cats.map(c => `<option value="${esc(c)}">`).join('')}</datalist></div>
</div><button type="submit">Hinzufügen</button></form></div>
<div class="card"><h2>Eigene Einträge (${sugs.length})</h2>${table(['Name', 'Kategorie', 'Status', ''], rows, 'Noch keine Vorschläge.')}</div>`;
    },

    '/requests'() {
      const opts = rules.groups().map(g => `<option value="${g.id}">${esc(g.name)}</option>`).join('');
      const rows = rules.requests().map(r => `<tr><td>${esc(r.host)}</td><td>${r.n}</td><td>${day(r.last)}</td><td><div class="inline">${form('/req/allow', `${hidden('host', r.host)}<select name="group_id">${opts}</select><button class="ghost" type="submit">Freigeben</button>`, 'inline')}${btn('/req/remove', { host: r.host }, 'Ablehnen', 'ghost danger')}</div></td></tr>`);
      return head('Seitenwünsche', 'Von Besuchern vorgeschlagene Seiten. Gespeichert werden nur Domain, Anzahl und Datum.') + `<div class="card">${table(['Domain', 'Anzahl', 'Zuletzt', 'Aktion'], rows, 'Keine offenen Wünsche.')}</div>`;
    },

    '/blocklist'() {
      const list = rules.blocklist();
      return head('Sperrliste', 'Diese Domains lassen sich für niemanden direkt öffnen, auch nicht für angemeldete Nutzer. Was eine geöffnete Seite selbst nachlädt, wird nicht geprüft.') + `
<div class="card"><h2>Domain sperren</h2>${form('/bl/add', '<input name="pattern" placeholder="domain.com" autocapitalize="none" required><button type="submit">Sperren</button>', 'inline')}</div>
<div class="card"><h2>Gesperrt (${list.length})</h2><div class="chips" style="margin:0">${list.map(b => btn('/bl/remove', { id: b.id }, esc(b.pattern) + ' ✕')).join('') || '<span class="empty">Keine</span>'}</div></div>`;
    },

    '/seen'() {
      const opts = rules.groups().map(g => `<option value="${g.id}">${esc(g.name)}</option>`).join('');
      const rows = seen(50).map(s => `<tr><td>${esc(s.host)}</td><td>${s.n}</td><td>${new Date(s.last).toISOString().slice(0, 16).replace('T', ' ')}</td><td>${form('/seen/allow', `${hidden('host', s.host)}<select name="group_id">${opts}</select><button class="ghost" type="submit">Freigeben</button>`, 'inline')}</td></tr>`);
      return head('Blockierte Anfragen', 'Seiten, die Gäste vergeblich aufrufen wollten (nur Host und Anzahl, keine IP-Adressen). Was eine erlaubte Seite selbst nachlädt (z. B. von einem CDN), wird nicht blockiert und taucht hier nicht auf.') + `
<div class="card">${table(['Host', 'Anzahl', 'Zuletzt (UTC)', 'Freigeben in'], rows, 'Noch nichts blockiert.')}</div>
${rows.length ? btn('/seen/clear', {}, 'Liste leeren') : ''}`;
    },

    '/banner'(sess, q) {
      const list = content.banners();
      const edit = list.find(b => b.id === Number(q.get('edit'))) || { type: 'info', audience: 'all', title: '', text: '', link: '', link_text: '', until: null };
      const editor = `<div class="card"><h2>${edit.id ? 'Banner bearbeiten' : 'Neues Banner'}</h2><form method="post" action="/banner/save">${edit.id ? hidden('id', edit.id) : ''}
<div class="grid"><div><label for="bt">Art</label><select id="bt" name="type">${options(content.TYPES, edit.type)}</select></div>
<div><label for="ba">Sichtbar für</label><select id="ba" name="audience">${options(content.AUDIENCES, edit.audience)}</select></div>
<div><label for="bu">Anzeigen bis (optional)</label><input id="bu" name="until" type="date" value="${edit.until ? day(edit.until) : ''}"></div></div>
<div class="grid"><div><label for="bh">Titel</label><input id="bh" name="title" maxlength="80" value="${esc(edit.title)}"></div></div>
<div style="margin-bottom:18px"><label for="bx">Text</label><textarea id="bx" name="text" maxlength="400">${esc(edit.text)}</textarea></div>
<div class="grid"><div><label for="bl">Link (optional)</label><input id="bl" name="link" value="${esc(edit.link)}" autocapitalize="none" placeholder="https://… oder /login"></div>
<div><label for="bk">Link-Text</label><input id="bk" name="link_text" maxlength="40" value="${esc(edit.link_text)}" placeholder="Mehr"></div></div>
<div class="inline"><button type="submit">${edit.id ? 'Änderungen speichern' : 'Banner veröffentlichen'}</button>${edit.id ? '<a class="btn ghost" href="/banner">Abbrechen</a>' : ''}</div></form></div>`;
      const items = list.map(b => {
        const live = content.isLive(b);
        return `<div class="card"><div class="cardhead"><div class="inline"><span class="pill ${live ? 'good' : 'bad'}">${live ? 'online' : b.active ? 'abgelaufen' : 'aus'}</span><span class="muted">${content.AUDIENCES[b.audience]}${b.until ? ' · bis ' + day(b.until) : ''}</span></div>
<div class="inline"><a class="btn ghost" href="/banner?edit=${b.id}">Bearbeiten</a>${btn('/banner/toggle', { id: b.id }, b.active ? 'Ausschalten' : 'Einschalten')}${delForm('/banner/delete', b.id)}</div></div>
<div style="pointer-events:none">${content.renderBanner(b)}</div></div>`;
      }).join('');
      return head('Infobanner', 'Hinweise auf der Startseite und der Login-Seite. Höchstens fünf werden gleichzeitig angezeigt.') + editor + (items || '<p class="empty">Noch keine Banner.</p>');
    }
  };

  function render(req, sess, url) {
    const p = url.pathname;
    if (!Object.hasOwn(PAGES, p)) return null;
    const code = url.searchParams.get('m');
    const m = code && Object.hasOwn(MSG, code) ? MSG[code] : null;
    const mode = theme.prefs(req.headers.cookie).theme;
    const nav = NAV.map(([group, links]) => (group ? `<div class="grp">${group}</div>` : '') + links.map(([href, label]) => `<a href="${href}"${href === p ? ' class="on" aria-current="page"' : ''}>${label}</a>`).join('')).join('');
    const seg = [['light', 'Hell'], ['dark', 'Dunkel'], ['auto', 'Auto']].map(([v, l]) => `<a href="/theme?v=${v}&amp;back=${esc(p)}"${v === mode ? ' class="on"' : ''}>${l}</a>`).join('');
    return theme.doc({
      title: 'Admin', noindex: true, cookie: req.headers.cookie, css: CSS,
      body: `<div class="adm"><aside class="side"><a class="logo" href="/"><i></i>bubbletea.fans</a><nav>${nav}</nav>
<div class="foot"><div class="seg">${seg}</div><span>Angemeldet als ${esc(sess.name)}</span>${btn('/logout', {}, 'Abmelden')}</div></aside>
<div class="content">${m ? `<div class="${m[0]}">${m[1]}</div>` : ''}${PAGES[p](sess, url.searchParams)}</div></div>`
    });
  }

  // wohin nach dem Absenden eines Formulars
  const SECTION = [['/users/', '/users'], ['/guest/', '/guests'], ['/wl/', '/guests'], ['/sug/', '/suggestions'], ['/bl/', '/blocklist'], ['/req/', '/requests'], ['/seen/', '/seen'], ['/banner/', '/banner']];
  const back = (p, code) => ((SECTION.find(([pre]) => p.startsWith(pre)) || [, '/'])[1]) + '?m=' + code;

  return { render, back, isPage: p => Object.hasOwn(PAGES, p) };
};
