import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = fileURLToPath(new URL('.', import.meta.url));
const messagesPath = resolve(__dirname, '../_locales/fr/messages.json');

/**
 * Tests unitaires pour la validation du fichier i18n FR.
 * Vérifie la structure, les clés et les valeurs de base.
 */
function runSandboxTests() {
  console.log('🔍 Exécution des tests sandbox pour _locales/fr/messages.json...\n');

  // 1. Vérification de l'existence du fichier
  let messages;
  try {
    const rawData = readFileSync(messagesPath, 'utf8');
    messages = JSON.parse(rawData);
    console.log('✅ Fichier messages.json chargé avec succès.');
  } catch (err) {
    assert.fail(`Échec du chargement du fichier messages.json : ${err.message}`);
  }

  // 2. Vérification de la structure JSON
  assert.ok(messages, 'Le fichier JSON doit être parsé en objet.');
  assert.ok(typeof messages === 'object' && !Array.isArray(messages),
    'Le contenu doit être un objet JSON (pas un tableau).');

  // 3. Vérification des clés de base attendues
  const expectedKeys = [
    'appName', 'welcome', 'greeting', 'error', 'errorNotFound',
    'button', 'buttonCancel', 'loading', 'success', 'confirmation',
    'yes', 'no', 'close', 'settings', 'profile', 'dashboard',
    'notifications', 'logout', 'login', 'username', 'password',
    'email', 'save', 'edit', 'delete', 'create', 'search',
    'filter', 'sort', 'previous', 'next', 'pageXOfY', 'itemsPerPage',
    'noData', 'dataUpdated', 'dataSaved', 'dataDeleted', 'dataCreated',
    'invalidInput', 'requiredField', 'emailInvalid', 'passwordTooShort',
    'passwordRequirements', 'accountCreated', 'accountExists',
    'loginSuccess', 'loginFailed', 'logoutSuccess', 'sessionExpired',
    'theme', 'language', 'darkMode', 'lightMode', 'systemDefault',
    'help', 'documentation', 'support', 'contact', 'privacyPolicy',
    'termsOfService', 'version'
  ];

  for (const key of expectedKeys) {
    assert.ok(messages[key],
      `La clé "${key}" est manquante dans le fichier messages.json.`);
    assert.ok(messages[key].message,
      `La clé "${key}" doit contenir un champ "message".`);
    assert.ok(typeof messages[key].message === 'string',
      `Le message de la clé "${key}" doit être une chaîne de caractères.`);
  }

  console.log(`✅ Toutes les ${expectedKeys.length} clés attendues sont présentes.`);

  // 4. Vérification des placeholders (ex: greeting, pageXOfY, version)
  const placeholderKeys = ['greeting', 'pageXOfY', 'version'];
  for (const key of placeholderKeys) {
    if (messages[key].placeholders) {
      assert.ok(Object.keys(messages[key].placeholders).length > 0,
        `La clé "${key}" doit contenir au moins un placeholder.`);
      for (const [phKey, phValue] of Object.entries(messages[key].placeholders)) {
        assert.ok(phValue.content,
          `Le placeholder "${phKey}" de "${key}" doit avoir un champ "content".`);
        assert.ok(phValue.example,
          `Le placeholder "${phKey}" de "${key}" doit avoir un champ "example".`);
      }
    }
  }

  console.log('✅ Placeholders validés pour les clés concernées.');

  // 5. Test de non-duplication de clés
  const keys = Object.keys(messages);
  const uniqueKeys = [...new Set(keys)];
  assert.strictEqual(keys.length, uniqueKeys.length,
    'Le fichier contient des clés dupliquées.');

  console.log('✅ Aucune clé dupliquée détectée.');

  // 6. Test de cas inexistant
  assert.throws(() => {
    const _ = messages['inexistentKey'];
  }, (err) => {
    assert.ok(err instanceof TypeError || err instanceof ReferenceError,
      'Accéder à une clé inexistante doit lever une erreur.');
    return true;
  }, 'Accéder à une clé inexistante doit lever une erreur.');

  console.log('✅ Test de clé inexistante réussi (levée d\'erreur attendue).');

  // 7. Test de format des messages (pas de chaîne vide)
  for (const [key, value] of Object.entries(messages)) {
    assert.ok(value.message.trim().length > 0,
      `Le message de la clé "${key}" ne doit pas être vide.`);
  }

  console.log('✅ Tous les messages sont non vides.');

  console.log('\n🎉 Tous les tests sandbox sont passés avec succès !\n');
}

// Exécution des tests
runSandboxTests();
