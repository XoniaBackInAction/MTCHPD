import { test, expect, beforeAll, afterAll, onTestFinished } from 'vitest';
import http from 'node:http';
import server from '../server.js';

let port;

beforeAll(async () => {
  await new Promise((resolve) => server.listen(0, resolve));
  port = server.address().port;
});

afterAll(() => new Promise((resolve) => server.close(resolve)));

// http.request in plaats van fetch: fetch ruimt "../" in een adres zelf al op.
function request(path, method = 'GET', headers = {}) {
  return new Promise((resolve, reject) => {
    const req = http.request({ port, path, method, headers }, (res) => {
      let body = '';
      res.on('data', (chunk) => (body += chunk));
      res.on('end', () => resolve({ status: res.statusCode, type: res.headers['content-type'], location: res.headers.location, body }));
    });
    req.on('error', reject);
    req.end();
  });
}

test('de homepage opent en laadt de React-app', async () => {
  const res = await request('/');
  expect(res.status).toBe(200);
  expect(res.type).toMatch(/text\/html/);
  expect(res.body).toMatch(/van eigen ontwerp naar eerste steek/i);
  expect(res.body).toContain('<div id="root">');
});

test('elk bestand waar de homepage en de CSS naar verwijzen bestaat, met het juiste type', async () => {
  const html = (await request('/')).body;
  const htmlFiles = [...html.matchAll(/(?:href|src)="([^":#]+)"/g)].map((m) => m[1]);
  const cssFiles = htmlFiles.filter((f) => f.endsWith('.css'));
  expect(cssFiles.length).toBe(1);
  const css = (await request(cssFiles[0])).body;
  const files = [...htmlFiles, ...[...css.matchAll(/url\("?([^")]+)"?\)/g)].map((m) => m[1]).filter((f) => !f.startsWith('data:'))];
  expect(files.some((f) => f.endsWith('.js'))).toBe(true);
  expect(files.length).toBeGreaterThanOrEqual(5);
  const types = { '.js': /javascript/, '.css': /text\/css/, '.svg': /image\/svg\+xml/, '.woff2': /font\/woff2/ };
  for (const file of files) {
    const res = await request(file.startsWith('/') ? file : `/${file}`);
    expect(res.status, file).toBe(200);
    const ext = file.slice(file.lastIndexOf('.'));
    expect(res.type, file).toMatch(types[ext]);
  }
});

test('het controleadres antwoordt', async () => {
  expect((await request('/healthz')).status).toBe(200);
});

test('een onbekende pagina geeft 404', async () => {
  expect((await request('/bestaat-niet')).status).toBe(404);
  expect((await request('/bestaat-niet.html')).status).toBe(404);
});

test('bestanden buiten de gebouwde site zijn niet te openen', async () => {
  for (const path of ['/../README.md', '/../package.json', '/%2e%2e/test/x.txt', '/..%2fserver.js', '/../src/App.tsx', '/../public/index.html']) {
    expect((await request(path)).status, path).toBe(404);
  }
});

test('een kapot adres geeft 400 en andere methoden 405', async () => {
  expect((await request('/%E0%A4%A')).status).toBe(400);
  expect((await request('/', 'POST')).status).toBe(405);
});

test('het adres zonder www stuurt door naar www, andere adressen niet', async () => {
  process.env.PRIMARY_HOST = 'haakproject.nl';
  onTestFinished(() => delete process.env.PRIMARY_HOST);

  const bare = await request('/style.css?v=1', 'GET', { Host: 'haakproject.nl' });
  expect(bare.status).toBe(301);
  expect(bare.location).toBe('https://www.haakproject.nl/style.css?v=1');

  expect((await request('/', 'GET', { Host: 'www.haakproject.nl' })).status).toBe(200);
  expect((await request('/', 'GET', { Host: 'haakproject.azurewebsites.net' })).status).toBe(200);
  expect((await request('/healthz', 'GET', { Host: 'haakproject.nl' })).status).toBe(200);
});

test('zonder ingesteld domein wordt er niet doorgestuurd', async () => {
  expect((await request('/', 'GET', { Host: 'haakproject.nl' })).status).toBe(200);
});
