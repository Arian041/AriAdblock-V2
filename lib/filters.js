// lib/filters.js - Définitions des filtres et utilitaires pour AriAdBlock NG

export const DEFAULT_WHITELIST = [
  'youtube.com',
  'youtu.be',
  'google.com',
  'gmail.com',
  'github.com',
  'stackoverflow.com'
];

export function getMainDomain(hostname) {
  if (!hostname) return '';
  const parts = hostname.split('.');
  if (parts.length <= 2) return hostname;
  // Gestion des sous-domaines connus (co.uk, com.au, etc.)
  const tld2 = ['co.uk', 'com.au', 'co.jp', 'com.br', 'co.in', 'com.mx', 'co.nz', 'org.uk'];
  const lastTwo = parts.slice(-2).join('.');
  if (tld2.includes(lastTwo) && parts.length > 2) {
    return parts.slice(-3).join('.');
  }
  return parts.slice(-2).join('.');
}

export function isDomainWhitelisted(hostname, whitelist) {
  if (!hostname || !Array.isArray(whitelist)) return false;
  const mainDomain = getMainDomain(hostname);
  const lowerHost = hostname.toLowerCase();
  return whitelist.some(domain => {
    const d = domain.toLowerCase().trim();
    return lowerHost === d || lowerHost.endsWith('.' + d) || mainDomain === d;
  });
}

// Règles DNR de base pour bloquer les publicités réseau
export function getBaseDNRRules() {
  return [
    {
      id: 1,
      priority: 1,
      action: { type: 'block' },
      condition: {
        urlFilter: '||doubleclick.net^',
        resourceTypes: ['script', 'image', 'xmlhttprequest', 'sub_frame', 'other', 'ping']
      }
    },
    {
      id: 2,
      priority: 1,
      action: { type: 'block' },
      condition: {
        urlFilter: '||googlesyndication.com^',
        resourceTypes: ['script', 'image', 'xmlhttprequest', 'sub_frame', 'ping']
      }
    },
    {
      id: 3,
      priority: 1,
      action: { type: 'block' },
      condition: {
        urlFilter: '||google-analytics.com^',
        resourceTypes: ['script', 'image', 'xmlhttprequest', 'ping', 'other']
      }
    },
    {
      id: 4,
      priority: 1,
      action: { type: 'block' },
      condition: {
        urlFilter: '||adservice.google.com^',
        resourceTypes: ['script', 'xmlhttprequest', 'ping']
      }
    },
    {
      id: 5,
      priority: 1,
      action: { type: 'block' },
      condition: {
        urlFilter: '||pagead2.googlesyndication.com^',
        resourceTypes: ['script', 'xmlhttprequest', 'sub_frame']
      }
    },
    {
      id: 6,
      priority: 1,
      action: { type: 'block' },
      condition: {
        urlFilter: '||amazon-adsystem.com^',
        resourceTypes: ['script', 'image', 'xmlhttprequest']
      }
    },
    {
      id: 7,
      priority: 1,
      action: { type: 'block' },
      condition: {
        urlFilter: '||facebook.net^',
        resourceTypes: ['script', 'xmlhttprequest', 'sub_frame', 'ping']
      }
    },
    {
      id: 8,
      priority: 1,
      action: { type: 'block' },
      condition: {
        urlFilter: '||ads.yahoo.com^',
        resourceTypes: ['script', 'image', 'xmlhttprequest']
      }
    },
    {
      id: 9,
      priority: 1,
      action: { type: 'block' },
      condition: {
        urlFilter: '||ads.twitter.com^',
        resourceTypes: ['script', 'xmlhttprequest', 'ping']
      }
    },
    {
      id: 10,
      priority: 1,
      action: { type: 'block' },
      condition: {
        urlFilter: '||analytics.twitter.com^',
        resourceTypes: ['script', 'xmlhttprequest', 'ping']
      }
    },
    {
      id: 11,
      priority: 1,
      action: { type: 'block' },
      condition: {
        urlFilter: '||scorecardresearch.com^',
        resourceTypes: ['script', 'image', 'xmlhttprequest', 'ping']
      }
    },
    {
      id: 12,
      priority: 1,
      action: { type: 'block' },
      condition: {
        urlFilter: '||hotjar.com^',
        resourceTypes: ['script', 'xmlhttprequest', 'ping']
      }
    },
    {
      id: 13,
      priority: 1,
      action: { type: 'block' },
      condition: {
        urlFilter: '||ads.linkedin.com^',
        resourceTypes: ['script', 'xmlhttprequest']
      }
    },
    {
      id: 14,
      priority: 1,
      action: { type: 'block' },
      condition: {
        urlFilter: '||taboola.com^',
        resourceTypes: ['script', 'xmlhttprequest', 'sub_frame', 'image']
      }
    },
    {
      id: 15,
      priority: 1,
      action: { type: 'block' },
      condition: {
        urlFilter: '||outbrain.com^',
        resourceTypes: ['script', 'xmlhttprequest', 'sub_frame', 'image']
      }
    },
    {
      id: 16,
      priority: 1,
      action: { type: 'block' },
      condition: {
        urlFilter: '||adsymptotic.com^',
        resourceTypes: ['script', 'xmlhttprequest', 'image']
      }
    },
    {
      id: 17,
      priority: 1,
      action: { type: 'block' },
      condition: {
        urlFilter: '||adnxs.com^',
        resourceTypes: ['script', 'xmlhttprequest', 'image', 'ping']
      }
    },
    {
      id: 18,
      priority: 1,
      action: { type: 'block' },
      condition: {
        urlFilter: '||rubiconproject.com^',
        resourceTypes: ['script', 'xmlhttprequest', 'ping']
      }
    },
    {
      id: 19,
      priority: 1,
      action: { type: 'block' },
      condition: {
        urlFilter: '||pubmatic.com^',
        resourceTypes: ['script', 'xmlhttprequest', 'ping']
      }
    },
    {
      id: 20,
      priority: 1,
      action: { type: 'block' },
      condition: {
        urlFilter: '||criteo.com^',
        resourceTypes: ['script', 'xmlhttprequest', 'ping', 'image']
      }
    }
  ];
}

// Règles de redirection (ex: vers des ressources vides)
export function getRedirectRules() {
  return [
    {
      id: 1001,
      priority: 2,
      action: {
        type: 'redirect',
        redirect: { regexSubstitution: 'data:text/javascript,;' }
      },
      condition: {
        regexFilter: '^https?://[^/]+/ads?\\.js(\\?|$)',
        resourceTypes: ['script']
      }
    },
    {
      id: 1002,
      priority: 2,
      action: {
        type: 'redirect',
        redirect: { regexSubstitution: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==' }
      },
      condition: {
        regexFilter: '^https?://[^/]+/ads?\\.(png|gif|jpg)(\\?|$)',
        resourceTypes: ['image']
      }
    }
  ];
}

// Filtres cosmétiques de base (sélecteurs CSS) - utilisés par le content script
export function getCosmeticFilters() {
  return [
    '.ad-banner',
    '.advertisement',
    '.ads-container',
    '.ad-wrapper',
    '.ad-slot',
    '[class*="ad-banner"]',
    '[id*="ad-banner"]',
    '[class*="google-ad"]',
    '[id*="google-ad"]',
    '[class*="doubleclick"]',
    '[id*="doubleclick"]',
    'iframe[src*="doubleclick.net"]',
    'iframe[src*="googlesyndication.com"]',
    'iframe[src*="amazon-adsystem.com"]',
    'div[id^="div-gpt-ad"]',
    'div[class*="ad-container"]',
    'aside[class*="ad-"]',
    '[data-ad-slot]',
    '[data-ad-client]'
  ];
}

// Générer les règles DNR dynamiques pour la whitelist (allow rules)
export function getWhitelistDNRRules(whitelist) {
  const rules = [];
  let id = 5000;
  if (!Array.isArray(whitelist)) return rules;

  whitelist.forEach(domain => {
    // extraire proprement le hostname (rejeter les URL complètes, ports, paths...)
    let cleanDomain = (domain || '').toLowerCase().trim().replace(/^\*\./, '');
    try {
      if (cleanDomain.includes('://') || cleanDomain.includes('/')) {
        cleanDomain = new URL(cleanDomain.includes('://') ? cleanDomain : 'http://' + cleanDomain).hostname;
      }
    } catch (e) { return; }
    cleanDomain = cleanDomain.replace(/[^a-z0-9.-]/g, '');
    if (!cleanDomain || !cleanDomain.includes('.')) return;

    // Règle pour le domaine exact et ses sous-domaines
    rules.push({
      id: id++,
      priority: 10, // Priorité haute pour autoriser
      action: { type: 'allow' },
      condition: {
        urlFilter: `||${cleanDomain}^`,
        resourceTypes: ['script', 'image', 'xmlhttprequest', 'sub_frame', 'stylesheet', 'font', 'media', 'ping', 'other', 'main_frame', 'websocket', 'webtransport']
      }
    });
    // Règle pour www. et autres sous-domaines explicites
    rules.push({
      id: id++,
      priority: 10,
      action: { type: 'allow' },
      condition: {
        urlFilter: `||*.${cleanDomain}^`,
        resourceTypes: ['script', 'image', 'xmlhttprequest', 'sub_frame', 'stylesheet', 'font', 'media', 'ping', 'other', 'websocket']
      }
    });
  });
  return rules;
}
