/**
 * Benchmark de performance pour le chargement du fichier messages.json.
 * Objectif : Mesurer le temps de chargement et de parsing du JSON.
 * Usage : Exécuter avec `node tests/benchmark.mjs`.
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const messagesPath = path.join(__dirname, '../_locales/fr/messages.json');

// Fonction de benchmark
function benchmarkLoadJson(filePath) {
  const startTime = process.hrtime.bigint();

  // Lecture du fichier
  const rawData = fs.readFileSync(filePath, 'utf8');

  // Parsing JSON
  const messages = JSON.parse(rawData);

  const endTime = process.hrtime.bigint();
  const durationMs = Number(endTime - startTime) / 1_000_000; // Conversion en ms

  return {
    durationMs,
    messageCount: Object.keys(messages).length,
    fileSizeBytes: rawData.length
  };
}

// Exécution du benchmark
try {
  const result = benchmarkLoadJson(messagesPath);

  console.log('📊 Benchmark de performance pour messages.json :');
  console.log(`⏱️  Temps de chargement : ${result.durationMs.toFixed(3)} ms`);
  console.log(`📝 Nombre de clés : ${result.messageCount}`);
  console.log(`💾 Taille du fichier : ${(result.fileSizeBytes / 1024).toFixed(2)} Ko`);

  // Critères de performance (ajustables selon les besoins)
  if (result.durationMs > 10) {
    console.warn('⚠️ Temps de chargement élevé (> 10ms). Vérifiez la taille du fichier.');
  }

  if (result.fileSizeBytes > 5 * 1024) { // 5 Ko
    console.warn('⚠️ Fichier volumineux (> 5 Ko). Optimisez les traductions si nécessaire.');
  }

  process.exit(0);
} catch (err) {
  console.error('❌ Erreur lors de l\'exécution du benchmark :', err.message);
  process.exit(1);
}
