// Module de filtrage avancé pour les requêtes
const TRACKING_DOMAINS = [
  'google-analytics.com',
  'googlesyndication.com',
  'doubleclick.net',
  'facebook.com',
  'tracker.com',
  'analytics.com',
  'adservice.google.com',
  'adsystem.com',
  'adnxs.com',
  'scorecardresearch.com',
  'quantserve.com',
  'adform.net',
  'adnxs.com',
  'adbrite.com',
  'admeld.com',
  'admeta.com',
  'adtech.com',
  'advertising.com',
  'atdmt.com',
  'btrll.com',
  'casalemedia.com',
  'criteo.com',
  'exoclick.com',
  'gumgum.com',
  'imrworldwide.com',
  'mathtag.com',
  'mookie1.com',
  'openx.net',
  'optimizely.com',
  'pubmatic.com',
  'rubiconproject.com',
  'scorecardresearch.com',
  'serving-sys.com',
  'sharethrough.com',
  'smaato.net',
  'smartadserver.com',
  'sovrn.com',
  'taboola.com',
  'tidaltv.com',
  'tribalfusion.com',
  'turn.com',
  'vizu.com',
  'yieldmanager.com',
  'yieldmo.com'
];

const TRACKING_PATHS = [
  '/track',
  '/pixel',
  '/analytics',
  '/collect',
  '/ad',
  '/ads',
  '/stat',
  '/stats',
  '/event',
  '/conversion',
  '/tracking',
  '/impression',
  '/click',
  '/beacon'
];

const TRACKING_QUERY_PARAMS = [
  'utm_',
  'fbclid',
  'gclid',
  'mc_cid',
  'mc_eid',
  'dclid',
  'gbraid',
  'wbraid',
  'msclkid',
  'oly_enc_id',
  'oly_anon_id',
  'phs',
  's_cid',
  's_kwcid',
  'socid',
  'twclid',
  'yclid'
];

// Fonction principale pour appliquer les filtres
export async function applyFilters(requestDetails) {
  const url = new URL(requestDetails.url);
  const result = { shouldBlock: false, shouldRedirect: false, redirectUrl: null };

  // Vérification des domaines de suivi
  if (TRACKING_DOMAINS.some(domain => url.hostname.includes(domain))) {
    result.shouldBlock = true;
    return result;
  }

  // Vérification des chemins de suivi
  if (TRACKING_PATHS.some(path => url.pathname.includes(path))) {
    result.shouldBlock = true;
    return result;
  }

  // Vérification des paramètres de suivi dans l'URL
  const hasTrackingParam = TRACKING_QUERY_PARAMS.some(param =>
    Object.keys(url.searchParams).some(key => key.startsWith(param))
  );

  if (hasTrackingParam) {
    result.shouldBlock = true;
    return result;
  }

  // Filtrage par type de requête
  const resourceTypesToBlock = ['image', 'script', 'xmlhttprequest', 'ping', 'beacon'];
  if (resourceTypesToBlock.includes(requestDetails.type)) {
    result.shouldBlock = true;
    return result;
  }

  // Filtrage des requêtes vers des domaines connus pour les publicités
  const AD_DOMAINS = [
    'adservice.google.com',
    'adsystem.com',
    'adnxs.com',
    'adbrite.com',
    'admeld.com',
    'admeta.com',
    'adtech.com',
    'advertising.com',
    'atdmt.com',
    'btrll.com',
    'casalemedia.com',
    'criteo.com',
    'exoclick.com',
    'gumgum.com',
    'imrworldwide.com',
    'mathtag.com',
    'mookie1.com',
    'openx.net',
    'optimizely.com',
    'pubmatic.com',
    'rubiconproject.com',
    'scorecardresearch.com',
    'serving-sys.com',
    'sharethrough.com',
    'smaato.net',
    'smartadserver.com',
    'sovrn.com',
    'taboola.com',
    'tidaltv.com',
    'tribalfusion.com',
    'turn.com',
    'vizu.com',
    'yieldmanager.com',
    'yieldmo.com'
  ];

  if (AD_DOMAINS.some(domain => url.hostname.includes(domain))) {
    result.shouldBlock = true;
    return result;
  }

  return result;
}

// Fonction pour générer des règles DNR dynamiques
export function generateDnrRules() {
  const rules = [];
  let ruleId = 1;

  // Règles pour bloquer les domaines de suivi
  TRACKING_DOMAINS.forEach(domain => {
    rules.push({
      id: ruleId++,
      priority: 1,
      action: {
        type: 'block'
      },
      condition: {
        urlFilter: `*://*.${domain}/*`,
        resourceTypes: [
          'image',
          'script',
          'xmlhttprequest',
          'ping',
          'beacon',
          'main_frame',
          'sub_frame',
          'stylesheet',
          'font',
          'media'
        ]
      }
    });
  });

  // Règles pour bloquer les chemins de suivi
  TRACKING_PATHS.forEach(path => {
    rules.push({
      id: ruleId++,
      priority: 1,
      action: {
        type: 'block'
      },
      condition: {
        urlFilter: `*://*/*${path}*`,
        resourceTypes: [
          'image',
          'script',
          'xmlhttprequest',
          'ping',
          'beacon',
          'main_frame',
          'sub_frame',
          'stylesheet',
          'font',
          'media'
        ]
      }
    });
  });

  // Règles pour bloquer les paramètres de suivi
  TRACKING_QUERY_PARAMS.forEach(param => {
    rules.push({
      id: ruleId++,
      priority: 1,
      action: {
        type: 'block'
      },
      condition: {
        urlFilter: `*://*/*?${param}*`,
        resourceTypes: [
          'image',
          'script',
          'xmlhttprequest',
          'ping',
          'beacon',
          'main_frame',
          'sub_frame',
          'stylesheet',
          'font',
          'media'
        ]
      }
    });
  });

  // Règles pour bloquer les types de requêtes spécifiques
  ['image', 'script', 'xmlhttprequest', 'ping', 'beacon'].forEach(type => {
    rules.push({
      id: ruleId++,
      priority: 1,
      action: {
        type: 'block'
      },
      condition: {
        urlFilter: '*://*/*',
        resourceTypes: [type]
      }
    });
  });

  return rules;
}
