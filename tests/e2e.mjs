// Test e2e : lance Chrome for Testing en headless avec l'extension chargée,
// ouvre une fixture HTTP (simulation YouTube) et vérifie le DOM résultant.
// Exit 0 = OK, 1 = échec (bloque le push).
// Usage: node tests/e2e.mjs [chemin-extension]
import { spawn } from 'child_process';
import { fileURLToPath } from 'url';
import path from 'path';
import fs from 'fs';
import http from 'http';
import os from 'os';

const EXT_DIR = path.resolve(process.argv[2] || path.join(path.dirname(fileURLToPath(import.meta.url)), '..'));
const FIXTURE = path.join(path.dirname(fileURLToPath(import.meta.url)), 'fixtures', 'youtube-like.html');

// trouver un chrome capable de charger des extensions (Chrome for Testing / Chromium / Edge)
const candidates = [
  process.env.CHROME_FOR_TESTING,
  process.env.CHROME_PATH,
  path.resolve(EXT_DIR, '../cft/chrome-win64/chrome.exe'),
  path.resolve(EXT_DIR, '../../cft/chrome-win64/chrome.exe'),
  path.join(os.homedir(), '.cache/puppeteer/chrome-for-testing'),
];
let exe = null;
for (const c of candidates) {
  if (!c) continue;
  if (c.endsWith('.exe') && fs.existsSync(c)) { exe = c; break; }
  if (fs.existsSync(c) && fs.statSync(c).isDirectory()) {
    const found = path.join(c, 'chrome-win64', 'chrome.exe');
    if (fs.existsSync(found)) { exe = found; break; }
  }
}

const results = [];
const check = (name, ok, detail = '') => {
  results.push(ok);
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ' — ' + detail : ''}`);
};

// serveur HTTP pour la fixture (les content scripts ne tournent pas sur file://)
const server = http.createServer((req, res) => {
  if (req.url === '/fixture') {
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.end(fs.readFileSync(FIXTURE));
  } else { res.statusCode = 404; res.end(); }
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const PORT = server.address().port;

try {
  if (!exe) throw new Error('Chrome for Testing introuvable (CHROME_FOR_TESTING ou ../cft/chrome-win64/chrome.exe)');
  check('navigateur de test trouvé', true, exe);

  const manifest = JSON.parse(fs.readFileSync(path.join(EXT_DIR, 'manifest.json'), 'utf8'));
  check('default_popup existe', fs.existsSync(path.join(EXT_DIR, manifest.action.default_popup)), manifest.action.default_popup);
  check('default_locale déclaré', !!manifest.default_locale, manifest.default_locale || 'absent');
  for (const rr of manifest.declarative_net_request?.rule_resources || []) {
    const data = JSON.parse(fs.readFileSync(path.join(EXT_DIR, rr.path), 'utf8'));
    check(`ruleset ${rr.id} est une liste`, Array.isArray(data), rr.path);
  }

  // lancer Chrome headless avec l'extension, dump le DOM de la fixture
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'cft-e2e-'));
  const dom = await new Promise((resolve, reject) => {
    const p = spawn(exe, [
      '--headless=new', '--no-sandbox', '--disable-gpu',
      `--user-data-dir=${profile}`,
      `--load-extension=${EXT_DIR}`,
      '--virtual-time-budget=8000',
      '--dump-dom', `http://127.0.0.1:${PORT}/fixture`,
    ], { stdio: ['ignore', 'pipe', 'pipe'] });
    let out = '';
    p.stdout.on('data', d => { out += d; });
    p.stderr.on('data', () => {});
    const killer = setTimeout(() => { p.kill('SIGKILL'); resolve(out); }, 45000);
    p.on('close', () => { clearTimeout(killer); resolve(out); });
    p.on('error', reject);
  });

  console.log('DOM size:', dom.length);
  // 1. le content script a injecté son style (ads masquées)
  check('content script actif (style injecté)', dom.includes('display: none'), `${(dom.match(/display: none/g) || []).length} règles CSS`);
  // 2. la vidéo n'est pas masquée (pas de faux positif)
  const videoOk = /<ytd-player[^>]*>/.test(dom) && !/ytd-player[^>]*style="[^"]*display:\s*none/.test(dom);
  check('vidéo non masquée (pas de faux positif)', videoOk);
  // 3. conteneur ad masqué
  check('conteneur pub masqué', /ytd-ad-container[\s\S]{0,200}?display:\s*none|ytd-ad-container[^>]*style="[^"]*display:\s*none/.test(dom) || dom.includes('.ytd-ad-container') && dom.includes('display: none'));
} catch (e) {
  check('exécution navigateur', false, String(e.message).slice(0, 150));
} finally {
  server.close();
}

const failed = results.filter(r => !r).length;
console.log(`\n${results.length - failed}/${results.length} tests OK`);
process.exit(failed ? 1 : 0);
