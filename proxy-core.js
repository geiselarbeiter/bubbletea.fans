// bubbletea.fans – Web-Proxy v42 · Node.js 18+, keine Abhängigkeiten.
// Neu in v42: krunker.io bekommt die Adress-Tarnung (Skripte sehen die echte Adresse); zusätzlich wird ?hostname=<Proxy-Adresse> bei Anfragen an *.krunker.io
//   (Matchmaker game-list/ping-list) auf krunker.io umgeschrieben – sonst antwortet er mit "InvalidHostname" / "Lost Connection".
//   Außerdem ersetzt eine Attrappe das OneTrust-Skript otBannerSdk.js (stürzte mit "r.DomainData" ab, Krunker startete nicht).
// Neu in v41: echte Browser-Kopfzeilen in Chrome-Reihenfolge (sec-ch-ua, sec-fetch-*, priority, zstd), echte Kennung des Clients
//   statt Attrappe, TLS-/HTTP2-Fingerprint über curl-impersonate, cf_clearance über Solver, Ausgang mit Auth und automatischem
//   Rückfall, DNS-Zwischenspeicher, Rückfall auf Node-Abruf wenn curl fehlt oder scheitert.
// Neu in v40: /__dbg?egress=1 zeigt zu jeder Anfrage die Cookie-NAMEN (nie die Werte) und den Sitzungsstatus (bekannt/neu, Cookies im Speicher).
// Neu in v39: pokerpatio.com läuft standardmäßig über den SOCKS-Ausgang (WARP): die Registrierung (POST /signup) wurde von der Server-IP mit 404 abgelehnt. Ohne WARP geht es direkt weiter.
// Neu in v38: pokerpatio.com bekommt die echte Browser-Kennung samt Client-Hints/sec-fetch (Registrierung: POST /signup lieferte 404); Fehlerzeilen in der Konsole nennen den Server (Server-Name, cf-ray), der den Fehler geliefert hat.
// Neu in v37: HTTP-Fehler bei fetch/XHR zeigen in der Konsole die Methode, die Feldnamen der Anfrage (nie die Werte) und Hinweise aus der Antwort (Titel, Fehlertext, JSON) – zur Fehlersuche bei Logins.
// Neu in v36: dynamische Importe mit berechneter Adresse (import(CDN + pfad), import(`${base}/x.js`)) laufen über __hhhS (Seite und Worker) und damit über den Proxy; import("a" + b) wird nicht mehr halb umgeschrieben.
// Neu in v35: ES-Module mit absoluten Adressen (import … from "https://…", import("https://…"), Import-Maps) laufen über den Proxy statt direkt zur Zielseite ("Importing a module script failed" / CORS); Skripte mit falschem Dateityp werden auch ohne .js-Endung als JavaScript geliefert.
// Neu in v34: SOCKS-Verbindungsfehler von WARP ("socks Fehler 4") werden bis zu 3x wiederholt statt sofort direkt (gesperrte IP) zu gehen; Websockets stehen im /__dbg?egress=1-Protokoll.
// Neu in v33: /__dbg?egress=1 zeigt die letzten Anfragen über den SOCKS-Ausgang (Kopfzeilen, Status, Fehlertext).
// Neu in v32: /__dbg &try=1 probiert Kopfzeilen-Kombinationen durch (welche löst die 403 aus).
// Neu in v31: /__wstest hat &p=<Pfad> und &o=<Origin> und nutzt für Egress-Seiten den SOCKS-Ausgang (Websocket-Handshake testen).
// Neu in v30: fetch/XHR-Antworten vom Typ text/html (skribbl.io /api/play = Server-Adresse) werden nicht mehr als Webseite umgeschrieben.
// Neu in v29: agar.io/Miniclip/skribbl.io laufen über einen SOCKS5-Ausgang (Cloudflare WARP, 127.0.0.1:40000), weil CloudFront die Server-IP sperrt; ohne WARP geht es direkt weiter.
// Neu in v28: /__dbg &org=<Origin> und &n=<Zeichen> (Antwort mit Origin-Kopfzeile testen, mehr Inhalt zeigen).
// Neu in v27: Navigation nach about:… wird angehalten (Fix für Coolmath-Spiele), nur noch Konsolen-Eintrag statt rotem Feld.
// Neu in v25: /__dbg &o=<Position> (ab dort suchen), &l=<Anzahl>, Treffer werden nicht mehr überlappend gezeigt.
// Neu in v24: /__dbg hat &chk=1 (Syntaxprüfung einer JS-Datei, original und nach fixLoc).
// Neu in v23: <base href> wird beachtet UND als Proxy-Adresse wieder eingesetzt (auch Laufzeit-Adressen lösen richtig auf); Coolmath-Spiele.
// Neu in v22: <base>-Änderung (v21) zurückgenommen; /__dbg hat &m=<Suchmuster> für Fundstellen im Inhalt.
// Neu in v20: fetch/XHR zu fremden Hosts schicken wie im echten Browser Origin + Sec-Fetch-* mit (agar.io lehnte GETs ohne Origin mit 403 ab).
// Neu in v19: dirtbound.fr bekommt die Adress-Tarnung (lud sonst endlos neu).
// Neu in v18: AdSense-Skript wird durch eine leere Attrappe ersetzt (blockiert der Browser es, laden manche Seiten endlos neu).
// Neu in v17: Seiten sehen ihre integrity-Werte wieder (sonst "script integrity changed"); blob:/data:-Skripte werden wie gewohnt geprüft.
// Neu in v16: Cookiebot-Ersatz (consent.cookiebot.com/uc.js wird durch eine Attrappe ersetzt: kein Banner über der Seite, nur notwendige Cookies).
// Neu in v15: Diagnose-Seite /__dbg?u=<Adresse>: ruft eine Adresse wie der Proxy ab und zeigt Anfrage, Antwort (inkl. Umleitung) und Inhaltsanfang.
// Neu in v14: Skripte/Stylesheets mit falschem Dateityp laden wieder (kein nosniff mehr, Typ nach Endung korrigiert), genauere Ladefehler-Diagnose.
// Neu in v13: Logins (OAuth) über den Proxy: redirect_uri wird auf die echte Adresse umgeschrieben, JS-Weiterleitungen (location.href = ...) bleiben im Proxy.
// Neu in v12: GeForce NOW (WebRTC für NVIDIA-Seiten automatisch erlaubt, echte Browser-Kennung auch im WebSocket).
// Neu in v11: CrazyGames-SDK-Ersatz (sdk.crazygames.com/crazygames-sdk-v3.js wird durch eine lokale Attrappe ersetzt: Spiele starten, keine Werbung).
// Neu in v10: Spiele-Fix (Skripte sehen die echte Adresse, nötig für Domain-Prüfungen wie bei CrazyGames), Werbe-SDK-Adressprüfung (IMA),
//   Fehlerdiagnose: bei fehlgeschlagenen Skripten zeigt die Konsole den HTTP-Status.
// Neu in v9: richtige Einstellungen (⚙ auf der Startseite): Start, Verlauf, Sprache, Suchmaschine, Design, Seitenzoom,
//   Tracker/Tracking-Parameter, WebRTC, JavaScript, Cookies & Websitedaten löschen.
// Start: node server.js  →  http://localhost:3000
//
// Neu in v6:
//   • Eigene Request-Header (z. B. x-csrf-token) und Antwort-Header werden jetzt durchgereicht (Roblox-Login & Co.)
//   • document.cookie funktioniert (Cookies der Seite werden mit dem Proxy abgeglichen)
//   • Web Worker laden Daten wieder über den Proxy (Spiele)
//   • Formular-Aktionen werden umgeschrieben (action/formaction)
//   • Konsolen-Button (</>) in der Leiste: öffnet eine Entwicklerkonsole (Eruda) inkl. Fehlern aus Iframes
//
// Umgebungsvariablen (alle optional):
//   PORT=3000            Port
//   PROXY_PASSWORD=...   Passwortschutz (Browser-Login, Benutzername egal)
//   NO_JS=1              Skripte der Zielseiten entfernen (maximal sicher, weniger kompatibel)
//   SPOOF_PATH=0         Adresszeile nicht auf den echten Pfad der Zielseite setzen
//   ALLOW_TRACKERS=1     Werbe-/Tracking-Domains NICHT blockieren
//   ALLOW_WEBRTC=1       WebRTC erlauben (verrät sonst die echte IP, daher standardmäßig aus)
//   RATE_LIMIT=6000      Max. Anfragen pro Minute und IP
//   LOG=1                Fehler mit Adresse ins Log schreiben (Standard: keine Protokolle)
//   EGRESS_SOCKS=off     Ausgang ganz abschalten
//   EGRESS_SOCKS_AUTH=…  Benutzer:Passwort für den SOCKS-Ausgang (Wohn-IP-Anbieter)
//   EGRESS_AUTO=0        kein automatischer Rückfall auf den Ausgang bei Bot-Schutz
//   CURL_IMPERSONATE=…   Pfad zum curl-impersonate-Binary (Standard: /usr/local/bin/curl_chrome116)
//   IMPOSTER=0           immer über Node abrufen, ohne curl-impersonate
//   CAPSOLVER_KEY=…      Schlüssel für das Lösen von Cloudflare-Prüfungen
const http = require("http");
const httpsMod = require("https");
const fs = require("fs");
const tlsMod = require("tls");
const dns = require("dns").promises;
const net = require("net");
const zlib = require("zlib");
const theme = require("./theme.js");
const crypto = require("crypto");
const { Readable } = require("stream");
const { promisify } = require("util");
const { spawn } = require("child_process");
const gzip = promisify(zlib.gzip);

const NAME = "bubbletea.fans";
const PORT = process.env.PORT || 3000;
const MAX_TEXT_BYTES = 25 * 1024 * 1024;
const CONNECT_TIMEOUT_MS = 12000;
const TEXT_BODY_TIMEOUT_MS = 30000;
const PASSWORD = process.env.PROXY_PASSWORD || "";
const NO_JS = process.env.NO_JS === "1";
const SPOOF = process.env.SPOOF_PATH !== "0";
const ALLOW_TRACKERS = process.env.ALLOW_TRACKERS === "1";
const ALLOW_WEBRTC = process.env.ALLOW_WEBRTC === "1";
const RATE = Number(process.env.RATE_LIMIT || 6000);
const LOG = process.env.LOG === "1";
const ALLOW_PRIVATE = process.env.ALLOW_PRIVATE === "1"; // nur für lokale Tests!
const log = (...a) => { if (LOG) console.log(...a); };

// Die echte Kennung des Clients geht an die Zielseite; die Werte hier sind nur der Rückfall, wenn der Client keine schickt.
// UA, chUa und die Marken müssen zusammenpassen, sonst fällt die Unstimmigkeit auf.
const ACCEPT_LANG = "en-US,en;q=0.9";
const CHROME_VER = "116";
const UA = `Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${CHROME_VER}.0.0.0 Safari/537.36`;
const chUa = (v) => `"Not/A)Brand";v="99", "Google Chrome";v="${v}", "Chromium";v="${v}"`;
const CF_UA = new Map();      // Host -> Kennung, an cf_clearance gebunden
const CF_SOLVED = new Map();  // Host -> Zeitstempel
const CURL = process.env.CURL_IMPERSONATE || "/usr/local/bin/curl_chrome116";
const CAPSOLVER = process.env.CAPSOLVER_KEY || "";
const uaFor = (host, req) => CF_UA.get(host) || (req && req.headers["user-agent"]) || UA;

// Registrierbare Domain für sec-fetch-site (Zwei-Etiketten-Endungen wie co.uk beachten)
const TWO_LABEL = new Set(["co.uk", "org.uk", "ac.uk", "gov.uk", "com.au", "net.au", "org.au", "co.nz", "co.jp", "or.jp", "ne.jp", "co.kr", "com.br", "com.mx", "com.ar", "co.in", "co.za", "com.tr", "com.cn", "com.tw", "com.hk", "com.sg", "co.il", "com.pl", "com.ua", "co.id", "com.my", "com.ph", "com.vn", "com.eg", "com.sa", "co.ae"]);
const regDom = (h) => {
  const p = String(h).split(".");
  return p.length <= 2 ? h : TWO_LABEL.has(p.slice(-2).join(".")) ? p.slice(-3).join(".") : p.slice(-2).join(".");
};
const siteOf = (refOrigin, targetOrigin) => {
  if (!refOrigin) return "none";
  if (refOrigin === targetOrigin) return "same-origin";
  try {
    return regDom(new URL(refOrigin).hostname) === regDom(new URL(targetOrigin).hostname) ? "same-site" : "cross-site";
  } catch (e) {
    return "cross-site";
  }
};

// Header, die NICHT zur Zielseite weitergereicht werden (Privatsphäre bzw. vom Proxy selbst gesetzt).
// Alles andere (z. B. x-csrf-token, x-requested-with, authorization, if-none-match) geht durch.
const DROP_REQ = /^(host|connection|keep-alive|content-length|transfer-encoding|upgrade|te|trailer|cookie|referer|origin|user-agent|accept-language|accept-encoding|upgrade-insecure-requests|range|sec-.+|cf-.+|x-forwarded-.+|x-real-ip|x-original-.+|x-request-.+|x-client-ip|x-cluster-client-ip|x-envoy-.+|x-render-.+|rndr-.+|fastly-.+|true-client-ip|client-ip|forwarded|via|proxy-.+|expect|purpose|x-hhh-.+)$/i;
// Antwort-Header, die NICHT zum Browser durchgereicht werden (würden den Proxy aushebeln oder sind nutzlos)
const DROP_RES = /^(set-cookie2?|content-security-policy(-report-only)?|x-frame-options|strict-transport-security|content-encoding|content-length|transfer-encoding|connection|keep-alive|location|access-control-.+|cross-origin-.+|permissions-policy|feature-policy|document-policy|report-to|reporting-endpoints|nel|alt-svc|clear-site-data|origin-agent-cluster|x-content-type-options|referrer-policy|server|via|vary|date|age|expect-ct|link|refresh|accept-ch|critical-ch|www-authenticate|proxy-.+|upgrade|trailer|content-md5|digest|x-powered-by|x-xss-protection)$/i;

const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

const ENT = { amp: "&", quot: '"', lt: "<", gt: ">", apos: "'", "#39": "'", "#x27": "'", "#x2f": "/", "#47": "/", "#38": "&", "#x26": "&" };
const decodeEntities = (s) => s.replace(/&(amp|quot|lt|gt|apos|#39|#x27|#x2F|#47|#38|#x26);/gi, (m, e) => ENT[e.toLowerCase()]);

// Schema: /p/<http|https>/<host[:port]>/<pfad>?<query>
const proxify = (abs) => {
  const u = new URL(abs);
  return `/p/${u.protocol.slice(0, -1)}/${u.host}${u.pathname}${u.search}${u.hash}`;
};
const PROXY_PATH_RE = /^\/p\/(https?)\/([^/?#]+)([^?#]*)(\?[^#]*)?/;

// ---------- Neutrales Tab-Symbol (PNG, wird beim Start erzeugt – läuft in allen Browsern) ----------
function makeFaviconPng() {
  const crcT = [];
  for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; crcT[n] = c >>> 0; }
  const crc32 = (b) => { let c = 0xffffffff; for (const x of b) c = crcT[(c ^ x) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  const chunk = (type, data) => {
    const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
    const td = Buffer.concat([Buffer.from(type), data]);
    const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td));
    return Buffer.concat([len, td, crc]);
  };
  const S = 32, raw = Buffer.alloc((S * 4 + 1) * S);
  for (let y = 0; y < S; y++) {
    raw[y * (S * 4 + 1)] = 0;
    for (let x = 0; x < S; x++) {
      const inner = x >= 9 && x < 23 && y >= 9 && y < 23;
      const v = inner ? 205 : 64;
      const o = y * (S * 4 + 1) + 1 + x * 4;
      raw[o] = raw[o + 1] = raw[o + 2] = v; raw[o + 3] = 255;
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(S, 0); ihdr.writeUInt32BE(S, 4); ihdr[8] = 8; ihdr[9] = 6;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", ihdr), chunk("IDAT", zlib.deflateSync(raw)), chunk("IEND", Buffer.alloc(0))]);
}
const FAVICON_PNG = makeFaviconPng();
const FAVICON = "data:image/png;base64," + FAVICON_PNG.toString("base64");

// ---------- Werbe-/Tracking-Domains (werden sofort blockiert) ----------
const TRACKERS = [
  "google-analytics.com", "googletagmanager.com", "googletagservices.com", "googlesyndication.com", "doubleclick.net",
  "googleadservices.com", "adservice.google.com", "imasdk.googleapis.com", "2mdn.net", "facebook.net", "hotjar.com", "hotjar.io",
  "segment.io", "segment.com", "mixpanel.com", "amplitude.com", "clarity.ms", "scorecardresearch.com", "quantserve.com",
  "quantcount.com", "adnxs.com", "criteo.com", "criteo.net", "taboola.com", "outbrain.com", "amazon-adsystem.com",
  "adsrvr.org", "rubiconproject.com", "pubmatic.com", "openx.net", "casalemedia.com", "moatads.com", "adform.net",
  "smartadserver.com", "indexww.com", "bidswitch.net", "demdex.net", "krxd.net", "bluekai.com", "everesttech.net",
  "nr-data.net", "fullstory.com", "mouseflow.com", "crazyegg.com", "appsflyer.com", "adjust.com", "branch.io",
  "adinplay.com", "advertising.com", "yieldmo.com", "sharethrough.com", "33across.com", "lijit.com", "sovrn.com",
  "contextweb.com", "gumgum.com", "teads.tv", "media.net", "tiktok.com/analytics", "analytics.tiktok.com", "ads-twitter.com",
  "licdn.com/analytics", "snap.licdn.com", "bat.bing.com", "stats.g.doubleclick.net", "trafficjunky.net", "exoclick.com",
];
const TRACKER_HOSTS = TRACKERS.filter((d) => !d.includes("/"));
// Werbe-SDKs, die Spieleportale zum Starten brauchen (Google IMA/GPT). Mit BLOCK_AD_SDK=1 wieder blockieren.
const AD_SDK = ["doubleclick.net", "googlesyndication.com", "googletagservices.com", "imasdk.googleapis.com", "2mdn.net", "adservice.google.com", "googleadservices.com"];
const AD_SDK_OK = process.env.BLOCK_AD_SDK !== "1";
const isAdSdk = (host) => AD_SDK.some((d) => host === d || host.endsWith("." + d));
const isTracker = (host) => !ALLOW_TRACKERS && !(AD_SDK_OK && isAdSdk(host)) && TRACKER_HOSTS.some((d) => host === d || host.endsWith("." + d));

const TRACK_PARAMS = /^(utm_[a-z0-9_]+|fbclid|gclid|gclsrc|dclid|msclkid|yclid|twclid|ttclid|igshid|mc_eid|mc_cid|_ga|_gl|vero_id|s_kwcid|ef_id|wickedid)$/i;
function stripTracking(u) {
  const bad = [...u.searchParams.keys()].filter((k) => TRACK_PARAMS.test(k));
  for (const k of bad) u.searchParams.delete(k);
}

// ---------- Sicherheit ----------
function isPrivateIp(ip) {
  if (net.isIPv4(ip)) {
    const [a, b] = ip.split(".").map(Number);
    return (
      a === 0 || a === 10 || a === 127 ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) ||
      (a === 100 && b >= 64 && b <= 127) ||
      a >= 224
    );
  }
  const l = ip.toLowerCase();
  return l === "::1" || l === "::" || l.startsWith("fc") || l.startsWith("fd") || l.startsWith("fe80") || l.startsWith("::ffff:");
}
const HOST_CACHE = new Map();
async function assertPublicHost(hostname) {
  if (ALLOW_PRIVATE) return;
  const c = HOST_CACHE.get(hostname);
  if (c && Date.now() - c.t < 60000) {
    if (c.bad) throw new Error("Zugriff auf interne Adressen ist nicht erlaubt.");
    return;
  }
  const addrs = await dns.lookup(hostname, { all: true });
  const bad = !addrs.length || addrs.some((a) => isPrivateIp(a.address));
  HOST_CACHE.set(hostname, { bad, t: Date.now() });
  if (HOST_CACHE.size > 5000) HOST_CACHE.delete(HOST_CACHE.keys().next().value);
  if (bad) throw new Error("Zugriff auf interne Adressen ist nicht erlaubt.");
}

// === Ausgang über SOCKS5 (z. B. Cloudflare WARP im Proxy-Modus oder ein Wohn-IP-Anbieter) ===
//   EGRESS_SOCKS=127.0.0.1:40000   (Standard; läuft dort nichts, geht es automatisch direkt weiter, EGRESS_SOCKS=off schaltet es aus)
//   EGRESS_SOCKS_AUTH=user:pass    (nur bei Anbietern mit Anmeldung)
//   EGRESS_HOSTS=<Regex auf den Hostnamen>
const EGRESS_SOCKS = process.env.EGRESS_SOCKS === "off" ? "" : process.env.EGRESS_SOCKS || "127.0.0.1:40000";
const EGRESS_AUTH = process.env.EGRESS_SOCKS_AUTH || "";
const EGRESS_AUTO = process.env.EGRESS_AUTO !== "0";
const EGRESS_HOSTS = new RegExp(process.env.EGRESS_HOSTS || "(^|\\.)(agar\\.io|miniclippt\\.com|miniclip\\.com|skribbl\\.io|chesscomfiles\\.com|temu\\.com|tiktok\\.com|pokerpatio\\.com|recaptcha\\.net|twitch\\.tv|spotify\\.com|discord\\.com|reddit\\.com|medium\\.com|substack\\.com|steampowered\\.com|epicgames\\.com)$", "i");
const useEgress = (hostname) => !!EGRESS_SOCKS && EGRESS_HOSTS.test(hostname);
function socks5Connect(host, port, timeoutMs = 8000) {
  return new Promise((resolve, reject) => {
    const [ph, pp] = EGRESS_SOCKS.split(":");
    const sock = net.connect(Number(pp) || 40000, ph || "127.0.0.1");
    let stage = 0, buf = Buffer.alloc(0), done = false;
    const fail = (e) => { if (done) return; done = true; clearTimeout(tm); sock.destroy(); reject(e instanceof Error ? e : new Error(String(e))); };
    const tm = setTimeout(() => fail(new Error("socks timeout")), timeoutMs);
    sock.on("error", fail);
    sock.once("connect", () => sock.write(Buffer.from(EGRESS_AUTH ? [5, 2, 0, 2] : [5, 1, 0])));
    const onData = (d) => {
      buf = Buffer.concat([buf, d]);
      if (stage === 0) {
        if (buf.length < 2) return;
        if (buf[0] !== 5) return fail(new Error("socks proto"));
        if (buf[1] === 2) {
          if (!EGRESS_AUTH) return fail(new Error("socks auth nötig"));
          const [u, pw] = EGRESS_AUTH.split(":");
          const ub = Buffer.from(u), pb = Buffer.from(pw || "");
          buf = buf.subarray(2);
          return sock.write(Buffer.concat([Buffer.from([1, ub.length]), ub, Buffer.from([pb.length]), pb]));
        }
        if (buf[1] !== 0) return fail(new Error("socks auth"));
        buf = buf.subarray(2); stage = 1;
        const hb = Buffer.from(host);
        sock.write(Buffer.concat([Buffer.from([5, 1, 0, 3, hb.length]), hb, Buffer.from([port >> 8, port & 255])]));
        return;
      }
      if (stage === 1) {
        if (buf.length < 2) return;
        buf = buf.subarray(2); stage = 2;
      }
      if (stage === 2) {
        if (buf.length < 5) return;
        const need = buf[3] === 1 ? 10 : buf[3] === 4 ? 22 : 7 + buf[4];
        if (buf.length < need) return;
        if (buf[1] !== 0) return fail(new Error("socks Fehler " + buf[1]));
        const rest = buf.subarray(need);
        done = true; clearTimeout(tm);
        sock.removeListener("data", onData); sock.removeListener("error", fail);
        if (rest.length) sock.unshift(rest);
        resolve(sock);
      }
    };
    sock.on("data", onData);
  });
}

const HAVE_CURL = (() => {
  if (process.env.IMPOSTER === "0") return false;
  try { fs.accessSync(CURL, fs.constants.X_OK); return true; } catch (e) { return false; }
})();
if (!HAVE_CURL) console.warn(`[WARN] ${CURL} fehlt oder ist nicht ausführbar – Abruf läuft über Node (kein Browser-Fingerprint).`);

// Rückfall ohne curl: Nodes eigener TLS-Client, schlechterer Fingerprint, aber funktionsfähig
const HTTP_AGENT = new http.Agent({ keepAlive: true, maxSockets: 64 });
const HTTPS_AGENT = new httpsMod.Agent({ keepAlive: true, maxSockets: 64 });
function nodeFetch(target, opts) {
  return new Promise((resolve, reject) => {
    const method = (opts && opts.method) || "GET";
    const lib = target.protocol === "https:" ? httpsMod : http;
    const h = { ...((opts && opts.headers) || {}) };
    if (h["accept-encoding"]) h["accept-encoding"] = "gzip, deflate, br"; // Node kann hier kein zstd
    const r = lib.request(target, { method, headers: h, agent: target.protocol === "https:" ? HTTPS_AGENT : HTTP_AGENT }, (inc) => {
      const hd = new Headers();
      for (let i = 0; i < inc.rawHeaders.length; i += 2) { try { hd.append(inc.rawHeaders[i], inc.rawHeaders[i + 1]); } catch (e) {} }
      let s = inc;
      const enc = String(inc.headers["content-encoding"] || "").toLowerCase();
      if (enc === "gzip" || enc === "x-gzip") s = inc.pipe(zlib.createGunzip());
      else if (enc === "deflate") s = inc.pipe(zlib.createInflate());
      else if (enc === "br") s = inc.pipe(zlib.createBrotliDecompress());
      if (s !== inc) { hd.delete("content-encoding"); hd.delete("content-length"); inc.on("error", (e) => s.destroy(e)); }
      const nobody = method === "HEAD" || [101, 204, 205, 304].includes(inc.statusCode);
      if (nobody) inc.resume(); // sonst wird die Verbindung nicht wiederverwendet
      resolve(new Response(nobody ? null : Readable.toWeb(s), { status: inc.statusCode, statusText: inc.statusMessage, headers: hd }));
    });
    r.on("error", reject);
    r.setTimeout(30000, () => r.destroy(new Error("timeout")));
    if (opts && opts.signal) {
      const ab = () => r.destroy(opts.signal.reason instanceof Error ? opts.signal.reason : new Error("abort"));
      if (opts.signal.aborted) ab(); else opts.signal.addEventListener("abort", ab, { once: true });
    }
    if (opts && opts.body) r.end(opts.body); else r.end();
  });
}

// Abruf über curl-impersonate: echter Chrome-ClientHello, echtes HTTP/2, Chrome-Headerreihenfolge.
// --compressed entpackt selbst; content-encoding/content-length/transfer-encoding fallen in DROP_RES ohnehin weg.
function curlFetch(target, opts, proxy) {
  if (!HAVE_CURL) return nodeFetch(target, opts);
  return new Promise((resolve, reject) => {
    const method = (opts && opts.method) || "GET";
    const args = ["-sS", "--http2", "--compressed", "--max-time", "30", "-i", "-X", method];
    if (proxy) args.push("--proxy", "socks5h://" + proxy);
    for (const [k, v] of Object.entries((opts && opts.headers) || {})) {
      if (/^host$/i.test(k)) continue;
      args.push("-H", `${k}: ${v}`);
    }
    if (opts && opts.body) args.push("--data-binary", "@-");
    args.push(target.href);

    const p = spawn(CURL, args, { stdio: ["pipe", "pipe", "pipe"] });
    const chunks = [];
    let err = "", settled = false;
    const done = (fn, v) => { if (settled) return; settled = true; fn(v); };
    p.stderr.on("data", (d) => { if (err.length < 4000) err += d; });
    p.stdout.on("data", (d) => chunks.push(d));
    p.on("error", (e) => nodeFetch(target, opts).then((r) => done(resolve, r), () => done(reject, e)));
    p.on("close", (code) => {
      if (code !== 0) {
        const m = "curl " + code + ": " + err.trim().slice(0, 200);
        return nodeFetch(target, opts).then((r) => done(resolve, r), () => done(reject, new Error(m)));
      }
      let buf = Buffer.concat(chunks), raw, status = 0, statusText = "";
      for (;;) { // 1xx-Blöcke überspringen
        const end = buf.indexOf("\r\n\r\n");
        if (end < 0) return done(reject, new Error("curl: keine Kopfzeilen"));
        raw = buf.subarray(0, end).toString("latin1");
        buf = buf.subarray(end + 4);
        const m = /^HTTP\/[\d.]+ (\d{3})(?: (.*))?$/.exec(raw.split("\r\n")[0]);
        if (!m) return done(reject, new Error("curl: unlesbare Antwort"));
        status = Number(m[1]); statusText = m[2] || "";
        if (status >= 200) break;
      }
      const hd = new Headers();
      for (const line of raw.split("\r\n").slice(1)) {
        const i = line.indexOf(":");
        if (i <= 0) continue;
        try { hd.append(line.slice(0, i).trim(), line.slice(i + 1).trim()); } catch (e) {}
      }
      const nobody = method === "HEAD" || [101, 204, 205, 304].includes(status);
      done(resolve, new Response(nobody || !buf.length ? null : buf, { status, statusText, headers: hd }));
    });
    if (opts && opts.body) p.stdin.end(opts.body); else p.stdin.end();
    if (opts && opts.signal) {
      const ab = () => p.kill("SIGKILL");
      if (opts.signal.aborted) ab(); else opts.signal.addEventListener("abort", ab, { once: true });
    }
  });
}

// Protokoll der Anfragen über den Ausgang (für /__dbg?egress=1)
const EGRESS_LOG = [];
function egressNote(target, opts, how, status, extra) {
  try {
    const h = {};
    for (const [k, v] of Object.entries((opts && opts.headers) || {})) {
      h[k] = /^cookie$/i.test(k)
        ? "(" + String(v).length + " Zeichen) Namen: " + String(v).split(/;\s*/).map((x) => x.split("=")[0]).join(",").slice(0, 300)
        : /^authorization$/i.test(k) ? "(" + String(v).length + " Zeichen)" : String(v).slice(0, 100);
    }
    EGRESS_LOG.push({ t: new Date().toISOString().slice(11, 19), m: (opts && opts.method) || "GET", u: target.href.slice(0, 160), how, status, h, body: opts && opts.body ? opts.body.length : 0, x: extra || "", n: (opts && opts.note) || "" });
    if (EGRESS_LOG.length > 40) EGRESS_LOG.shift();
  } catch (e) {}
}

// Cloudflare-Prüfung lösen (Cookie cf_clearance ist an Ausgangs-IP und Kennung gebunden).
// Über curlFetch, weil proxy.js globalThis.fetch für die Erlaubnisliste abfängt und der Solver sonst eine Sperrseite bekommt.
async function solveCf(target, sess) {
  const post = async (url, body) => JSON.parse(await (await curlFetch(new URL(url), {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: Buffer.from(JSON.stringify({ clientKey: CAPSOLVER, ...body })),
  }, null)).text());
  const task = await post("https://api.capsolver.com/createTask", {
    task: { type: "AntiCloudflareTask", websiteURL: target.href, proxy: "socks5://" + EGRESS_SOCKS },
  });
  if (task.errorId) throw new Error("Solver: " + task.errorDescription);
  for (let i = 0; i < 40; i++) {
    await new Promise((r) => setTimeout(r, 1500));
    const r = await post("https://api.capsolver.com/getTaskResult", { taskId: task.taskId });
    if (r.errorId) throw new Error("Solver: " + r.errorDescription);
    if (r.status !== "ready") continue;
    CF_UA.set(target.hostname, r.solution.userAgent);
    storeCookies(sess, target.hostname, Object.entries(r.solution.cookies || {}).map(([k, v]) => `${k}=${v}; Path=/; Domain=${target.hostname}`));
    CF_SOLVED.set(target.hostname, Date.now());
    return;
  }
  throw new Error("Solver: Zeitüberschreitung");
}

// Dateien (Bilder, Skripte, CSS, Videos …) laufen über Node: Verbindung wird wiederverwendet und direkt gestreamt.
// Seiten und fetch/XHR bleiben bei curl (Browser-Fingerprint). Blockt ein Server Node, nimmt er 10 Minuten lang curl.
const STATIC_DEST = /^(script|style|image|font|audio|video|track|manifest|worker|sharedworker)$/;
const NEEDS_CURL = new Map();
async function smartFetch(target, opts) {
  const h = (opts && opts.headers) || {};
  const simple = ((opts && opts.method) || "GET") === "GET" && (STATIC_DEST.test(h["sec-fetch-dest"] || "") || !!h.range);
  if (simple && !(NEEDS_CURL.get(target.hostname) > Date.now())) {
    try {
      const r = await nodeFetch(target, opts);
      if (![403, 429, 503].includes(r.status)) return r;
      if (r.body) r.body.cancel().catch(() => {});
      NEEDS_CURL.set(target.hostname, Date.now() + 600000);
    } catch (e) {
      if (opts && opts.signal && opts.signal.aborted) throw e;
    }
  }
  return curlFetch(target, opts, null);
}

async function upFetch(target, opts) {
  if (useEgress(target.hostname)) {
    // WARP meldet gelegentlich einzelne Verbindungsfehler ("socks Fehler 4"): bis zu 3 Versuche über den Ausgang,
    // erst danach geht es direkt weiter.
    for (let i = 1; i <= 3; i++) {
      try {
        const r = await curlFetch(target, opts, EGRESS_SOCKS);
        let x = "";
        if (r.status >= 400) { try { x = (await r.clone().text()).replace(/\s+/g, " ").slice(0, 160); } catch (e) {} }
        egressNote(target, opts, "socks" + (i > 1 ? " (Versuch " + i + ")" : ""), r.status, x);
        return r;
      } catch (e) {
        const m = String((e && e.message) || e);
        egressNote(target, opts, "socks-fehler" + (i > 1 ? " (Versuch " + i + ")" : ""), 0, m);
        if (/curl (5|6|7|28|35|55)/i.test(m) && i < 3 && !(opts && opts.signal && opts.signal.aborted)) {
          await new Promise((r) => setTimeout(r, 250 * i));
          continue;
        }
        log("[EGRESS] SOCKS nicht nutzbar, gehe direkt:", m);
        break;
      }
    }
  }
  return smartFetch(target, opts);
}

const sha = (s) => crypto.createHash("sha256").update(s).digest();
function authorized(req) {
  if (!PASSWORD) return true;
  const h = req.headers.authorization || "";
  if (!h.startsWith("Basic ")) return false;
  const pass = Buffer.from(h.slice(6), "base64").toString().split(":").slice(1).join(":");
  return crypto.timingSafeEqual(sha(pass), sha(PASSWORD));
}

// Einfache Mengenbegrenzung pro IP (nur im Arbeitsspeicher, 1 Minute, nie protokolliert)
const buckets = new Map();
function limited(req) {
  const ip = (req.headers["x-forwarded-for"] || "").split(",")[0].trim() || req.socket.remoteAddress || "?";
  const now = Date.now();
  let b = buckets.get(ip);
  if (!b || now - b.t > 60000) { b = { n: 0, t: now }; buckets.set(ip, b); }
  return ++b.n > RATE;
}

function normalizeInput(raw) {
  let u = (raw || "").trim();
  if (!u) throw new Error("Keine URL angegeben.");
  if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(u)) u = "https://" + u;
  const url = new URL(u);
  if (!["http:", "https:"].includes(url.protocol)) throw new Error("Nur http/https erlaubt.");
  return url;
}

const SEARCH = {
  ddg: "https://duckduckgo.com/html/?q=",
  google: "https://www.google.com/search?q=",
  bing: "https://www.bing.com/search?q=",
  brave: "https://search.brave.com/search?q=",
  startpage: "https://www.startpage.com/do/search?q=",
  ecosia: "https://www.ecosia.org/search?q=",
};
// Einstellungen aus dem Cookie hhh_cfg (setzt das Einstellungsmenü); nur bekannte Werte werden übernommen
// Adress-Tarnung: Skripte bestimmter Seiten sehen location.hostname/host/origin/href der ECHTEN Seite statt der Proxy-Adresse
// (Spiele prüfen oft "läuft das auf crazygames.com?"). Einstellung fix: "games" (Standard), "all", "off".
const FIX_HOSTS = /(^|\.)(crazygames\.com|poki\.com|poki-gdn\.com|gamedistribution\.com|y8\.com|kongregate\.com|armorgames\.com|miniclip\.com|newgrounds\.com|ngfiles\.com|itch\.io|itch\.zone|gamemonetize\.com|coolmathgames\.com|silvergames\.com|kiz10\.com|addictinggames\.com|geforcenow\.com|nvidia\.com|nvidiagrid\.net|dirtbound\.fr|krunker\.io)$/i;
// Streaming-Dienste (GeForce NOW) laufen über WebRTC: dort wird es automatisch erlaubt, überall sonst bleibt es aus (Einstellung "WebRTC erlauben" gilt für alle Seiten).
const RTC_HOSTS = /(^|\.)(geforcenow\.com|nvidia\.com|nvidiagrid\.net|nvidia\.cn)$/i;
// CrazyGames-SDK v3 funktioniert laut CrazyGames nur auf crazygames.com/localhost (sonst "disabled", jeder Aufruf wirft einen Fehler).
// Darum liefert der Proxy eine Attrappe: init() klappt, Werbung ist sofort "fertig", Speicherstände liegen im Browser.
function cgStub() {
  var noop = function () {};
  var P = function (v) { return Promise.resolve(v); };
  var pre = "__cgdata:";
  var SDK = {
    environment: "crazygames",
    init: function () { return P(); },
    game: {
      gameplayStart: noop, gameplayStop: noop, loadingStart: noop, loadingStop: noop, happytime: noop,
      isInstantMultiplayer: false,
      settings: { disableChat: false, muteAudio: false },
      addSettingsChangeListener: noop, removeSettingsChangeListener: noop,
      inviteLink: function () { return ""; }, showInviteButton: function () { return ""; }, hideInviteButton: noop,
      getInviteParam: function () { return null; },
    },
    ad: {
      requestAd: function (type, cb) {
        cb = cb || {};
        setTimeout(function () {
          try { if (cb.adStarted) cb.adStarted(); } catch (e) {}
          setTimeout(function () { try { if (cb.adFinished) cb.adFinished(); } catch (e) {} }, 0);
        }, 0);
      },
      hasAdblock: function () { return P(false); },
      prefetchAd: noop,
    },
    banner: {
      requestBanner: function () { return P(); }, requestResponsiveBanner: function () { return P(); },
      clearBanner: noop, clearAllBanners: noop,
    },
    user: {
      isUserAccountAvailable: false,
      systemInfo: { countryCode: "US", locale: "en-US", browser: { name: "Chrome", version: "124" }, os: { name: "Windows", version: "10" }, device: { type: "desktop" } },
      getUser: function () { return P(null); }, getUserToken: function () { return P(""); },
      showAuthPrompt: function () { return P(null); }, showAccountLinkPrompt: function () { return P(null); },
      addAuthListener: noop, removeAuthListener: noop,
    },
    data: {
      getItem: function (k) { try { return localStorage.getItem(pre + k); } catch (e) { return null; } },
      setItem: function (k, v) { try { localStorage.setItem(pre + k, String(v)); } catch (e) {} },
      removeItem: function (k) { try { localStorage.removeItem(pre + k); } catch (e) {} },
      clear: function () {
        try {
          var ks = [], i, k;
          for (i = 0; i < localStorage.length; i++) { k = localStorage.key(i); if (k && k.indexOf(pre) === 0) ks.push(k); }
          ks.forEach(function (x) { localStorage.removeItem(x); });
        } catch (e) {}
      },
    },
    analytics: { trackOrder: noop },
  };
  window.CrazyGames = window.CrazyGames || {};
  window.CrazyGames.SDK = SDK;
}
const CG_STUB = "(" + cgStub.toString() + ")();\n";
// Cookiebot-Ersatz: Das echte Banner läuft auf der Proxy-Domain nicht richtig und legt sich über die Seite.
// Die Attrappe zeigt nichts an und meldet der Seite "nur notwendige Cookies" (Statistik und Marketing abgelehnt).
function cookiebotStub() {
  if (window.Cookiebot) return;
  var noop = function () {};
  var C = {
    consent: { necessary: true, preferences: false, statistics: false, marketing: false, method: "explicit", stamp: "-1" },
    consented: false, declined: true, hasResponse: true, doNotTrack: true,
    show: noop, hide: noop, renew: noop, withdraw: noop, runScripts: noop, getScript: noop, submitCustomConsent: noop,
  };
  window.Cookiebot = window.CookieConsent = C;
  var fire = function () {
    ["ConsentReady", "Load", "Decline"].forEach(function (n) {
      try { window.dispatchEvent(new Event("CookiebotOn" + n)); } catch (e) {}
      try { var f = window["CookiebotCallback_On" + n]; if (typeof f === "function") f(); } catch (e) {}
    });
  };
  // erst nach den Skripten der Seite melden, damit deren Listener schon angemeldet sind
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", fire);
  else setTimeout(fire, 0);
}
const COOKIEBOT_STUB = "(" + cookiebotStub.toString() + ")();\n";
const COOKIEBOT_HOSTS = /^consent\.cookiebot\.(com|eu)$/i;
// OneTrust/CookiePro-Ersatz (Krunker): otBannerSdk.js stürzt auf der Proxy-Domain ab ("undefined is not an object (evaluating 'r.DomainData')"),
// weil die Konfiguration (…/consent/…/de.json) 404 liefert; das Spiel startet dann nicht. Die Attrappe meldet "nur notwendige Cookies" und ruft OptanonWrapper auf.
function onetrustStub() {
  var noop = function () {};
  var groups = ",C0001,";
  var O = window.OneTrust = window.OneTrust || {};
  var api = {
    IsAlertBoxClosed: function () { return true; },
    IsAlertBoxClosedAndValid: function () { return true; },
    OnConsentChanged: function (f) { if (typeof f === "function") setTimeout(function () { try { f({ detail: ["C0001"] }); } catch (e) {} }, 0); },
    AllowAll: noop, RejectAll: noop, Close: noop, LoadBanner: noop, ToggleInfoDisplay: noop, changeLanguage: noop,
    InsertScript: noop, InsertHtml: noop, UpdateConsent: noop, SetAlertBoxClosed: noop, initializeCookiePolicyHtml: noop,
    GetDomainData: function () { return { ShowAlertNotice: false, IsConsentLoggingEnabled: false, Groups: [] }; },
    getGeolocationData: function () { return { country: "DE", state: "", stateName: "", continent: "EU" }; },
    geolocationResponse: { countryCode: "DE", stateCode: "", continentCode: "EU" },
    Init: noop, dataSubjectId: "", IsAlertBoxClosedCookie: function () { return "true"; },
  };
  for (var k in api) O[k] = api[k];
  window.Optanon = window.Optanon || { OnConsentChanged: api.OnConsentChanged, Close: noop, ToggleInfoDisplay: noop, IsAlertBoxClosed: api.IsAlertBoxClosed };
  window.OnetrustActiveGroups = groups;
  window.OptanonActiveGroups = groups;
  var fire = function () {
    try { if (typeof window.OptanonWrapper === "function") window.OptanonWrapper(); } catch (e) {}
    try { window.dispatchEvent(new CustomEvent("OneTrustGroupsUpdated", { detail: ["C0001"] })); } catch (e) {}
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { setTimeout(fire, 0); });
  else setTimeout(fire, 0);
}
const ONETRUST_STUB = "(" + onetrustStub.toString() + ")();\n";
const ONETRUST_HOSTS = /^(cookie-cdn\.cookiepro\.com|cdn\.cookiepro\.com|cdn\.cookielaw\.org|cookie-cdn\.cookielaw\.org)$/i;
// AdSense (adsbygoogle.js): auf der Proxy-Domain gibt es ohnehin keine Anzeigen, und wenn der Browser das Skript blockiert,
// reagieren manche Seiten mit Absturz oder Neuladen. Darum zeigt die Adresse auf eine leere Attrappe unter neutralem Namen.
const NOADS_PATH = "/__leer.js";
const NOADS_STUB = "(function(){var a=window.adsbygoogle=window.adsbygoogle||[];a.loaded=true;a.push=function(){return 0};})();\n";
const NOADS_ATTR_RE = /(\ssrc\s*=\s*)"\/p\/https?\/pagead2\.googlesyndication\.com\/pagead\/js\/adsbygoogle\.js[^"]*"/gi;
const locFix = (host, cfg) => (cfg.fix === "off" ? false : cfg.fix === "all" ? true : FIX_HOSTS.test(host));
const LOC_RE = /(?<![\w$.])(?:(?:window|self|globalThis|document)\s*\.\s*)?location\s*\.\s*(hostname|host|origin)\b(?!\s*(?:=(?!=)|\+=))/g;
const HREF_RE = /(?<![\w$.])(?:(?:window|self|globalThis|document)\s*\.\s*)?location\s*\.\s*href\b/g;
const ASSIGN_RE = /(?<![\w$.])(?:window|self|globalThis|document)\s*\.\s*location\s*=(?!=)/g;
const CALL_RE = /(?<![\w$.])(?:(?:window|self|globalThis|document)\s*\.\s*)?location\s*\.\s*(assign|replace)\s*\(/g;
const LOCX = "(globalThis.__hhhLoc||location)";
const fixLoc = (js) => {
  if (js.indexOf("location") < 0) return js;
  return js.replace(LOC_RE, LOCX + ".$1").replace(HREF_RE, LOCX + ".href").replace(ASSIGN_RE, LOCX + ".href=").replace(CALL_RE, LOCX + ".$1(");
};
// ES-Module mit absoluten Adressen: `import x from "https://…"`, `export * from "https://…"`, `import "https://…"`, `import("https://…")`
// und Import-Maps holt der Browser sonst direkt von der Zielseite (fremder Ursprung, keine CORS-Header) → "Importing a module script failed".
// Darum werden diese Adressen (auch //host/…) auf Proxy-Adressen umgeschrieben. Relative Adressen brauchen das nicht (sie lösen gegen die Proxy-Adresse des Skripts auf).
const IMP_FROM_RE = /((?<![\w$.])(?:import|export)\b[^;'"`()]*?\bfrom\s*)(["'])((?:https?:)?\/\/[^"'\s\\]+)\2/g;
const IMP_SIDE_RE = /((?<![\w$.])import\s*)(["'])((?:https?:)?\/\/[^"'\s\\]+)\2/g;
const IMP_DYN_RE = /((?<![\w$.])import\s*\(\s*(?:\/\*[\s\S]*?\*\/\s*)*)(["'`])((?:https?:)?\/\/[^"'`\s$\\]+)\2(?=\s*[,)])/g;
const MOD_JS_MAX = 2 * 1024 * 1024; // größere JS-Dateien werden nicht zum Umschreiben zwischengespeichert, sondern unverändert durchgereicht
// Dynamische Importe mit berechneter Adresse (import(CDN + pfad), import(url), import(`${base}/x.js`)) kennt man erst zur Laufzeit:
// Das Argument läuft durch __hhhS (Seiten-Shim bzw. Worker-Vorspann), das absolute und /-Adressen auf Proxy-Adressen umbiegt und alles andere unverändert lässt.
// Das eigentliche import() bleibt an Ort und Stelle, relative Adressen lösen also weiter gegen das aufrufende Modul auf.
function skipStr(js, k) { // k = Index des öffnenden Anführungszeichens; liefert Index des schließenden (oder -1)
  const q = js[k];
  for (k++; k < js.length; k++) {
    const c = js[k];
    if (c === "\\") k++;
    else if (c === q) return k;
    else if (q === "`" && c === "$" && js[k + 1] === "{") { k = skipBraces(js, k + 1); if (k < 0) return -1; }
    else if (c === "\n" && q !== "`") return -1;
  }
  return -1;
}
function skipBraces(js, k) { // k = Index von "{"; liefert Index des passenden "}" (oder -1)
  let d = 0;
  for (; k < js.length; k++) {
    const c = js[k];
    if (c === '"' || c === "'" || c === "`") { k = skipStr(js, k); if (k < 0) return -1; }
    else if (c === "{") d++;
    else if (c === "}" && --d === 0) return k;
  }
  return -1;
}
function importArgEnd(js, open) { // open = Index von "(" nach import; liefert { end, comma } oder null (unklar → nicht anfassen)
  let d = 0, comma = false;
  for (let k = open; k < js.length && k < open + 600; k++) {
    const c = js[k];
    if (c === '"' || c === "'" || c === "`") { k = skipStr(js, k); if (k < 0) return null; }
    else if (c === "(" || c === "[" || c === "{") d++;
    else if (c === ")" || c === "]" || c === "}") { if (--d === 0) return c === ")" ? { end: k, comma } : null; }
    else if (c === "," && d === 1) comma = true;
    else if (c === ";" || c === "/" && (js[k + 1] === "/" || js[k + 1] === "*")) return null;
  }
  return null;
}
const IMP_CALL_RE = /(?<![\w$.])import\s*\(/g;
const SIMPLE_STR_RE = /^\s*(["'])[^"'\\]*\1\s*$|^\s*`[^`$\\]*`\s*$/;
function rewriteDynamicImports(js, base) {
  if (js.indexOf("import") < 0) return js;
  const B = JSON.stringify(base).replace(/</g, "\\u003c");
  let out = "", last = 0, m;
  IMP_CALL_RE.lastIndex = 0;
  while ((m = IMP_CALL_RE.exec(js))) {
    const open = m.index + m[0].length - 1;
    const r = importArgEnd(js, open);
    if (!r || r.comma) continue;
    const arg = js.slice(open + 1, r.end);
    if (!arg.trim() || SIMPLE_STR_RE.test(arg)) continue; // fester Text: schon durch IMP_DYN_RE bzw. nativ richtig
    if (/^\s*\{/.test(js.slice(r.end + 1, r.end + 40))) continue; // import(x){…} = Methodendefinition, kein Aufruf
    out += js.slice(last, open + 1) + "(globalThis.__hhhS||function(b,s){return s})(" + B + "," + arg + ")";
    last = r.end;
    IMP_CALL_RE.lastIndex = r.end;
  }
  return last ? out + js.slice(last) : js;
}
function rewriteImports(js, base) {
  if (js.indexOf("import") < 0 && js.indexOf("export") < 0) return js;
  const f = (m, pre, q, u) => {
    try { return pre + q + proxify(new URL(u, base).href) + q; } catch (e) { return m; }
  };
  if (js.indexOf("//") >= 0) js = js.replace(IMP_FROM_RE, f).replace(IMP_SIDE_RE, f).replace(IMP_DYN_RE, f);
  return rewriteDynamicImports(js, base);
}
// <script type="importmap">: Werte (und URL-artige Schlüssel/Scopes) auf Proxy-Adressen umschreiben, bare Namen ("three") bleiben
function rewriteImportMap(txt, base) {
  try {
    const urlLike = (k) => /^(?:[a-z][a-z0-9+.-]*:|\/|\.\.?\/)/i.test(k);
    const mapImports = (o) => {
      const r = {};
      for (const [k, v] of Object.entries(o || {})) r[urlLike(k) ? toProxy(k, base) || k : k] = typeof v === "string" ? toProxy(v, base) || v : v;
      return r;
    };
    const j = JSON.parse(txt);
    if (j.imports) j.imports = mapImports(j.imports);
    if (j.scopes) {
      const s = {};
      for (const [k, v] of Object.entries(j.scopes)) s[toProxy(k, base) || k] = mapImports(v);
      j.scopes = s;
    }
    return JSON.stringify(j).replace(/</g, "\\u003c");
  } catch (e) { return txt; }
}
// Art eines <script>-Blocks anhand seines type-Attributs
function scriptKind(tag) {
  const m = /\stype\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i.exec(tag);
  const t = String((m && (m[1] ?? m[2] ?? m[3])) || "").trim().toLowerCase();
  if (t === "importmap") return "importmap";
  return !t || t === "module" || /^(?:text|application)\/(?:x-)?(?:java|ecma)script$/.test(t) ? "js" : "other";
}
// OAuth & Co.: Adressen, die auf den Proxy selbst zeigen (z. B. redirect_uri), werden auf die echte Adresse der Seite umgeschrieben,
// sonst lehnt der Login-Server sie ab ("invalid redirect_uri").
function realOriginOf(req, cookies) {
  try { const m = PROXY_PATH_RE.exec(new URL(req.headers.referer || "").pathname); if (m) return validOrigin(`${m[1]}://${m[2]}`); } catch (e) {}
  try { if (cookies.hhh_t) return validOrigin(decodeURIComponent(cookies.hhh_t)); } catch (e) {}
  return null;
}
const OAUTH_KEYS = ["redirect_uri", "redirect_url", "post_logout_redirect_uri", "return_to", "returnTo", "callback_url", "redirectUri", "redirect"];
function fixOauth(target, req, cookies) {
  const ph = String(req.headers.host || "");
  if (!ph) return;
  for (const k of OAUTH_KEYS) {
    const v = target.searchParams.get(k);
    if (!v || !v.includes(ph)) continue;
    try {
      const ru = new URL(v);
      if (ru.host !== ph) continue;
      const pm = PROXY_PATH_RE.exec(ru.pathname + ru.search);
      let real = null;
      if (pm) real = `${pm[1]}://${pm[2]}${pm[3] || "/"}${pm[4] || ""}`;
      else { const ro = realOriginOf(req, cookies); if (ro) real = ro + ru.pathname + ru.search; }
      if (real) target.searchParams.set(k, real);
    } catch (e) {}
  }
}
function readCfg(raw) {
  let j = {};
  try { j = JSON.parse(decodeURIComponent(raw || "")) || {}; } catch (e) {}
  const o = {};
  if (typeof j.se === "string" && SEARCH[j.se]) o.se = j.se;
  if (j.start === "home") o.start = "home";
  if (j.hist === false) o.hist = false;
  if (j.trk === false) o.trk = false;
  if (j.params === false) o.params = false;
  if (typeof j.rtc === "boolean") o.rtc = j.rtc;
  if (j.js === false) o.js = false;
  if (j.fix === "all" || j.fix === "off") o.fix = j.fix;
  if (j.sdk === false) o.sdk = false;
  const z = Number(j.zoom);
  if (z >= 50 && z <= 200) o.zoom = Math.round(z);
  if (typeof j.lang === "string" && /^[a-z]{2}(-[A-Za-z]{2})?$/.test(j.lang)) o.lang = j.lang;
  return o;
}
function resolveQuery(q, se) {
  q = (q || "").trim();
  if (!q) return null;
  if (/^[a-z][a-z0-9+.-]*:\/\//i.test(q)) return q;
  if (!/\s/.test(q) && /^[^\s/]+\.[a-z]{2,}(:\d+)?([/?#].*)?$/i.test(q)) return "https://" + q;
  return (SEARCH[se] || SEARCH.ddg) + encodeURIComponent(q);
}

// ---------- Cookies ----------
// Browser ↔ Proxy: nur hhh_sid (Sitzung) und hhh_t (zuletzt geöffnete Seite). Beides Sitzungs-Cookies.
// Proxy ↔ Zielseiten: eigener Cookie-Speicher im Arbeitsspeicher; nach 2 h Inaktivität gelöscht.
function parseCookies(h) {
  const o = {};
  (h || "").split(/;\s*/).forEach((p) => {
    const i = p.indexOf("=");
    if (i > 0) o[p.slice(0, i)] = p.slice(i + 1);
  });
  return o;
}
function cookieStr(req, name, value, maxAge) {
  const secure = req.socket.encrypted || req.headers["x-forwarded-proto"] === "https";
  return `${name}=${value}; Path=/; HttpOnly; SameSite=Lax${maxAge != null ? `; Max-Age=${maxAge}` : ""}${secure ? "; Secure" : ""}`;
}

const SESSIONS = new Map();
function getSession(id) {
  let s = id && SESSIONS.get(id);
  if (!s) s = { id: crypto.randomBytes(16).toString("hex"), jar: [], t: 0, nav: new Map() };
  s.t = Date.now();
  SESSIONS.delete(s.id);
  SESSIONS.set(s.id, s);
  while (SESSIONS.size > 1000) SESSIONS.delete(SESSIONS.keys().next().value);
  return s;
}
setInterval(() => {
  const now = Date.now();
  for (const [k, s] of SESSIONS) if (now - s.t > 2 * 3600 * 1000) SESSIONS.delete(k);
  for (const [k, b] of buckets) if (now - b.t > 60000) buckets.delete(k);
  for (const [k, c] of HOST_CACHE) if (now - c.t > 120000) HOST_CACHE.delete(k);
}, 60000).unref();

const hostMatch = (host, c) => (c.hostOnly ? host === c.domain : host === c.domain || host.endsWith("." + c.domain));
// fromJs: Cookie kam von document.cookie der Seite (darf keine HttpOnly-Cookies überschreiben, kann selbst nie HttpOnly sein)
function storeCookies(sess, host, list, fromJs) {
  for (const sc of list) {
    const [nv, ...attrs] = sc.split(";");
    const i = nv.indexOf("=");
    if (i <= 0) continue;
    const c = { name: nv.slice(0, i).trim(), value: nv.slice(i + 1).trim(), domain: host.toLowerCase(), hostOnly: true, path: "/", expires: null, secure: false, httpOnly: false };
    for (const a of attrs) {
      const [k, ...v] = a.trim().split("=");
      const key = k.toLowerCase();
      const val = v.join("=").trim();
      if (key === "domain" && val) { c.domain = val.replace(/^\./, "").toLowerCase(); c.hostOnly = false; }
      else if (key === "path" && val.startsWith("/")) c.path = val;
      else if (key === "max-age") { const n = parseInt(val, 10); if (!isNaN(n)) c.expires = Date.now() + n * 1000; }
      else if (key === "expires" && c.expires === null) { const d = Date.parse(val); if (!isNaN(d)) c.expires = d; }
      else if (key === "secure") c.secure = true;
      else if (key === "httponly" && !fromJs) c.httpOnly = true;
    }
    if (!c.hostOnly && !(host === c.domain || host.endsWith("." + c.domain))) continue;
    if (fromJs && sess.jar.some((x) => x.httpOnly && x.name === c.name && x.domain === c.domain && x.path === c.path)) continue;
    sess.jar = sess.jar.filter((x) => !(x.name === c.name && x.domain === c.domain && x.path === c.path));
    if (c.expires !== null && c.expires <= Date.now()) continue;
    sess.jar.push(c);
  }
  if (sess.jar.length > 1000) sess.jar.splice(0, sess.jar.length - 1000);
}
// jsOnly: nur Cookies, die auch document.cookie sehen dürfte (ohne HttpOnly)
function cookieHeader(sess, url, jsOnly) {
  const now = Date.now();
  return sess.jar
    .filter((c) => (c.expires === null || c.expires > now) && hostMatch(url.hostname, c) && url.pathname.startsWith(c.path) && (!c.secure || url.protocol === "https:") && !(jsOnly && c.httpOnly))
    .map((c) => `${c.name}=${c.value}`)
    .join("; ");
}
const getSetCookie = (h) => (typeof h.getSetCookie === "function" ? h.getSetCookie() : []);

// ---------- Umschreiben ----------
function toProxy(v, base) {
  v = decodeEntities(String(v)).trim();
  if (!v || /^(#|data:|javascript:|mailto:|tel:|blob:|about:)/i.test(v)) return null;
  try {
    const u = new URL(v, base);
    return /^https?:$/.test(u.protocol) ? proxify(u.href) : null;
  } catch (e) {
    return null;
  }
}

function rewriteCss(css, base) {
  const enc = (p) => p.replace(/['()]/g, (c) => "%" + c.charCodeAt(0).toString(16).toUpperCase());
  css = css.replace(
    /url\(\s*(?:&quot;|&#39;|["'])?([^"')\s][^"')]*?)(?:&quot;|&#39;|["'])?\s*\)/gi,
    (m, v) => {
      const p = toProxy(v, base);
      return p ? `url(${enc(p)})` : m;
    }
  );
  css = css.replace(/@import\s+(["'])([^"']+)\1/gi, (m, q, v) => {
    const p = toProxy(v, base);
    return p ? `@import "${p}"` : m;
  });
  return css;
}

// === Läuft im Browser der Zielseite (auch in iframes) ===
function shimMain(B, SPOOF, NAME, WEBRTC, CK0, UA0, LANG) {
  var ORIGIN = location.origin;
  var REAL = new URL(B);
  var isTop = window.top === window.self;
  var spoof = SPOOF && isTop;
  var PROXIED = /^\/p\/https?\/[^\/?#]+/;
  var RAWFETCH = window.fetch ? window.fetch.bind(window) : null; // unverändertes fetch (für /__cookie)
  window.__hhhOrigin = REAL.origin;
  window.__hhhURL = B;
  // Argument eines import(...) mit berechneter Adresse (siehe rewriteDynamicImports): absolute und /-Adressen → Proxy-Adresse, sonst unverändert
  window.__hhhS = function (b, s) {
    try {
      if (typeof s !== "string" && !(s instanceof URL)) return s;
      var t = String(s);
      if (/^(?:https?:)?\/\//i.test(t) || (t.charAt(0) === "/" && !/^\/(?:p\/|__)/.test(t))) {
        var a = new URL(t, b);
        if (a.origin !== ORIGIN) return px(a.href);
      }
    } catch (e) {}
    return s;
  };
  try {
    window.__hhhLoc = {
      hostname: REAL.hostname, host: REAL.host, origin: REAL.origin,
      set href(v) { try { location.href = px(v); } catch (e) {} },
      assign: function (u) { location.assign(px(u)); },
      replace: function (u) { location.replace(px(u)); },
      reload: function () { location.reload(); },
      get href() { var m = /^\/p\/(https?)\/([^\/?#]+)(.*)$/.exec(location.pathname + location.search); return (m ? m[1] + "://" + m[2] + m[3] : REAL.origin + location.pathname + location.search) + location.hash; },
    };
  } catch (e) {}

  if (isTop) {
    try { window.name = "__hhh:" + REAL.origin; } catch (e) {}
    if (spoof) {
      try { history.replaceState(history.state, "", REAL.pathname + REAL.search + location.hash); } catch (e) {}
    }
    try {
      Object.defineProperty(Document.prototype, "title", {
        get: function () { return NAME; },
        set: function () {},
        configurable: true,
      });
    } catch (e) {}
  }

  // --- Privatsphäre: keine IP-/Geräte-/Standortdaten an Zielseiten ---
  // userAgent, platform, vendor und userAgentData bleiben die des echten Browsers, damit sie zu user-agent und sec-ch-ua passen.
  if (!WEBRTC) {
    ["RTCPeerConnection", "webkitRTCPeerConnection", "RTCSessionDescription", "RTCIceCandidate"].forEach(function (k) {
      try { Object.defineProperty(window, k, { value: undefined, configurable: true, writable: true }); } catch (e) {}
    });
  }
  try {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition = function (ok, err) { if (err) err({ code: 1, message: "Denied" }); };
      navigator.geolocation.watchPosition = function (ok, err) { if (err) err({ code: 1, message: "Denied" }); return 0; };
    }
    if (navigator.mediaDevices) {
      navigator.mediaDevices.getUserMedia = function () { return Promise.reject(new DOMException("Denied", "NotAllowedError")); };
      navigator.mediaDevices.enumerateDevices = function () { return Promise.resolve([]); };
    }
    if ("getBattery" in navigator) Object.defineProperty(Navigator.prototype, "getBattery", { value: undefined, configurable: true });
    Object.defineProperty(Navigator.prototype, "language", { get: function () { return LANG || "en-US"; }, configurable: true });
    var LANGS = Object.freeze(LANG ? [LANG, LANG.split("-")[0]] : ["en-US", "en"]);
    Object.defineProperty(Navigator.prototype, "languages", { get: function () { return LANGS; }, configurable: true });
  } catch (e) {}

  var BASEEL;
  function base() {
    try {
      if (BASEEL === undefined) BASEEL = document.querySelector("base[href]") || undefined;
      if (BASEEL) { var rb = real(document.baseURI); if (/^https?:\/\//i.test(rb)) return rb; }
    } catch (e) {}
    return spoof ? REAL.origin + location.pathname + location.search : B;
  }

  function px(u) {
    try {
      if (u == null) return u;
      u = String(u).trim();
      if (!u || /^(data:|blob:|javascript:|mailto:|tel:|about:|#)/i.test(u)) return u;
      if (u === "/__leer.js") return u;
      if (/(^|\/)pagead2\.googlesyndication\.com\/pagead\/js\/adsbygoogle\.js/i.test(u)) return "/__leer.js";
      if (PROXIED.test(u)) return u;
      if (/^https?:\/\//i.test(u)) {
        var x = new URL(u);
        if (x.origin === ORIGIN) {
          if (PROXIED.test(x.pathname)) return x.pathname + x.search + x.hash;
          u = x.pathname + x.search + x.hash;
        }
      }
      var a = new URL(u, base());
      if (!/^https?:$/.test(a.protocol)) return u;
      return "/p/" + a.protocol.slice(0, -1) + "/" + a.host + a.pathname + a.search + a.hash;
    } catch (e) {
      return u;
    }
  }
  function unpx(u) {
    var m = /^\/p\/(https?)\/([^\/?#]+)(.*)$/.exec(u);
    return m ? m[1] + "://" + m[2] + m[3] : null;
  }
  function pxSrcset(v) {
    return String(v).replace(/(\S+)(\s+[\d.]+[wx])?(\s*,\s*|\s*$)/g, function (m, u, d, s) {
      return px(u) + (d || "") + (s ? ", " : "");
    });
  }
  // Für Fehlermeldungen: Proxy-Adresse zurück in die echte Adresse übersetzen
  function real(u) {
    try {
      u = String(u);
      if (/^https?:\/\//i.test(u)) {
        var x = new URL(u);
        if (x.origin === ORIGIN) u = x.pathname + x.search;
      }
      return unpx(u) || u;
    } catch (e) { return String(u); }
  }

  // --- Fehlerprotokoll (für den Konsolen-Button): sammelt Fehler aus allen Frames im obersten Fenster ---
  var T = null;
  try { T = window.top; void T.document; } catch (e) { T = null; }
  // dup=true: Meldung stammt aus console/error-Ereignis, die Eruda im obersten Fenster ohnehin selbst anzeigt
  function rep(level, args, dup) {
    try {
      if (!T) return;
      var now = Date.now();
      if (now - (rep.t || 0) > 1000) { rep.t = now; rep.n = 0; }
      if (++rep.n > 30) return; // max. 30 Meldungen/s, sonst kostet das Protokollieren selbst Bildrate
      if (dup && isTop && T.__hhhLive) return;
      var e = { t: Date.now(), l: level, f: isTop ? "" : REAL.host, a: [] };
      for (var i = 0; i < args.length; i++) {
        var v = args[i];
        try { e.a.push(v instanceof Error ? ((v.name || "Error") + ": " + v.message + "\n" + (v.stack || "")) : (v && typeof v === "object" ? (v.message ? (v.name || "Error") + ": " + v.message + "\n" + (v.stack || "") : JSON.stringify(v)) : String(v))); }
        catch (x) { try { e.a.push(String(v)); } catch (y) { e.a.push("[?]"); } }
      }
      var b = T.__hhhBuf || (T.__hhhBuf = []);
      b.push(e);
      if (b.length > 400) b.shift();
      if (T.__hhhLive) T.__hhhLive(e);
    } catch (x) {}
  }
  // Diagnose: schlägt ein Skript/Stylesheet fehl, wird es einmal erneut abgefragt und der HTTP-Status in der Konsole gezeigt
  var PROBES = 0;
  function probe(t) {
    try {
      if (!RAWFETCH || PROBES >= 12 || !/^(SCRIPT|LINK)$/.test(t.tagName)) return;
      var u = t.src || t.href;
      if (!u) return;
      PROBES++;
      RAWFETCH(px(u), { credentials: "same-origin" }).then(
        function (r) {
          var ct = r.headers.get("content-type") || "?";
          r.text().then(
            function (tx) { rep("warn", ["→ HTTP " + r.status + (r.headers.get("x-hhh-blocked") ? " (vom Proxy blockiert)" : "") + " · " + ct + " · " + tx.length + " Zeichen · Anfang: " + tx.slice(0, 70).replace(/\s+/g, " ") + " · " + real(u)]); },
            function () { rep("warn", ["→ HTTP " + r.status + " · " + ct + " · Inhalt unvollständig (Verbindung abgebrochen) · " + real(u)]); }
          );
        },
        function (x) { rep("warn", ["→ Netzwerkfehler beim erneuten Abruf: " + real(u) + " – " + x]); }
      );
    } catch (x) {}
  }
  ["error", "warn"].forEach(function (m) {
    var o = console[m];
    if (!o) return;
    console[m] = function () {
      try { rep(m, arguments, true); } catch (e) {}
      return o.apply(this, arguments);
    };
  });
  window.addEventListener("error", function (e) {
    try {
      var t = e.target;
      if (t && t !== window && t.tagName) { rep("error", ["Laden fehlgeschlagen: <" + t.tagName.toLowerCase() + "> " + real(t.src || t.href || "")], true); probe(t); }
      else rep("error", [(e.message || "Fehler") + (e.filename ? " (" + real(e.filename) + ":" + e.lineno + ")" : "")], true);
    } catch (x) {}
  }, true);
  window.addEventListener("unhandledrejection", function (e) {
    try { rep("error", ["Unbehandelte Promise-Ablehnung:", e.reason], true); } catch (x) {}
  });

  // --- document.cookie: Cookies der Seite mit dem Proxy abgleichen ---
  var ckSent = 0;
  var CK = {}, ckT = Date.now(), XOPEN = XMLHttpRequest.prototype.open;
  function ckParse(s) {
    var o = {};
    String(s || "").split(/;\s*/).forEach(function (p) { var i = p.indexOf("="); if (i > 0) o[p.slice(0, i)] = p.slice(i + 1); });
    return o;
  }
  var ckBusy = false, ckGen = 0;
  function ckSync() {
    if (ckBusy || Date.now() - ckT < 1000) return;
    ckT = Date.now(); ckBusy = true;
    var gen = ckGen;
    try {
      var x = new XMLHttpRequest();
      XOPEN.call(x, "GET", "/__cookie?u=" + encodeURIComponent(base()), true); // asynchron: blockiert nie das Bild
      x.onload = function () { ckBusy = false; if (x.status === 200 && gen === ckGen) CK = ckParse(x.responseText); };
      x.onerror = x.onabort = function () { ckBusy = false; };
      x.send();
    } catch (e) { ckBusy = false; }
  }
  String(CK0 || "").split(/;\s*/).forEach(function (p) {
    var i = p.indexOf("=");
    if (i > 0) CK[p.slice(0, i)] = p.slice(i + 1);
  });
  try {
    if (Object.getOwnPropertyDescriptor(Document.prototype, "cookie")) {
      Object.defineProperty(Document.prototype, "cookie", {
        configurable: true,
        get: function () { ckSync(); var o = []; for (var k in CK) o.push(k + "=" + CK[k]); return o.join("; "); },
        set: function (v) {
          try {
            v = String(v);
            var nv = v.split(";")[0], i = nv.indexOf("=");
            var name = i > 0 ? nv.slice(0, i).trim() : "", val = i > 0 ? nv.slice(i + 1).trim() : nv.trim();
            var ma = /max-age\s*=\s*(-?\d+)/i.exec(v), ex = /expires\s*=\s*([^;]+)/i.exec(v);
            var gone = (ma && parseInt(ma[1], 10) <= 0) || (!ma && ex && Date.parse(ex[1]) <= Date.now());
            if (gone) delete CK[name]; else CK[name] = val;
            ckT = Date.now();
            ckGen++;
            var data = JSON.stringify({ u: B, c: v }), sent = false;
            // Kurz nach dem Laden sofort (synchron) übertragen: Prüfseiten setzen ein Cookie und laden direkt neu.
            // Später und ab dem 21. Mal asynchron, damit Spiele nicht ruckeln.
            if (ckSent < 20 && performance.now() < 10000) {
              try {
                var x = new XMLHttpRequest();
                XOPEN.call(x, "POST", "/__cookie", false);
                x.setRequestHeader("content-type", "text/plain");
                ckSent++;
                x.send(data);
                sent = true;
              } catch (e2) {}
            }
            if (!sent && RAWFETCH) {
              RAWFETCH("/__cookie", { method: "POST", body: data, keepalive: true, credentials: "same-origin", headers: { "content-type": "text/plain" } }).catch(function () {});
            }
          } catch (e) {}
        },
      });
    }
  } catch (e) {}

  // --- Speicher: localStorage/sessionStorage pro Zielseite getrennt (sonst überschreiben sich Logins verschiedener Seiten) ---
  try {
    var NSP = "\u0001" + REAL.origin + "\u0001";
    var nsMake = function (st) {
      var keys = function () {
        var o = [];
        for (var i = 0; i < st.length; i++) { var k = st.key(i); if (k && k.indexOf(NSP) === 0) o.push(k.slice(NSP.length)); }
        return o;
      };
      var api = {
        getItem: function (k) { return st.getItem(NSP + k); },
        setItem: function (k, v) { st.setItem(NSP + k, v); },
        removeItem: function (k) { st.removeItem(NSP + k); },
        clear: function () { keys().forEach(function (k) { st.removeItem(NSP + k); }); },
        key: function (i) { var a = keys(); return a[i] === undefined ? null : a[i]; },
      };
      return new Proxy(api, {
        get: function (t, p) {
          if (p === "length") return keys().length;
          if (p in t) return t[p];
          if (typeof p === "string") { var v = st.getItem(NSP + p); return v === null ? undefined : v; }
        },
        set: function (t, p, v) { st.setItem(NSP + String(p), String(v)); return true; },
        deleteProperty: function (t, p) { st.removeItem(NSP + String(p)); return true; },
        has: function (t, p) { return p in t || (typeof p === "string" && st.getItem(NSP + p) !== null); },
        ownKeys: function () { return keys(); },
        getOwnPropertyDescriptor: function (t, p) {
          if (typeof p === "string" && st.getItem(NSP + p) !== null) return { value: st.getItem(NSP + p), writable: true, enumerable: true, configurable: true };
        },
      });
    };
    var nLS = nsMake(window.localStorage), nSS = nsMake(window.sessionStorage);
    Object.defineProperty(window, "localStorage", { get: function () { return nLS; }, configurable: true });
    Object.defineProperty(window, "sessionStorage", { get: function () { return nSS; }, configurable: true });
  } catch (e) {}

  // --- Fehlersuche: Feldnamen der Anfrage (NIE die Werte) und Hinweise aus HTML-Antworten ---
  function bodyKeys(b) {
    try {
      if (b == null) return "";
      if (typeof b === "string") {
        try { var j = JSON.parse(b); if (j && typeof j === "object") return "JSON-Felder: " + Object.keys(j).join(","); } catch (e) {}
        if (/^[^=&\s]+=/.test(b)) return "Formular-Felder: " + b.split("&").map(function (x) { try { return decodeURIComponent(x.split("=")[0].replace(/\+/g, " ")); } catch (e) { return "?"; } }).join(",");
        return "Text, " + b.length + " Zeichen";
      }
      if (typeof FormData !== "undefined" && b instanceof FormData) { var k = []; b.forEach(function (v, n) { k.push(n); }); return "FormData-Felder: " + k.join(","); }
      if (typeof URLSearchParams !== "undefined" && b instanceof URLSearchParams) return "Formular-Felder: " + Array.from(b.keys()).join(",");
      return Object.prototype.toString.call(b).slice(8, -1);
    } catch (e) { return "?"; }
  }
  function respHint(tx, ct) {
    try {
      tx = String(tx);
      if (!/html/i.test(ct || "") && !/^\s*</.test(tx)) return tx.slice(0, 300).replace(/\s+/g, " ");
      var out = [], ti = /<title[^>]*>([\s\S]*?)<\/title>/i.exec(tx);
      if (ti) out.push("Titel: " + ti[1].replace(/\s+/g, " ").trim().slice(0, 80));
      var vis = tx.replace(/<script[\s\S]*?<\/script>/gi, " ").replace(/<style[\s\S]*?<\/style>/gi, " ").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
      var re = /[^.!?]{0,70}\b(?:error|invalid|wrong|captcha|already|failed|not allowed|blocked|try again|unknown|incorrect|required|too many|banned|vpn|proxy)\b[^.!?]{0,90}/gi, m, seen = {}, n = 0;
      while (n < 5 && (m = re.exec(vis))) { var t = m[0].trim(); if (!seen[t]) { seen[t] = 1; n++; out.push("Text: „" + t + "“"); } }
      var re2 = /(?:error|message|msg|reason)["']?\s*[:=]\s*["']([^"']{3,120})["']/gi;
      n = 0;
      while (n < 4 && (m = re2.exec(tx))) { if (!seen[m[1]]) { seen[m[1]] = 1; n++; out.push("Skript: " + m[1]); } }
      return out.join(" | ") || ("HTML, " + tx.length + " Zeichen, keine Fehlerhinweise gefunden");
    } catch (e) { return "?"; }
  }

  // --- Netzwerk ---
  if (window.fetch) {
    var of = window.fetch;
    window.fetch = function (i, o) {
      var self = this, shown = "", go = null, meth = "GET", bk = "";
      try { meth = String((o && o.method) || (i && i.method) || "GET").toUpperCase(); if (o && o.body != null) bk = bodyKeys(o.body); } catch (e0) {}
      try {
        if (typeof i === "string" || i instanceof URL) { shown = real(i); i = px(i); }
        else if (i && i.url) {
          shown = real(i.url);
          var nu = px(i.url), rq = i;
          if (rq.method === "GET" || rq.method === "HEAD") i = new Request(nu, rq);
          else {
            go = rq.clone().arrayBuffer().then(function (b) {
              return of.call(self, new Request(nu, { method: rq.method, headers: rq.headers, body: b.byteLength ? b : undefined, credentials: rq.credentials, cache: rq.cache, redirect: rq.redirect, signal: rq.signal }), o);
            });
          }
        }
      } catch (e) {}
      var p = go || of.call(self, i, o);
      return p.then(function (r) {
        try {
          if (r.headers.get("x-hhh-blocked")) rep("warn", ["Vom Proxy blockiert (Werbung/Tracker): " + shown]);
          else if (r.status >= 400) {
            rep("warn", ["HTTP " + r.status + " " + meth + ": " + shown + (bk ? " · gesendet: " + bk : "") + (r.redirected ? " · nach Weiterleitung: " + real(r.url) : "") + (r.headers.get("x-hhh-up") ? " · Server: " + r.headers.get("x-hhh-up") : "")]);
            // Hinweise aus der Antwort für die Fehlersuche (Fehlertext, Titel, JSON)
            try {
              var rct = r.headers.get("content-type") || "";
              if (/json|text|xml/i.test(rct)) r.clone().text().then(function (tx) { rep("warn", ["→ Antwort auf " + meth + " " + shown + " (" + rct.split(";")[0] + "): " + respHint(tx, rct)]); }, function () {});
            } catch (e1) {}
          }
        } catch (e) {}
        return r;
      }, function (err) {
        rep("error", ["fetch fehlgeschlagen: " + shown + " – " + err]);
        throw err;
      });
    };
  }
  var xo = XMLHttpRequest.prototype.open;
  XMLHttpRequest.prototype.open = function (m, u) {
    var shown = "";
    try { shown = real(u); } catch (e) {}
    arguments[1] = px(u);
    try { this.__hhhSent = new URL(arguments[1], location.href).href; } catch (e) {}
    try {
      this.addEventListener("loadend", function () {
        try {
          if (this.status === 0) rep("error", ["XHR fehlgeschlagen: " + m + " " + shown]);
          else if (this.getResponseHeader("x-hhh-blocked")) rep("warn", ["Vom Proxy blockiert (Werbung/Tracker): " + shown]);
          else if (this.status >= 400) {
            rep("warn", ["HTTP " + this.status + " " + m + ": " + shown + (this.__hhhBK ? " · gesendet: " + this.__hhhBK : "") + (this.responseURL && this.__hhhSent && this.responseURL !== this.__hhhSent ? " · nach Weiterleitung: " + real(this.responseURL) : "") + (this.getResponseHeader("x-hhh-up") ? " · Server: " + this.getResponseHeader("x-hhh-up") : "")]);
            try { var xt = (this.responseType === "" || this.responseType === "text") ? String(this.responseText || "") : ""; if (xt) rep("warn", ["→ Antwort auf " + m + " " + shown + ": " + respHint(xt, this.getResponseHeader("content-type"))]); } catch (e1) {}
          }
        } catch (e) {}
      });
    } catch (e) {}
    return xo.apply(this, arguments);
  };
  var xs = XMLHttpRequest.prototype.send;
  XMLHttpRequest.prototype.send = function (b) {
    try { if (b != null) this.__hhhBK = bodyKeys(b); } catch (e) {}
    return xs.apply(this, arguments);
  };
  if (navigator.sendBeacon) {
    var sb = navigator.sendBeacon.bind(navigator);
    navigator.sendBeacon = function (u, d) { return sb(px(u), d); };
  }
  var wo = window.open;
  window.open = function (u) {
    arguments[0] = px(u);
    return wo.apply(window, arguments);
  };
  // Worker-Skripte werden mit ?__hhhw=1 markiert; der Server setzt dann einen kleinen Proxy-Vorspann davor,
  // damit auch fetch/XHR/importScripts/WebSocket innerhalb des Workers durch den Proxy laufen.
  function wpx(u) {
    var p = px(u);
    if (typeof p !== "string" || !PROXIED.test(p)) return p;
    var h = p.indexOf("#"), hash = "";
    if (h >= 0) { hash = p.slice(h); p = p.slice(0, h); }
    return p + (p.indexOf("?") < 0 ? "?" : "&") + "__hhhw=1" + hash;
  }
  if (window.Worker) {
    var OW = window.Worker;
    window.Worker = function (u, o) { return new OW(wpx(u), o); };
    window.Worker.prototype = OW.prototype;
  }
  if (window.SharedWorker) {
    var OSW = window.SharedWorker;
    window.SharedWorker = function (u, o) { return new OSW(wpx(u), o); };
    window.SharedWorker.prototype = OSW.prototype;
  }
  if (window.EventSource) {
    var OE = window.EventSource;
    window.EventSource = function (u, o) { return new OE(px(u), o); };
    window.EventSource.prototype = OE.prototype;
  }
  var OA = window.Audio;
  window.Audio = function (u) { var a = new OA(); if (u != null) a.src = px(u); return a; };
  window.Audio.prototype = OA.prototype;

  var OWS = window.WebSocket;
  if (OWS) {
    var PWS = function (u, p) {
      var a;
      try { a = new URL(u, base()); } catch (e) { return p === undefined ? new OWS(u) : new OWS(u, p); }
      var pu = (location.protocol === "https:" ? "wss:" : "ws:") + "//" + location.host + "/__ws?url=" + encodeURIComponent(a.href) + "&o=" + encodeURIComponent(REAL.origin);
      var wso = p === undefined ? new OWS(pu) : new OWS(pu, p);
      try {
        wso.addEventListener("close", function (ev) { if (ev.code !== 1000 && ev.code !== 1001) rep("warn", ["WebSocket geschlossen (Code " + ev.code + "): " + a.href]); });
        wso.addEventListener("error", function () { rep("error", ["WebSocket-Fehler: " + a.href]); });
      } catch (x) {}
      return wso;
    };
    PWS.prototype = OWS.prototype;
    ["CONNECTING", "OPEN", "CLOSING", "CLOSED"].forEach(function (k) { PWS[k] = OWS[k]; });
    window.WebSocket = PWS;
  }

  var opm = window.postMessage;
  window.postMessage = function (m, a) {
    var args = [m];
    if (arguments.length > 1) {
      try {
        if (typeof a === "string") { if (a !== "*" && a !== "/") a = ORIGIN; }
        else if (a && typeof a === "object" && a.targetOrigin && a.targetOrigin !== "*" && a.targetOrigin !== "/") {
          a = Object.assign({}, a, { targetOrigin: ORIGIN });
        }
      } catch (e) {}
      args.push(a);
    }
    if (arguments.length > 2) args.push(arguments[2]);
    return opm.apply(this, args);
  };
  try {
    var od = Object.getOwnPropertyDescriptor(MessageEvent.prototype, "origin");
    Object.defineProperty(MessageEvent.prototype, "origin", {
      configurable: true,
      get: function () {
        var o = od.get.call(this);
        if (o !== ORIGIN) return o;
        try { var s = this.source; if (s && s.__hhhOrigin) return s.__hhhOrigin; } catch (e) {}
        return o;
      },
    });
  } catch (e) {}
  try {
    var rd = Object.getOwnPropertyDescriptor(Document.prototype, "referrer");
    Object.defineProperty(Document.prototype, "referrer", {
      configurable: true,
      get: function () {
        try { if (window.parent !== window && window.parent.__hhhURL) return window.parent.__hhhURL; } catch (e) {}
        return rd.get.call(this);
      },
    });
  } catch (e) {}

  var osa = Element.prototype.setAttribute;
  var osga = Element.prototype.getAttribute; // unverändertes getAttribute
  var URL_ATTRS = { src: 1, href: 1, poster: 1, action: 1, formaction: 1, "data-src": 1, "data-original": 1, "data-lazy-src": 1 };
  Element.prototype.setAttribute = function (n, v) {
    var l = String(n).toLowerCase();
    if (l === "nonce") return;
    if (l === "integrity") { if (this.tagName === "SCRIPT" || this.tagName === "LINK") this.integrity = v; return; }
    if (URL_ATTRS[l]) v = px(v);
    else if (l === "srcset" || l === "data-srcset") v = pxSrcset(v);
    var res = osa.call(this, n, v);
    if (l === "src" || l === "href") reInt(this);
    return res;
  };
  [
    [HTMLImageElement, "src"], [HTMLScriptElement, "src"], [HTMLLinkElement, "href"],
    [HTMLAnchorElement, "href"], [HTMLIFrameElement, "src"], [HTMLSourceElement, "src"],
    [HTMLMediaElement, "src"], [HTMLEmbedElement, "src"], [HTMLFormElement, "action"],
  ].forEach(function (p) {
    var d = Object.getOwnPropertyDescriptor(p[0].prototype, p[1]);
    if (!d || !d.set) return;
    Object.defineProperty(p[0].prototype, p[1], {
      get: d.get,
      set: function (v) { d.set.call(this, px(v)); reInt(this); },
      configurable: true,
      enumerable: d.enumerable,
    });
  });
  // SRI: für Dateien über den Proxy abschalten (er verändert sie, daher passt der Hash nie, z. B. Temu "integrity not match").
  // Die Seite sieht ihren Wert aber weiterhin (manche prüfen das und melden sonst "script integrity changed"),
  // und für blob:/data:-Skripte, die der Proxy nicht anfasst, prüft der Browser wie gewohnt.
  var LOCAL = /^(blob|data):/i;
  var intSet = {};
  [HTMLScriptElement, HTMLLinkElement].forEach(function (C) {
    try {
      var d = Object.getOwnPropertyDescriptor(C.prototype, "integrity");
      intSet[C.name] = function (el) {
        var u = osga.call(el, el.tagName === "LINK" ? "href" : "src") || "";
        if (d && d.set) d.set.call(el, LOCAL.test(u) ? el.__hhhInt || "" : "");
      };
      Object.defineProperty(C.prototype, "integrity", {
        get: function () { return this.__hhhInt || ""; },
        set: function (v) { this.__hhhInt = String(v); intSet[C.name](this); },
        configurable: true,
      });
    } catch (e) {}
  });
  function reInt(el) {
    if (el.__hhhInt === undefined) return;
    var f = el.tagName === "SCRIPT" ? intSet.HTMLScriptElement : el.tagName === "LINK" ? intSet.HTMLLinkElement : null;
    if (f) f(el);
  }
  // Werbe-SDKs (Google IMA) prüfen, ob ihr Skript von einer Google-Adresse kommt: also die echte Adresse zeigen
  try {
    var ssd = Object.getOwnPropertyDescriptor(HTMLScriptElement.prototype, "src");
    if (ssd && ssd.get) {
      Object.defineProperty(HTMLScriptElement.prototype, "src", {
        get: function () { try { return real(ssd.get.call(this)); } catch (e) { return ssd.get.call(this); } },
        set: ssd.set, configurable: true, enumerable: ssd.enumerable,
      });
    }
    var oga = Element.prototype.getAttribute;
    Element.prototype.getAttribute = function (n) {
      var v = oga.apply(this, arguments);
      try { if (String(n).toLowerCase() === "integrity" && this.__hhhInt !== undefined) return this.__hhhInt; } catch (e) {}
      try { if (v && this.tagName === "SCRIPT" && String(n).toLowerCase() === "src") { var r = unpx(v); if (r) return r; } } catch (e) {}
      return v;
    };
  } catch (e) {}
  var ds = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, "srcset");
  if (ds && ds.set) {
    Object.defineProperty(HTMLImageElement.prototype, "srcset", {
      get: ds.get,
      set: function (v) { ds.set.call(this, pxSrcset(v)); },
      configurable: true,
    });
  }

  ["pushState", "replaceState"].forEach(function (m) {
    var o = history[m];
    history[m] = function (s, t, u) {
      try {
        if (u == null) return o.call(history, s, t);
        if (spoof) {
          var s2 = String(u);
          if (/^https?:\/\//i.test(s2)) {
            var x = new URL(s2);
            if (x.origin !== REAL.origin && x.origin !== ORIGIN) return o.call(history, s, t);
            s2 = x.pathname + x.search + x.hash;
          }
          if (PROXIED.test(s2)) {
            try { var ux = new URL(unpx(s2)); if (ux.origin === REAL.origin) s2 = ux.pathname + ux.search + ux.hash; } catch (e3) {}
          }
          return o.call(history, s, t, s2);
        }
        return o.call(history, s, t, px(u));
      } catch (e) {
        return o.call(history, s, t);
      }
    };
  });
  try {
    if (navigator.serviceWorker) {
      navigator.serviceWorker.register = function () { return Promise.reject(new Error("vom Proxy blockiert")); };
    }
  } catch (e) {}

  // Nach einem Neuladen darauf hinweisen (nur wenn die Seite sich wiederholt neu lädt)
  if (isTop) {
    try {
      var pl = JSON.parse(sessionStorage.getItem("hhh_rl") || "{}");
      if (pl.u === location.href && pl.t && pl.t.length >= 2 && Date.now() - pl.t[pl.t.length - 1] < 20000) {
        console.warn("[Proxy] Diese Seite wurde gerade neu geladen (" + pl.t.length + "x in 20 s).");
      }
    } catch (e) {}
  }

  // __hhhNavFix: Weiterleitungen per JS (location.href = ..., top.location, ...) zurück in den Proxy holen
  try {
    if (window.navigation && navigation.addEventListener) {
      navigation.addEventListener("navigate", function (e) {
        try {
          // Neuladen-Schleife: lädt die oberste Seite sich selbst mehr als 3x in 20 s neu, wird das weitere Neuladen angehalten
          // (sonst kommt man nicht zur Konsole, und der Abbruch reißt laufende Abfragen mit). Die Konsole bleibt dadurch erreichbar.
          if (isTop && !e.hashChange && !e.destination.sameDocument && (e.navigationType === "reload" || e.destination.url === location.href)) {
            var rnow = Date.now(), rcu = location.href;
            var rl = JSON.parse(sessionStorage.getItem("hhh_rl") || "{}");
            var rts = (rl.u === rcu && rl.t ? rl.t : []).filter(function (x) { return rnow - x < 20000; });
            rts.push(rnow);
            sessionStorage.setItem("hhh_rl", JSON.stringify({ u: rcu, t: rts }));
            if (rts.length > 3 && e.cancelable) {
              e.preventDefault();
              console.error("[Proxy] Neuladen-Schleife angehalten (" + rts.length + "x in 20 s) auf " + real(rcu) + ". Die Seite versucht es von selbst immer wieder; bitte darunter nach Fehlern wie HTTP 403/424 schauen.");
              return;
            }
          }
          if (e.navigationType === "reload" || e.navigationType === "traverse") return;
          if (e.hashChange || e.downloadRequest !== null || e.formData) return;
          if (e.destination.sameDocument || !e.cancelable) return;
          if (/^about:/i.test(e.destination.url)) {
            // Navigation nach about:blank wird angehalten (Coolmath-Spiele schicken sich sonst selbst weg); Ursache steht in der Konsole
            e.preventDefault();
            var msg = "Navigation nach " + e.destination.url + " verhindert (" + (isTop ? "oberste Seite" : "Frame") + ", " + document.readyState + ")\n" + String(new Error().stack || "(kein Stack)").slice(0, 1500);
            console.error("[Proxy] " + msg);
            return;
          }
          var d = new URL(e.destination.url);
          if (!/^https?:$/.test(d.protocol)) return;
          if (d.origin === ORIGIN && (PROXIED.test(d.pathname) || /^\/__/.test(d.pathname) || d.pathname === "/favicon.ico")) return;
          var t = px(d.href);
          if (!t || t === d.href) return;
          e.preventDefault();
          location.href = t;
        } catch (err) {}
      });
    }
  } catch (e) {}

  document.addEventListener("submit", function (e) {
    try {
      var f = e.target;
      if (e.defaultPrevented || !f || f.tagName !== "FORM") return;
      var act = f.getAttribute("action") || "";
      var real2 = unpx(act) || new URL(act || base(), base()).href;
      if ((f.method || "get").toLowerCase() === "post") {
        osa.call(f, "action", px(real2));
        return;
      }
      e.preventDefault();
      var u = new URL(real2);
      u.search = new URLSearchParams(new FormData(f)).toString();
      location.href = px(u.href);
    } catch (err) {}
  }, false);

  function fix(el) {
    if (!el || el.nodeType !== 1) return;
    if (el instanceof HTMLTitleElement && !el.hasAttribute("data-hhh")) { el.remove(); return; }
    if (el instanceof HTMLLinkElement && /icon|manifest/i.test(el.getAttribute("rel") || "") && !el.hasAttribute("data-hhh")) { el.remove(); return; }
    var list = [el].concat([].slice.call(el.querySelectorAll("[src],[href],[srcset],[poster],[data-src]")));
    list.forEach(function (n) {
      ["src", "href", "poster", "data-src"].forEach(function (a) {
        var v = oga ? oga.call(n, a) : n.getAttribute(a);
        if (v != null) { var p = px(v); if (p !== v) osa.call(n, a, p); }
      });
      var s = n.getAttribute("srcset");
      if (s) { var q = pxSrcset(s); if (q !== s) osa.call(n, "srcset", q); }
    });
  }
  new MutationObserver(function (ms) {
    ms.forEach(function (m) { m.addedNodes.forEach(fix); });
  }).observe(document.documentElement, { childList: true, subtree: true });
}
const SHIM_SRC = shimMain.toString();

// === Läuft IM Web Worker (wird vor das Worker-Skript gesetzt, B = echte Adresse des Worker-Skripts) ===
function workerMain(B) {
  var O = self.location.origin;
  var P = /^\/p\/https?\/[^\/?#]+/;
  function px(u) {
    try {
      u = String(u).trim();
      if (!u || /^(data:|blob:|about:|javascript:)/i.test(u)) return u;
      if (P.test(u)) return u;
      if (/^https?:\/\//i.test(u)) {
        var x = new URL(u);
        if (x.origin === O) {
          if (P.test(x.pathname)) return x.pathname + x.search + x.hash;
          u = x.pathname + x.search + x.hash;
        }
      }
      var a = new URL(u, B);
      if (!/^https?:$/.test(a.protocol)) return u;
      return "/p/" + a.protocol.slice(0, -1) + "/" + a.host + a.pathname + a.search + a.hash;
    } catch (e) {
      return u;
    }
  }
  self.__hhhS = function (b, s) {
    try {
      if (typeof s !== "string" && !(s instanceof URL)) return s;
      var t = String(s);
      if (/^(?:https?:)?\/\//i.test(t) || (t.charAt(0) === "/" && !/^\/(?:p\/|__)/.test(t))) {
        var a = new URL(t, b);
        if (a.origin !== O) return px(a.href);
      }
    } catch (e) {}
    return s;
  };
  if (self.fetch) {
    var of = self.fetch;
    self.fetch = function (i, o) {
      try {
        if (typeof i === "string" || i instanceof URL) i = px(i);
        else if (i && i.url) {
          var rq = i, nu = px(rq.url);
          if (rq.method === "GET" || rq.method === "HEAD") i = new Request(nu, rq);
          else {
            return rq.clone().arrayBuffer().then(function (b) {
              return of.call(self, new Request(nu, { method: rq.method, headers: rq.headers, body: b.byteLength ? b : undefined, credentials: rq.credentials }), o);
            });
          }
        }
      } catch (e) {}
      return of.call(self, i, o);
    };
  }
  if (self.XMLHttpRequest) {
    var xo = XMLHttpRequest.prototype.open;
    XMLHttpRequest.prototype.open = function (m, u) {
      arguments[1] = px(u);
      return xo.apply(this, arguments);
    };
  }
  if (typeof self.importScripts === "function") {
    var oi = self.importScripts;
    self.importScripts = function () {
      return oi.apply(self, [].map.call(arguments, px));
    };
  }
  if (self.WebSocket) {
    var OWS = self.WebSocket;
    var PWS = function (u, p) {
      var a;
      try { a = new URL(u, B); } catch (e) { return p === undefined ? new OWS(u) : new OWS(u, p); }
      var pu = (self.location.protocol === "https:" ? "wss:" : "ws:") + "//" + self.location.host + "/__ws?url=" + encodeURIComponent(a.href) + "&o=" + encodeURIComponent(new URL(B).origin);
      return p === undefined ? new OWS(pu) : new OWS(pu, p);
    };
    PWS.prototype = OWS.prototype;
    ["CONNECTING", "OPEN", "CLOSING", "CLOSED"].forEach(function (k) { PWS[k] = OWS[k]; });
    self.WebSocket = PWS;
  }
}
const WORKER_SRC = workerMain.toString();
const workerPrelude = (realUrl) => `(${WORKER_SRC})(${JSON.stringify(realUrl).replace(/</g, "\\u003c")});\n`;

// === Menüleiste im Design der Startseite (nur im obersten Fenster) ===
function barMain(B, O) {
  if (window.top !== window.self) return;
  var LIGHT = "--bg:#fafaf8;--ink:#111;--muted:#7a7a75;--line:#e6e6e1;--card:#fff";
  var DARK = "--bg:#0e0e0d;--ink:#f2f2ee;--muted:#8a8a84;--line:#242422;--card:#141413";
  var CSS =
    "*{box-sizing:border-box;margin:0;padding:0;font-family:Inter,'Helvetica Neue',Helvetica,Arial,system-ui,sans-serif}" +
    ".root{" + LIGHT + ";--accent:var(--ink);--accent-ink:var(--bg);display:flex;flex-direction:column;align-items:center;margin:10px;max-width:calc(100vw - 16px)}" +
    ".root.dark{" + DARK + "}" +
    "@media(prefers-color-scheme:dark){.root.auto{" + DARK + "}}" +
    ".wrap{pointer-events:auto;display:flex;align-items:center;gap:2px;padding:5px;background:var(--bg);color:var(--ink);border:1px solid var(--line);border-radius:999px;box-shadow:0 8px 28px rgba(0,0,0,.16);max-width:100%}" +
    "button{border:0;background:none;color:var(--muted);cursor:pointer;width:34px;height:34px;border-radius:50%;display:grid;place-items:center;font-size:15px;flex:none}" +
    "button:hover{background:var(--card);color:var(--ink)}" +
    "#dv{font-size:11px;font-weight:600}" +
    ".brand{width:auto;border-radius:999px;display:flex;align-items:center;gap:9px;padding:0 14px 0 10px;font-size:13px;font-weight:600;color:var(--ink);white-space:nowrap}" +
    ".brand i{position:relative;width:11px;height:11px;border-radius:50%;background:var(--accent);display:block;margin-right:3px}" +
    ".brand i::after{content:'';position:absolute;width:5px;height:5px;border-radius:50%;background:var(--accent);right:-6px;top:-4px;opacity:.55}" +
    "input{border:1px solid var(--line);outline:0;width:min(34vw,360px);min-width:60px;flex:1 1 auto;padding:0 16px;height:34px;background:var(--card);font-size:13px;color:var(--ink);border-radius:999px;margin:0 4px}" +
    "input:focus{border-color:var(--ink)}" +
    ".drop{pointer-events:auto;width:min(420px,100%);max-height:min(60vh,420px);overflow:auto;margin-top:8px;padding:6px;background:var(--bg);border:1px solid var(--line);border-radius:20px;box-shadow:0 8px 28px rgba(0,0,0,.16)}" +
    ".drop button{width:100%;height:auto;border-radius:12px;display:flex;justify-content:space-between;align-items:center;gap:12px;padding:10px 14px;text-align:left;color:var(--ink);font-size:13px}" +
    ".drop small{color:var(--muted);font-size:11px;white-space:nowrap}" +
    ".drop p{padding:12px;color:var(--muted);font-size:13px;text-align:center}" +
    ".mini{pointer-events:auto;width:38px;height:38px;background:var(--bg);border:1px solid var(--line);color:var(--ink);box-shadow:0 8px 28px rgba(0,0,0,.16)}" +
    ".hide{display:none!important}" +
    "@media(max-width:640px){.brand span,#dv,#f,#fs{display:none}.brand{padding:0 10px}}";
  var HTML =
    '<div class="root" id="root"><div class="wrap" id="w">' +
    '<button class="brand" id="h" title="Startseite"><i></i><span>bubbletea.fans</span></button>' +
    '<button id="b" title="Zurück">←</button><button id="f" title="Vor">→</button><button id="r" title="Neu laden">↻</button>' +
    '<input id="u" spellcheck="false" autocomplete="off">' +
    '<button id="dv" title="Entwicklerkonsole (F12)">&lt;/&gt;</button><button id="fs" title="Vollbild">⛶</button><button id="x" title="Ausblenden">–</button></div>' +
    '<div class="drop hide" id="d"></div>' +
    '<button class="mini hide" id="m" title="Leiste einblenden">⋯</button></div>';

  // Entwicklerkonsole: Eruda (kleine F12-Alternative für Handy/Tablet), wird erst beim ersten Klick geladen
  var dvOpen = false, dvLoading = false, dvReady = false;
  function LIVE(e) {
    try { console[e.l === "error" ? "error" : "warn"]((e.f ? "[" + e.f + "] " : "") + e.a.join(" ")); } catch (x) {}
  }
  function dvToggle() {
    if (dvLoading) return;
    if (dvReady && window.eruda) {
      if (dvOpen) { window.eruda.hide(); dvOpen = false; } else { window.eruda.show(); dvOpen = true; }
      return;
    }
    dvLoading = true;
    var s = document.createElement("script");
    s.src = "/p/https/cdn.jsdelivr.net/npm/eruda@3";
    s.onload = function () {
      try {
        var dark = O.theme === "dark" || (O.theme !== "light" && matchMedia("(prefers-color-scheme: dark)").matches);
        window.eruda.init({ defaults: { displaySize: 55, transparency: 0.95, theme: dark ? "Dark" : "Light" } });
        try { window.eruda._entryBtn.hide(); window.eruda._entryBtn.show = function () {}; } catch (e) {}
        window.__hhhLive = LIVE;
        (window.__hhhBuf || []).slice().forEach(LIVE);
        window.eruda.show();
        dvReady = true;
        dvOpen = true;
      } catch (e) { alert("Konsole konnte nicht gestartet werden: " + e); }
      dvLoading = false;
    };
    s.onerror = function () { dvLoading = false; alert("Konsole konnte nicht geladen werden."); };
    (document.head || document.documentElement).appendChild(s);
  }

  function mk() {
    if (document.getElementById("hhh-bar")) return;
    var host = document.createElement("div");
    host.id = "hhh-bar";
    host.style.cssText = "all:initial;position:fixed;top:0;left:0;right:0;z-index:2147483647;pointer-events:none;display:flex;justify-content:center;";
    var root = host.attachShadow({ mode: "open" });
    root.innerHTML = "<style>" + CSS + "</style>" + HTML;
    var $ = function (id) { return root.getElementById(id); };
    $("root").className = "root " + (O.theme || "auto");
    if (O.accent && O.accent !== "ink") {
      $("root").style.setProperty("--accent", O.accent);
      $("root").style.setProperty("--accent-ink", "#111");
    }
    function realNow() {
      var m = /^\/p\/(https?)\/([^\/?#]+)(.*)$/.exec(location.pathname + location.search);
      if (m) return m[1] + "://" + m[2] + m[3] + location.hash;
      return (window.__hhhOrigin || new URL(B).origin) + location.pathname + location.search + location.hash;
    }
    function cur() {
      var m = /^(https?):\/\/([^\/?#]+)(.*)$/.exec(realNow());
      return m ? "/p/" + m[1] + "/" + m[2] + m[3] : "/__hub";
    }
    // Gäste: freie Eingabe gibt es nicht, nur die Auswahl aus den Vorschlägen
    function suggest() {
      var d = $("d"), q = $("u").value.toLowerCase().split(/\s+/).filter(Boolean), n = 0;
      d.textContent = "";
      (O.items || []).forEach(function (it) {
        var hay = (it[0] + " " + it[1]).toLowerCase();
        if (!q.every(function (w) { return hay.indexOf(w) >= 0; })) return;
        var b = document.createElement("button"), name = document.createElement("span"), dom = document.createElement("small");
        b.type = "button";
        name.textContent = it[0];
        dom.textContent = it[1];
        b.appendChild(name);
        b.appendChild(dom);
        b.onclick = function () { location.href = "/go?q=" + encodeURIComponent(it[2]); };
        d.appendChild(b);
        n++;
      });
      if (!n) { var p = document.createElement("p"); p.textContent = "Nichts gefunden."; d.appendChild(p); }
      d.classList.remove("hide");
    }
    var closeDrop = function () { $("d").classList.add("hide"); };
    $("u").placeholder = O.guest ? "Seite suchen und auswählen" : "Suche oder Adresse";
    $("u").value = B;
    $("u").addEventListener("focus", function () {
      if (O.guest) { $("u").value = ""; suggest(); return; }
      try { $("u").value = realNow(); } catch (e) {}
    });
    if (O.guest) {
      $("u").addEventListener("input", suggest);
      document.addEventListener("pointerdown", function (e) { if (e.target !== host) { closeDrop(); $("u").value = B; $("u").blur(); } }, true);
    }
    ["keydown", "keyup", "keypress"].forEach(function (ev) {
      $("u").addEventListener(ev, function (e) {
        e.stopPropagation();
        if (ev !== "keydown") return;
        if (e.key === "Escape") closeDrop();
        if (e.key !== "Enter") return;
        e.preventDefault();
        if (!O.guest) location.href = "/__go?q=" + encodeURIComponent($("u").value);
      });
    });
    $("b").onclick = function () { history.back(); };
    $("f").onclick = function () { history.forward(); };
    $("r").onclick = function () { location.replace(cur()); };
    $("h").onclick = function () { location.href = "/__hub"; };
    $("dv").onclick = dvToggle;
    $("fs").onclick = function () {
      var d = document;
      if (d.fullscreenElement) d.exitFullscreen();
      else if (d.documentElement.requestFullscreen) d.documentElement.requestFullscreen();
    };
    function setMin(v) {
      closeDrop();
      $("w").classList.toggle("hide", v);
      $("m").classList.toggle("hide", !v);
      host.style.justifyContent = v ? "flex-end" : "center";
      try { sessionStorage.setItem("hhh_min", v ? "1" : "0"); } catch (e) {}
    }
    $("x").onclick = function () { setMin(true); };
    $("m").onclick = function () { setMin(false); };
    try { if (sessionStorage.getItem("hhh_min") === "1") setMin(true); } catch (e) {}
    document.documentElement.appendChild(host);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mk);
  else mk();
}
const BAR_SRC = barMain.toString();

// Platzhalter für Skript-Inhalte (private Unicode-Zeichen, kommen in echtem HTML praktisch nie vor)
const PH_O = "\uE000", PH_C = "\uE001";

function rewriteHtml(html, base, topLevel, ck, o) {
  o = o || {};
  const NO_JS = process.env.NO_JS === "1" || o.js === false;
  const ALLOW_WEBRTC = o.rtc != null ? o.rtc : process.env.ALLOW_WEBRTC === "1" || RTC_HOSTS.test(new URL(base).hostname);
  const FIXLOC = !NO_JS && locFix(new URL(base).hostname, o);
  if (NO_JS) {
    html = html
      .replace(/<script(?:\s[^>]*)?>[\s\S]*?<\/script\s*>/gi, "")
      .replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*')/gi, "");
  }

  // Inhalt von <script>-Blöcken wird NIE verändert (sonst werden Inline-Code/JSON zerstört)
  const bodies = [], tags = [];
  html = html.replace(/(<script(?:\s[^>]*)?>)([\s\S]*?)(<\/script\s*>)/gi, (m, o2, b, c) => {
    bodies.push(b);
    tags.push(o2);
    return o2 + PH_O + (bodies.length - 1) + PH_C + c;
  });

  // <base href> der Seite: Adressen werden ab dort aufgelöst und das Tag kommt als Proxy-Adresse wieder rein,
  // damit der Browser auch zur Laufzeit geladene relative Adressen (fetch, Bilder, Skripte) richtig auflöst (Coolmath-Spiele).
  let rbase = base, baseTag = "";
  {
    const bm = /<base\b[^>]*?\shref\s*=\s*(?:"([^"]*)"|'([^']*)')/i.exec(html);
    if (bm) {
      try {
        const nb = new URL(decodeEntities(bm[1] ?? bm[2]), base);
        const pb = /^https?:$/.test(nb.protocol) ? toProxy(nb.href, base) : null;
        if (pb) { rbase = nb.href; baseTag = `<base href="${esc(pb)}">`; }
      } catch (e) {}
    }
  }
  html = html
    .replace(/<base\b[^>]*>/gi, "")
    .replace(/<meta[^>]+http-equiv=["']?content-security-policy["']?[^>]*>/gi, "")
    .replace(/<meta[^>]+name=["']?referrer["']?[^>]*>/gi, "")
    .replace(/<meta[^>]+name=["']?(?:msapplication-[a-z]+|application-name|apple-mobile-web-app-title)["']?[^>]*>/gi, "")
    .replace(/<title\b[^>]*>[\s\S]*?<\/title\s*>/i, "")
    .replace(/<link\b[^>]*\brel\s*=\s*["']?[^"'>]*(?:icon|manifest)[^>]*>/gi, "")
    .replace(/\s(?:integrity|nonce)\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, "");

  const ATTR = "href|src|poster|action|formaction|data-src|data-original|data-lazy-src|data-lazy|data-url|data-image";
  html = html.replace(
    new RegExp(`(\\s(?:${ATTR})\\s*=\\s*)(?:"([^"]*)"|'([^']*)'|([^\\s"'>]+))`, "gi"),
    (m, pre, d, s, n) => {
      const p = toProxy(d ?? s ?? n, rbase);
      return p ? `${pre}"${esc(p)}"` : m;
    }
  );
  html = html.replace(/(\s(?:srcset|data-srcset)\s*=\s*)(?:"([^"]*)"|'([^']*)')/gi, (m, pre, d, s) => {
    const out = decodeEntities(d ?? s).replace(/(\S+)(\s+[\d.]+[wx])?(\s*,\s*|\s*$)/g, (mm, u, desc, sep) => {
      return (toProxy(u, rbase) || u) + (desc || "") + (sep ? ", " : "");
    });
    return `${pre}"${esc(out)}"`;
  });
  html = html.replace(
    /(<meta[^>]+http-equiv=["']?refresh["']?[^>]*content=["'][^"']*?url=\s*['"]?)([^"'>]+)/i,
    (m, pre, v) => pre + (toProxy(v, rbase) || v)
  );
  html = rewriteCss(html, rbase);
  html = html.replace(NOADS_ATTR_RE, (m, pre) => `${pre}"${NOADS_PATH}"`);

  const j = JSON.stringify(base).replace(/</g, "\\u003c");
  const ckJ = JSON.stringify(ck || "").replace(/</g, "\\u003c");
  let inject = (SPOOF && !NO_JS && topLevel ? `<script>try{var u=new URL(${j});history.replaceState(history.state,"",u.pathname+u.search+location.hash);}catch(e){}</script>` : "") + `<title data-hhh>${NAME}</title><link rel="icon" type="image/png" data-hhh href="${FAVICON}"><link rel="shortcut icon" type="image/png" data-hhh href="${FAVICON}">`;
  if (!NO_JS) inject += `<script>(${SHIM_SRC})(${j},${SPOOF},${JSON.stringify(NAME)},${ALLOW_WEBRTC},${ckJ},${JSON.stringify(o.ua || UA)},${JSON.stringify(o.lang || "en-US")});</script>`;
  if (topLevel && !NO_JS) inject += `<script>(${BAR_SRC})(${j},${JSON.stringify(o.bar || {}).replace(/</g, "\\u003c")});</script>`;

  if (topLevel && o.zoom && o.zoom !== 100) inject += `<style data-hhh>body{zoom:${o.zoom / 100}}</style>`;
  inject = baseTag + inject;
  const headRe = /<head(?:\s[^>]*)?>/i;
  const htmlRe = /<html(?:\s[^>]*)?>/i;
  if (headRe.test(html)) html = html.replace(headRe, (m) => m + inject);
  else if (htmlRe.test(html)) html = html.replace(htmlRe, (m) => m + inject);
  else {
    const dm = /^\s*<!doctype[^>]*>/i.exec(html); // nie vor den Doctype schreiben (sonst Quirks-Modus)
    html = dm ? dm[0] + inject + html.slice(dm[0].length) : inject + html;
  }

  if (topLevel && NO_JS) {
    const pill = `<a href="/__hub" style="position:fixed;top:10px;left:10px;z-index:2147483647;background:#fafaf8;border:1px solid #e6e6e1;border-radius:999px;box-shadow:0 8px 28px rgba(0,0,0,.16);color:#111;font:600 13px Inter,Helvetica,Arial,sans-serif;padding:9px 16px;text-decoration:none">← ${NAME}</a>`;
    const bodyRe = /<body(?:\s[^>]*)?>/i;
    html = bodyRe.test(html) ? html.replace(bodyRe, (m) => m + pill) : html + pill;
  }

  return html.replace(new RegExp(`${PH_O}(\\d+)${PH_C}`, "g"), (m, i) => {
    const kind = scriptKind(tags[i]);
    if (kind === "importmap") return rewriteImportMap(bodies[i], rbase);
    const b = kind === "js" ? rewriteImports(bodies[i], rbase) : bodies[i];
    return FIXLOC ? fixLoc(b) : b;
  });
}

function decodeBuf(buf, type) {
  let cs = (/charset=["']?([\w-]+)/i.exec(type || "") || [])[1];
  if (!cs) cs = (/<meta[^>]+charset=["']?([\w-]+)/i.exec(buf.subarray(0, 2048).toString("latin1")) || [])[1];
  try { return new TextDecoder(cs || "utf-8").decode(buf); } catch (e) { return buf.toString("utf8"); }
}

// Weiterleitung auf die zuletzt geöffnete Seite dieses Tabs (window.name) – sonst Startseite
const RESUME_JS =
  'try{var n=window.name;if(n&&n.indexOf("__hhh:")===0){var o=n.slice(6),i=o.indexOf("://");' +
  'if(i>0){window.__hhhR=1;location.replace("/p/"+o.slice(0,i)+"/"+o.slice(i+3)+location.pathname+location.search+location.hash);}}}catch(e){}';

const BOOTSTRAP = `<!doctype html><meta charset="utf-8"><title>${NAME}</title><link rel="icon" type="image/png" href="${FAVICON}">
<meta name="color-scheme" content="light dark"><body><script>${RESUME_JS}if(!window.__hhhR)location.replace("/__hub");</script>`;

// ---------- Neue Fehlerseiten ----------
const ERR_KINDS = {
  input: ["Ungültige Eingabe", "Das sieht nicht wie eine Adresse aus. Prüfe den Link oder gib einen Suchbegriff ein."],
  404: ["Nicht gefunden", "Diese Seite gibt es hier nicht."],
  dns: ["Adresse nicht gefunden", "Diese Domain existiert nicht oder ist gerade nicht erreichbar. Vielleicht ein Tippfehler?"],
  timeout: ["Zu langsam", "Die Seite hat nicht rechtzeitig geantwortet. Versuch es gleich nochmal."],
  refused: ["Verbindung abgelehnt", "Der Server nimmt gerade keine Verbindungen an."],
  reset: ["Verbindung abgebrochen", "Die Verbindung wurde mittendrin unterbrochen."],
  tls: ["Sicherheitsproblem", "Das Zertifikat der Seite ist ungültig oder die verschlüsselte Verbindung kam nicht zustande."],
  bot: ["Bot-Schutz", "Die Seite lässt Rechenzentren nicht durch. Über den Ausgang (WARP oder Wohn-IP) klappt es oft."],
  private: ["Gesperrt", "Interne und private Adressen sind aus Sicherheitsgründen nicht erlaubt."],
  big: ["Zu groß", "Diese Seite ist für den Proxy zu groß."],
  rate: ["Langsam, langsam", "Von dieser Verbindung kamen zu viele Anfragen. Warte kurz und versuch es dann erneut."],
  generic: ["Das hat nicht geklappt", ""],
};
function sendError(res, code, msg, kind, detail) {
  if (!kind) kind = code === 400 ? "input" : code === 404 ? "404" : code === 429 ? "rate" : "generic";
  const k = ERR_KINDS[kind] || ERR_KINDS.generic;
  const text = k[1] || msg || "Unbekannter Fehler.";
  const tech = [code, kind, detail, msg].filter(Boolean).join(" · ");
  const retry = kind === "input" ? "" : `<button class="ghost" onclick="location.reload()">Nochmal versuchen</button>`;
  res.writeHead(code, { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" });
  res.end(theme.sitePage({
    title: NAME,
    cookie: res.req && res.req.headers.cookie,
    body: `<div class="box center"><div class="code">${esc(code)}</div><h1>${esc(k[0])}</h1><p>${esc(text)}</p><div class="row"><a class="btn" href="/__hub">Zur Startseite</a>${retry}<button class="ghost" onclick="history.back()">Zurück</button></div><details><summary>Technische Details</summary><code>${esc(tech)}</code></details></div>`,
  }));
}

// ---------- Verlauf ("Zuletzt besucht") ----------
// Liegt nur im eigenen Browser (HttpOnly-Cookie hhh_h, 30 Tage), nie auf dem Server und für Skripte der Zielseiten unsichtbar.
const HIST_MAX = 8;
function histRead(raw) {
  try {
    const a = JSON.parse(decodeURIComponent(raw || ""));
    return Array.isArray(a) ? a.filter((e) => e && typeof e.u === "string").slice(0, HIST_MAX) : [];
  } catch (e) { return []; }
}
function histAdd(list, url, title) {
  const u = url.length > 200 ? url.split(/[?#]/)[0] : url;
  list = list.filter((e) => e.u !== u);
  list.unshift({ u, t: String(title || "").slice(0, 50) });
  list = list.slice(0, HIST_MAX);
  while (list.length > 1 && encodeURIComponent(JSON.stringify(list)).length > 3600) list.pop();
  return list;
}
function histHtml(raw) {
  const items = histRead(raw).map((e) => {
    try {
      const x = new URL(e.u);
      if (!/^https?:$/.test(x.protocol)) return "";
      return `<a class="row" href="${esc(proxify(x.href))}"><b>${esc(e.t || x.host)}</b><span>${esc(x.host)}</span></a>`;
    } catch (e) { return ""; }
  }).join("");
  if (!items) return "";
  return `<div class="hist"><div class="hist-h"><span>Zuletzt besucht</span><a href="/__clear">Löschen</a></div>${items}</div>`;
}

function validOrigin(o) {
  try { const u = new URL(o); return /^https?:$/.test(u.protocol) ? u.origin : null; } catch (e) { return null; }
}

function fallback(req, res, cookies) {
  const dest = req.headers["sec-fetch-dest"];
  const accept = req.headers.accept || "";
  const isDoc = dest === "document" || (!dest && /text\/html/.test(accept) && !req.headers.referer);
  if (isDoc) {
    res.writeHead(200, { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" });
    return res.end(BOOTSTRAP);
  }
  let origin = null;
  try {
    const m = PROXY_PATH_RE.exec(new URL(req.headers.referer || "").pathname);
    if (m) origin = validOrigin(`${m[1]}://${m[2]}`);
  } catch (e) {}
  if (!origin && cookies.hhh_t) {
    try { origin = validOrigin(decodeURIComponent(cookies.hhh_t)); } catch (e) {}
  }
  if (origin) {
    res.writeHead(307, { location: proxify(origin + req.url) });
    return res.end();
  }
  sendError(res, 404, "Seite nicht gefunden.");
}

// Referer an Zielseiten minimieren: gleiche Herkunft → Pfad ohne Query; fremde Herkunft → nur Domain
function outgoingReferer(req, target, cookies) {
  try {
    const ref = new URL(req.headers.referer || "");
    let m = PROXY_PATH_RE.exec(ref.pathname + ref.search);
    if (!m && cookies && cookies.hhh_t && ref.pathname !== "/__hub") {
      const o = validOrigin(decodeURIComponent(cookies.hhh_t));
      if (o) { const q = new URL(o + ref.pathname + ref.search); m = [null, q.protocol.slice(0, -1), q.host, q.pathname, q.search]; }
    }
    if (m) {
      const real = new URL(`${m[1]}://${m[2]}${m[3] || "/"}${m[4] || ""}`);
      return real.origin === target.origin ? real.origin + real.pathname : real.origin + "/";
    }
  } catch (e) {}
  return target.origin + "/";
}

function readBody(req, limit) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let n = 0;
    req.on("data", (c) => {
      n += c.length;
      if (n > limit) { reject(new Error("Anfrage zu groß.")); req.destroy(); } else chunks.push(c);
    });
    req.on("end", () => resolve(Buffer.concat(chunks)));
    req.on("error", reject);
  });
}

const compressible = (t) => /^(text\/(?!event-stream)|application\/(javascript|x-javascript|json|xml|wasm|manifest\+json)|image\/svg)/i.test(t || "");
const acceptsGzip = (req) => /\bgzip\b/.test(req.headers["accept-encoding"] || "");

async function sendBuf(req, res, status, out, buf) {
  if (buf.length > 1024 && acceptsGzip(req) && compressible(out["content-type"]) && status !== 206) {
    buf = await gzip(buf);
    out["content-encoding"] = "gzip";
    out.vary = "Accept-Encoding";
  }
  out["content-length"] = buf.length;
  res.writeHead(status, out);
  res.end(req.method === "HEAD" ? undefined : buf);
}

const timeoutAfter = (ms, p) =>
  Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(Object.assign(new Error("timeout"), { name: "TimeoutError" })), ms).unref())]);

const server = http.createServer(async (req, res) => {
  if (!authorized(req)) {
    res.writeHead(401, { "www-authenticate": `Basic realm="${NAME}"` });
    return res.end("Login nötig");
  }
  // Nur Seitenaufrufe zählen: Spiele wie GeoFS laden hunderte Kacheln/Modelle pro Sekunde
  const fd = req.headers["sec-fetch-dest"];
  const docLike = fd ? fd === "document" || fd === "iframe" : /text\/html/.test(req.headers.accept || "");
  if (docLike && limited(req)) {
    res.setHeader("retry-after", "30");
    return sendError(res, 429, "Zu viele Anfragen.", "rate");
  }
  const reqUrl = new URL(req.url, "http://localhost");
  const cookies = parseCookies(req.headers.cookie);
  const cfg = readCfg(cookies.hhh_cfg);
  cfg.bar = req.hhhBar; // Design + Vorschläge für die Menüleiste (kommt aus proxy.js)

  if (reqUrl.pathname === "/favicon.ico") {
    res.writeHead(200, { "content-type": "image/png", "cache-control": "no-store" });
    return res.end(FAVICON_PNG);
  }
  if (reqUrl.pathname === "/__hub") {
    res.writeHead(302, { location: "/?hub=1", "cache-control": "no-store", "set-cookie": [cookieStr(req, "hhh_t", "", 0)] });
    return res.end();
  }
  if (reqUrl.pathname === "/__ws") {
    res.writeHead(200, { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" });
    return res.end("Normale HTTP-Anfrage an /__ws angekommen, kein Upgrade. connection: " + (req.headers.connection || "-") + " | upgrade: " + (req.headers.upgrade || "-"));
  }
  if (reqUrl.pathname === "/__wsdbgpage") {
    res.writeHead(200, { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" });
    return res.end(`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>WS-Debug</title><body style="font:13px/1.5 monospace;background:#161616;color:#e8e8e8;padding:16px"><script>
function p(s){var d=document.createElement("pre");d.style.whiteSpace="pre-wrap";d.style.wordBreak="break-all";d.textContent=s;document.body.appendChild(d)}
p("Frage Discord mit genau den Headern deines Browsers ...");
var w=new WebSocket((location.protocol==="https:"?"wss:":"ws:")+"//"+location.host+"/__wsdbg?o="+encodeURIComponent("https://discord.com")+"&url="+encodeURIComponent("wss://gateway.discord.gg/?encoding=json&v=9&compress=zlib-stream"));
w.onmessage=function(e){p(e.data)};
w.onclose=function(e){p("CLOSE Code "+e.code)};
<\/script>`);
  }
  if (reqUrl.pathname === "/__wsdiag") {
    res.writeHead(200, { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" });
    return res.end(`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>WS-Diagnose</title><body style="font:15px/1.6 monospace;background:#161616;color:#e8e8e8;padding:16px"><script>
function p(s){var d=document.createElement("div");d.textContent=s;document.body.appendChild(d)}
var base=(location.protocol==="https:"?"wss:":"ws:")+"//"+location.host;
function t1(next){p("Test 1: Browser -> Server (Echo)");var ok=0,w=new WebSocket(base+"/__wsecho");w.onmessage=function(e){ok=1;p("1 OK: "+e.data)};w.onclose=function(e){p("1 CLOSE Code "+e.code+(ok?"":" -> Server per WebSocket NICHT erreichbar"));next()}}
function t2(next){p("Test 2: Browser -> Proxy -> Discord");var ok=0,w=new WebSocket(base+"/__ws?o="+encodeURIComponent("https://discord.com")+"&url="+encodeURIComponent("wss://gateway.discord.gg/?encoding=json&v=9&compress=zlib-stream"));w.onmessage=function(){ok=1;p("2 OK: Discord antwortet");w.close()};w.onclose=function(e){p("2 CLOSE Code "+e.code+(ok?"":" -> kein Erfolg"));next()}}
function t3(){p("Test 3: normale Anfrage an /__ws");fetch("/__ws").then(function(r){return r.text()}).then(function(x){p("3 "+x)}).catch(function(e){p("3 Fehler: "+e)})}
t1(function(){t2(t3)});
<\/script>`);
  }
  if (reqUrl.pathname === "/__wscheck") {
    res.writeHead(200, { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" });
    return res.end(`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>WS-Test</title><body style="font:15px/1.6 monospace;background:#161616;color:#e8e8e8;padding:16px"><script>
function p(s){var d=document.createElement("div");d.textContent=s;document.body.appendChild(d)}
p("Test: Browser -> Proxy -> gateway.discord.gg");
var w=new WebSocket((location.protocol==="https:"?"wss:":"ws:")+"//"+location.host+"/__ws?o="+encodeURIComponent("https://discord.com")+"&url="+encodeURIComponent("wss://gateway.discord.gg/?encoding=json&v=9&compress=zlib-stream"));
w.binaryType="arraybuffer";
w.onopen=function(){p("OPEN: Tunnel steht")};
w.onmessage=function(e){p("OK: Discord hat geantwortet, der Tunnel funktioniert");w.close()};
w.onerror=function(){p("FEHLER: Verbindung kam nicht zustande")};
w.onclose=function(e){p("CLOSE, Code "+e.code)};
setTimeout(function(){p("(10 s um)")},10000);
<\/script>`);
  }
  if (reqUrl.pathname === "/__wstest") {
    const hostT = (reqUrl.searchParams.get("h") || "gateway.discord.gg").replace(/[^a-z0-9.-]/gi, "");
    const lines = [];
    const done = (x) => {
      if (x) lines.push(x);
      if (res.headersSent) return;
      res.writeHead(200, { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" });
      res.end(lines.join("\n") + "\n");
    };
    try {
      await assertPublicHost(hostT);
      const key = crypto.randomBytes(16).toString("base64");
      // &p=<Pfad mit Query> (Standard Discord-Pfad), &o=<Origin>, &d=1 (ohne SOCKS-Ausgang), läuft bei Egress-Seiten (agar.io, skribbl.io …) wie der Proxy über den SOCKS-Ausgang
      const wsPath = (reqUrl.searchParams.get("p") || "/?encoding=json&v=9&compress=zlib-stream").replace(/[\r\n ]/g, "");
      const wsOrigin = (reqUrl.searchParams.get("o") || "https://discord.com").replace(/[\r\n ]/g, "");
      let viaS = null;
      if (useEgress(hostT) && !reqUrl.searchParams.get("d")) { try { viaS = await socks5Connect(hostT, 443); lines.push("(über SOCKS-Ausgang " + EGRESS_SOCKS + ")"); } catch (e) { lines.push("SOCKS nicht erreichbar, direkt: " + e.message); } }
      const up = viaS ? tlsMod.connect({ socket: viaS, servername: hostT }) : tlsMod.connect({ host: hostT, port: 443, servername: hostT });
      let buf = "";
      const timer = setTimeout(() => { up.destroy(); done("TIMEOUT nach 10 s" + (buf ? "\nAntwort bisher:\n" + buf : "")); }, 10000);
      up.on("error", (e) => { clearTimeout(timer); done("FEHLER: " + e.message); });
      up.once("secureConnect", () => {
        lines.push("Server -> " + hostT + ": TLS ok");
        up.write("GET " + wsPath + " HTTP/1.1\r\nHost: " + hostT + "\r\nOrigin: " + wsOrigin + "\r\nUser-Agent: " + uaFor(hostT, req) + "\r\nConnection: Upgrade\r\nUpgrade: websocket\r\nSec-WebSocket-Version: 13\r\nSec-WebSocket-Key: " + key + "\r\n\r\n");
      });
      up.on("data", (d) => {
        buf += d.toString("latin1");
        if (buf.includes("\r\n\r\n")) { clearTimeout(timer); up.destroy(); done("Antwort:\n" + buf.split("\r\n\r\n")[0]); }
      });
    } catch (e) { done("FEHLER: " + e.message); }
    return;
  }
  if (reqUrl.pathname === "/__dbg") {
    // Diagnose: ruft eine Adresse so ab wie der Proxy (mit den Sitzungs-Cookies) und zeigt Anfrage, Antwort und den Anfang des Inhalts.
    // Nutzung: /__dbg?u=https://beispiel.de/datei.js  (Cookie-Werte werden nicht angezeigt, nur ihre Namen)
    let dbg = "";
    if (reqUrl.searchParams.get("egress")) {
      // &egress=1: die letzten Anfragen, die über den SOCKS-Ausgang liefen (agar.io, Miniclip, skribbl.io): gesendete Kopfzeilen und Status
      let o = "Letzte " + EGRESS_LOG.length + " Anfragen über den SOCKS-Ausgang (neueste zuletzt)\n\n";
      for (const e of EGRESS_LOG) o += e.t + " " + e.m + " " + e.u + "\n  -> " + e.how + " " + e.status + (e.x ? "  " + e.x : "") + (e.body ? "  (Body " + e.body + " B)" : "") + (e.n ? "\n  [" + e.n + "]" : "") + "\n  " + Object.entries(e.h).map(([k, v]) => k + ": " + v).join("\n  ") + "\n\n";
      res.writeHead(200, { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" });
      return res.end(o);
    }
    try {
      const t = new URL(reqUrl.searchParams.get("u"));
      if (!/^https?:$/.test(t.protocol)) throw new Error("nur http/https");
      await assertPublicHost(t.hostname);
      const ds = SESSIONS.get(cookies.hhh_sid);
      const ck = ds ? cookieHeader(ds, t) : "";
      const hh = { "user-agent": uaFor(t.hostname, req), accept: "*/*", "accept-language": ACCEPT_LANG, referer: reqUrl.searchParams.get("r") || t.origin + "/" };
      if (ck) hh.cookie = ck;
      // &org=<Adresse>: sendet zusätzlich Origin (z. B. org=https://agar.io), &n=<Zeichen>: so viel vom Inhalt zeigen (Standard 600)
      const dorg = reqUrl.searchParams.get("org");
      if (dorg) hh.origin = dorg;
      // &try=1: probiert mehrere Kopfzeilen-Kombinationen nacheinander und zeigt nur den Status je Kombination (findet, welche Kopfzeile eine Sperre auslöst)
      if (reqUrl.searchParams.get("try")) {
        const ro = dorg || t.origin;
        const sets = [
          ["nur Grundkopfzeilen", {}],
          ["+ origin", { origin: ro }],
          ["+ dnt, sec-gpc", { dnt: "1", "sec-gpc": "1" }],
          ["+ sec-fetch (cors/empty/cross-site)", { "sec-fetch-mode": "cors", "sec-fetch-dest": "empty", "sec-fetch-site": "cross-site" }],
          ["+ Cookies der Sitzung", ck ? { cookie: ck } : {}],
          ["+ origin, dnt, sec-gpc, sec-fetch", { origin: ro, dnt: "1", "sec-gpc": "1", "sec-fetch-mode": "cors", "sec-fetch-dest": "empty", "sec-fetch-site": "cross-site" }],
          ["alles wie der Proxy (+ Cookies)", { origin: ro, dnt: "1", "sec-gpc": "1", "sec-fetch-mode": "cors", "sec-fetch-dest": "empty", "sec-fetch-site": "cross-site", ...(ck ? { cookie: ck } : {}) }],
        ];
        const base = { "user-agent": uaFor(t.hostname, req), accept: "*/*", "accept-language": ACCEPT_LANG, referer: reqUrl.searchParams.get("r") || ro + "/" };
        dbg += "TEST " + t.href + (useEgress(t.hostname) ? "  (über SOCKS-Ausgang)" : "") + "  Referer: " + base.referer + "\n";
        for (const [label, extra] of sets) {
          try {
            const r2 = await upFetch(t, { redirect: "manual", headers: { ...base, ...extra }, signal: AbortSignal.timeout(15000) });
            await r2.arrayBuffer().catch(() => {});
            dbg += String(r2.status).padEnd(5) + label + "\n";
          } catch (e) { dbg += "FEHL " + label + ": " + e.message + "\n"; }
        }
        res.writeHead(200, { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" });
        return res.end(dbg);
      }
      dbg += "ANFRAGE GET " + t.href + "\n";
      for (const [k, v] of Object.entries(hh)) dbg += k + ": " + (k === "cookie" ? ck.split("; ").map((x) => x.split("=")[0]).join(", ") + "  (nur Namen)" : v) + "\n";
      const dr = await upFetch(t, { redirect: "manual", headers: hh, signal: AbortSignal.timeout(15000) });
      if (useEgress(t.hostname)) dbg += "(Abruf über SOCKS-Ausgang " + EGRESS_SOCKS + ")\n";
      dbg += "\nANTWORT " + dr.status + "\n";
      dr.headers.forEach((v, k) => { dbg += k + ": " + (k === "set-cookie" ? v.replace(/=[^;,]*/g, "=…") : v) + "\n"; });
      const dtxt = await dr.text();
      dbg += "\nINHALT (Anfang)\n" + dtxt.slice(0, Math.min(5000, parseInt(reqUrl.searchParams.get("n") || "600", 10) || 600)) + "\n";
      // &chk=1: JavaScript-Datei auf Syntaxfehler prüfen, einmal im Original und einmal nach dem Umschreiben der Adress-Tarnung (fixLoc)
      if (reqUrl.searchParams.get("chk")) {
        const vm = require("vm");
        const test = (label, code) => {
          try { new vm.Script(code, { filename: label }); return label + ": ok (" + code.length + " Zeichen)\n"; }
          catch (e) {
            const at = /:(\d+)\n/.exec(String(e.stack || "")), line = at ? +at[1] : 0;
            return label + ": SYNTAXFEHLER: " + e.message + (line ? " (Zeile " + line + ": " + (code.split("\n")[line - 1] || "").slice(0, 160) + ")" : "") + "\n";
          }
        };
        const fx = fixLoc(dtxt);
        dbg += "\nSYNTAXPRÜFUNG\n" + test("Original", dtxt) + test("Nach fixLoc", fx) + "Ersetzungen durch fixLoc: " + (fx === dtxt ? "keine" : "ja, Länge " + dtxt.length + " -> " + fx.length) + "\n";
      }
      // &m=<Suchmuster>: zeigt bis zu 25 Fundstellen im Inhalt (z. B. m=<base|<iframe|game\.css)
      const dm = reqUrl.searchParams.get("m");
      if (dm) {
        dbg += "\nFUNDSTELLEN für /" + dm.slice(0, 120) + "/ (Länge " + dtxt.length + ")\n";
        const re = new RegExp(dm.slice(0, 120), "gi");
        // &o=<Position>: erst ab dieser Stelle suchen; &l=<Anzahl>: Höchstzahl der Treffer (Standard 25); Treffer dicht beieinander werden zusammengefasst
        re.lastIndex = Math.max(0, parseInt(reqUrl.searchParams.get("o") || "0", 10) || 0);
        const lim = Math.min(100, Math.max(1, parseInt(reqUrl.searchParams.get("l") || "25", 10) || 25));
        let mm, n = 0;
        while (n < lim && (mm = re.exec(dtxt))) {
          n++;
          dbg += "@" + mm.index + ": " + dtxt.slice(Math.max(0, mm.index - 100), mm.index + 260).replace(/\s+/g, " ") + "\n";
          re.lastIndex = mm.index + Math.max(1, mm[0].length, 150);
        }
        if (!n) dbg += "(keine)\n";
      }
    } catch (e) { dbg += "FEHLER: " + e.message + "\n"; }
    res.writeHead(200, { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" });
    return res.end(dbg);
  }
  if (reqUrl.pathname === "/__wipe" && req.method === "POST") {
    const ws = SESSIONS.get(cookies.hhh_sid);
    if (ws) { ws.jar = []; ws.nav.clear(); }
    res.writeHead(204, { "cache-control": "no-store" });
    return res.end();
  }
  if (reqUrl.pathname === "/__clear") {
    res.writeHead(302, { location: "/__hub", "cache-control": "no-store", "set-cookie": [cookieStr(req, "hhh_h", "", 0)] });
    return res.end();
  }
  if (reqUrl.pathname === "/__go") {
    try {
      if (reqUrl.searchParams.get("retry") === "1") {
        const s = SESSIONS.get(cookies.hhh_sid);
        if (s && s.nav) s.nav.clear();
      }
      let qv = reqUrl.searchParams.get("q");
      if (req.method === "POST") qv = new URLSearchParams((await readBody(req, 65536)).toString()).get("q");
      const resolved = resolveQuery(qv, cfg.se);
      if (!resolved) throw new Error("Bitte eine Adresse. (Ganzer Link)");
      res.writeHead(302, { location: proxify(normalizeInput(resolved).href), "cache-control": "no-store" });
      return res.end();
    } catch (e) {
      return sendError(res, 400, e.message);
    }
  }
  if (reqUrl.pathname === "/__cookie" && req.method === "GET") {
    let txt = "";
    try {
      const t = new URL(reqUrl.searchParams.get("u"));
      const s = SESSIONS.get(cookies.hhh_sid);
      if (s && /^https?:$/.test(t.protocol)) txt = cookieHeader(s, t, true);
    } catch (e) {}
    res.writeHead(200, { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" });
    return res.end(txt);
  }
  // document.cookie = "..." einer Seite → in den Cookie-Speicher des Proxys übernehmen
  if (reqUrl.pathname === "/__cookie" && req.method === "POST") {
    try {
      const j = JSON.parse((await readBody(req, 8192)).toString());
      const t = new URL(j.u);
      if (/^https?:$/.test(t.protocol) && typeof j.c === "string" && j.c.length < 4096) {
        // Seiten berechnen die Cookie-Domain oft aus location.hostname, also aus der Proxy-Adresse (".bubbletea.fans").
        // Ohne Korrektur würde das Cookie verworfen und Prüfseiten (z. B. Temu) laden endlos neu.
        const ph = String(req.headers.host || "").split(":")[0].toLowerCase();
        const c = j.c.replace(/(;\s*domain\s*=\s*)\.?([^;\s]*)/gi, (m, pre, d) => {
          d = d.toLowerCase();
          const isProxy = ph && (d === ph || ph.endsWith("." + d) || d.endsWith("." + ph));
          return isProxy ? pre + t.hostname.replace(/^www\./, "") : m;
        });
        storeCookies(getSession(cookies.hhh_sid), t.hostname, [c], true);
      }
    } catch (e) {}
    res.writeHead(204, { "cache-control": "no-store" });
    return res.end();
  }

  if (reqUrl.pathname === NOADS_PATH) {
    res.writeHead(200, { "content-type": "application/javascript; charset=utf-8", "cache-control": "no-store" });
    return res.end(NOADS_STUB);
  }

  const m = PROXY_PATH_RE.exec(req.url);
  if (!m) {
    return fallback(req, res, cookies);
  }
  if (!m[3]) {
    res.writeHead(302, { location: `/p/${m[1]}/${m[2]}/${m[4] || ""}` });
    return res.end();
  }

  const ac = new AbortController();
  res.on("close", () => ac.abort());
  const sess = getSession(cookies.hhh_sid);
  const setCookies = [];
  if (cookies.hhh_sid !== sess.id) setCookies.push(cookieStr(req, "hhh_sid", sess.id, null));
  const secure = req.socket.encrypted || req.headers["x-forwarded-proto"] === "https";
  const baseHeaders = {
    "referrer-policy": "same-origin",
    "permissions-policy": "geolocation=(), camera=(), microphone=(), interest-cohort=(), browsing-topics=(), payment=(), usb=()",
  };
  if (secure) baseHeaders["strict-transport-security"] = "max-age=31536000";
  const withCookies = (o) => ({ ...baseHeaders, ...o, ...(setCookies.length ? { "set-cookie": setCookies } : {}) });

  let target;
  try {
    target = new URL(`${m[1]}://${m[2]}${m[3]}${m[4] || ""}`);
    {
      // Seiten bauen Adressen oft aus dem Hostnamen (z. B. "apis." + Domain): Proxy-Domain -> echte Domain der aktuellen Seite
      const ph = String(req.headers.host || "").split(":")[0].toLowerCase();
      const th = target.hostname.toLowerCase();
      if (ph && th.endsWith("." + ph)) {
        let site = "";
        try { const rm = PROXY_PATH_RE.exec(new URL(req.headers.referer || "").pathname); if (rm) site = rm[2].split(":")[0]; } catch (e) {}
        if (!site && cookies.hhh_t) { try { site = new URL(decodeURIComponent(cookies.hhh_t)).hostname; } catch (e) {} }
        if (site && site !== ph) {
          const labels = site.split(".");
          const base = labels.length > 2 ? labels.slice(1).join(".") : site;
          target.hostname = th.slice(0, th.length - ph.length) + base;
        }
      }
    }

    // Worker-Skripte sind vom Seiten-Shim mit ?__hhhw=1 markiert (Marker wird entfernt)
    const isWorker = target.searchParams.get("__hhhw") === "1";
    if (isWorker) target.searchParams.delete("__hhhw");
    // GeoFS: Daten/Sounds/Modelle liegen im Hauptordner, nicht unter /backend/accounts/
    if (/(^|\.)geo-fs\.com$/i.test(target.hostname)) {
      target.pathname = target.pathname.replace(/^\/backend\/accounts\/(data|sounds|models|images|textures|shaders|icons)\//i, "/$1/");
    }

    // Werbe-/Tracking-Server: sofort blockieren (schneller, privater)
    if (cfg.trk !== false && isTracker(target.hostname)) {
      if (req.headers["sec-fetch-dest"] === "script") {
        const stub = "/* hhh: blocked */\n";
        res.writeHead(200, withCookies({ "x-hhh-blocked": "tracker", "content-type": "application/javascript; charset=utf-8", "cache-control": "no-store", "content-length": Buffer.byteLength(stub) }));
        return res.end(stub);
      }
      res.writeHead(204, withCookies({ "x-hhh-blocked": "tracker" }));
      return res.end();
    }
    if (cfg.params !== false) stripTracking(target);
    fixOauth(target, req, cookies);
    // Krunker: der Matchmaker (game-list, ping-list …) bekommt den Hostnamen als ?hostname=… und lehnt die Proxy-Adresse mit "InvalidHostname" ab
    if (/(^|\.)krunker\.io$/i.test(target.hostname) && target.searchParams.has("hostname")) {
      const ph2 = String(req.headers.host || "").split(":")[0].toLowerCase();
      if (target.searchParams.get("hostname").toLowerCase() === ph2) target.searchParams.set("hostname", "krunker.io");
    }
    if (cfg.sdk !== false && target.hostname === "sdk.crazygames.com" && /crazygames-sdk-v3(\.min)?\.js$/.test(target.pathname)) {
      res.writeHead(200, withCookies({ "content-type": "application/javascript; charset=utf-8", "cache-control": "no-store" }));
      return res.end(CG_STUB);
    }
    if (cfg.sdk !== false && COOKIEBOT_HOSTS.test(target.hostname) && /\/(uc|cc)\.js$/.test(target.pathname)) {
      res.writeHead(200, withCookies({ "content-type": "application/javascript; charset=utf-8", "cache-control": "no-store" }));
      return res.end(/\/uc\.js$/.test(target.pathname) ? COOKIEBOT_STUB : "");
    }
    if (cfg.sdk !== false && ONETRUST_HOSTS.test(target.hostname) && /\/otBannerSdk\.js$/.test(target.pathname)) {
      res.writeHead(200, withCookies({ "content-type": "application/javascript; charset=utf-8", "cache-control": "no-store" }));
      return res.end(ONETRUST_STUB);
    }
    await assertPublicHost(target.hostname);

    const dest = req.headers["sec-fetch-dest"];
    const isNav = dest === "document" || (!dest && /text\/html/.test(req.headers.accept || ""));
    if (isNav && !isWorker) {
      const key = target.origin + target.pathname + target.search;
      const now = Date.now();
      const hits = (sess.nav.get(key) || []).filter((t) => now - t < 30000);
      hits.push(now);
      sess.nav.set(key, hits);
      if (sess.nav.size > 50) sess.nav.delete(sess.nav.keys().next().value);
    }

    // ---------- Kopfzeilen in der Reihenfolge eines echten Chrome ----------
    const realUA = req.headers["user-agent"] || UA;
    const isFF = /Firefox\//.test(realUA);
    const ver = (/Chrome\/(\d+)/.exec(realUA) || [])[1] || CHROME_VER;
    const refOrigin = (() => { try { return new URL(outgoingReferer(req, target, cookies)).origin; } catch (e) { return null; } })();
    const site = isNav && !req.headers.referer ? "none" : siteOf(refOrigin, target.origin);

    const headers = {};
    if (!isFF) {
      headers["sec-ch-ua"] = req.headers["sec-ch-ua"] || chUa(ver);
      headers["sec-ch-ua-mobile"] = req.headers["sec-ch-ua-mobile"] || "?0";
      headers["sec-ch-ua-platform"] = req.headers["sec-ch-ua-platform"] || '"Windows"';
    }
    if (isNav) headers["upgrade-insecure-requests"] = "1";
    headers["user-agent"] = realUA;
    headers.accept = req.headers.accept || (isNav
      ? "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8,application/signed-exchange;v=b3;q=0.7"
      : "*/*");
    headers["sec-fetch-site"] = site;
    headers["sec-fetch-mode"] = isNav ? "navigate" : (req.headers["sec-fetch-mode"] || "cors");
    if (isNav) headers["sec-fetch-user"] = "?1";
    headers["sec-fetch-dest"] = isNav ? "document" : (req.headers["sec-fetch-dest"] || "empty");
    if (site !== "none") headers.referer = outgoingReferer(req, target, cookies);
    if (req.headers.range) headers.range = req.headers.range;
    if (req.headers.origin || !["GET", "HEAD"].includes(req.method) || (!isNav && site === "cross-site")) {
      headers.origin = refOrigin || target.origin;
    }
    headers["accept-encoding"] = "gzip, deflate, br, zstd";
    headers["accept-language"] = cfg.lang ? cfg.lang + "," + cfg.lang.split("-")[0] + ";q=0.9" : ACCEPT_LANG;
    headers.priority = isNav ? "u=0, i" : "u=1, i";

    // Eigene Header der Seite (x-csrf-token, x-requested-with, ...) durchreichen – ohne identifizierende Header
    for (const [k, v] of Object.entries(req.headers)) {
      if (k in headers || DROP_REQ.test(k)) continue;
      if (k === "authorization" && PASSWORD) continue; // gehört dann dem Proxy-Login, nicht der Zielseite
      headers[k] = v;
    }
    const ch = cookieHeader(sess, target);
    if (ch) headers.cookie = ch;
    let body;
    if (!["GET", "HEAD"].includes(req.method)) {
      body = await readBody(req, 8 * 1024 * 1024);
      if (body.length && body.length < 262144 && /urlencoded|json|text\/plain/i.test(req.headers["content-type"] || "")) {
        const ph = String(req.headers.host || "");
        const ro = ph && body.includes(ph) ? realOriginOf(req, cookies) : null;
        if (ro) {
          let bt = body.toString("utf8");
          for (const sch of ["https://", "http://"]) bt = bt.split(encodeURIComponent(sch + ph)).join(encodeURIComponent(ro)).split(sch + ph).join(ro);
          body = Buffer.from(bt);
        }
      }
      if (req.headers["content-type"]) headers["content-type"] = req.headers["content-type"];
    }

    const timer = setTimeout(() => ac.abort(new Error("timeout")), CONNECT_TIMEOUT_MS);
    let upstream;
    try {
      const sidState = !cookies.hhh_sid ? "Browser schickte KEIN hhh_sid" : cookies.hhh_sid === sess.id ? "Sitzung bekannt" : "hhh_sid dem Server unbekannt (neue Sitzung)";
      upstream = await upFetch(target, { method: req.method, body, redirect: "manual", signal: ac.signal, headers, note: "Sitzung " + sess.id.slice(0, 6) + ": " + sidState + "; Cookies im Speicher: " + sess.jar.length + "; gesendet: " + (ch ? ch.split("; ").length : 0) });
    } finally {
      clearTimeout(timer);
    }
    if (upstream.headers.get("x-hhh-blocked")) {
      res.writeHead(upstream.status, { "content-type": "text/html; charset=utf-8", "cache-control": "no-store", "x-hhh-blocked": "1" });
      return res.end(Buffer.from(await upstream.arrayBuffer()));
    }
    storeCookies(sess, target.hostname, getSetCookie(upstream.headers));
    if (upstream.status >= 400) log(`[${upstream.status}] ${req.method} ${target.href}`);

    if (upstream.status >= 300 && upstream.status < 400 && upstream.headers.get("location")) {
      const loc = new URL(upstream.headers.get("location"), target).href;
      res.writeHead(upstream.status, withCookies({ location: proxify(loc) }));
      return res.end();
    }

    let type = upstream.headers.get("content-type") || "application/octet-stream";
    if (/^(application\/octet-stream|binary\/octet-stream|text\/plain|application\/x-unknown)\s*(;|$)/i.test(type)) {
      const EXT_MIME = { js: "application/javascript", mjs: "application/javascript", css: "text/css", json: "application/json", wasm: "application/wasm", svg: "image/svg+xml" };
      const em = /\.(js|mjs|css|json|wasm|svg)$/i.exec(target.pathname);
      if (em) type = EXT_MIME[em[1].toLowerCase()];
      // Module (import/<script type=module>) prüft der Browser streng auf einen JavaScript-Dateityp; wer ein Skript anfordert und "irgendwas" zurückbekommt, bekommt es als JavaScript
      else if (dest === "script" && upstream.status === 200) type = "application/javascript";
    }
    // fetch/XHR (sec-fetch-dest: empty) bekommen HTML-Antworten unverändert (z. B. skribbl.io: /api/play liefert die Server-Adresse als "text/html"); nur echte Seiten/Frames werden umgeschrieben
    const isHtml = /text\/html|application\/xhtml/i.test(type) && dest !== "empty";
    const isCss = /text\/css/i.test(type);
    const isWorkerJs = isWorker && /javascript|ecmascript/i.test(type);

    const srv = (upstream.headers.get("server") || "").toLowerCase();
    let cfHit = isHtml && [403, 429, 503].includes(upstream.status) && (upstream.headers.get("cf-mitigated") || srv.includes("cloudflare"));

    // 1. über den Ausgang erneut versuchen, wenn es der erste Durchlauf war
    if (cfHit && EGRESS_AUTO && EGRESS_SOCKS && !useEgress(target.hostname)) {
      const r2 = await curlFetch(target, { method: req.method, body, redirect: "manual", signal: ac.signal, headers }, EGRESS_SOCKS).catch(() => null);
      if (r2 && r2.status < 400) { upstream = r2; cfHit = false; storeCookies(sess, target.hostname, getSetCookie(upstream.headers)); }
    }

    // 2. cf_clearance besorgen (nur für Seitenaufrufe, höchstens alle 10 Minuten je Host)
    if (cfHit && isNav && CAPSOLVER && EGRESS_SOCKS && Date.now() - (CF_SOLVED.get(target.hostname) || 0) > 600000) {
      try {
        await solveCf(target, sess);
        const r3 = await upFetch(target, { method: req.method, body, redirect: "manual", signal: ac.signal, headers, note: "nach cf_clearance" });
        if (r3.status < 400) { upstream = r3; cfHit = false; storeCookies(sess, target.hostname, getSetCookie(upstream.headers)); }
        else { CF_UA.delete(target.hostname); CF_SOLVED.delete(target.hostname); }
      } catch (e) { log("[CF]", target.hostname, e.message); }
    }

    if (cfHit) throw new Error(`${target.host} blockiert Anfragen von diesem Server (Bot-Schutz, Status ${upstream.status}).`);

    const out = { "content-type": type };
    for (const h of ["content-range", "accept-ranges", "content-disposition", "cache-control", "last-modified", "etag"]) {
      if (upstream.headers.get(h)) out[h] = upstream.headers.get(h);
    }
    // Alle übrigen Antwort-Header (z. B. x-csrf-token) durchreichen, außer den sicherheitsrelevanten
    upstream.headers.forEach((v, k) => {
      if (!(k in out) && !DROP_RES.test(k)) out[k] = v;
    });
    if (upstream.status >= 400) {
      const up = [upstream.headers.get("server"), upstream.headers.get("x-powered-by"), upstream.headers.get("cf-ray") ? "cf-ray" : "", upstream.headers.get("cf-mitigated") ? "cf-mitigated=" + upstream.headers.get("cf-mitigated") : "", upstream.headers.get("via")].filter(Boolean).join(" | ").replace(/[^\x20-\x7e]/g, "").slice(0, 200);
      if (up) out["x-hhh-up"] = up;
    }
    if (NO_JS || cfg.js === false) out["content-security-policy"] = "script-src 'none'; object-src 'none'";

    const isFixJs = !isWorkerJs && upstream.status === 200 && req.method === "GET" && !NO_JS && cfg.js !== false && /javascript|ecmascript/i.test(type) && locFix(target.hostname, cfg);
    // JS-Dateien (Skripte, Module, Importe) werden auf absolute import-Adressen geprüft (siehe rewriteImports); große Dateien laufen wie bisher ungeändert im Stream durch
    const jsLen = parseInt(upstream.headers.get("content-length") || "", 10);
    const isModJs = !isWorkerJs && !isFixJs && upstream.status === 200 && req.method === "GET" && !req.headers.range && !NO_JS && cfg.js !== false && /javascript|ecmascript/i.test(type) && dest !== "empty" && !(jsLen > MOD_JS_MAX);
    if (isHtml || isCss || isWorkerJs || isFixJs || isModJs) {
      const buf = Buffer.from(await timeoutAfter(TEXT_BODY_TIMEOUT_MS, upstream.arrayBuffer()));
      if (buf.length > MAX_TEXT_BYTES && !isModJs) throw new Error("Seite zu groß.");
      let payload;
      if (isHtml) {
        const topLevel = !["iframe", "frame", "embed", "object"].includes(dest);
        const text = decodeBuf(buf, type);
        payload = Buffer.from(rewriteHtml(text, target.href, topLevel, cookieHeader(sess, target, true), { ...cfg, ua: uaFor(target.hostname, req) }));
        out["content-type"] = "text/html; charset=utf-8";
        out["cache-control"] = "no-store";
        delete out.etag;
        delete out["last-modified"];
        if (topLevel && isNav) {
          setCookies.push(cookieStr(req, "hhh_t", encodeURIComponent(target.origin), null));
          if (req.method === "GET" && upstream.status < 400 && cfg.hist !== false) {
            const tm = /<title\b[^>]*>([\s\S]*?)<\/title\s*>/i.exec(text);
            const title = tm ? decodeEntities(tm[1]).replace(/\s+/g, " ").trim() : "";
            const h = new URL(target.href);
            h.hash = "";
            setCookies.push(cookieStr(req, "hhh_h", encodeURIComponent(JSON.stringify(histAdd(histRead(cookies.hhh_h), h.href, title))), 2592000));
          }
        }
      } else if (isCss) {
        payload = Buffer.from(rewriteCss(decodeBuf(buf, type), target.href));
        out["content-type"] = "text/css; charset=utf-8";
      } else {
        if (isModJs && buf.length > MOD_JS_MAX) {
          payload = buf; // unerwartet groß (kein content-length): unverändert weitergeben
        } else {
          let js = rewriteImports(decodeBuf(buf, type), target.href);
          js = isWorkerJs ? workerPrelude(target.href) + js : isFixJs ? fixLoc(js) : js;
          payload = Buffer.from(js);
          out["content-type"] = "application/javascript; charset=utf-8";
        }
        out["cache-control"] = "no-store";
        delete out.etag;
        delete out["last-modified"];
      }
      if (isFixJs || isModJs) { if (upstream.headers.get("cache-control")) out["cache-control"] = upstream.headers.get("cache-control"); else delete out["cache-control"]; }
      return await sendBuf(req, res, upstream.status, withCookies(out), payload);
    }

    // Alles andere (Bilder, Audio, WASM, Spieldaten …) wird gestreamt.
    const gz = upstream.status === 200 && acceptsGzip(req) && compressible(type) && req.method !== "HEAD";
    if (gz) {
      out["content-encoding"] = "gzip";
      out.vary = "Accept-Encoding";
    } else if (!upstream.headers.get("content-encoding") && upstream.headers.get("content-length")) {
      out["content-length"] = upstream.headers.get("content-length");
    }
    res.writeHead(upstream.status, withCookies(out));
    if (!upstream.body || req.method === "HEAD") return res.end();
    const src = Readable.fromWeb(upstream.body);
    src.on("error", () => res.destroy());
    if (gz) {
      const z = zlib.createGzip();
      z.on("error", () => res.destroy());
      src.pipe(z).pipe(res);
    } else {
      src.pipe(res);
    }
  } catch (e) {
    log(`[ERR] ${req.method} ${target ? target.href : req.url} – ${e.message}`);
    if (res.headersSent) return res.destroy();
    const timeout = e.name === "AbortError" || e.name === "TimeoutError" || /timeout/.test(e.message || "");
    const cc = String((e.cause && e.cause.code) || e.code || "");
    const msg0 = String(e.message || "");
    const kind = timeout ? "timeout" : /ENOTFOUND|EAI_AGAIN/.test(cc) ? "dns" : cc === "ECONNREFUSED" ? "refused" : /ECONNRESET|EPIPE|UND_ERR|ECONNABORTED/.test(cc) ? "reset" : /CERT|SSL|TLS|DEPTH_ZERO|UNABLE_TO_VERIFY|HOSTNAME_MISMATCH/.test(cc) ? "tls" : /Bot-Schutz/.test(msg0) ? "bot" : /interne Adressen/.test(msg0) ? "private" : /zu groß/.test(msg0) ? "big" : "generic";
    sendError(res, 502, msg0 === "fetch failed" && cc ? "Verbindung fehlgeschlagen (" + cc + ")." : msg0, kind, target && target.host);
  }
});

// WebSocket-Tunnel: /__ws?url=wss://...
server.on("upgrade", (req, socket, head) => {
  (async () => {
    try {
      if (!authorized(req)) { socket.end("HTTP/1.1 401 Unauthorized\r\n\r\n"); return; }
      const u = new URL(req.url, "http://x");
      if (u.pathname === "/__wsdbg") {
        let said = false;
        const say = (txt) => {
          if (said) return;
          said = true;
          const wk = req.headers["sec-websocket-key"] || "";
          const acc = crypto.createHash("sha1").update(wk + "258EAFA5-E914-47DA-95CA-C5AB0DC85B11").digest("base64");
          const b = Buffer.from(String(txt).slice(0, 30000));
          let hd;
          if (b.length < 126) hd = Buffer.from([0x81, b.length]);
          else { hd = Buffer.alloc(4); hd[0] = 0x81; hd[1] = 126; hd.writeUInt16BE(b.length, 2); }
          socket.write("HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: " + acc + "\r\n\r\n");
          socket.write(Buffer.concat([hd, b]));
          setTimeout(() => socket.end(), 1500);
        };
        try {
          const t2 = new URL(u.searchParams.get("url"));
          await assertPublicHost(t2.hostname);
          const h2 = { ...req.headers, host: t2.host, origin: validOrigin(u.searchParams.get("o") || "") || "https://discord.com" };
          for (const k of Object.keys(h2)) if (!/^(host|origin|upgrade|connection|sec-websocket-(key|version|extensions|protocol)|pragma|cache-control)$/i.test(k)) delete h2[k];
          h2["user-agent"] = uaFor(t2.hostname, req);
          h2["accept-language"] = ACCEPT_LANG;
          const s2 = SESSIONS.get(parseCookies(req.headers.cookie).hhh_sid);
          const ck2 = s2 ? cookieHeader(s2, new URL(t2.href.replace(/^ws/, "http"))) : "";
          if (ck2) h2.cookie = ck2;
          let sent = "GET " + t2.pathname + t2.search + " HTTP/1.1\r\n";
          for (const [k, v] of Object.entries(h2)) sent += k + ": " + v + "\r\n";
          sent += "\r\n";
          const shown = sent.replace(/\r\ncookie: [^\r]*/i, "\r\ncookie: (" + ck2.length + " Zeichen, nicht angezeigt)");
          const up2 = tlsMod.connect({ host: t2.hostname, port: 443, servername: t2.hostname });
          let buf2 = "";
          const tm = setTimeout(() => { up2.destroy(); say("TIMEOUT\n\nGesendet:\n" + shown + "\nAntwort bisher:\n" + buf2); }, 8000);
          up2.on("error", (e) => { clearTimeout(tm); say("FEHLER: " + e.message + "\n\nGesendet:\n" + shown); });
          up2.once("secureConnect", () => up2.write(sent));
          up2.on("data", (d) => {
            buf2 += d.toString("latin1");
            if (buf2.includes("\r\n\r\n")) { clearTimeout(tm); up2.destroy(); say("Gesendet:\n" + shown + "\nAntwort:\n" + buf2.split("\r\n\r\n")[0].replace(/set-cookie:[^\r]*/gi, "set-cookie: (gekürzt)")); }
          });
        } catch (e) { say("FEHLER: " + e.message); }
        return;
      }
      if (u.pathname === "/__wsecho") {
        const wk = req.headers["sec-websocket-key"] || "";
        const acc = crypto.createHash("sha1").update(wk + "258EAFA5-E914-47DA-95CA-C5AB0DC85B11").digest("base64");
        const msg = Buffer.from("Tunnel ok: Browser erreicht den Server per WebSocket");
        socket.write("HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: " + acc + "\r\n\r\n");
        socket.write(Buffer.concat([Buffer.from([0x81, msg.length]), msg]));
        setTimeout(() => socket.end(), 1500);
        return;
      }
      if (u.pathname !== "/__ws") throw new Error("bad path");
      const t = new URL(u.searchParams.get("url"));
      if (!/^(ws|wss|http|https):$/.test(t.protocol)) throw new Error("bad protocol");
      if (isTracker(t.hostname)) throw new Error("blocked");
      const wsSess = SESSIONS.get(parseCookies(req.headers.cookie).hhh_sid);
      const wsCk = wsSess ? cookieHeader(wsSess, new URL(t.href.replace(/^ws/, "http"))) : "";
      await assertPublicHost(t.hostname);
      const secure = /^(wss|https):$/.test(t.protocol);
      const port = Number(t.port) || (secure ? 443 : 80);
      let viaSocks = null;
      if (secure && useEgress(t.hostname)) {
        for (let i = 1; i <= 3 && !viaSocks; i++) {
          try { viaSocks = await socks5Connect(t.hostname, port); }
          catch (e) {
            egressNote(t, { method: "WS", headers: {} }, "socks-fehler" + (i > 1 ? " (Versuch " + i + ")" : ""), 0, e.message);
            if (!(/^socks (Fehler|timeout)/i.test(e.message) && i < 3)) { log("[EGRESS] WS: SOCKS nicht nutzbar, gehe direkt:", e.message); break; }
            await new Promise((r) => setTimeout(r, 250 * i));
          }
        }
      }
      const up = viaSocks
        ? tlsMod.connect({ socket: viaSocks, servername: t.hostname, ALPNProtocols: ["http/1.1"] })
        : secure
          ? tlsMod.connect({ host: t.hostname, port, servername: t.hostname, ALPNProtocols: ["http/1.1"] })
          : net.connect(port, t.hostname);
      up.on("error", (e) => { log("[WS-ERR]", t.host, e.message); socket.destroy(); });
      socket.setNoDelay(true);
      socket.setKeepAlive(true, 30000);
      socket.on("error", () => up.destroy());
      up.once(secure ? "secureConnect" : "connect", () => {
        const po = validOrigin(u.searchParams.get("o") || "") || t.origin.replace(/^ws/, "http");
        const h = { ...req.headers, host: t.host, origin: po };
        for (const k of ["authorization", "cookie", "x-forwarded-for", "x-forwarded-proto", "x-forwarded-host", "x-real-ip", "forwarded", "via", "referer", "user-agent", "accept-language"]) delete h[k];
        for (const k of Object.keys(h)) if (!/^(host|origin|upgrade|connection|sec-websocket-(key|version|extensions|protocol)|pragma|cache-control)$/i.test(k)) delete h[k];
        h["user-agent"] = uaFor(t.hostname, req);
        if (wsCk) h.cookie = wsCk;
        h.connection = "Upgrade";
        h.upgrade = "websocket";
        let raw = `GET ${t.pathname}${t.search} HTTP/1.1\r\n`;
        const WSN = { host: "Host", origin: "Origin", "user-agent": "User-Agent", connection: "Connection", upgrade: "Upgrade", "sec-websocket-version": "Sec-WebSocket-Version", "sec-websocket-key": "Sec-WebSocket-Key", "sec-websocket-protocol": "Sec-WebSocket-Protocol", cookie: "Cookie" };
        for (const k of Object.keys(WSN)) if (h[k]) raw += `${WSN[k]}: ${h[k]}\r\n`;
        up.write(raw + "\r\n");
        if (head && head.length) up.write(head);
        if (LOG) up.once("data", (d) => log("[WS]", t.href, String(d).split("\r\n")[0]));
        if (viaSocks) up.once("data", (d) => egressNote(t, { method: "WS", headers: { origin: po } }, "socks-ws", String(d).split("\r\n")[0].slice(0, 60), ""));
        up.pipe(socket);
        socket.pipe(up);
      });
    } catch (e) {
      socket.destroy();
    }
  })();
});

server.keepAliveTimeout = 65000; // länger als typische Hosting-Proxys, vermeidet 502-Fehler
server.headersTimeout = 70000;
process.on("uncaughtException", (e) => log("[uncaught]", e.message));
process.on("unhandledRejection", (e) => log("[unhandled]", e && e.message));

server.listen(PORT, () =>
  console.log(`${NAME} läuft auf http://localhost:${PORT}${PASSWORD ? " · Passwortschutz an" : ""}${NO_JS ? " · ohne JS" : ""}${LOG ? " · Logging an" : " · keine Protokolle"}`)
);

module.exports = { histHtml };
