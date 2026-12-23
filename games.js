'use strict';
// Spiele: Leiste auf der Startseite, Übersicht /games und Spielseite /games/<id>
// Daten kommen aus games.json. Spiele und Vorschaubilder laden über den eigenen Proxy.
const fs = require('node:fs');
const path = require('node:path');
const theme = require('./theme.js');
const { esc } = theme;

const FILE = path.join(__dirname, 'games.json');

// Reihenfolge "berühmteste zuerst" (IDs aus games.json). Alles, was hier fehlt, folgt in der Reihenfolge der games.json.
const POPULAR = [
  'subway-surfers-online', 'minecraft-1-8', 'brawl-stars', 'tetris', 'geometry-dash-online', 'slope', 'moto-x3m', 'run-3',
  '2048', 'flappy-bird', 'basketball-stars', 'drift-hunters', 'block-blast', 'snow-rider-3d', 'eggy-car', 'drift-boss',
  'stickman-hook', 'poly-track', 'basket-random', 'soccer-random', 'rooftop-snipers', 'getaway-shootout', 'escape-road-2',
  'test', 'the-worlds-hardest-game', 'slope-2', 'moto-x3m-spooky-land', 'simadacraft', 'simada-schach', 'dame'
];

// games.json wird neu gelesen, sobald sie sich ändert (kein Neustart nötig). Ist sie kaputt, bleibt der letzte gute Stand.
let cache = { mtime: 0, list: [], byId: new Map(), cats: [] };
function load() {
  try {
    const mtime = fs.statSync(FILE).mtimeMs;
    if (mtime === cache.mtime) return cache;
    const j = JSON.parse(fs.readFileSync(FILE, 'utf8'));
    const rank = id => { const i = POPULAR.indexOf(id); return i < 0 ? POPULAR.length : i; };
    const list = j.games
      .filter(g => g && !g.deactivated && /^[a-z0-9-]+$/.test(g.id) && proxied(g.embed))
      .sort((a, b) => rank(a.id) - rank(b.id));
    cache = { mtime, list, byId: new Map(list.map(g => [g.id, g])), cats: j.categories || [] };
  } catch (e) { console.error('games.json:', e.message); }
  return cache;
}

function proxied(u) {
  try {
    const x = new URL(u);
    if (!/^https?:$/.test(x.protocol)) return '';
    return '/p/' + x.protocol.slice(0, -1) + '/' + x.host + x.pathname.replace(/\/{2,}/g, '/') + x.search;
  } catch { return ''; }
}

// Kachel: Buchstabe als Platzhalter, darüber das Vorschaubild
function card(g, cls = 'gc') {
  const img = proxied(g.thumbnail);
  return `<a class="${cls}" href="/games/${g.id}" data-s="${esc(g.name.toLowerCase())}" draggable="false"><i>${esc(g.name.charAt(0).toUpperCase())}${img ? `<img src="${esc(img)}" alt="" loading="lazy" decoding="async" draggable="false">` : ''}</i><b>${esc(g.name)}</b></a>`;
}
// kaputte Vorschaubilder entfernen, dann bleibt der Buchstabe stehen
const IMG_FIX = `<script>(function(){document.addEventListener("error",function(e){var t=e.target;if(t.tagName==="IMG")t.remove()},true);
[].forEach.call(document.querySelectorAll(".gc img,.gr img"),function(i){if(i.complete&&!i.naturalWidth)i.remove()})})();</script>`;

const CARD_CSS = `
.gc{display:block;min-width:0;text-decoration:none;color:var(--ink);text-align:left}
.gc i,.gr i{position:relative;display:grid;place-items:center;overflow:hidden;aspect-ratio:1;border-radius:18px;border:1px solid var(--line);background:var(--card);font-style:normal;font-weight:600;font-size:1.6rem;color:var(--muted);transition:transform .2s,border-color .2s}
.gc img,.gr img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.gc:hover i,.gc:focus-visible i{transform:translateY(-3px);border-color:var(--ink)}
.gc b{display:block;margin-top:7px;font-weight:500;font-size:.84rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.gc[hidden]{display:none}
`;

/* ---------- Leiste auf der Startseite (endlos scrollbar) ---------- */
function sectionHtml() {
  const { list } = load();
  if (!list.length) return '';
  return `<section class="games" aria-label="Games">
<style>${CARD_CSS}
/* Der Proxy bleibt das Hauptteil: er füllt fast den ganzen ersten Bildschirm, die Games stehen dezent darunter */
main{min-height:calc(100vh - 230px)}
.games{width:100%;max-width:760px;margin:0 auto;padding:0 24px 40px;min-width:0;opacity:.7;transition:opacity .2s}
.games:hover,.games:focus-within{opacity:1}
.games-h{display:flex;justify-content:space-between;align-items:center;gap:12px;margin-bottom:8px}
.games-h h2{font-weight:500;font-size:.72rem;letter-spacing:.08em;text-transform:uppercase;color:var(--muted)}
.games-h div{display:flex;align-items:center;gap:2px}
.games-h a,.games-h button{height:26px;display:inline-grid;place-items:center;border:0;background:none;color:var(--muted);font:inherit;font-size:.8rem;text-decoration:none;cursor:pointer}
.games-h a{padding:0 6px}
.games-h button{width:26px;font-size:1rem}
.games-h a:hover,.games-h button:hover{color:var(--ink)}
.rail{display:flex;gap:10px;overflow-x:auto;scrollbar-width:none;padding:4px 0;cursor:grab;user-select:none}
.rail::-webkit-scrollbar{display:none}
.rail .gc{flex:0 0 76px}
.rail .gc i{border-radius:14px;font-size:1.1rem}
.rail .gc b{font-weight:400;font-size:.72rem;color:var(--muted);margin-top:5px}
</style>
<div class="games-h"><h2>Games</h2><div><button type="button" id="gprev" aria-label="Zurück">‹</button><button type="button" id="gnext" aria-label="Weiter">›</button><a href="/games">Alle</a></div></div>
<div class="rail" id="rail">${list.map(g => card(g)).join('')}</div>
</section>
${IMG_FIX}
<script>
(function(){
  var r=document.getElementById("rail"), orig=[].slice.call(r.children), w=0;
  if(orig.length<8)return;
  // je eine Kopie davor und dahinter; beim Scrollen wird unbemerkt um eine Listenbreite zurückgesprungen
  function copy(){return orig.map(function(a){var c=a.cloneNode(true);c.setAttribute("aria-hidden","true");c.tabIndex=-1;return c})}
  var before=document.createDocumentFragment(), after=document.createDocumentFragment();
  copy().forEach(function(c){before.appendChild(c)});copy().forEach(function(c){after.appendChild(c)});
  r.insertBefore(before,orig[0]);r.appendChild(after);
  function measure(){var old=w,k=r.children;w=k[orig.length].offsetLeft-k[0].offsetLeft;r.scrollLeft=old?r.scrollLeft*w/old:w}
  function wrap(){if(!w)return;if(r.scrollLeft<w*.5){r.scrollLeft+=w;start+=w}else if(r.scrollLeft>w*1.5){r.scrollLeft-=w;start-=w}}
  var start=0, x=null, moved=false;
  measure();window.addEventListener("resize",measure);
  r.addEventListener("scroll",wrap,{passive:true});
  // Mausrad über der Leiste scrollt seitwärts
  r.addEventListener("wheel",function(e){if(e.ctrlKey||Math.abs(e.deltaY)<=Math.abs(e.deltaX))return;e.preventDefault();r.scrollLeft+=e.deltaY*(e.deltaMode===1?40:1)},{passive:false});
  function page(d){r.scrollBy({left:d*r.clientWidth*.85,behavior:"smooth"})}
  document.getElementById("gprev").onclick=function(){page(-1)};
  document.getElementById("gnext").onclick=function(){page(1)};
  // mit der Maus ziehen (Touch kann der Browser selbst)
  r.addEventListener("pointerdown",function(e){if(e.pointerType!=="mouse"||e.button!==0)return;x=e.clientX;start=r.scrollLeft;moved=false});
  window.addEventListener("pointermove",function(e){if(x===null)return;var d=e.clientX-x;if(Math.abs(d)>5)moved=true;if(moved)r.scrollLeft=start-d});
  window.addEventListener("pointerup",function(){x=null});
  r.addEventListener("click",function(e){if(moved){e.preventDefault();moved=false}},true);
})();
</script>`;
}

// Seitenname kommt aus dem <title> der index.html, damit er nur dort gepflegt werden muss
function siteName() {
  try { return /<title>([^<]*)<\/title>/i.exec(fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8'))[1].trim() || 'Start'; }
  catch { return 'Start'; }
}

/* ---------- gemeinsamer Rahmen für /games ---------- */
const PAGE_CSS = `${CARD_CSS}
.top{display:flex;justify-content:space-between;align-items:center;gap:14px;padding:24px 40px;flex-wrap:wrap}
.wrap{width:100%;max-width:1400px;margin:0 auto;padding:0 40px 64px}
@media(max-width:700px){.top{padding:20px}.wrap{padding:0 20px 48px}}
`;
function frame(req, title, body, css) {
  return theme.doc({
    title, cookie: req.headers.cookie, css: PAGE_CSS + css,
    body: `<header class="top"><a class="logo" href="/?hub=1"><i></i>${siteName()}</a><a class="btn ghost" href="/games">Alle Games</a></header><main class="wrap">${body}</main>${IMG_FIX}`
  });
}

/* ---------- Übersicht nach Kategorien ---------- */
function overview(req) {
  const { list, cats } = load();
  const known = new Set(cats.map(c => c.id));
  const groups = cats.concat({ id: 'sonstige', label: 'Sonstige' })
    .map(c => ({ ...c, games: list.filter(g => (known.has(g.cat) ? g.cat : 'sonstige') === c.id) }))
    .filter(c => c.games.length);
  const body = `<h1>Alle Games</h1>
<input id="q" class="q" type="search" placeholder="${list.length} Games durchsuchen" autocomplete="off" spellcheck="false">
<nav class="chips">${groups.map(c => `<a href="#k-${esc(c.id)}">${esc(c.label)}</a>`).join('')}</nav>
${groups.map(c => `<section class="cat" id="k-${esc(c.id)}"><h2>${esc(c.label)} <small>${c.games.length}</small></h2><div class="grid">${c.games.map(g => card(g)).join('')}</div></section>`).join('')}
<p id="none" hidden>Nichts gefunden.</p>
<script>
(function(){
  var q=document.getElementById("q"), secs=[].slice.call(document.querySelectorAll(".cat"));
  q.addEventListener("input",function(){
    var v=q.value.trim().toLowerCase(), total=0;
    secs.forEach(function(s){var n=0;[].forEach.call(s.querySelectorAll(".gc"),function(a){a.hidden=a.dataset.s.indexOf(v)<0;if(!a.hidden)n++});s.hidden=!n;total+=n});
    document.getElementById("none").hidden=total>0;
  });
})();
</script>`;
  return frame(req, 'Alle Games', body, `
.q{max-width:520px;border-radius:999px;margin:18px 0 14px;padding:14px 22px}
.chips{display:flex;flex-wrap:wrap;gap:8px}
.chips a{padding:7px 14px;border-radius:999px;border:1px solid var(--line);background:var(--card);font-size:.85rem;text-decoration:none}
.chips a:hover{border-color:var(--ink)}
.cat{margin-top:36px;scroll-margin-top:12px}
.cat[hidden]{display:none}
.cat h2{margin-bottom:12px}
.cat h2 small{color:var(--muted);font-size:.8rem}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:18px 14px}
#none{margin-top:30px}
`);
}

/* ---------- Spielseite ---------- */
function play(req, game) {
  const { list, cats } = load();
  const others = list.filter(g => g.id !== game.id);
  // Vorschläge: erst gleiche Kategorie, dann die bekanntesten anderen
  const same = others.filter(g => g.cat === game.cat).slice(0, 8);
  const sugg = same.concat(others.filter(g => !same.includes(g))).slice(0, 14);
  const cat = cats.find(c => c.id === game.cat);
  const row = g => {
    const img = proxied(g.thumbnail);
    return `<a class="gr" href="/games/${g.id}"><i>${esc(g.name.charAt(0).toUpperCase())}${img ? `<img src="${esc(img)}" alt="" loading="lazy">` : ''}</i><span>${esc(g.name)}</span></a>`;
  };
  const body = `<div class="play" id="play">
<div class="main">
<div class="stage" id="stage"><iframe id="game" src="${esc(proxied(game.embed))}" title="${esc(game.name)}" allow="autoplay; fullscreen; gamepad" allowfullscreen sandbox="allow-scripts allow-same-origin allow-forms allow-modals allow-pointer-lock allow-orientation-lock"></iframe><button type="button" class="exit" id="exit">Vollbild beenden</button></div>
<div class="bar"><div><h1>${esc(game.name)}</h1>${cat ? `<a class="tag" href="/games#k-${esc(cat.id)}">${esc(cat.label)}</a>` : ''}</div>
<div class="btns">
<a class="btn ghost" href="/games">← Alle</a>
<button type="button" class="ghost" id="reload">↻ Neu laden</button>
<button type="button" class="ghost" id="full">⛶ Vollbild</button>
<button type="button" class="ghost" id="wide" aria-pressed="false">▭ Kinomodus</button>
<button type="button" class="ghost" id="random">⚄ Zufall</button>
<button type="button" class="ghost" id="share">Link kopieren</button>
</div></div>
${game.desc ? `<p class="desc">${esc(game.desc)}</p>` : ''}
</div>
<aside class="side"><h2>Vorschläge</h2><div class="list">${sugg.map(row).join('')}</div></aside>
</div>
<script>
(function(){
  var $=function(i){return document.getElementById(i)}, f=$("game"), st=$("stage");
  var ids=${JSON.stringify(others.map(g => g.id))};
  function focus(){try{f.focus();f.contentWindow.focus()}catch(e){}}
  f.addEventListener("load",focus);
  $("reload").onclick=function(){f.src=f.getAttribute("src")};
  // Vollbild; wo der Browser das nicht kann (iPhone), füllt das Spiel stattdessen das Fenster
  var req=st.requestFullscreen||st.webkitRequestFullscreen;
  function fill(v){st.classList.toggle("fill",v);document.body.style.overflow=v?"hidden":""}
  $("full").onclick=function(){
    if(!req)return fill(true);
    var p=req.call(st);
    if(p&&p.then)p.then(focus,function(){fill(true)});else focus();
  };
  $("exit").onclick=function(){fill(false)};
  $("wide").onclick=function(){var v=$("play").classList.toggle("wide");this.setAttribute("aria-pressed",v);st.scrollIntoView({behavior:"smooth",block:"nearest"});focus()};
  $("random").onclick=function(){if(ids.length)location.href="/games/"+ids[Math.floor(Math.random()*ids.length)]};
  $("share").onclick=function(){
    var b=this,done=function(t){b.textContent=t;setTimeout(function(){b.textContent="Link kopieren"},1800)};
    if(!navigator.clipboard)return done("Geht hier nicht");
    navigator.clipboard.writeText(location.href).then(function(){done("Kopiert ✓")},function(){done("Geht hier nicht")});
  };
})();
</script>`;
  return frame(req, game.name, body, `
.play{display:grid;grid-template-columns:minmax(0,1fr) 260px;gap:22px;align-items:start}
.play.wide{grid-template-columns:minmax(0,1fr)}
.stage{position:relative;height:min(72vh,820px);min-height:320px;background:#000;border:1px solid var(--line);border-radius:20px;overflow:hidden}
.play.wide .stage{height:88vh}
.stage iframe{display:block;width:100%;height:100%;border:0}
.stage:fullscreen{height:100%;border:0;border-radius:0}
.stage.fill{position:fixed;inset:0;height:auto;z-index:20;border:0;border-radius:0}
.exit{display:none;position:absolute;top:10px;right:10px}
.stage.fill .exit{display:block}
.bar{display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:14px;margin-top:16px}
.bar h1{font-size:1.5rem}
.tag{color:var(--muted);font-size:.85rem}
.btns{display:flex;flex-wrap:wrap;gap:8px}
.btns .btn,.btns button{padding:9px 15px}
.btns [aria-pressed=true]{border-color:var(--ink)}
.desc{margin-top:14px}
.side h2{margin-bottom:10px}
.list{display:flex;flex-direction:column;gap:8px}
.play.wide .list{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr))}
.gr{display:flex;align-items:center;gap:12px;padding:6px;border-radius:16px;text-decoration:none;font-size:.9rem;min-width:0}
.gr:hover{background:var(--card);outline:1px solid var(--line)}
.gr i{flex:none;width:60px;height:60px;border-radius:14px;font-size:1.1rem}
.gr span{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
@media(max-width:900px){.play{grid-template-columns:minmax(0,1fr)}.stage{height:64vh}}
`);
}

// Gehört der Pfad hierher? Anfragen aus geöffneten Proxy-Seiten (Referer /p/…) bleiben beim Proxy,
// damit Spiele mit eigenen Ordnern namens /games/… weiter funktionieren.
function owns(req, url) {
  const p = url.pathname;
  if (p !== '/games' && !(p.startsWith('/games/') && load().byId.has(p.slice(7)))) return false;
  try { return !new URL(req.headers.referer).pathname.startsWith('/p/'); } catch { return true; }
}

module.exports = { sectionHtml, overview, play, owns, get: id => load().byId.get(id) };
