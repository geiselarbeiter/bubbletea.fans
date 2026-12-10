'use strict';
// bubbletea.fans – Inhalte, die im Admin-Panel gepflegt werden: Infobanner und Seiten-Vorschläge für Gäste
const fs = require('node:fs');
const path = require('node:path');
const { esc } = require('./theme.js');

// Startliste der Vorschläge. Angezeigt wird nur, was für Gäste auch freigegeben ist.
const SEED = {
  'Suche': [['DuckDuckGo', 'https://duckduckgo.com/']],
  'CrazyGames': [
    ['CrazyGames', 'https://www.crazygames.com/'],
    ['CrazyGames: Action', 'https://www.crazygames.com/c/action'],
    ['CrazyGames: Autofahren', 'https://www.crazygames.com/c/driving'],
    ['CrazyGames: Shooter', 'https://www.crazygames.com/c/shooting'],
    ['CrazyGames: .io-Spiele', 'https://www.crazygames.com/c/io'],
    ['CrazyGames: 2 Spieler', 'https://www.crazygames.com/multiplayer?tab=2-player'],
    ['CrazyGames: Multiplayer', 'https://www.crazygames.com/multiplayer'],
    ['CrazyGames: 3D', 'https://www.crazygames.com/t/3d'],
    ['CrazyGames: Battle', 'https://www.crazygames.com/t/battle'],
    ['CrazyGames: Crash', 'https://www.crazygames.com/t/crash']
  ],
  'Poki': [
    ['Poki', 'https://poki.com/de'],
    ['Poki: Beliebt', 'https://poki.com/en/popular'],
    ['Poki: Action', 'https://poki.com/en/action'],
    ['Poki: Abenteuer', 'https://poki.com/en/adventure'],
    ['Poki: Rennspiele', 'https://poki.com/en/racing'],
    ['Poki: Autospiele', 'https://poki.com/en/car'],
    ['Poki: Sport', 'https://poki.com/en/sports'],
    ['Poki: Geschicklichkeit', 'https://poki.com/en/skill'],
    ['Poki: Laufspiele', 'https://poki.com/de/laufen'],
    ['Poki: 2 Spieler', 'https://poki.com/de/2-spieler']
  ],
  'OnlineGames.io': [
    ['OnlineGames.io', 'https://www.onlinegames.io/'],
    ['OnlineGames: Beste Spiele', 'https://www.onlinegames.io/best-games/'],
    ['OnlineGames: Rennspiele', 'https://www.onlinegames.io/t/racing/'],
    ['OnlineGames: Autos', 'https://www.onlinegames.io/t/car/'],
    ['OnlineGames: 2 Spieler', 'https://www.onlinegames.io/t/2-player/'],
    ['OnlineGames: Multiplayer', 'https://www.onlinegames.io/t/multiplayer/'],
    ['OnlineGames: Strategie', 'https://www.onlinegames.io/t/strategy/'],
    ['OnlineGames: .io-Spiele', 'https://www.onlinegames.io/t/io-games/']
  ],
  'Social': [
    ['TikTok', 'https://www.tiktok.com/'],
    ['TikTok: Entdecken', 'https://www.tiktok.com/explore'],
    ['Discord', 'https://discord.com/app']
  ]
};

const TYPES = { info: 'Info', warn: 'Warnung', alert: 'Wichtig' };
const AUDIENCES = { all: 'Alle', guest: 'Nur Gäste', user: 'Nur Angemeldete' };

function webUrl(s) {
  s = String(s || '').trim();
  if (!s || s.length > 500) return null;
  if (!/^[a-z][a-z0-9+.-]*:/i.test(s)) s = 'https://' + s;
  try {
    const u = new URL(s);
    return /^https?:$/.test(u.protocol) && u.hostname.includes('.') ? u.href : null;
  } catch { return null; }
}

module.exports = function init(db) {
  db.exec(`
CREATE TABLE IF NOT EXISTS banners (id INTEGER PRIMARY KEY AUTOINCREMENT, type TEXT NOT NULL DEFAULT 'info', title TEXT NOT NULL DEFAULT '', text TEXT NOT NULL DEFAULT '',
  link TEXT NOT NULL DEFAULT '', link_text TEXT NOT NULL DEFAULT '', audience TEXT NOT NULL DEFAULT 'all', active INTEGER NOT NULL DEFAULT 1, until INTEGER);
CREATE TABLE IF NOT EXISTS suggestions (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, url TEXT NOT NULL UNIQUE, category TEXT NOT NULL DEFAULT '');
CREATE TABLE IF NOT EXISTS settings (k TEXT PRIMARY KEY, v TEXT NOT NULL);
`);

  /* ---------- Einmalige Erstbefüllung ---------- */
  const once = (key, fn) => {
    if (db.prepare('SELECT 1 AS x FROM settings WHERE k = ?').get(key)) return;
    fn();
    db.prepare("INSERT INTO settings (k, v) VALUES (?, '1')").run(key);
  };
  once('seed_suggestions', () => {
    const ins = db.prepare('INSERT OR IGNORE INTO suggestions (name, url, category) VALUES (?, ?, ?)');
    for (const [category, list] of Object.entries(SEED)) for (const [name, url] of list) ins.run(name, url, category);
  });
  // eine vorhandene banner.json (alte Methode) wird übernommen
  once('import_banner_json', () => {
    try {
      let j = JSON.parse(fs.readFileSync(path.join(__dirname, 'banner.json'), 'utf8'));
      for (const b of [].concat(j)) {
        if (!b || !(b.title || b.text)) continue;
        db.prepare('INSERT INTO banners (type, title, text, link, link_text, active) VALUES (?,?,?,?,?,?)')
          .run(TYPES[b.type] ? b.type : 'info', String(b.title || '').slice(0, 80), String(b.text || '').slice(0, 400),
            webUrl(b.link) || '', String(b.linkText || '').slice(0, 40), b.enabled === false ? 0 : 1);
      }
    } catch {}
  });

  /* ---------- Banner ---------- */
  const banners = () => db.prepare('SELECT * FROM banners ORDER BY id DESC').all();
  function renderBanner(b) {
    let link = '';
    if (b.link) {
      let href = b.link;
      if (!href.startsWith('/')) { const u = new URL(href); href = '/p/' + u.protocol.slice(0, -1) + '/' + u.host + u.pathname + u.search + u.hash; }
      link = `<a href="${esc(href)}">${esc(b.link_text || 'Mehr')}</a>`;
    }
    return `<div class="banner ${esc(b.type)}">${b.title ? `<b>${esc(b.title)}</b>` : ''}${b.text ? `<span>${esc(b.text)}</span>` : ''}${link}</div>`;
  }
  const isLive = b => !!b.active && (!b.until || b.until > Date.now());
  function bannerHtml(loggedIn) {
    return banners().filter(b => isLive(b) && (b.audience === 'all' || b.audience === (loggedIn ? 'user' : 'guest'))).slice(0, 5).map(renderBanner).join('');
  }
  function saveBanner(f) {
    const title = (f.get('title') || '').trim().slice(0, 80);
    const text = (f.get('text') || '').trim().slice(0, 400);
    if (!title && !text) return 'banner_empty';
    const raw = (f.get('link') || '').trim();
    const link = !raw ? '' : /^\/(?!\/)/.test(raw) ? raw.slice(0, 500) : webUrl(raw);
    if (link === null) return 'banner_link';
    const day = f.get('until') || '';
    const until = /^\d{4}-\d{2}-\d{2}$/.test(day) ? Date.parse(day + 'T23:59:59') || null : null;
    const values = [TYPES[f.get('type')] ? f.get('type') : 'info', title, text, link, (f.get('link_text') || '').trim().slice(0, 40),
      AUDIENCES[f.get('audience')] ? f.get('audience') : 'all', until];
    const id = parseInt(f.get('id') || '', 10);
    if (Number.isFinite(id)) db.prepare('UPDATE banners SET type=?, title=?, text=?, link=?, link_text=?, audience=?, until=? WHERE id=?').run(...values, id);
    else db.prepare('INSERT INTO banners (type, title, text, link, link_text, audience, until) VALUES (?,?,?,?,?,?,?)').run(...values);
    return 'saved';
  }

  /* ---------- Vorschläge ---------- */
  const suggestions = () => db.prepare('SELECT * FROM suggestions ORDER BY category COLLATE NOCASE, id').all();
  function addSuggestion(name, url, category) {
    const u = webUrl(url);
    name = String(name || '').trim().slice(0, 60);
    if (!u || !name) return 'sug_bad';
    const r = db.prepare('INSERT OR IGNORE INTO suggestions (name, url, category) VALUES (?,?,?)').run(name, u, String(category || '').trim().slice(0, 40));
    return r.changes ? 'saved' : 'sug_exists';
  }

  // Formulare aus dem Admin-Panel; gibt einen Meldungs-Code zurück oder null (Pfad gehört nicht hierher)
  function adminPost(p, f) {
    const id = parseInt(f.get('id') || '', 10);
    switch (p) {
      case '/banner/save':
        return saveBanner(f);
      case '/banner/toggle':
        if (!Number.isFinite(id)) return 'bad';
        db.prepare('UPDATE banners SET active = 1 - active WHERE id = ?').run(id);
        return 'saved';
      case '/banner/delete':
        if (!Number.isFinite(id)) return 'bad';
        if (f.get('confirm') !== 'yes') return 'confirm';
        db.prepare('DELETE FROM banners WHERE id = ?').run(id);
        return 'removed';
      case '/sug/add':
        return addSuggestion(f.get('name'), f.get('url'), f.get('category'));
      case '/sug/remove':
        if (!Number.isFinite(id)) return 'bad';
        db.prepare('DELETE FROM suggestions WHERE id = ?').run(id);
        return 'removed';
      default:
        return null;
    }
  }

  return { TYPES, AUDIENCES, banners, bannerHtml, renderBanner, isLive, suggestions, addSuggestion, adminPost };
};
