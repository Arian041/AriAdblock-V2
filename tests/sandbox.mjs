/**
 * Tests de validation pour les traductions i18n (FR).
 * Objectif : Vérifier la structure, les clés obligatoires et la validité du JSON.
 * Usage : Exécuter avec `node tests/sandbox.mjs`.
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

// Chemin vers le fichier messages.json
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const messagesPath = path.join(__dirname, '../_locales/fr/messages.json');

// Clés obligatoires à vérifier
const requiredKeys = [
  'extensionName',
  'description',
  'welcomeMessage',
  'errorTitle',
  'errorMessage',
  'successMessage',
  'loading',
  'settings',
  'save',
  'cancel',
  'confirm',
  'close',
  'yes',
  'no',
  'enabled',
  'disabled',
  'toggleOn',
  'toggleOff',
  'version',
  'updateAvailable',
  'updateNow',
  'updateLater',
  'feature1',
  'feature2',
  'feature3',
  'privacyPolicy',
  'termsOfService',
  'help',
  'contact',
  'reportIssue',
  'feedback'
];

// Vérification de l'existence du fichier
if (!fs.existsSync(messagesPath)) {
  console.error('❌ Fichier messages.json introuvable dans _locales/fr/');
  process.exit(1);
}

// Lecture et validation du JSON
let messages;
try {
  const rawData = fs.readFileSync(messagesPath, 'utf8');
  messages = JSON.parse(rawData);
} catch (err) {
  console.error('❌ Erreur lors de la lecture ou de la validation du JSON :', err.message);
  process.exit(1);
}

// Vérification des clés obligatoires
const missingKeys = requiredKeys.filter(key => !(key in messages));
if (missingKeys.length > 0) {
  console.error('❌ Clés manquantes dans messages.json :', missingKeys.join(', '));
  process.exit(1);
}

// Vérification de la structure des messages
const invalidMessages = [];
for (const [key, value] of Object.entries(messages)) {
  if (typeof value.message !== 'string' || value.message.trim() === '') {
    invalidMessages.push(key);
  }
}

if (invalidMessages.length > 0) {
  console.error('❌ Messages invalides (message doit être une chaîne non vide) :', invalidMessages.join(', '));
  process.exit(1);
}

// Vérification des doublons
const messageValues = Object.values(messages).map(v => v.message);
const duplicates = messageValues.filter((val, idx) => messageValues.indexOf(val) !== idx);
if (duplicates.length > 0) {
  console.error('⚠️ Doublons détectés dans les messages :', [...new Set(duplicates)].join(', '));
}

// Succès
console.log('✅ Tous les tests de validation sont passés avec succès.');
console.log(`📊 Fichier messages.json validé : ${Object.keys(messages).length} clés, ${requiredKeys.length} clés obligatoires vérifiées.`);
process.exit(0);
