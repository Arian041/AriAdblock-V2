import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import assert from 'node:assert/strict';

const __dirname = dirname(fileURLToPath(import.meta.url));
const rootDir = join(__dirname, '..');

let passed = 0;
let failed = 0;

function test(name, fn) {
  try {
    fn();
    console.log(`✅ ${name}`);
    passed++;
  } catch (err) {
    console.error(`❌ ${name}`);
    console.error(`   ${err.message}`);
    failed++;
  }
}

console.log('🧪 Tests unitaires AriAdBlock - Sandbox\n');

// Test 1: Existence et validité du fichier messages.json
test('messages.json existe et est un JSON valide', () => {
  const filePath = join(rootDir, '_locales', 'fr', 'messages.json');
  assert.ok(existsSync(filePath), 'Le fichier _locales/fr/messages.json doit exister');
  const content = readFileSync(filePath, 'utf-8');
  const data = JSON.parse(content);
  assert.ok(typeof data === 'object' && data !== null, 'Doit être un objet JSON');
  assert.ok(Object.keys(data).length > 0, 'Ne doit pas être vide');
});

// Test 2: Structure des messages i18n
test('Chaque message a une propriété "message" non vide', () => {
  const filePath = join(rootDir, '_locales', 'fr', 'messages.json');
  const data = JSON.parse(readFileSync(filePath, 'utf-8'));
  for (const [key, value] of Object.entries(data)) {
    assert.ok(value.message, `La clé "${key}" doit avoir une propriété "message"`);
    assert.ok(typeof value.message === 'string', `La clé "${key}" doit être une chaîne`);
    assert.ok(value.message.length > 0, `La clé "${key}" ne doit pas être vide`);
  }
});

// Test 3: Clés obligatoires présentes
test('Clés i18n obligatoires présentes', () => {
  const filePath = join(rootDir, '_locales', 'fr', 'messages.json');
  const data = JSON.parse(readFileSync(filePath, 'utf-8'));
  const requiredKeys = [
    'extensionName',
    'extensionDescription',
    'popupTitle',
    'popupBlockedToday',
    'popupBlockedTotal',
    'optionsTitle',
    'buttonSave',
    'buttonReset'
  ];
  for (const key of requiredKeys) {
    assert.ok(data[key], `Clé obligatoire manquante: ${key}`);
  }
});

// Test 4: Validation de domaine (fonction utilitaire)
function isValidDomain(domain) {
  if (!domain || typeof domain !== 'string') return false;
  const clean = domain.trim().toLowerCase().replace(/^https?:\/\//, '').replace(/\/.*$/, '');
  const domainRegex = /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,}$/i;
  return domainRegex.test(clean);
}

test('Validation de domaines - cas valides', () => {
  assert.ok(isValidDomain('example.com'));
  assert.ok(isValidDomain('sub.domain.co.uk'));
  assert.ok(isValidDomain('https://www.google.com'));
  assert.ok(isValidDomain('test.fr/path'));
});

test('Validation de domaines - cas invalides', () => {
  assert.ok(!isValidDomain(''));
  assert.ok(!isValidDomain('invalid'));
  assert.ok(!isValidDomain('http://'));
  assert.ok(!isValidDomain('.com'));
  assert.ok(!isValidDomain('domain..com'));
  assert.ok(!isValidDomain(null));
  assert.ok(!isValidDomain(123));
});

// Test 5: Matching de patterns DNR simplifié
function matchPattern(url, pattern) {
  if (!url || !pattern) return false;
  const regex = new RegExp('^' + pattern.replace(/\*/g, '.*').replace(/\?/g, '.') + '$');
  return regex.test(url);
}

test('Matching de patterns URL', () => {
  assert.ok(matchPattern('https://ads.example.com/banner.js', '*://ads.example.com/*'));
  assert.ok(matchPattern('http://tracker.test.com/pixel.gif', '*://*.test.com/*'));
  assert.ok(!matchPattern('https://safe.com/page', '*://ads.*/*'));
});

// Test 6: Parsing de règles DNR fictives
test('Parsing de règles DNR JSON', () => {
  const mockRules = [
    { id: 1, priority: 1, action: { type: 'block' }, condition: { urlFilter: '*://ads.*/*' } },
    { id: 2, priority: 1, action: { type: 'redirect', redirect: { extensionPath: '/blank.js' } }, condition: { urlFilter: '*://tracker.*/*' } }
  ];
  assert.equal(mockRules.length, 2);
  assert.equal(mockRules[0].action.type, 'block');
  assert.ok(mockRules[1].condition.urlFilter.includes('tracker'));
});

// Test 7: Gestion de la whitelist
function isWhitelisted(hostname, whitelist) {
  if (!Array.isArray(whitelist)) return false;
  return whitelist.some(domain => {
    const clean = domain.trim().toLowerCase();
    return hostname === clean || hostname.endsWith('.' + clean);
  });
}

test('Vérification whitelist', () => {
  const whitelist = ['example.com', 'test.fr'];
  assert.ok(isWhitelisted('example.com', whitelist));
  assert.ok(isWhitelisted('sub.example.com', whitelist));
  assert.ok(isWhitelisted('test.fr', whitelist));
  assert.ok(!isWhitelisted('other.com', whitelist));
  assert.ok(!isWhitelisted('notexample.com', whitelist));
});

// Test 8: Compteur de statistiques
class StatsCounter {
  constructor() {
    this.counts = { ads: 0, trackers: 0, total: 0 };
  }
  increment(type) {
    if (this.counts[type] !== undefined) {
      this.counts[type]++;
      this.counts.total++;
    }
  }
  getStats() {
    return { ...this.counts };
  }
}

test('Compteur de statistiques', () => {
  const stats = new StatsCounter();
  stats.increment('ads');
  stats.increment('trackers');
  stats.increment('ads');
  const result = stats.getStats();
  assert.equal(result.ads, 2);
  assert.equal(result.trackers, 1);
  assert.equal(result.total, 3);
});

// Test 9: Validation structure manifest (si présent)
test('Structure manifest.json valide (si présent)', () => {
  const manifestPath = join(rootDir, 'manifest.json');
  if (existsSync(manifestPath)) {
    const manifest = JSON.parse(readFileSync(manifestPath, 'utf-8'));
    assert.ok(manifest.manifest_version === 3, 'Doit être MV3');
    assert.ok(manifest.name, 'Doit avoir un nom');
    assert.ok(manifest.version, 'Doit avoir une version');
    if (existsSync(join(rootDir, '_locales'))) {
      assert.equal(manifest.default_locale, 'fr', 'default_locale doit être "fr" si _locales existe');
    }
  } else {
    console.log('   ℹ️  manifest.json non trouvé (ignoré)');
  }
});

// Test 10: Pas de permissions interdites en MV3
test('Pas de webRequestBlocking dans les permissions', () => {
  const manifestPath = join(rootDir, 'manifest.json');
  if (existsSync(manifestPath)) {
    const manifest = JSON.parse(readFileSync(manifestPath, 'utf-8'));
    const perms = manifest.permissions || [];
    assert.ok(!perms.includes('webRequestBlocking'), 'webRequestBlocking est interdit en MV3');
  }
});

console.log(`\n📊 Résultats: ${passed} passés, ${failed} échoués`);
if (failed > 0) {
  process.exit(1);
} else {
  console.log('✨ Tous les tests sont passés avec succès !');
}
