// Module de hook anti-détection pour les pages web
// Injecte des scripts pour contourner les protections anti-tracking
// et simuler un comportement normal de l'utilisateur

// Liste des scripts à injecter
const INJECTION_SCRIPTS = [
  {
    id: 'mouse-move',
    src: 'inject/mouse-move.js',
    runAt: 'document_idle'
  },
  {
    id: 'random-click',
    src: 'inject/random-click.js',
    runAt: 'document_idle'
  },
  {
    id: 'time-shift',
    src: 'inject/time-shift.js',
    runAt: 'document_start'
  },
  {
    id: 'navigator-spoof',
    src: 'inject/navigator-spoof.js',
    runAt: 'document_start'
  }
];

// Configuration des scripts
const SCRIPT_CONFIG = {
  'mouse-move': {
    enabled: true,
    intensity: 0.5,
    interval: 10000
  },
  'random-click': {
    enabled: true,
    probability: 0.1
  },
  'time-shift': {
    enabled: true,
    shiftHours: 2
  },
  'navigator-spoof': {
    enabled: true,
    platform: 'Win32',
    userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
  }
};

// Fonction pour injecter un script dans une page
function injectScript(tabId, script, frameId = 0) {
  chrome.scripting.executeScript({
    target: { tabId, frameIds: [frameId] },
    files: [script.src],
    world: 'MAIN'
  }).then(() => {
    console.log(`[PageHook] Script injecté: ${script.id} (tab ${tabId})`);
    chrome.runtime.sendMessage({
      type: 'PAGE_HOOK_EVENT',
      data: {
        scriptId: script.id,
        tabId,
        timestamp: Date.now()
      }
    });
  }).catch(error => {
    console.error(`[PageHook] Erreur lors de l'injection de ${script.id}:`, error);
  });
}

// Fonction pour configurer les hooks sur une page
function configurePageHooks(tabId) {
  INJECTION_SCRIPTS.forEach(script => {
    if (SCRIPT_CONFIG[script.id]?.enabled) {
      injectScript(tabId, script);
    }
  });
}

// Écouteur pour les nouvelles pages chargées
if (chrome.webNavigation && chrome.webNavigation.onCompleted) {
chrome.webNavigation.onCompleted.addListener((details) => {
  if (details.frameId === 0) { // Seulement pour le frame principal
    console.log(`[PageHook] Page chargée: ${details.url} (tab ${details.tabId})`);
    configurePageHooks(details.tabId);
  }
});
}

// Écouteur pour les mises à jour de la configuration
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'UPDATE_SCRIPT_CONFIG') {
    Object.assign(SCRIPT_CONFIG[message.scriptId], message.config);
    console.log(`[PageHook] Configuration mise à jour: ${message.scriptId}`);
    sendResponse({ success: true });
  }
});

// Fonction d'initialisation
export function setupPageHook() {
  console.log('[PageHook] Module anti-détection initialisé');

  // Vérifier si des tabs sont déjà ouverts
  if (!chrome.tabs || !chrome.tabs.query) return;
  chrome.tabs.query({}, (tabs) => {
    tabs.forEach(tab => {
      if (tab.url && !tab.url.startsWith('chrome://')) {
        configurePageHooks(tab.id);
      }
    });
  });
}

// Export des fonctions principales
export { configurePageHooks, SCRIPT_CONFIG };
