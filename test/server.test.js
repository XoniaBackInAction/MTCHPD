const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const server = require('../server.js');

let port;

before(async () => {
  await new Promise((resolve) => server.listen(0, resolve));
  port = server.address().port;
});

after(() => server.close());

// http.request in plaats van fetch: fetch ruimt "../" in een adres zelf al op.
function request(path, method = 'GET') {
  return new Promise((resolve, reject) => {
    const req = http.request({ port, path, method }, (res) => {
      let body = '';
      res.on('data', (chunk) => (body += chunk));
      res.on('end', () => resolve({ status: res.statusCode, type: res.headers['content-type'], body }));
    });
    req.on('error', reject);
    req.end();
  });
}

test('de homepage opent', async () => {
  const res = await request('/');
  assert.equal(res.status, 200);
  assert.match(res.type, /text\/html/);
  assert.match(res.body, /Van eigen ontwerp naar eerste steek/);
});

test('elk bestand waar de homepage en de CSS naar verwijzen bestaat', async () => {
  const html = (await request('/')).body;
  const css = (await request('/style.css')).body;
  const files = [
    ...[...html.matchAll(/(?:href|src)="([^":#]+)"/g)].map((m) => m[1]),
    ...[...css.matchAll(/url\("([^"]+)"\)/g)].map((m) => m[1]),
  ];
  assert.ok(files.length >= 4);
  for (const file of files) {
    assert.equal((await request(`/${file}`)).status, 200, file);
  }
});

test('het controleadres antwoordt', async () => {
  assert.equal((await request('/healthz')).status, 200);
});

test('een onbekende pagina geeft 404', async () => {
  assert.equal((await request('/bestaat-niet')).status, 404);
  assert.equal((await request('/bestaat-niet.html')).status, 404);
});

test('bestanden buiten public zijn niet te openen', async () => {
  for (const path of ['/../README.md', '/../package.json', '/%2e%2e/test/x.txt', '/..%2fserver.js']) {
    assert.equal((await request(path)).status, 404, path);
  }
});

test('een kapot adres geeft 400 en andere methoden 405', async () => {
  assert.equal((await request('/%E0%A4%A')).status, 400);
  assert.equal((await request('/', 'POST')).status, 405);
});
