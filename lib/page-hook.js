// lib/page-hook.js - Script injecté dans le contexte MAIN de la page
// Anti-détection et camouflage de l'extension AriAdBlock NG

(function() {
  'use strict';

  // Éviter les doubles injections
  if (window.__ariAdBlockNGHookLoaded) {
    return;
  }
  window.__ariAdBlockNGHookLoaded = true;

  console.log('[AriAdBlock NG] Page-hook initialisé');

  // ============================================
  // 1. MASQUER navigator.webdriver
  // ============================================
  try {
    if (navigator.webdriver === undefined || navigator.webdriver === true) {
      Object.defineProperty(navigator, 'webdriver', {
        get: function() { return false; },
        configurable: true
      });
    }
  } catch (e) {
    // Ignorer si non modifiable
  }

  // ============================================
  // 2. SIMULER window.chrome (si absent)
  // ============================================
  try {
    if (!window.chrome) {
      window.chrome = {};
    }
    if (!window.chrome.runtime) {
      window.chrome.runtime = {
        connect: function() {
          return {
            onMessage: { addListener: function() {} },
            onDisconnect: { addListener: function() {} },
            postMessage: function() {},
            disconnect: function() {}
          };
        },
        sendMessage: function() {},
        id: undefined
      };
    }
  } catch (e) {
    // Ignorer
  }

  // ============================================
  // 3. PROTÉGER LES FONCTIONS NATIVES
  // ============================================

  // Sauvegarder les références originales
  var originalFetch = window.fetch;
  var originalCreateElement = document.createElement.bind(document);
  var originalGetComputedStyle = window.getComputedStyle.bind(window);
  var originalRemoveChild = Element.prototype.removeChild;

  // Hook sur fetch pour masquer les modifications
  if (originalFetch) {
    window.fetch = function() {
      return originalFetch.apply(this, arguments);
    };
    try {
      Object.defineProperty(window.fetch, 'toString', {
        value: function() { return 'function fetch() { [native code] }'; },
        configurable: true
      });
    } catch (e) {}
  }

  // ============================================
  // 4. INTERCEPTER LA CRÉATION DE SCRIPTS PUBLICITAIRES
  // ============================================
  document.createElement = function(tagName, options) {
    var element = originalCreateElement(tagName, options);
    if (typeof tagName === 'string' && tagName.toLowerCase() === 'script') {
      var originalSetAttribute = element.setAttribute.bind(element);
      element.setAttribute = function(name, value) {
        if (name === 'src' && typeof value === 'string') {
          var adDomains = ['doubleclick.net', 'googlesyndication.com', 'adservice.google.com', 'amazon-adsystem.com', 'facebook.net'];
          var isAd = adDomains.some(function(d) { return value.indexOf(d) !== -1; });
          if (isAd) {
            // Simuler un échec de chargement propre
            setTimeout(function() {
              if (element.onerror) {
                element.onerror(new Event('error'));
              }
            }, 0);
            return; // Ne pas définir le src
          }
        }
        return originalSetAttribute(name, value);
      };
    }
    return element;
  };

  // ============================================
  // 5. COMMUNICATION AVEC LE CONTENT SCRIPT
  // ============================================

  // Écouter les messages du content script (ISOLATED world)
  window.addEventListener('message', function(event) {
    if (event.source !== window) return;
    if (!event.data || event.data.source !== 'ariadblock-content') return;

    var msg = event.data;
    switch (msg.type) {
      case 'PING':
        window.postMessage({
          source: 'ariadblock-page-hook',
          type: 'PONG',
          timestamp: Date.now()
        }, '*');
        break;
      case 'GET_STATUS':
        window.postMessage({
          source: 'ariadblock-page-hook',
          type: 'STATUS',
          active: true,
          stealth: true,
          url: window.location.href
        }, '*');
        break;
    }
  });

  // Fonction pour notifier le background via le content script
  function notifyBackground(type, data) {
    window.postMessage({
      source: 'ariadblock-page-hook',
      type: type,
      data: data || {},
      timestamp: Date.now()
    }, '*');
  }

  // Notifier que le hook est prêt
  notifyBackground('PAGE_HOOK_READY', {
    url: window.location.href,
    userAgent: navigator.userAgent,
    webdriver: navigator.webdriver
  });

  // ============================================
  // 6. MASQUER LES ÉLÉMENTS CACHÉS PAR LE CONTENT SCRIPT
  // ============================================

  // Hook sur getComputedStyle pour retourner des valeurs cohérentes
  window.getComputedStyle = function(element, pseudoElt) {
    var styles = originalGetComputedStyle(element, pseudoElt);
    return new Proxy(styles, {
      get: function(target, prop) {
        // Si l'élément a été marqué comme caché par notre content script
        if (element && element.__ariAdBlockHidden === true) {
          if (prop === 'display') return 'none';
          if (prop === 'visibility') return 'hidden';
          if (prop === 'opacity') return '0';
          if (prop === 'height') return '0px';
          if (prop === 'width') return '0px';
          if (prop === 'position') return 'absolute';
          if (prop === 'left') return '-9999px';
        }
        var value = target[prop];
        if (typeof value === 'function') {
          return value.bind(target);
        }
        return value;
      }
    });
  };

  // ============================================
  // 7. PROTECTION CONTRE removeChild
  // ============================================
  Element.prototype.removeChild = function(child) {
    if (child && child.__ariAdBlockElement === true) {
      // Ne pas supprimer réellement, juste cacher
      try {
        child.style.display = 'none';
        child.style.visibility = 'hidden';
      } catch (e) {}
      return child;
    }
    return originalRemoveChild.call(this, child);
  };

  // ============================================
  // 8. NETTOYAGE DES TRACES
  // ============================================
  try {
    // Restaurer navigator.plugins si vide (signe d'automatisation)
    if (navigator.plugins && navigator.plugins.length === 0) {
      Object.defineProperty(navigator, 'plugins', {
        get: function() {
          return [
            { name: 'Chrome PDF Plugin', filename: 'internal-pdf-viewer', description: 'Portable Document Format', length: 1 },
            { name: 'Chrome PDF Viewer', filename: 'mhjfbmdgcfjbbpaeojofohoefgiehjai', description: '', length: 1 },
            { name: 'Native Client', filename: 'internal-nacl-plugin', description: '', length: 2 }
          ];
        },
        configurable: true
      });
    }
    // Masquer les langues si modifiées
    if (navigator.languages && navigator.languages.length === 0) {
      Object.defineProperty(navigator, 'languages', {
        get: function() { return ['fr-FR', 'fr', 'en-US', 'en']; },
        configurable: true
      });
    }
  } catch (e) {
    // Ignorer
  }

  // ============================================
  // 9. DÉTECTION DES TENTATIVES DE DÉTECTION D'ADBLOCK
  // ============================================

  // Intercepter les créations d'éléments de test souvent utilisés
  var originalAppendChild = Element.prototype.appendChild;
  Element.prototype.appendChild = function(child) {
    if (child && child.tagName === 'DIV') {
      var id = child.id || '';
      var className = child.className || '';
      var testString = (id + ' ' + className).toLowerCase();
      if (testString.indexOf('adblock') !== -1 || testString.indexOf('ad-block') !== -1 || testString.indexOf('banner-ad') !== -1) {
        // Marquer comme élément de test, ne pas l'ajouter réellement
        child.__ariAdBlockTest = true;
        return child;
      }
    }
    return originalAppendChild.call(this, child);
  };

  console.log('[AriAdBlock NG] Page-hook actif - Mode furtif engagé sur', window.location.hostname);

})();
