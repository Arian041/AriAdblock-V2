/**
 * Extension de filtrage et de personnalisation de contenu
 * Fonctionnalités :
 * - Filtres cosmétiques (masquage d'éléments, styles personnalisés)
 * - Gestion des cookies (blocage/autorisation)
 * - Spécificités YouTube (masquage de suggestions, redirections)
 * - Gestion des redirections conditionnelles
 */

// =============================================
// CONFIGURATION GLOBALE
// =============================================
const config = {
    // Filtres cosmétiques
    cosmeticFilters: {
        // Masquage d'éléments par sélecteur CSS
        selectors: [
            // YouTube
            '.ytd-ad-container, .video-ads, .ad-showing',
            '#secondary, #related, .ytd-watch-next-secondary-results-renderer',
            '#comments',
            '[data-ad-id], [data-yt3-video-id]',
            '.yt-social-share-buttons',
            '.ytd-reel-shelf-renderer, .ytd-rich-item-renderer',
            // Éléments de tracking généraux
            '.ad-container, .tracking-pixel',
            // Boutons de partage
            '.share-buttons'
        ]
    },

    // Règles de cookies
    cookieRules: {
        // Liste des cookies à bloquer (exemples)
        blockedCookies: [
            'ads', 'tracking', 'doubleclick', 'googlesyndication',
            'youtube_ads', 'youtube_tracking', 'session_id',
            'analytics', 'ga', 'gid'
        ],

        // Liste des cookies autorisés (exemples)
        allowedCookies: [
            'preferences', 'language', 'user_token', 'session'
        ]
    },

    // Règles de redirection
    redirectRules: {
        // Rediriger vers une page spécifique si l'URL contient certains mots
        conditions: [
            {
                pattern: /youtube\.com\/watch\?v=/,
                redirectTo: (url) => {
                    try {
                        const videoId = url.match(/v=([^&]+)/)[1];
                        return `https://www.youtube.com/embed/${videoId}?autoplay=1`;
                    } catch (e) {
                        console.error('Erreur dans la redirection YouTube:', e);
                        return null;
                    }
                }
            },
            {
                pattern: /google\.com\/search/,
                redirectTo: 'https://www.startpage.com/do/dsearch?query='
            },
            {
                pattern: /facebook\.com\/.*\/videos\//,
                redirectTo: (url) => {
                    try {
                        const videoId = url.match(/\/videos\/([^/?]+)/)[1];
                        return `https://www.facebook.com/watch/?v=${videoId}`;
                    } catch (e) {
                        console.error('Erreur dans la redirection Facebook:', e);
                        return null;
                    }
                }
            }
        ]
    }
};

// =============================================
// FONCTIONS PRINCIPALES
// =============================================

/**
 * Applique les filtres cosmétiques au DOM
 */
function applyCosmeticFilters() {
    // Créer et injecter les styles personnalisés
    const styleElement = document.createElement('style');
    styleElement.textContent = `
        /* Masquage des éléments YouTube */
        .ytd-ad-container,
        .video-ads,
        .ad-showing,
        #secondary,
        #related,
        .ytd-watch-next-secondary-results-renderer,
        #comments,
        [data-ad-id],
        [data-yt3-video-id],
        .yt-social-share-buttons,
        .ytd-reel-shelf-renderer,
        .ytd-rich-item-renderer,
        /* Masquage des éléments de tracking */
        .ad-container,
        .tracking-pixel,
        .share-buttons {
            display: none !important;
        }

        /* Style pour les vidéos YouTube */
        ytd-player {
            background-color: #000000 !important;
        }
    `;
    document.head.appendChild(styleElement);
}

/**
 * Gère les cookies bloqués et autorisés
 */
function manageCookies() {
    // Supprimer les cookies bloqués
    config.cookieRules.blockedCookies.forEach(cookieName => {
        const cookies = document.cookie.split(';');
        cookies.forEach(cookie => {
            const [name] = cookie.trim().split('=');
            if (name.includes(cookieName)) {
                document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;`;
            }
        });
    });

    // Vérifier les cookies autorisés
    const currentCookies = document.cookie.split(';').map(c => c.trim().split('=')[0]);
    config.cookieRules.allowedCookies.forEach(cookieName => {
        if (!currentCookies.includes(cookieName)) {
            console.warn(`Cookie autorisé manquant: ${cookieName}`);
        }
    });
}

/**
 * Gère les redirections conditionnelles
 */
function handleRedirects() {
    const currentUrl = window.location.href;

    for (const rule of config.redirectRules.conditions) {
        if (rule.pattern.test(currentUrl)) {
            try {
                const redirectUrl = typeof rule.redirectTo === 'function'
                    ? rule.redirectTo(currentUrl)
                    : rule.redirectTo;

                if (redirectUrl) {
                    window.location.href = redirectUrl;
                    return; // Arrêter après la première redirection applicable
                }
            } catch (error) {
                console.error('Erreur lors de la redirection:', error);
            }
        }
    }
}

// =============================================
// INITIALISATION
// =============================================

// Appliquer les filtres cosmétiques dès le chargement
applyCosmeticFilters();

// Gérer les cookies
manageCookies();

// Vérifier les redirections
handleRedirects();

// Écouter les changements de cookies
window.addEventListener('load', () => {
    const cookieObserver = new MutationObserver(() => {
        manageCookies();
    });
    cookieObserver.observe(document, { subtree: true, childList: true });
});
