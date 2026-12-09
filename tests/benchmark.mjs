import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert';

const __dirname = fileURLToPath(new URL('.', import.meta.url));
const messagesPath = resolve(__dirname, '../_locales/fr/messages.json');

/**
 * Benchmark pour mesurer les performances de chargement et d'accès aux traductions.
 * Mesure :
 * - Temps de chargement du fichier JSON.
 * - Temps d'accès à une clé existante (10k itérations).
 * - Temps d'accès à une clé inexistante (10k itérations).
 */
function runBenchmark() {
  console.log('📊 Exécution des benchmarks pour _locales/fr/messages.json...\n');

  let messages;
  let loadTimeMs = 0;
  let accessExistingTimeMs = 0;
  let accessNonExistingTimeMs = 0;

  // 1. Benchmark de chargement du fichier
  const loadStart = performance.now();
  try {
    const rawData = readFileSync(messagesPath, 'utf8');
    messages = JSON.parse(rawData);
    loadTimeMs = performance.now() - loadStart;
    console.log(`✅ Fichier chargé en ${loadTimeMs.toFixed(3)} ms.`);
  } catch (err) {
    assert.fail(`Échec du chargement du fichier : ${err.message}`);
  }

  // 2. Benchmark d'accès à une clé existante (10 000 itérations)
  const existingKey = 'welcome';
  const accessExistingStart = performance.now();
  for (let i = 0; i < 10000; i++) {
    const _ = messages[existingKey].message;
  }
  accessExistingTimeMs = performance.now() - accessExistingStart;
  console.log(`⚡ Accès à clé existante (10k itérations) : ${accessExistingTimeMs.toFixed(3)} ms.`);

  // 3. Benchmark d'accès à une clé inexistante (10 000 itérations)
  const nonExistingKey = 'inexistentKey';
  const accessNonExistingStart = performance.now();
  for (let i = 0; i < 10000; i++) {
    try {
      const _ = messages[nonExistingKey].message;
    } catch (err) {
      // On ignore l'erreur pour le benchmark
    }
  }
  accessNonExistingTimeMs = performance.now() - accessNonExistingStart;
  console.log(`⚡ Accès à clé inexistante (10k itérations) : ${accessNonExistingTimeMs.toFixed(3)} ms.`);

  // 4. Calcul des moyennes
  const avgExistingAccess = accessExistingTimeMs / 10000;
  const avgNonExistingAccess = accessNonExistingTimeMs / 10000;

  console.log('\n📈 Résultats détaillés :');
  console.log(`- Temps de chargement : ${loadTimeMs.toFixed(3)} ms`);
  console.log(`- Temps moyen d'accès clé existante : ${avgExistingAccess.toFixed(6)} ms`);
  console.log(`- Temps moyen d'accès clé inexistante : ${avgNonExistingAccess.toFixed(6)} ms`);

  // 5. Validation des performances (seuils arbitraires pour un fichier de taille moyenne)
  assert.ok(loadTimeMs < 50, 'Le chargement du fichier doit être rapide (< 50 ms).');
  assert.ok(avgExistingAccess < 0.01, 'L\'accès à une clé existante doit être très rapide (< 0.01 ms).');
  assert.ok(avgNonExistingAccess < 0.02, 'L\'accès à une clé inexistante doit rester rapide (< 0.02 ms).');

  console.log('\n✅ Tous les benchmarks sont dans les limites attendues.');
  console.log('🎉 Les performances sont optimales pour une utilisation en production.\n');
}

// Exécution des benchmarks
runBenchmark();
