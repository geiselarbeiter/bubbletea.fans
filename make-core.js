const fs = require('fs');
// Achtung: überschreibt proxy-core.js mit dem Stand des ALTEN Proxys (altes Design, ohne die neuen Funktionen).
if (!process.argv.includes('--force')) {
  console.error('Abgebrochen: make-core.js würde proxy-core.js mit dem alten Design überschreiben. Nur mit --force ausführen.');
  process.exit(1);
}
let s = fs.readFileSync('/home/bubble/husshussproxy/server.js', 'utf8');
function must(ok, msg) { if (!ok) { console.error('FEHLER: ' + msg); process.exit(1); } }
must(s.includes('http.createServer'), 'http.createServer nicht gefunden.');
s = s.split('Huss Huss Hub // Alpha').join('bubbletea.fans').split('Huss Huss Hub').join('bubbletea.fans');
// alte Hub-Startseite durch die neue Startseite ersetzen
const hub = 'if (reqUrl.pathname === "/__hub") {';
must(s.split(hub).length === 2, 'Stelle /__hub nicht (genau einmal) gefunden.');
s = s.replace(hub, () => hub + '\n    res.writeHead(302, { location: "/?hub=1", "cache-control": "no-store", "set-cookie": [cookieStr(req, "hhh_t", "", 0)] });\n    return res.end();\n  }\n  if (false) {');
// Verlauf und Banner für die neue Startseite bereitstellen
s += '\nmodule.exports = { histHtml, bannerHtml };\n';
fs.writeFileSync('/home/bubble/bubbletea.fans/proxy-core.js', s);
console.log('proxy-core.js geschrieben (' + s.length + ' Zeichen).');
