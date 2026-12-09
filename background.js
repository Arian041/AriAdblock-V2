// Service Worker principal pour l'extension Anti-Tracking
import { applyFilters } from './lib/filters.js';
import { trackStats } from './lib/stats.js';

// Initialisation des règles DNR
let dnrRules = [];
let isInitialized = false;

// Charger les règles DNR depuis le stockage
async function loadDnrRules() {
  const result = await chrome.storage.local.get('dnrRules');
  if (result.dnrRules) {
    dnrRules = result.dnrRules;
    await chrome.declarativeNetRequest.updateDynamicRules({
      removeRuleIds: dnrRules.map(rule => rule.id),
      addRules: dnrRules
    });
  }
}

// Appliquer les filtres aux requêtes
async function handleRequest(requestDetails) {
  if (!isInitialized) {
    await loadDnrRules();
    isInitialized = true;
  }

  const url = new URL(requestDetails.url);
  const result = await applyFilters(requestDetails);

  if (result.shouldBlock) {
    trackStats('blocked_requests', 1);
    return { cancel: true };
  }

  if (result.shouldRedirect) {
    return { redirectUrl: result.redirectUrl };
  }

  return { cancel: false };
}

// Écouteur pour les requêtes web
chrome.webRequest.onBeforeRequest.addListener(
  handleRequest,
  { urls: ["<all_urls>"] },
  ["blocking"]
);

// Écouteur pour les mises à jour des règles DNR
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'updateDnrRules') {
    dnrRules = message.rules;
    chrome.storage.local.set({ dnrRules: message.rules });
    chrome.declarativeNetRequest.updateDynamicRules({
      removeRuleIds: message.rules.map(rule => rule.id),
      addRules: message.rules
    });
    sendResponse({ success: true });
  }
});

// Initialisation des alarmes pour les statistiques
chrome.alarms.create('statsUpdate', {
  periodInMinutes: 1
});

chrome.alarms.onAlarm.addListener(async (alarm) => {
  if (alarm.name === 'statsUpdate') {
    await trackStats('update', null);
  }
});

// Initialisation au démarrage
(async () => {
  await loadDnrRules();
  trackStats('extension_start', 1);
})();
