import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { performance } from 'node:perf_hooks';

const __dirname = dirname(fileURLToPath(import.meta.url));
const rootDir = join(__dirname, '..');

console.log('⚡ Benchmark AriAdBlock - Performance Tests\n');

const results = [];

// Helper pour mesurer le temps
function measure(name, fn, iterations = 1) {
  const start = performance.now();
  for (let i = 0; i < iterations; i++) {
    fn();
  }
  const end = performance.now();
  const duration = end - start;
  const avg = duration / iterations;
  results.push({ Test: name, 'Durée totale (ms)': duration.toFixed(3), 'Moyenne (ms)': avg.toFixed(4), Itérations: iterations });
  return { duration, avg };
}

// Génération de données de test
function generateMockRules(count) {
  const rules = [];
  const domains = ['ads', 'tracker', 'analytics', 'pixel', 'banner', 'pop', 'click', 'redirect'];
  const tlds = ['com', 'net', 'io', 'xyz', 'top'];
  for (let i = 0; i < count; i++) {
    const domain = domains[i % domains.length] + i + '.' + tlds[i % tlds.length];
    rules.push({
      id: i + 1,
      priority: 1,
      action: { type: 'block' },
      condition: {
        urlFilter: `*://*.${domain}/*`,
        resourceTypes: ['script', 'image', 'xmlhttprequest']
      }
    });
  }
  return rules;
}

function generateMockUrls(count) {
  const urls = [];
  const paths = ['/banner.js', '/tracker.gif', '/pixel.png', '/api/collect', '/ad.js', '/page.html', '/style.css'];
  for (let i = 0; i < count; i++) {
    urls.push(`https://site${i % 100}.example.com${paths[i % paths.length]}?id=${i}`);
  }
  return urls;
}

// Benchmark 1: Parsing JSON messages.json
console.log('📖 Benchmark 1: Parsing i18n messages.json...');
const messagesPath = join(rootDir, '_locales', 'fr', 'messages.json');
if (existsSync(messagesPath)) {
  measure('Parse messages.json (100x)', () => {
    JSON.parse(readFileSync(messagesPath, 'utf-8'));
  }, 100);
} else {
  console.log('   ⚠️  messages.json non trouvé, test ignoré');
}

// Benchmark 2: Génération et sérialisation de règles DNR
console.log('📋 Benchmark 2: Génération de 10 000 règles DNR...');
const rules10k = generateMockRules(10000);
measure('Génération 10k règles', () => {
  generateMockRules(10000);
}, 10);

measure('Sérialisation JSON 10k règles', () => {
  JSON.stringify(rules10k);
}, 50);

// Benchmark 3: Parsing de règles DNR
console.log('🔍 Benchmark 3: Parsing de règles DNR...');
const rulesJson = JSON.stringify(rules10k);
measure('Parse JSON 10k règles', () => {
  JSON.parse(rulesJson);
}, 100);

// Benchmark 4: Matching d'URLs contre des patterns
console.log('🎯 Benchmark 4: Matching URL vs patterns...');
const urls = generateMockUrls(10000);
const patterns = rules10k.slice(0, 1000).map(r => r.condition.urlFilter);

function matchUrlAgainstPatterns(url, patterns) {
  for (const pattern of patterns) {
    const regex = new RegExp('^' + pattern.replace(/\*/g, '.*').replace(/\?/g, '.') + '$');
    if (regex.test(url)) return true;
  }
  return false;
}

measure('Match 10k URLs vs 1k patterns', () => {
  for (const url of urls) {
    matchUrlAgainstPatterns(url, patterns);
  }
}, 5);

// Benchmark 5: Filtrage de domaine (whitelist)
console.log('✅ Benchmark 5: Vérification whitelist...');
const whitelist = ['example.com', 'test.fr', 'allowed.org', 'safe.net'];
const hostnames = urls.map(u => new URL(u).hostname);

function checkWhitelist(hostname, list) {
  return list.some(d => hostname === d || hostname.endsWith('.' + d));
}

measure('Check whitelist 10k hostnames', () => {
  for (const h of hostnames) {
    checkWhitelist(h, whitelist);
  }
}, 100);

// Benchmark 6: Compteur de stats haute fréquence
console.log('📊 Benchmark 6: Incrémentation compteurs...');
let counter = { ads: 0, trackers: 0, total: 0 };
measure('Increment 100k stats', () => {
  for (let i = 0; i < 100000; i++) {
    counter.ads++;
    counter.total++;
  }
}, 10);

// Benchmark 7: Mémoire - Création d'objets
console.log('💾 Benchmark 7: Allocation mémoire...');
measure('Création 50k objets filtres', () => {
  const arr = [];
  for (let i = 0; i < 50000; i++) {
    arr.push({ id: i, url: `https://test${i}.com`, type: 'block' });
  }
  return arr.length;
}, 20);

// Benchmark 8: Regex compilation et matching
console.log('🔧 Benchmark 8: Compilation regex...');
const testUrl = 'https://ads.example.com/tracker.js?user=123';
measure('Compile 1k regex et match', () => {
  for (let i = 0; i < 1000; i++) {
    const re = new RegExp(`*://*.example${i}.com/*`.replace(/\*/g, '.*'));
    re.test(testUrl);
  }
}, 50);

// Affichage des résultats
console.log('\n📈 Résultats du benchmark:\n');
console.table(results);

// Calculs statistiques
const totalTime = results.reduce((sum, r) => sum + parseFloat(r['Durée totale (ms)']), 0);
console.log(`\n⏱️  Temps total d'exécution: ${totalTime.toFixed(2)} ms`);
console.log(`📦 Nombre total de tests: ${results.length}`);
console.log(`🚀 Performance moyenne par opération: ${(totalTime / results.reduce((s, r) => s + r.Itérations, 0) * 1000).toFixed(2)} µs/op`);

// Test de charge: simulation de 1M de requêtes
console.log('\n🔥 Test de charge: Simulation 1M de vérifications...');
const startLoad = performance.now();
let blocked = 0;
const bigWhitelist = Array.from({ length: 100 }, (_, i) => `site${i}.com`);
for (let i = 0; i < 1000000; i++) {
  const host = `site${i % 200}.com`;
  if (!checkWhitelist(host, bigWhitelist)) {
    blocked++;
  }
}
const endLoad = performance.now();
console.log(`   ✅ ${blocked.toLocaleString()} requêtes bloquées sur 1M en ${(endLoad - startLoad).toFixed(2)} ms`);
console.log(`   📊 Débit: ${Math.round(1000000 / (endLoad - startLoad) * 1000).toLocaleString()} req/s`);

console.log('\n✨ Benchmark terminé avec succès !');
