// Module anti-détection pour intercepter les requêtes XHR/fetch et modifier le DOM
(function() {
  // Intercepter les requêtes XHR
  const originalXHROpen = XMLHttpRequest.prototype.open;
  const originalXHRSend = XMLHttpRequest.prototype.send;

  XMLHttpRequest.prototype.open = function(method, url) {
    this._method = method;
    this._url = url;
    this._requestHeaders = {};
    originalXHROpen.apply(this, arguments);
  };

  XMLHttpRequest.prototype.send = function(body) {
    if (this._url) {
      // Vérifier si l'URL est dans la liste des domaines à bloquer
      const url = new URL(this._url);
      const TRACKING_DOMAINS = [
        'google-analytics.com',
        'googlesyndication.com',
        'doubleclick.net',
        'facebook.com',
        'tracker.com',
        'analytics.com',
        'adservice.google.com'
      ];

      if (TRACKING_DOMAINS.some(domain => url.hostname.includes(domain))) {
        console.log(`[Anti-Tracking] Bloqué XHR vers: ${url.href}`);
        this.abort();
        return;
      }
    }

    // Ajouter un en-tête personnalisé pour masquer le fait que nous sommes une extension
    this.setRequestHeader('X-Requested-With', 'XMLHttpRequest');
    originalXHRSend.apply(this, arguments);
  };

  // Intercepter les requêtes fetch
  const originalFetch = window.fetch;

  window.fetch = async function(resource, init) {
    const url = typeof resource === 'string' ? resource : resource.url;
    const urlObj = new URL(url);

    // Vérifier si l'URL est dans la liste des domaines à bloquer
    const TRACKING_DOMAINS = [
      'google-analytics.com',
      'googlesyndication.com',
      'doubleclick.net',
      'facebook.com',
      'tracker.com',
      'analytics.com',
      'adservice.google.com'
    ];

    if (TRACKING_DOMAINS.some(domain => urlObj.hostname.includes(domain))) {
      console.log(`[Anti-Tracking] Bloqué fetch vers: ${urlObj.href}`);
      return new Promise((resolve) => {
        resolve(new Response(null, { status: 403 }));
      });
    }

    // Ajouter un en-tête personnalisé pour masquer le fait que nous sommes une extension
    if (init && init.headers) {
      init.headers['X-Requested-With'] = 'XMLHttpRequest';
    } else if (init) {
      init.headers = { 'X-Requested-With': 'XMLHttpRequest' };
    } else {
      init = { headers: { 'X-Requested-With': 'XMLHttpRequest' } };
    }

    return originalFetch(resource, init);
  };

  // Modifier le DOM pour éviter la détection
  const originalCreateElement = document.createElement;

  document.createElement = function(tagName) {
    const element = originalCreateElement.apply(this, arguments);

    // Modifier les propriétés des éléments pour éviter la détection
    if (tagName.toLowerCase() === 'canvas') {
      const originalGetContext = element.getContext;
      element.getContext = function(type) {
        if (type === '2d') {
          const context = originalGetContext.apply(this, arguments);
          const originalGetImageData = context.getImageData;
          context.getImageData = function() {
            const imageData = originalGetImageData.apply(this, arguments);
            // Modifier légèrement les données pour éviter la détection
            for (let i = 0; i < imageData.data.length; i += 4) {
              imageData.data[i] += Math.floor(Math.random() * 3) - 1;
              imageData.data[i + 1] += Math.floor(Math.random() * 3) - 1;
              imageData.data[i + 2] += Math.floor(Math.random() * 3) - 1;
            }
            return imageData;
          };
          return context;
        }
        return originalGetContext.apply(this, arguments);
      };
    }

    return element;
  };

  // Intercepter les appels à navigator.sendBeacon
  const originalSendBeacon = navigator.sendBeacon;

  navigator.sendBeacon = function(url, data) {
    const urlObj = new URL(url);
    const TRACKING_DOMAINS = [
      'google-analytics.com',
      'googlesyndication.com',
      'doubleclick.net',
      'facebook.com',
      'tracker.com',
      'analytics.com',
      'adservice.google.com'
    ];

    if (TRACKING_DOMAINS.some(domain => urlObj.hostname.includes(domain))) {
      console.log(`[Anti-Tracking] Bloqué sendBeacon vers: ${urlObj.href}`);
      return false;
    }

    return originalSendBeacon.apply(this, arguments);
  };

  // Intercepter les appels à performance.now pour éviter la détection
  const originalPerformanceNow = performance.now;

  performance.now = function() {
    return originalPerformanceNow.apply(this, arguments) + Math.random() * 10;
  };

  // Masquer la présence de l'extension dans les en-têtes
  const originalSetRequestHeader = XMLHttpRequest.prototype.setRequestHeader;

  XMLHttpRequest.prototype.setRequestHeader = function(header, value) {
    if (header.toLowerCase() === 'sec-ch-ua' || header.toLowerCase() === 'sec-fetch-dest') {
      return;
    }
    originalSetRequestHeader.apply(this, arguments);
  };

  // Modifier les propriétés de l'objet navigator pour éviter la détection
  Object.defineProperty(navigator, 'webdriver', {
    get: () => false,
    configurable: true
  });

  // Modifier les propriétés de l'objet screen pour éviter la détection
  Object.defineProperty(screen, 'width', {
    get: () => screen.width + Math.floor(Math.random() * 5) - 2,
    configurable: true
  });

  Object.defineProperty(screen, 'height', {
    get: () => screen.height + Math.floor(Math.random() * 5) - 2,
    configurable: true
  });

  console.log('[Anti-Tracking] Page-hook chargé avec succès');
})();
