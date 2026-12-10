/*
 * AriAdBlock NG — content script
 * Filtres cosmétiques, blocage des trackers, gestion des cookies,
 * redirections YouTube et nettoyage d'URL.
 * MV3 — aucun build, JS vanilla.
 */
(() => {
  'use strict';

  // ============================================================
  // CONSTANTES
  // ============================================================
  const YOUTUBE_HOST_REGEX = /^(www\.)?(youtube\.com|m\.youtube\.com|music\.youtube\.com|youtube-nocookie\.com)$/i;

  const TRACKING_PARAMS = [
    'utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content',
    'fbclid', 'gclid', 'dclid', 'msclkid', 'mc_cid', 'mc_eid',
    '_ga', '_gl', 'ref', 'ref_src', 'spm', 'scm', 'igshid', 'wickedid'
  ];

  // UNIQUEMENT des cookies de tracking purs — JAMAIS de cookies de session/auth
  // (xs, c_user, SID, SAPISID... supprimeraient la connexion de l'utilisateur).
  const TRACKING_COOKIE_NAMES = [
    'VISITOR_INFO1_LIVE', 'YSC', 'GPS', 'NID',
    '_ga', '_gid', '_gat', '_gat_gtag_*', '__gads', '__gpi', '__gfu',
    'IDE', 'test_cookie', '_fbp', 'personalization_id', '_hjSessionUser', 'ajs_anonymous_id'
  ];

  const TRACKING_DOMAINS = [
    'google-analytics.com',
    'googletagmanager.com',
    'googlesyndication.com',
    'googleadservices.com',
    'doubleclick.net',
    'facebook.com/tr',
    'connect.facebook.net',
    'analytics.twitter.com',
    'ads-twitter.com',
    'scorecardresearch.com',
    'quantserve.com',
    'hotjar.com',
    'clarity.ms',
    'fullstory.com',
    'segment.io',
    'mixpanel.com',
    'amplitude.com',
    'analytics.yahoo.com',
    'bat.bing.com',
    'linkedin.com/px',
    'reddit.com/static/pixel',
    'tiktok.com/i18n/pixel',
    'snapchat.com/tr',
    'pinterest.com/v3'
  ];

  const AD_SELECTORS = [
    '[id*="ad-banner"]', '[class*="ad-banner"]',
    '[id*="ad-container"]', '[class*="ad-container"]',
    '[id*="ad-wrapper"]', '[class*="ad-wrapper"]',
    '[id*="ad-slot"]', '[class*="ad-slot"]',
    '[id*="google-ad"]', '[class*="google-ad"]',
    '[id*="sponsored"]', '[class*="sponsored"]',
    '[id*="banner-ad"]', '[class*="banner-ad"]',
    '.adsbygoogle', '.ad-placement', '.ad-banner',
    'iframe[src*="doubleclick.net"]',
    'iframe[src*="googlesyndication.com"]',
    'iframe[src*="googleadservices.com"]',
    '[data-ad-slot]', '[data-ad-client]',
    '.ytp-ad-module',
    '.ytp-ad-overlay-container',
    '.ytp-ad-player-overlay',
    '#masthead-ad',
    'ytd-promoted-shelf-renderer',
    'ytd-ad-slot-renderer',
    'ytd-in-feed-ad-layout-renderer',
    'ytd-video-masthead-ad-v3-renderer',
    'ytd-statement-banner-renderer',
    'ytd-display-ad-renderer',
    'ytd-search-pyv-renderer',
    'ytd-promoted-video-renderer',
    '[class*="cookie-consent"]', '[id*="cookie-consent"]',
    '[class*="cookie-banner"]', '[id*="cookie-banner"]',
    '[class*="gdpr-banner"]', '[id*="gdpr-banner"]',
    '[class*="newsletter-popup"]', '[id*="newsletter-popup"]',
    '[class*="modal-overlay"][class*="popup"]',
    // YouTube accueil / recherche
    'ytd-rich-grid-ad-slot-renderer',
    'ytd-rich-item-renderer:has(ytd-display-ad-renderer)',
    'ytd-rich-item-renderer:has(.ytd-promoted-shelf-renderer)',
    'ytd-video-renderer:has(ytd-ad-slot-renderer)',
    'ytd-search-pyv-renderer:has(ytd-ad-slot-renderer)',
    'ytd-horizontal-card-list-renderer:has(ytd-ad-slot-renderer)',
    '#masthead-ad', '#player-ads',
    'ytd-statement-banner-renderer',
    // Twitch
    '[data-a-target="animated-ad-banner"]',
    '[data-a-target="player-ad-banner"]',
    '[data-a-target="player-overlay-ad-notice"]',
    '.video-ads__ad-container',
    '.video-player__overlay-ad',
    '.tw-animated-ad-banner',
    '.player-ad-notice',
    // bannières de consentement (CMP génériques)
    '#onetrust-banner-sdk', '.onetrust-pc-dark-filter',
    '#didomiHost', '.didomi-popup-container',
    '#axeptio_overlay', '.axeptio-banner',
    '[id*="consent-banner"]', '[class*="consent-banner"]',
    '[id*="gdpr"]', '[class*="gdpr"]',
    'tp-yt-paper-dialog:has([aria-label*="cookie" i])',
    '.ytd-consent-bump-v2-renderer'
  ];

  // Domaines de redirection / popups publicitaires (AnimeSama, streaming, etc.)
  const REDIRECT_DOMAINS = [
    'ouo.io', 'adf.ly', 'adbtc.top', 'linkvertise.com', 'linkcents.com',
    'linkjust.com', 'payskip.org', 'adfoc.us', 'bc.vc', 'shorte.st',
    'shortest.link', 'festyy.com', 'gestyy.com', 'ouo.press', 'lootlink.net',
    'sub2get.com', 'work.ink', 'payskip.me', 'animezia', 'redirects',
    'popads.net', 'popcash.net', 'exoclick.com', 'propellerads.com',
    'hilltopads.net', 'adsterra.com', 'popmyads.com', 'yllix.com',
    'adcash.com', 'mgid.com', 'taboola.com', 'outbrain.com'
  ];

  // Textes des boutons d'ACCEPTATION uniquement (on ne clique jamais sur
  // "refuser" : l'objectif est que le cookie de consentement soit posé).
  const CONSENT_ACCEPT_TEXTS = [
    /tout accepter/i, /accept all/i, /j'accepte/i, /tout autoriser/i,
    /allow all/i, /accepter tout/i, /accept cookies/i, /accept/i, /agree/i,
    /compris/i, /got it/i
  ];

  // API SponsorBlock
  const SPONSORBLOCK_API = 'https://sponsor.ajay.app/api/skipSegments';
  const SPONSOR_CATEGORIES = ['sponsor', 'selfpromo', 'interaction', 'intro', 'outro', 'preview', 'music_offtopic', 'filler'];

  const STYLE_ELEMENT_ID = 'ariadblock-ng-dynamic-styles';

  // ============================================================
  // ÉTAT
  // ============================================================
  let isEnabled = true;
  let cosmeticObserver = null;
  let injectedStyleElement = null;
  let hooksInstalled = false;

  // ============================================================
  // UTILITAIRES
  // ============================================================
  function log(...args) {
    try { console.log('[AriAdBlock NG]', ...args); } catch (e) { /* noop */ }
  }

  function isYouTube() {
    try {
      if (YOUTUBE_HOST_REGEX.test(window.location.hostname)) return true;
      // Hook de test e2e uniquement (fixtures servies en local) — sans effet en production
      return window.location.hostname === '127.0.0.1' && new URL(window.location.href).searchParams.has('yt-test');
    } catch (e) { return false; }
  }

  function isTrackingUrl(url) {
    try {
      let urlStr;
      if (url instanceof Request) urlStr = url.url;
      else if (url instanceof URL) urlStr = url.href;
      else if (typeof url === 'string') urlStr = url;
      else return false;
      const lower = urlStr.toLowerCase();
      return TRACKING_DOMAINS.some(domain => lower.indexOf(domain) !== -1);
    } catch (e) {
      return false;
    }
  }

  function safeSendMessage(message) {
    try {
      if (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.id) {
        chrome.runtime.sendMessage(message, () => {
          // Ignorer l'erreur "Receiving end does not exist"
          void chrome.runtime.lastError;
        });
      }
    } catch (e) { /* noop */ }
  }

  // ============================================================
  // GESTION DES REDIRECTIONS & NETTOYAGE D'URL
  // ============================================================
  function manageRedirects() {
    try {
      const currentUrl = new URL(window.location.href);
      let modified = false;

      // 1. Suppression des paramètres de tracking dans l'URL courante
      for (const param of TRACKING_PARAMS) {
        if (currentUrl.searchParams.has(param)) {
          currentUrl.searchParams.delete(param);
          modified = true;
        }
      }

      // 2. Sur YouTube : normaliser l'hôte mobile vers desktop si demandé
      if (isYouTube() && window.location.hostname === 'm.youtube.com') {
        // Conserver la navigation mobile par défaut ; pas de redirection forcée.
        // Nettoyage spécifique YouTube : retirer les redirections internes de tracking
        if (currentUrl.pathname === '/redirect') {
          const target = currentUrl.searchParams.get('q') || currentUrl.searchParams.get('url');
          if (target && /^https?:\/\//i.test(target) && !isTrackingUrl(target)) {
            // Laisser YouTube gérer ; on ne redirige pas automatiquement pour éviter le phishing.
            log('Redirection YouTube détectée, laissée telle quelle :', target);
          }
        }
      }

      // 3. Application du nettoyage d'URL via history.replaceState (sans rechargement)
      if (modified) {
        const newUrl = currentUrl.toString();
        if (newUrl !== window.location.href) {
          try {
            window.history.replaceState(window.history.state, document.title, newUrl);
            log('URL nettoyée des paramètres de tracking :', newUrl);
          } catch (e) {
            log('Impossible de nettoyer l\'URL via history API :', e.message);
          }
        }
      }

      // 4. Interception des clics sur les liens sortants contenant des trackers
      document.addEventListener('click', (event) => {
        try {
          const anchor = event.target.closest ? event.target.closest('a[href]') : null;
          if (!anchor) return;
          const href = anchor.getAttribute('href');
          if (!href || !/^https?:/i.test(href)) return;
          if (isTrackingUrl(href)) {
            // Nettoyer les paramètres de tracking du lien avant navigation
            try {
              const linkUrl = new URL(href, window.location.origin);
              let changed = false;
              for (const param of TRACKING_PARAMS) {
                if (linkUrl.searchParams.has(param)) {
                  linkUrl.searchParams.delete(param);
                  changed = true;
                }
              }
              if (changed) {
                anchor.setAttribute('href', linkUrl.toString());
                log('Lien nettoyé :', linkUrl.toString());
              }
            } catch (e) { /* URL invalide, ignorer */ }
          }
        } catch (e) { /* noop */ }
      }, true);
    } catch (e) {
      log('Erreur dans manageRedirects :', e.message);
    }
  }

  // ============================================================
  // BLOCAGE DES TRACKERS (réseau)
  // ============================================================
  function blockTrac() {
    if (hooksInstalled) return;
    hooksInstalled = true;

    // --- fetch ---
    if (typeof window.fetch === 'function') {
      const originalFetch = window.fetch.bind(window);
      window.fetch = function(input, init) {
        try {
          const url = (input instanceof Request) ? input.url : String(input);
          if (isTrackingUrl(url)) {
            log('fetch bloqué :', url);
            return Promise.reject(new TypeError('Blocked by AriAdBlock NG'));
          }
        } catch (e) { /* noop */ }
        return originalFetch(input, init);
      };
    }

    // --- XMLHttpRequest ---
    if (typeof window.XMLHttpRequest === 'function') {
      const originalOpen = XMLHttpRequest.prototype.open;
      const originalSend = XMLHttpRequest.prototype.send;
      XMLHttpRequest.prototype.open = function(method, url, ...rest) {
        try {
          const urlStr = (url instanceof URL) ? url.href : String(url);
          if (isTrackingUrl(urlStr)) {
            this.__ariadblock_blocked = true;
            log('XHR open bloqué :', urlStr);
          }
        } catch (e) { /* noop */ }
        return originalOpen.call(this, method, url, ...rest);
      };
      XMLHttpRequest.prototype.send = function(body) {
        if (this.__ariadblock_blocked) {
          log('XHR send bloqué');
          return;
        }
        return originalSend.call(this, body);
      };
    }

    // --- navigator.sendBeacon ---
    if (navigator && typeof navigator.sendBeacon === 'function') {
      const originalBeacon = navigator.sendBeacon.bind(navigator);
      navigator.sendBeacon = function(url, data) {
        try {
          if (isTrackingUrl(String(url))) {
            log('sendBeacon bloqué :', String(url));
            return false;
          }
        } catch (e) { /* noop */ }
        return originalBeacon(url, data);
      };
    }

    // --- WebSocket ---
    if (typeof window.WebSocket === 'function') {
      const OriginalWebSocket = window.WebSocket;
      window.WebSocket = function(url, protocols) {
        try {
          if (isTrackingUrl(String(url))) {
            log('WebSocket bloqué :', String(url));
            throw new TypeError('Blocked by AriAdBlock NG');
          }
        } catch (e) {
          if (String(e.message).indexOf('AriAdBlock') !== -1) throw e;
        }
        return protocols !== undefined ? new OriginalWebSocket(url, protocols) : new OriginalWebSocket(url);
      };
      window.WebSocket.prototype = OriginalWebSocket.prototype;
      window.WebSocket.CONNECTING = OriginalWebSocket.CONNECTING;
      window.WebSocket.OPEN = OriginalWebSocket.OPEN;
      window.WebSocket.CLOSING = OriginalWebSocket.CLOSING;
      window.WebSocket.CLOSED = OriginalWebSocket.CLOSED;
    }

    // --- EventSource ---
    if (typeof window.EventSource === 'function') {
      const OriginalEventSource = window.EventSource;
      window.EventSource = function(url, config) {
        if (isTrackingUrl(String(url))) {
          log('EventSource bloqué :', String(url));
          throw new TypeError('Blocked by AriAdBlock NG');
        }
        return new OriginalEventSource(url, config);
      };
      window.EventSource.prototype = OriginalEventSource.prototype;
    }

    // --- Image (pixels de tracking) ---
    if (typeof window.Image === 'function') {
      const OriginalImage = window.Image;
      window.Image = function(width, height) {
        const img = new OriginalImage(width, height);
        try {
          const originalSrcSetter = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, 'src').set;
          Object.defineProperty(img, 'src', {
            set(value) {
              try {
                if (isTrackingUrl(String(value))) {
                  log('Image tracking bloquée :', String(value));
                  return;
                }
              } catch (e) { /* noop */ }
              originalSrcSetter.call(this, value);
            },
            get() {
              return Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, 'src').get.call(this);
            }
          });
        } catch (e) { /* noop */ }
        return img;
      };
    }

    // --- Bloque les requêtes <script>, <img>, <iframe> injectés dynamiquement ---
    const originalSetAttribute = Element.prototype.setAttribute;
    Element.prototype.setAttribute = function(name, value) {
      try {
        if ((name === 'src' || name === 'href') && isTrackingUrl(String(value))) {
          log('Attribut bloqué :', name, String(value));
          return;
        }
      } catch (e) { /* noop */ }
      return originalSetAttribute.call(this, name, value);
    };
  }

  // ============================================================
  // GESTION DES COOKIES DE TRACKING
  // ============================================================
  function cleanTrackingCookies() {
    try {
      const domain = window.location.hostname;
      // Content script : demander au background (qui a la permission "cookies")
      safeSendMessage({
        type: 'CLEAN_TRACKING_COOKIES',
        payload: {
          domain: domain,
          cookieNames: TRACKING_COOKIE_NAMES
        }
      });
      log('Demande de nettoyage des cookies envoyée au background pour', domain);
    } catch (e) {
      log('Erreur cleanTrackingCookies :', e.message);
    }
  }

  // ============================================================
  // FILTRES COSMÉTIQUES
  // ============================================================
  function buildCosmeticCss() {
    const rules = AD_SELECTORS.map(sel => sel + ' { display: none !important; visibility: hidden !important; opacity: 0 !important; height: 0 !important; overflow: hidden !important; }').join('\n');
    // YouTube spécifique
    const ytRules = [
      'ytd-ad-slot-renderer { display: none !important; }',
      'ytd-in-feed-ad-layout-renderer { display: none !important; }',
      'ytd-promoted-shelf-renderer { display: none !important; }',
      '.ytp-ad-module { display: none !important; }',
      '.ytp-ad-overlay-container { display: none !important; }',
      '.ytp-ad-text { display: none !important; }',
      '.ytp-ad-skip-button { display: none !important; }',
      'ytd-video-masthead-ad-v3-renderer { display: none !important; }',
      '#masthead-ad { display: none !important; }',
      '.ytd-display-ad-renderer { display: none !important; }',
      'ytd-banner-promo-renderer { display: none !important; }',
      'ytd-statement-banner-renderer { display: none !important; }',
      '.ytd-popup-container tp-yt-paper-dialog { display: none !important; }'
    ].join('\n');
    return rules + '\n' + ytRules;
  }

  function injectCosmeticStyles() {
    try {
      if (document.getElementById(STYLE_ELEMENT_ID)) return;
      injectedStyleElement = document.createElement('style');
      injectedStyleElement.id = STYLE_ELEMENT_ID;
      injectedStyleElement.textContent = buildCosmeticCss();
      const target = document.head || document.documentElement;
      if (target) {
        target.appendChild(injectedStyleElement);
        log('Styles cosmétiques injectés');
      }
    } catch (e) {
      log('Erreur injection CSS :', e.message);
    }
  }

  function removeCosmeticStyles() {
    try {
      const el = document.getElementById(STYLE_ELEMENT_ID);
      if (el) el.remove();
      injectedStyleElement = null;
    } catch (e) { /* noop */ }
  }

  function hideAdElements(root) {
    if (!isEnabled) return;
    try {
      const scope = root || document;
      for (const sel of AD_SELECTORS) {
        let elements;
        try { elements = scope.querySelectorAll(sel); } catch (e) { continue; }
        for (const el of elements) {
          try {
            el.style.setProperty('display', 'none', 'important');
            el.style.setProperty('visibility', 'hidden', 'important');
            el.setAttribute('data-ariadblock-hidden', 'true');
          } catch (e) { /* noop */ }
        }
      }
    } catch (e) { /* noop */ }
  }

  function startCosmeticObserver() {
    if (cosmeticObserver) return;
    try {
      hideAdElements(document);
      cosmeticObserver = new MutationObserver((mutations) => {
        if (!isEnabled) return;
        for (const mutation of mutations) {
          if (mutation.addedNodes && mutation.addedNodes.length > 0) {
            for (const node of mutation.addedNodes) {
              if (node.nodeType === Node.ELEMENT_NODE) {
                hideAdElements(node);
                // YouTube : sauter les pubs vidéo en accélérant la lecture
                if (isYouTube()) {
                  skipYouTubeAds(node);
                }
              }
            }
          }
        }
      });
      cosmeticObserver.observe(document.documentElement, { childList: true, subtree: true });
      log('Observateur cosmétique démarré');
    } catch (e) {
      log('Erreur observateur :', e.message);
    }
  }

  function stopCosmeticObserver() {
    try {
      if (cosmeticObserver) {
        cosmeticObserver.disconnect();
        cosmeticObserver = null;
      }
    } catch (e) { /* noop */ }
  }

  // ============================================================
  // YOUTUBE : SKIP DES PUBS VIDÉO (sans toucher à la vidéo normale)
  // ============================================================
  // Une vraie pub YouTube porte la classe .ad-showing sur le conteneur
  // .html5-video-player — on ne se fie JAMAIS à la simple présence de
  // .ytp-ad-module (toujours dans le DOM, donc faux positif = boucle infinie).
  function isYouTubeAdPlaying() {
    try {
      const player = document.querySelector('.html5-video-player');
      if (player && player.classList.contains('ad-showing')) return true;
      const overlay = document.querySelector('.ytp-ad-player-overlay');
      if (overlay && overlay.offsetParent !== null) return true;
      return false;
    } catch (e) { return false; }
  }

  function skipYouTubeAds(root) {
    try {
      if (!isYouTube()) return;
      const scope = root || document;
      const video = document.querySelector('video.html5-main-video');
      if (!video) return;

      if (!isYouTubeAdPlaying()) {
        // Pas de pub : on restaure le son au cas où il aurait été coupé
        if (video.muted && !video.hasAttribute('data-ariadblock-muted')) {
          // ne touche pas au mute choisi par l'utilisateur
        }
        return;
      }

      // Bouton "Passer l'annonce"
      const skipButtons = scope.querySelectorAll('.ytp-ad-skip-button, .ytp-skip-ad-button, .ytp-ad-skip-button-modern');
      for (const btn of skipButtons) {
        try {
          if (btn.offsetParent !== null) { btn.click(); log('Pub YouTube passée via bouton skip'); }
        } catch (e) { /* noop */ }
      }
      // Pub non skippable : avancer à la fin UNE SEULE FOIS par pub
      try {
        if (typeof video.duration === 'number' && isFinite(video.duration) && video.duration > 0) {
          if (video.currentTime < video.duration - 1) {
            video.currentTime = Math.max(0, video.duration - 0.1);
            video.setAttribute('data-ariadblock-skipped', 'true'); // marqueur DOM (debug + tests e2e)
            log('Pub vidéo YouTube court-circuitée');
          }
        }
        if (!video.muted) {
          video.muted = true;
          video.setAttribute('data-ariadblock-muted', 'true');
        }
      } catch (e) { /* noop */ }
    } catch (e) { /* noop */ }
  }

  // Restaure le son quand la pub est finie
  function restoreSoundAfterAd() {
    try {
      if (!isYouTube()) return;
      const video = document.querySelector('video.html5-main-video');
      if (video && !isYouTubeAdPlaying() && video.getAttribute('data-ariadblock-muted') === 'true') {
        video.muted = false;
        video.removeAttribute('data-ariadblock-muted');
      }
    } catch (e) { /* noop */ }
  }

  // ============================================================
  // SPONSORBLOCK (YouTube) : skip des segments sponsorisés
  // ============================================================
  let sponsorSegments = [];
  let sponsorVideoId = null;
  let sponsorSkipped = new Set();

  function getYouTubeVideoId() {
    try {
      const url = new URL(window.location.href);
      if (url.hostname.indexOf('youtu.be') !== -1) return url.pathname.slice(1).split('/')[0];
      return url.searchParams.get('v');
    } catch (e) { return null; }
  }

  function loadSponsorSegments(videoId) {
    if (!videoId || sponsorVideoId === videoId) return;
    sponsorVideoId = videoId;
    sponsorSegments = [];
    sponsorSkipped = new Set();
    try {
      // Le CSP de YouTube bloque les fetch des content scripts :
      // la requête passe par le service worker (background), non soumis au CSP page.
      chrome.runtime.sendMessage({ type: 'GET_SPONSOR_SEGMENTS', videoId: videoId }, (resp) => {
        void chrome.runtime.lastError;
        try {
          if (resp && resp.success && Array.isArray(resp.segments)) {
            sponsorSegments = resp.segments.filter(s => Array.isArray(s) && s.length === 2 && s[1] > s[0]);
            log(`SponsorBlock: ${sponsorSegments.length} segment(s) pour ${videoId}`);
          }
        } catch (e) { /* noop */ }
      });
    } catch (e) { /* extension rechargée = pas de skip */ }
  }

  function applySponsorBlock() {
    try {
      if (!isYouTube() || sponsorSegments.length === 0) return;
      const video = document.querySelector('video.html5-main-video');
      if (!video) return;
      for (const seg of sponsorSegments) {
        const key = seg[0].toFixed(1);
        if (video.currentTime >= seg[0] && video.currentTime < seg[1] - 0.3 && !sponsorSkipped.has(key)) {
          sponsorSkipped.add(key);
          video.currentTime = seg[1];
          log(`SponsorBlock: segment passé [${seg[0].toFixed(1)}s → ${seg[1].toFixed(1)}s]`);
        }
      }
    } catch (e) { /* noop */ }
  }

  // ============================================================
  // BANNIÈRES DE CONSENTEMENT (cookies) : clic auto + masquage
  // ============================================================
  function autoClickConsentBanners() {
    try {
      // 1. Boutons connus des principaux CMP
      const known = document.querySelectorAll(
        '#onetrust-accept-btn-handler, .onetrust-accept-btn-handler, ' +
        '#didomiNoticeAgreeButton, [data-testid="cookie-accept-all"], ' +
        '#axeptio_button_accept, .js-accept-cookies, #accept-cookies, ' +
        'button[id*="accept-cookie" i], button[class*="accept-cookie" i]'
      );
      for (const btn of known) {
        // Pas de test de visibilité : la bannière peut déjà être masquée par le CSS,
        // le clic doit quand même être tenté (le CMP écoute au niveau document).
        try { btn.click(); log('Consentement: bouton CMP cliqué'); } catch (e) { /* noop */ }
      }
      // 2. Boutons dont le texte correspond à "accepter" — même masqués par le CSS
      // (el.click() fonctionne sur display:none, et il faut poser le cookie de consentement)
      const clickables = document.querySelectorAll('button, a[role="button"], a[href*="accept" i], [onclick]');
      for (const el of clickables) {
        try {
          const text = (el.textContent || el.getAttribute('aria-label') || '').trim().slice(0, 60);
          if (!text) continue;
          if (CONSENT_ACCEPT_TEXTS.some(re => re.test(text))) {
            el.click();
            log('Consentement: clic auto sur "' + text + '"');
            break; // un seul clic par passage suffit
          }
        } catch (e) { /* noop */ }
      }
    } catch (e) { /* noop */ }
  }

  // ============================================================
  // GARDE ANTI-REDIREST : bloque popups / onglets vers domaines pub/redirect
  // ============================================================
  function isRedirectUrl(url) {
    try {
      const host = new URL(url, window.location.origin).hostname.toLowerCase();
      return REDIRECT_DOMAINS.some(d => host === d || host.endsWith('.' + d));
    } catch (e) { return false; }
  }

  function installRedirectGuard() {
    try {
      const originalOpen = window.open.bind(window);
      window.open = function(url, ...rest) {
        try {
          if (url && isRedirectUrl(String(url))) {
            log('Popup/redirect bloqué :', String(url));
            return null;
          }
        } catch (e) { /* noop */ }
        return originalOpen(url, ...rest);
      };
      window.open.__ariadblock_guard = true; // marqueur (tests e2e)
      // Clics sur liens externes de redirect (AnimeSama, streaming...)
      document.addEventListener('click', (event) => {
        try {
          const anchor = event.target.closest ? event.target.closest('a[href]') : null;
          if (!anchor) return;
          const href = anchor.getAttribute('href');
          if (href && /^https?:/i.test(href) && isRedirectUrl(href)) {
            event.preventDefault();
            event.stopPropagation();
            log('Navigation redirect bloquée :', href);
          }
        } catch (e) { /* noop */ }
      }, true);
    } catch (e) { /* noop */ }
  }

  // ============================================================
  // TWITCH : masquage des bannières pub + sourdine pendant les pubs
  // (les flux Twitch servent pubs et vidéo depuis les mêmes CDN :
  //  bloquer le réseau casserait le stream — on agit en cosmétique)
  // ============================================================
  function isTwitch() {
    try { return /(^|\.)twitch\.tv$/i.test(window.location.hostname); } catch (e) { return false; }
  }

  function handleTwitchAds() {
    try {
      if (!isTwitch()) return;
      const video = document.querySelector('video');
      if (!video) return;
      // Twitch ajoute la classe .ad-showing au player pendant une pub
      const player = document.querySelector('[data-a-player-state], .video-player, .video-player__container');
      const adPlaying = (player && player.getAttribute('data-a-player-state') === 'ad') ||
        !!document.querySelector('[data-a-target="player-overlay-ad-notice"]:not([hidden])');
      if (adPlaying) {
        if (!video.muted) { video.muted = true; video.setAttribute('data-ariadblock-muted', 'true'); }
      } else if (video.getAttribute('data-ariadblock-muted') === 'true') {
        video.muted = false;
        video.removeAttribute('data-ariadblock-muted');
      }
    } catch (e) { /* noop */ }
  }

  // ============================================================
  // COMMUNICATION AVEC LE BACKGROUND / POPUP
  // ============================================================
  function setupMessageListener() {
    try {
      if (typeof chrome === 'undefined' || !chrome.runtime || !chrome.runtime.onMessage) return;
      chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
        try {
          if (!message || typeof message.type !== 'string') return;
          switch (message.type) {
            case 'TOGGLE_BLOCKING':
              isEnabled = !!message.payload.enabled;
              if (isEnabled) {
                injectCosmeticStyles();
                startCosmeticObserver();
              } else {
                removeCosmeticStyles();
                stopCosmeticObserver();
              }
              sendResponse({ ok: true, enabled: isEnabled });
              break;
            case 'GET_PAGE_STATS':
              sendResponse({
                ok: true,
                url: window.location.href,
                host: window.location.hostname,
                isYouTube: isYouTube(),
                enabled: isEnabled
              });
              break;
            case 'PING':
              sendResponse({ ok: true, pong: true });
              break;
            default:
              break;
          }
        } catch (e) {
          try { sendResponse({ ok: false, error: e.message }); } catch (err) { /* noop */ }
        }
        return true;
      });
    } catch (e) {
      log('Erreur setupMessageListener :', e.message);
    }
  }

  // ============================================================
  // INITIALISATION
  // ============================================================
  function init() {
    try {
      log('Content script initialisé sur', window.location.hostname);
      manageRedirects();
      blockTrac();
      cleanTrackingCookies();
      injectCosmeticStyles();
      startCosmeticObserver();
      setupMessageListener();
      installRedirectGuard();

      // Boucle périodique : SPA (YouTube/Twitch) + consentement cookies
      let lastVideoId = null;
      setInterval(() => {
        try {
          autoClickConsentBanners();
          handleTwitchAds();
          if (isYouTube()) {
            const vid = getYouTubeVideoId();
            if (vid && vid !== lastVideoId) {
              lastVideoId = vid;
              loadSponsorSegments(vid);
            }
            skipYouTubeAds(document);
            applySponsorBlock();
            restoreSoundAfterAd();
          }
        } catch (e) { /* noop */ }
      }, 1000);

      // Nettoyage des cookies à chaque navigation complète
      window.addEventListener('load', () => {
        try { cleanTrackingCookies(); } catch (e) { /* noop */ }
      });
    } catch (e) {
      log('Erreur init :', e.message);
    }
  }

  // Démarrage : attendre que le DOM soit prêt
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();
