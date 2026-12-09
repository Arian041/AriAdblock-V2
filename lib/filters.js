// Module de gestion des règles DNR (Declarative Net Request)
// Contient les règles de filtrage pour bloquer les trackers et scripts malveillants

// Liste des domaines et patterns à bloquer (exemples)
const BLOCKED_DOMAINS = [
  '*://*.doubleclick.net/*',
  '*://*.googlesyndication.com/*',
  '*://*.facebook.com/plugins/*',
  '*://*.google-analytics.com/*',
  '*://*.adservice.google.com/*',
  '*://*.tracker.com/*',
  '*://*.analytics.com/*',
  '*://*.adserver.com/*',
  '*://*.clicktale.net/*',
  '*://*.hotjar.com/*'
];

const BLOCKED_PATTERNS = [
  '*://*/tracking/*',
  '*://*/analytics/*',
  '*://*/adserver/*',
  '*://*/adservice/*',
  '*://*/tracker/*',
  '*://*/pixel/*',
  '*://*/collect?*',
  '*://*/stat?*'
];

const BLOCKED_EXTENSIONS = [
  '.gif?',
  '.jpg?',
  '.png?',
  '.js?',
  '.css?'
];

// Règles DNR complètes
const DNR_RULES = [
  // Règle 1: Bloquer les domaines connus
  {
    id: 1,
    priority: 1,
    action: { type: 'block' },
    condition: {
      urlFilter: BLOCKED_DOMAINS.join('|'),
      resourceTypes: [
        'main_frame',
        'sub_frame',
        'stylesheet',
        'script',
        'image',
        'object',
        'xmlhttprequest',
        'other'
      ]
    }
  },
  // Règle 2: Bloquer les patterns suspects
  {
    id: 2,
    priority: 2,
    action: { type: 'block' },
    condition: {
      urlFilter: BLOCKED_PATTERNS.join('|'),
      resourceTypes: [
        'main_frame',
        'sub_frame',
        'stylesheet',
        'script',
        'image',
        'object',
        'xmlhttprequest',
        'other'
      ]
    }
  },
  // Règle 3: Bloquer les extensions suspectes dans les requêtes
  {
    id: 3,
    priority: 3,
    action: { type: 'block' },
    condition: {
      urlFilter: BLOCKED_EXTENSIONS.map(ext => `*${ext}`).join('|'),
      resourceTypes: [
        'image',
        'stylesheet',
        'script',
        'object',
        'xmlhttprequest'
      ]
    }
  },
  // Règle 4: Bloquer les requêtes vers des endpoints de tracking connus
  {
    id: 4,
    priority: 4,
    action: { type: 'block' },
    condition: {
      urlFilter: '*://*/b/ss/*',
      resourceTypes: ['image']
    }
  },
  // Règle 5: Bloquer les requêtes POST vers des endpoints de tracking
  {
    id: 5,
    priority: 5,
    action: { type: 'block' },
    condition: {
      urlFilter: '*://*/collect',
      resourceTypes: ['xmlhttprequest'],
      requestMethods: ['post']
    }
  }
];

// Enregistrement des règles DNR
export async function registerFilters() {
  try {
    // Supprimer les anciennes règles
    await chrome.declarativeNetRequest.updateDynamicRules({
      removeRuleIds: DNR_RULES.map(rule => rule.id)
    });

    // Ajouter les nouvelles règles
    const result = await chrome.declarativeNetRequest.updateDynamicRules({
      addRules: DNR_RULES
    });

    console.log(`[Filters] ${DNR_RULES.length} règles DNR enregistrées avec succès`);
    return DNR_RULES;
  } catch (error) {
    console.error('[Filters] Erreur lors de l\'enregistrement des règles DNR:', error);
    throw error;
  }
}

// Fonction pour ajouter dynamiquement une règle
export async function addDynamicRule(rule) {
  try {
    const result = await chrome.declarativeNetRequest.updateDynamicRules({
      addRules: [rule]
    });
    console.log(`[Filters] Règle dynamique ajoutée: ${rule.id}`);
    return result;
  } catch (error) {
    console.error('[Filters] Erreur lors de l\'ajout de règle dynamique:', error);
    throw error;
  }
}

// Fonction pour supprimer une règle dynamique
export async function removeDynamicRule(ruleId) {
  try {
    const result = await chrome.declarativeNetRequest.updateDynamicRules({
      removeRuleIds: [ruleId]
    });
    console.log(`[Filters] Règle dynamique supprimée: ${ruleId}`);
    return result;
  } catch (error) {
    console.error('[Filters] Erreur lors de la suppression de règle dynamique:', error);
    throw error;
  }
}

// Export des règles pour utilisation dans le background
export { DNR_RULES };
