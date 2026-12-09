const http = require('node:http');

const PORT = 3000;

http.createServer((req, res) => {
  const host = req.headers.host || '';
  res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
  res.end(`<!doctype html><meta charset="utf-8">
<title>bubbletea.fans</title>
<body style="font-family:sans-serif;text-align:center;padding:4rem">
<h1>🧋 bubbletea.fans läuft</h1>
<p>Host: ${host.replace(/[<>&]/g, '')}</p>
<p>Node ${process.version}</p>`);
}).listen(PORT, '127.0.0.1', () => console.log('läuft auf 127.0.0.1:' + PORT));
