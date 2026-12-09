// Service Worker principal pour l'extension anti-tracking
// Gère les règles DNR, les stats et les interactions avec les pages

// Import des modules
import { registerFilters } from './lib/filters.js';
import { setupPageHook } from './lib/page-hook.js';

// Stats globales
const stats = {
  requestsBlocked: 0,
  scriptsInjected: 0,
  pageHooksActivated: 0,
  lastUpdate: Date.now()
};

// Initialisation des règles DNR
async function initializeDNR() {
  try {
    const rules = await registerFilters();
    console.log(`[Background] ${rules.length} règles DNR enregistrées`);
    stats.requestsBlocked = 0;
    stats.lastUpdate = Date.now();
    updateBadge();
  } catch (error) {
    console.error('[Background] Erreur lors de l\'initialisation DNR:', error);
  }
}

// Mise à jour du badge de l'extension
function updateBadge() {
  const total = stats.requestsBlocked;
  chrome.action.setBadgeText({ text: total > 0 ? total.toString() : '' });
  chrome.action.setBadgeBackgroundColor({ color: '#FF0000' });
}

// Écouteur pour les messages des scripts de contenu
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'STATS_REQUEST') {
    sendResponse({
      requestsBlocked: stats.requestsBlocked,
      scriptsInjected: stats.scriptsInjected,
      pageHooksActivated: stats.pageHooksActivated
    });
  } else if (message.type === 'PAGE_HOOK_INIT') {
    stats.pageHooksActivated++;
    stats.lastUpdate = Date.now();
    updateBadge();
    sendResponse({ success: true });
  }
});

// Écouteur pour les requêtes bloquées (DNR)
chrome.webRequest.onBeforeRequest.addListener(
  (details) => {
    stats.requestsBlocked++;
    stats.lastUpdate = Date.now();
    updateBadge();
    return { cancel: true };
  },
  { urls: ["<all_urls>"] },
  ["blocking"]
);

// Initialisation au démarrage
chrome.runtime.onInstalled.addListener(async () => {
  console.log('[Background] Extension installée/mise à jour');
  await initializeDNR();
  setupPageHook();
});

// Gestion des mises à jour dynamiques des règles
chrome.alarms.create('dnrUpdate', { periodInMinutes: 60 });
chrome.alarms.onAlarm.addListener(async (alarm) => {
  if (alarm.name === 'dnrUpdate') {
    await initializeDNR();
  }
});

// Logs de débogage
console.log('[Background] Service worker démarré');
