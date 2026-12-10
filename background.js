// background.js - Service Worker MV3 pour AriAdBlock NG
// Gère les règles DNR, les statistiques, l'injection du page-hook et la communication

import {
  getBaseDNRRules,
  getRedirectRules,
  getWhitelistDNRRules,
  DEFAULT_WHITELIST,
  isDomainWhitelisted,
  getMainDomain
} from './lib/filters.js';

// Constantes
const STORAGE_KEY_STATS = 'stats';
const STORAGE_KEY_WHITELIST = 'whitelist';
const STORAGE_KEY_ENABLED = 'enabled';
const STORAGE_KEY_SETTINGS = 'settings';
const PAGE_HOOK_FILE = 'lib/page-hook.js';

// État en mémoire
let currentStats = {
  networkBlocked: 0,
  cosmeticHidden: 0,
  redirectsBlocked: 0,
  totalBlocked: 0,
  lastReset: Date.now(),
  sessionStart: Date.now()
};

let whitelist = [...DEFAULT_WHITELIST];
let isEnabled = true;
let settings = {
  blockTrackers: true,
  blockAds: true,
  stealthMode: true,
  injectPageHook: true
};

// ============================================
// INITIALISATION
// ============================================

chrome.runtime.onInstalled.addListener(async (details) => {
  console.log('[AriAdBlock NG] Installation/Mise à jour:', details.reason);
  await initialize();
});

chrome.runtime.onStartup.addListener(async () => {
  console.log('[AriAdBlock NG] Démarrage navigateur');
  await initialize();
});

// Au chargement du service worker
initialize();

async function initialize() {
  await loadSettings();
  await updateDNRRules();
  await injectPageHookInAllTabs();
  console.log('[AriAdBlock NG] Service worker prêt. Enabled:', isEnabled);
}

async function loadSettings() {
  try {
    const data = await chrome.storage.local.get([
      STORAGE_KEY_STATS,
      STORAGE_KEY_WHITELIST,
      STORAGE_KEY_ENABLED,
      STORAGE_KEY_SETTINGS
    ]);

    if (data[STORAGE_KEY_STATS] && typeof data[STORAGE_KEY_STATS] === 'object') {
      currentStats = { ...currentStats, ...data[STORAGE_KEY_STATS] };
    }
    if (Array.isArray(data[STORAGE_KEY_WHITELIST])) {
      whitelist = data[STORAGE_KEY_WHITELIST];
    }
    if (typeof data[STORAGE_KEY_ENABLED] === 'boolean') {
      isEnabled = data[STORAGE_KEY_ENABLED];
    }
    if (data[STORAGE_KEY_SETTINGS] && typeof data[STORAGE_KEY_SETTINGS] === 'object') {
      settings = { ...settings, ...data[STORAGE_KEY_SETTINGS] };
    }
  } catch (error) {
    console.error('[AriAdBlock NG] Erreur chargement settings:', error);
  }
}

async function saveSettings() {
  try {
    await chrome.storage.local.set({
      [STORAGE_KEY_STATS]: currentStats,
      [STORAGE_KEY_WHITELIST]: whitelist,
      [STORAGE_KEY_ENABLED]: isEnabled,
      [STORAGE_KEY_SETTINGS]: settings
    });
  } catch (error) {
    console.error('[AriAdBlock NG] Erreur sauvegarde:', error);
  }
}

// ============================================
// GESTION DNR (Declarative Net Request)
// ============================================

async function updateDNRRules() {
  try {
    // Supprimer les anciennes règles dynamiques
    const existingRules = await chrome.declarativeNetRequest.getDynamicRules();
    const ruleIdsToRemove = existingRules.map(r => r.id);
    if (ruleIdsToRemove.length > 0) {
      await chrome.declarativeNetRequest.updateDynamicRules({
        removeRuleIds: ruleIdsToRemove
      });
    }

    if (!isEnabled) {
      console.log('[AriAdBlock NG] Extension désactivée, aucune règle DNR active');
      return;
    }

    // Construire les nouvelles règles
    const baseRules = getBaseDNRRules();
    const redirectRules = getRedirectRules();
    const whitelistRules = getWhitelistDNRRules(whitelist);

    const allRules = [...baseRules, ...redirectRules, ...whitelistRules];

    // Ajouter les règles dynamiques
    await chrome.declarativeNetRequest.updateDynamicRules({
      addRules: allRules
    });

    console.log(`[AriAdBlock NG] ${allRules.length} règles DNR appliquées`);
  } catch (error) {
    console.error('[AriAdBlock NG] Erreur mise à jour DNR:', error);
  }
}

// ============================================
// INJECTION DU PAGE-HOOK (Anti-détection)
// ============================================

async function injectPageHook(tabId, url) {
  if (!settings.injectPageHook || !isEnabled) return;
  if (!url || !url.startsWith('http')) return;

  // Vérifier si le domaine est whitelisté
  try {
    const hostname = new URL(url).hostname;
    if (isDomainWhitelisted(hostname, whitelist)) {
      return; // Ne pas injecter sur les sites whitelistés
    }
  } catch (e) {
    return;
  }

  try {
    await chrome.scripting.executeScript({
      target: { tabId: tabId },
      files: [PAGE_HOOK_FILE],
      world: 'MAIN',
      injectImmediately: true
    });
    console.log(`[AriAdBlock NG] Page-hook injecté dans tab ${tabId}`);
  } catch (error) {
    // Ignorer les erreurs (pages spéciales chrome://, etc.)
    if (!error.message.includes('Cannot access')) {
      console.debug('[AriAdBlock NG] Injection page-hook échouée:', error.message);
    }
  }
}

async function injectPageHookInAllTabs() {
  try {
    const tabs = await chrome.tabs.query({ url: ['http://*/*', 'https://*/*'] });
    for (const tab of tabs) {
      if (tab.id && tab.url) {
        await injectPageHook(tab.id, tab.url);
      }
    }
  } catch (error) {
    console.error('[AriAdBlock NG] Erreur injection onglets existants:', error);
  }
}

async function injectPageHookInExistingTabs() {
  await injectPageHookInAllTabs();
}

// Écouter les mises à jour d'onglets
chrome.tabs.onUpdated.addListener(async (tabId, changeInfo, tab) => {
  if (changeInfo.status === 'complete' && tab.url) {
    await injectPageHook(tabId, tab.url);
  }
});

// ============================================
// GESTION DES MESSAGES (Content scripts / Popup)
// ============================================

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (!message || !message.type) return false;

  // Normalise les alias camelCase envoyés par le popup pour éviter les états désynchronisés
  let m = message;
  const t = String(message.type || '').toLowerCase();
  if (t === 'getstate') m = { type: 'GET_STATS' };
  else if (t === 'setenabled') m = { type: 'TOGGLE_ENABLED', enabled: message.value };
  else if (t === 'addwhitelist') m = { type: 'ADD_WHITELIST', domain: message.host || message.domain };
  else if (t === 'removewhitelist') m = { type: 'REMOVE_WHITELIST', domain: message.host || message.domain };
  else if (t === 'togglesite') m = { type: message.whitelisted ? 'REMOVE_WHITELIST' : 'ADD_WHITELIST', domain: message.host || message.domain };
  message = m;

  switch (message.type) {
    case 'CLEAN_TRACKING_COOKIES': {
      // Supprime les cookies de tracking du domaine demandeur (permission "cookies")
      const names = (message.payload && message.payload.cookieNames) || [];
      const domain = (message.payload && message.payload.domain) || '';
      if (!domain || typeof chrome.cookies === 'undefined') { sendResponse({ success: false }); return false; }
      chrome.cookies.getAll({ domain }, (cookies) => {
        let removed = 0;
        for (const c of cookies || []) {
          if (names.includes(c.name)) {
            const host = String(c.domain || '').replace(/^\./, '');
            chrome.cookies.remove({ url: (c.secure ? 'https://' : 'http://') + host + c.path, name: c.name });
            removed++;
          }
        }
        sendResponse({ success: true, removed });
      });
      return true; // réponse asynchrone
    }
    case 'GET_SPONSOR_SEGMENTS': {
      // SponsorBlock : fetch depuis le service worker (le CSP des pages bloque
      // les fetch des content scripts). Appelé uniquement pour les pages YouTube.
      const videoId = message.videoId;
      if (!videoId || typeof videoId !== 'string' || videoId.length > 20) { sendResponse({ success: false, segments: [] }); return false; }
      const cats = 'sponsor,selfpromo,interaction,intro,outro,preview,music_offtopic,filler';
      fetch('https://sponsor.ajay.app/api/skipSegments?videoID=' + encodeURIComponent(videoId) + '&categories=' + encodeURIComponent(cats))
        .then(r => (r.ok ? r.json() : []))
        .then(data => {
          const segments = Array.isArray(data) ? data.map(d => d && d.segment).filter(s => Array.isArray(s) && s.length === 2) : [];
          sendResponse({ success: true, segments: segments });
        })
        .catch(() => sendResponse({ success: false, segments: [] }));
      return true; // réponse asynchrone
    }

    case 'GET_STATS':
      sendResponse({
        success: true,
        stats: currentStats,
        enabled: isEnabled,
        whitelist: whitelist,
        settings: settings
      });
      return false;

    case 'INCREMENT_STAT':
      if (message.stat && typeof message.stat === 'string') {
        if (currentStats.hasOwnProperty(message.stat)) {
          currentStats[message.stat] += (message.value || 1);
          currentStats.totalBlocked = currentStats.networkBlocked + currentStats.cosmeticHidden + currentStats.redirectsBlocked;
          // Sauvegarde asynchrone sans bloquer
          saveSettings();
        }
      }
      sendResponse({ success: true });
      return false;

    case 'TOGGLE_ENABLED':
      isEnabled = message.enabled;
      updateDNRRules();
      saveSettings();
      // Notifier tous les onglets
      chrome.tabs.query({}, (tabs) => {
        tabs.forEach(tab => {
          if (tab.id) {
            chrome.tabs.sendMessage(tab.id, { type: 'ENABLED_CHANGED', enabled: isEnabled }).catch(() => {});
          }
        });
      });
      sendResponse({ success: true, enabled: isEnabled });
      return false;

    case 'ADD_WHITELIST':
      if (message.domain && !whitelist.includes(message.domain)) {
        whitelist.push(message.domain);
        updateDNRRules();
        saveSettings();
      }
      sendResponse({ success: true, whitelist: whitelist });
      return false;

    case 'REMOVE_WHITELIST':
      if (message.domain) {
        whitelist = whitelist.filter(d => d !== message.domain);
        updateDNRRules();
        saveSettings();
      }
      sendResponse({ success: true, whitelist: whitelist });
      return false;

    case 'IS_WHITELISTED':
      if (sender.tab && sender.tab.url) {
        try {
          const hostname = new URL(sender.tab.url).hostname;
          const whitelisted = isDomainWhitelisted(hostname, whitelist);
          sendResponse({ success: true, whitelisted: whitelisted, domain: getMainDomain(hostname) });
        } catch (e) {
          sendResponse({ success: false, whitelisted: false });
        }
      } else {
        sendResponse({ success: false, whitelisted: false });
      }
      return false;

    case 'RESET_STATS':
      currentStats = {
        networkBlocked: 0,
        cosmeticHidden: 0,
        redirectsBlocked: 0,
        totalBlocked: 0,
        lastReset: Date.now(),
        sessionStart: Date.now()
      };
      saveSettings();
      sendResponse({ success: true, stats: currentStats });
      return false;

    case 'UPDATE_SETTINGS':
      if (message.settings && typeof message.settings === 'object') {
        settings = { ...settings, ...message.settings };
        if (settings.injectPageHook !== undefined || settings.stealthMode !== undefined) {
          injectPageHookInAllTabs();
        }
        saveSettings();
      }
      sendResponse({ success: true, settings: settings });
      return false;

    case 'PAGE_HOOK_READY':
      // Le page-hook confirme son injection
      console.log('[AriAdBlock NG] Page-hook prêt sur:', sender.tab?.url);
      sendResponse({ success: true });
      return false;

    case 'GET_DOMAIN_INFO':
      if (sender.tab && sender.tab.url) {
        try {
          const url = new URL(sender.tab.url);
          sendResponse({
            success: true,
            hostname: url.hostname,
            mainDomain: getMainDomain(url.hostname),
            whitelisted: isDomainWhitelisted(url.hostname, whitelist)
          });
        } catch (e) {
          sendResponse({ success: false });
        }
      }
      return false;

    default:
      sendResponse({ success: false, error: 'Unknown message type' });
      return false;
  }
});

// ============================================
// GESTION DES RÈGLES RÉSEAU (Stats via DNR)
// ============================================

// Écouter les règles déclenchées pour les stats (nécessite permission debug en dev)
if (chrome.declarativeNetRequest.onRuleMatchedDebug) {
  chrome.declarativeNetRequest.onRuleMatchedDebug.addListener((info) => {
    if (info.rule.action.type === 'block') {
      currentStats.networkBlocked++;
      currentStats.totalBlocked = currentStats.networkBlocked + currentStats.cosmeticHidden + currentStats.redirectsBlocked;
    } else if (info.rule.action.type === 'redirect') {
      currentStats.redirectsBlocked++;
      currentStats.totalBlocked = currentStats.networkBlocked + currentStats.cosmeticHidden + currentStats.redirectsBlocked;
    }
    // Sauvegarde périodique
    if (currentStats.networkBlocked % 10 === 0) {
      saveSettings();
    }
  });
}

// ============================================
// NETTOYAGE PÉRIODIQUE
// ============================================

// Sauvegarder les stats toutes les 30 secondes
setInterval(() => {
  saveSettings();
}, 30000);

// Gestion de l'activation du service worker
self.addEventListener('activate', (event) => {
  event.waitUntil(initialize());
});
