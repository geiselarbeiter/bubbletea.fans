'use strict';
// bubbletea.fans – gemeinsames Design für Login, Fehlerseiten, Sperrseite, Admin-Panel und Proxy-Leiste

const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// Einstellungen aus dem Cookie hhh_cfg (Design, Akzentfarbe, Schriftgröße)
function prefs(cookieHeader) {
  let j = {};
  try {
    const m = /(?:^|;\s*)hhh_cfg=([^;]*)/.exec(cookieHeader || '');
    if (m) j = JSON.parse(decodeURIComponent(m[1])) || {};
  } catch {}
  const fs = Number(j.fs);
  return {
    theme: j.theme === 'light' || j.theme === 'dark' ? j.theme : 'auto',
    accent: /^#[0-9a-f]{6}$/i.test(j.accent) ? j.accent : 'ink',
    fs: fs >= 0.9 && fs <= 1.2 ? fs : 1
  };
}
function htmlAttrs(cookieHeader) {
  const p = prefs(cookieHeader);
  const style = (p.accent !== 'ink' ? `--accent:${p.accent};--accent-ink:#111;` : '') + (p.fs !== 1 ? `--fs:${p.fs};` : '');
  return (p.theme !== 'auto' ? ` data-theme="${p.theme}"` : '') + (style ? ` style="${style}"` : '');
}

const LIGHT = '--bg:#fafaf8;--ink:#111111;--muted:#7a7a75;--line:#e6e6e1;--card:#ffffff';
const DARK = '--bg:#0e0e0d;--ink:#f2f2ee;--muted:#8a8a84;--line:#242422;--card:#141413';

const CSS = `
:root{color-scheme:light;${LIGHT};--accent:var(--ink);--accent-ink:var(--bg);--fs:1}
:root[data-theme=dark]{color-scheme:dark;${DARK}}
@media(prefers-color-scheme:dark){:root:not([data-theme=light]){color-scheme:dark;${DARK}}}
*{box-sizing:border-box;margin:0;padding:0}
html{font-size:calc(16px * var(--fs))}
body{font-family:Inter,"Helvetica Neue",Helvetica,Arial,system-ui,sans-serif;background:var(--bg);color:var(--ink);min-height:100vh;-webkit-font-smoothing:antialiased;line-height:1.5}
a{color:var(--ink)}
h1{font-weight:500;letter-spacing:-.035em;font-size:1.9rem;line-height:1.15}
h2{font-weight:500;font-size:1.08rem;letter-spacing:-.01em}
p{color:var(--muted)}
label{display:block;font-size:.72rem;letter-spacing:.08em;text-transform:uppercase;color:var(--muted);margin-bottom:7px}
input,select,textarea{width:100%;font:inherit;font-size:.95rem;color:var(--ink);background:var(--card);border:1px solid var(--line);border-radius:14px;padding:12px 16px;outline:none}
textarea{resize:vertical;min-height:80px}
input:focus,select:focus,textarea:focus{border-color:var(--ink)}
input[type=checkbox]{width:auto;padding:0;accent-color:var(--ink)}
button,.btn{display:inline-block;font:inherit;font-size:.88rem;padding:11px 20px;border-radius:999px;border:1px solid var(--accent);background:var(--accent);color:var(--accent-ink);cursor:pointer;text-decoration:none;white-space:nowrap}
button:hover,.btn:hover{opacity:.85}
button.ghost,.btn.ghost{background:var(--card);color:var(--ink);border-color:var(--line);padding:8px 15px}
button.ghost:hover,.btn.ghost:hover{border-color:var(--ink);opacity:1}
button.danger:hover{border-color:#c62828;color:#c62828}
code{background:var(--bg);border:1px solid var(--line);border-radius:8px;padding:2px 8px;word-break:break-all;font-size:.85rem}
.err,.ok{background:var(--card);border-radius:14px;padding:12px 16px;border:1px solid;margin-bottom:18px;font-size:.92rem}
.err{border-color:#c62828;color:#c62828}
.ok{border-color:#2e8b57;color:#2e8b57}
.logo{font-weight:600;font-size:1.05rem;letter-spacing:-.01em;display:inline-flex;align-items:center;gap:10px;text-decoration:none;color:var(--ink)}
.logo i{position:relative;width:14px;height:14px;border-radius:50%;background:var(--accent);display:block;margin-right:3px}
.logo i::after{content:"";position:absolute;width:6px;height:6px;border-radius:50%;background:var(--accent);right:-7px;top:-5px;opacity:.55}
.banner{width:100%;margin:0 0 14px;text-align:left;background:var(--card);color:var(--ink);border:1px solid var(--line);border-left:4px solid var(--muted);border-radius:14px;padding:12px 16px;display:flex;flex-wrap:wrap;gap:4px 10px;align-items:baseline;font-size:.9rem}
.banner.warn{border-left-color:#d4a017}
.banner.alert{border-left-color:#c62828}
.banner a{color:var(--ink);font-weight:600;margin-left:auto}
.site{display:flex;flex-direction:column}
.site header{display:flex;justify-content:space-between;align-items:center;padding:28px 40px;gap:12px}
.site main{flex:1;display:flex;flex-direction:column;justify-content:center;align-items:center;padding:16px 20px 64px}
.site footer{display:flex;justify-content:space-between;flex-wrap:wrap;gap:10px;padding:24px 40px;color:var(--muted);font-size:.8rem;border-top:1px solid var(--line)}
.site footer a{color:inherit;text-decoration:none;margin-left:20px}
.box{width:100%;max-width:440px}
.box h1{margin-bottom:10px}
.box>p{margin-bottom:20px}
.site main:has(.legal){justify-content:flex-start}
.legal{width:100%;max-width:720px;line-height:1.65}
.legal h1{margin-bottom:6px}
.legal .stand{color:var(--muted);font-size:.85rem;margin-bottom:26px}
.legal h2{margin:30px 0 8px}
.legal h3{font-weight:500;font-size:.95rem;margin:18px 0 6px}
.legal p{margin-bottom:12px}
.legal ul{margin:0 0 12px 1.3em}
.legal li{margin-bottom:6px}
.legal a{color:inherit}
.panel{background:var(--card);border:1px solid var(--line);border-radius:20px;padding:26px}
.panel label{margin-top:16px}
.panel label:first-child{margin-top:0}
.panel>button{width:100%;margin-top:22px}
.row{display:flex;flex-wrap:wrap;gap:10px;align-items:center}
.back{margin-top:22px;font-size:.88rem}
.back a{color:var(--muted);text-decoration:none}
.seg{display:inline-flex;background:var(--card);border:1px solid var(--line);border-radius:999px;padding:3px;gap:2px}
.seg button,.seg a{border:0;background:none;color:var(--muted);padding:6px 12px;font-size:.78rem;border-radius:999px;text-decoration:none}
.seg .on{background:var(--ink);color:var(--bg)}
.code{font-size:clamp(4.5rem,18vw,7.5rem);font-weight:500;letter-spacing:-.06em;line-height:1;margin-bottom:6px}
.center{text-align:center}
.center .row{justify-content:center;margin-top:22px}
details{margin-top:24px;font-size:.8rem;color:var(--muted)}
summary{cursor:pointer}
details code{display:block;margin-top:8px;padding:8px 10px}
@media(max-width:700px){.site header{padding:22px 20px}.site footer{padding:20px;flex-direction:column}.site footer a{margin:0 16px 0 0}}
`;

function doc({ title, body, cookie, noindex, css, bodyClass }) {
  return `<!doctype html><html lang="de"${htmlAttrs(cookie)}><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">${noindex ? '<meta name="robots" content="noindex,nofollow">' : ''}<title>${esc(title)}</title><style>${CSS}${css || ''}</style></head><body${bodyClass ? ` class="${bodyClass}"` : ''}>${body}</body></html>`;
}

// Normale Seite im Aussehen der Startseite (Kopfzeile, Mitte, Fußzeile)
function sitePage({ title, body, cookie, noindex, headerRight }) {
  return doc({
    title, cookie, noindex, bodyClass: 'site',
    body: `<header><a class="logo" href="/?hub=1"><i></i>bubbletea.fans</a>${headerRight || ''}</header><main>${body}</main><footer><span>© ${new Date().getFullYear()} bubbletea.fans</span><div><a href="/impressum">Impressum</a><a href="/agb">AGB</a><a href="/datenschutz">Datenschutz</a></div></footer>`
  });
}

module.exports = { esc, prefs, htmlAttrs, doc, sitePage };
