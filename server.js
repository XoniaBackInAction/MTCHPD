// Kleine webserver zonder extra pakketten: geeft de gebouwde site uit dist/ door (npm run build).
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const SITE = path.join(__dirname, 'dist');

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.txt': 'text/plain; charset=utf-8',
  '.woff2': 'font/woff2',
};

function sendText(res, status, text) {
  res.writeHead(status, { 'Content-Type': 'text/plain; charset=utf-8' });
  res.end(text);
}

const server = http.createServer((req, res) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');

  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.setHeader('Allow', 'GET, HEAD');
    return sendText(res, 405, 'Niet toegestaan');
  }

  let pathname;
  try {
    pathname = decodeURIComponent(req.url.split('?')[0]);
  } catch {
    return sendText(res, 400, 'Ongeldig adres');
  }

  // Controleadres voor Azure (App Service > Health check).
  if (pathname === '/healthz') return sendText(res, 200, 'ok');

  // Het adres zonder www doorsturen naar www, het hoofdadres. PRIMARY_HOST is het domein zonder www.
  // no-cache: anders onthouden browsers dit, ook als het hoofdadres later verandert.
  const domain = process.env.PRIMARY_HOST;
  const host = (req.headers.host || '').split(':')[0].toLowerCase();
  if (domain && host === domain) {
    const target = req.url.startsWith('/') ? req.url : '/';
    res.writeHead(301, { Location: `https://www.${domain}${target}`, 'Cache-Control': 'no-cache' });
    return res.end();
  }

  // Alleen bekende bestandstypen binnen dist/ worden doorgegeven.
  const file = path.join(SITE, pathname === '/' ? 'index.html' : pathname);
  const type = TYPES[path.extname(file)];
  if (!type || !file.startsWith(SITE + path.sep) || file.includes('\0')) {
    return sendText(res, 404, 'Pagina niet gevonden');
  }

  fs.readFile(file, (err, data) => {
    if (err) return sendText(res, 404, 'Pagina niet gevonden');
    res.writeHead(200, {
      'Content-Type': type,
      'Content-Length': data.length,
      'Cache-Control': 'no-cache',
    });
    res.end(data);
  });
});

if (require.main === module) {
  const port = process.env.PORT || 3000;
  server.listen(port, () => console.log(`HaakProject draait op http://localhost:${port}`));
}

module.exports = server;
