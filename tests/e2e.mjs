// Test e2e : lance Chrome for Testing en headless avec l'extension chargée,
// ouvre des fixtures HTTP (simulations YouTube / consentement) et vérifie
// le comportement RÉEL du content script via des résultats auto-reportés dans le DOM.
// Exit 0 = OK, 1 = échec (bloque le push).
// Usage: node tests/e2e.mjs [chemin-extension]
import { spawn } from 'child_process';
import { fileURLToPath } from 'url';
import path from 'path';
import fs from 'fs';
import http from 'http';
import os from 'os';

const EXT_DIR = path.resolve(process.argv[2] || path.join(path.dirname(fileURLToPath(import.meta.url)), '..'));
const FIXDIR = path.join(path.dirname(fileURLToPath(import.meta.url)), 'fixtures');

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

const server = http.createServer((req, res) => {
  const name = decodeURIComponent((req.url || '/').split('?')[0].replace(/^\//, '')) || 'yt-noad.html';
  const file = path.join(FIXDIR, name);
  if (fs.existsSync(file)) {
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.end(fs.readFileSync(file));
  } else { res.statusCode = 404; res.end('nf'); }
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const PORT = server.address().port;

async function dumpDom(urlPath) {
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'cft-e2e-'));
  return new Promise((resolve, reject) => {
    const p = spawn(exe, [
      '--headless=new', '--no-sandbox', '--disable-gpu',
      `--user-data-dir=${profile}`,
      `--load-extension=${EXT_DIR}`,
      '--virtual-time-budget=9000',
      '--dump-dom', `http://127.0.0.1:${PORT}${urlPath}`,
    ], { stdio: ['ignore', 'pipe', 'pipe'] });
    let out = '';
    p.stdout.on('data', d => { out += d; });
    p.stderr.on('data', () => {});
    const killer = setTimeout(() => { p.kill('SIGKILL'); resolve(out); }, 60000);
    p.on('close', () => { clearTimeout(killer); resolve(out); });
    p.on('error', reject);
  });
}

function extractResults(dom) {
  const m = dom.match(/<pre id="results">([^<]*)<\/pre>/);
  if (!m || m[1] === 'PENDING') return null;
  try { return JSON.parse(m[1]); } catch { return null; }
}

try {
  if (!exe) throw new Error('Chrome for Testing introuvable (CHROME_FOR_TESTING ou ../cft/chrome-win64/chrome.exe)');
  check('navigateur de test trouvé', true, exe);

  const manifest = JSON.parse(fs.readFileSync(path.join(EXT_DIR, 'manifest.json'), 'utf8'));
  check('default_popup existe', !!manifest.action?.default_popup && fs.existsSync(path.join(EXT_DIR, manifest.action.default_popup)), manifest.action?.default_popup);
  check('default_locale déclaré', !!manifest.default_locale, manifest.default_locale || 'absent');
  check('permission cookies présente', (manifest.permissions || []).includes('cookies'));
  const VALID_RT = new Set(['main_frame','sub_frame','stylesheet','script','image','font','object','xmlhttprequest','ping','csp_report','media','websocket','webtransport','other']);
  for (const rr of manifest.declarative_net_request?.rule_resources || []) {
    const data = JSON.parse(fs.readFileSync(path.join(EXT_DIR, rr.path), 'utf8'));
    check(`ruleset ${rr.id} est une liste non vide`, Array.isArray(data) && data.length > 0, `${rr.path} (${data.length} règles)`);
    // RÉGRESSION : un resourceType invalide fait rejeter TOUT le ruleset par Chrome
    const badRt = [];
    const ids = new Set();
    let dupId = false;
    for (const rule of data) {
      for (const t of rule.condition?.resourceTypes || []) if (!VALID_RT.has(t)) badRt.push(`${rule.id}:${t}`);
      if (ids.has(rule.id)) dupId = true; else ids.add(rule.id);
    }
    check(`ruleset ${rr.id} : resourceTypes valides`, badRt.length === 0, badRt.join(',') || 'ok');
    check(`ruleset ${rr.id} : ids uniques`, !dupId);
  }
  check('options_ui déclaré (bouton Options fonctionnel)', !!manifest.options_ui?.page && fs.existsSync(path.join(EXT_DIR, manifest.options_ui.page)), manifest.options_ui?.page || 'absent');
  const popupJs = fs.readFileSync(path.join(EXT_DIR, 'popup/popup.js'), 'utf8');
  check('lien "Signaler un problème" vers le bon repo', popupJs.includes('github.com/Arian041/AriAdblock-V2/issues'), 'Arian041/AriAdblock-V2');
  const bgJs = fs.readFileSync(path.join(EXT_DIR, 'background.js'), 'utf8');
  check('handler SponsorBlock dans le background', bgJs.includes('GET_SPONSOR_SEGMENTS') && bgJs.includes('sponsor.ajay.app'));
  check('handler cookies dans le background', bgJs.includes('CLEAN_TRACKING_COOKIES'));

  // ── Scénario 1 : YouTube SANS pub → la vidéo ne doit PAS boucler ──
  const domNoAd = await dumpDom('/yt-noad.html?yt-test=1');
  const r1 = extractResults(domNoAd);
  check('content script actif (style injecté)', domNoAd.includes('display: none'), `${(domNoAd.match(/display: none/g) || []).length} règles CSS`);
  check('résultats fixture no-ad lus', !!r1, r1 ? JSON.stringify(r1) : 'PENDING/absent');
  if (r1) {
    check('RÉGRESSION: vidéo normale NON skippée (pas de boucle)', r1.currentTime === 5, `currentTime=${r1.currentTime} (attendu 5)`);
    check('son non coupé hors pub', r1.muted === false, `muted=${r1.muted}`);
    check('conteneur pub masqué', r1.adHidden === true);
    check('module pub (.ytp-ad-module) masqué', r1.adModuleHidden === true);
  }

  // ── Scénario 2 : YouTube AVEC pub → la pub doit être skippée ──
  const domAd = await dumpDom('/yt-ad.html?yt-test=1');
  const r2 = extractResults(domAd);
  check('résultats fixture ad lus', !!r2, r2 ? JSON.stringify(r2) : 'PENDING/absent');
  if (r2) {
    check('pub vidéo skippée (marqueur posé)', r2.skipped === true, JSON.stringify(r2));
    check('son coupé pendant la pub', r2.muted === true, `muted=${r2.muted}`);
  }

  // ── Scénario 3 : consentement cookies + garde anti-redirect ──
  const domC = await dumpDom('/consent.html');
  const r3 = extractResults(domC);
  check('résultats fixture consent lus', !!r3, r3 ? JSON.stringify(r3) : 'PENDING/absent');
  if (r3) {
    check('bannière cookies masquée', r3.bannerHidden === true);
    check('bannière GDPR masquée', r3.gdprHidden === true);
    check('bouton "Tout accepter" cliqué automatiquement', r3.acceptClicked === true);
    check('garde anti-redirect (window.open) active', r3.openBlocked === 'BLOCKED', r3.openBlocked);
  }
} catch (e) {
  check('exécution navigateur', false, String(e.message).slice(0, 150));
} finally {
  server.close();
}

const failed = results.filter(r => !r).length;
console.log(`\n${results.length - failed}/${results.length} tests OK`);
process.exit(failed ? 1 : 0);
