// ==UserScript==
// @name         Cosmetic Filters & YouTube Redirect
// @namespace    http://tampermonkey.net/
// @version      1.0
// @description  Applique des filtres cosmétiques, gère les cookies et redirige YouTube vers Invidious
// @author       Dev Expert Senior
// @match        *://*/*
// @match        *://youtube.com/*
// @match        *://www.youtube.com/*
// @match        *://youtu.be/*
// @grant        none
// @connect      *
// ==/UserScript==

(function() {
    'use strict';

    // ======================
    // 1. REDIRECTION YOUTUBE
    // ======================
    const redirectYouTube = () => {
        const currentUrl = window.location.href;
        if (currentUrl.includes('youtube.com') || currentUrl.includes('youtu.be')) {
            // Utilisation d'une regex pour extraire l'ID vidéo de manière robuste
            const videoIdMatch = currentUrl.match(/(?:v=|\/)([^&]+)/);
            if (videoIdMatch && videoIdMatch[1]) {
                const videoId = videoIdMatch[1];
                const invidiousInstance = 'https://invidious.flokinet.to'; // Instance Invidious configurable
                window.location.replace(`${invidiousInstance}/watch?v=${videoId}`);
            }
        }
    };

    // Exécuter la redirection au chargement de la page
    redirectYouTube();

    // ======================
    // 2. GESTION DES COOKIES
    // ======================
    const cookieManager = {
        // Liste des cookies à bloquer/supprimer
        blockedCookies: [
            'YSC', // YouTube recommendations tracking
            'PREF', // YouTube preferences
            'VISITOR_INFO1_LIVE', // YouTube tracking
            '__Secure-YOUTUBE_API_KEY', // API key
            'SID', // Session ID
            'SSID', // Session ID
            'HSID' // Session ID
        ],

        // Supprimer les cookies bloqués
        removeBlockedCookies: () => {
            cookieManager.blockedCookies.forEach(cookieName => {
                document.cookie = `${cookieName}=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;`;
            });
        },

        // Modifier les cookies pour limiter le tracking
        modifyTrackingCookies: () => {
            document.cookie = 'CONSENT=PENDING+1; expires=Fri, 01 Jan 2038 00:00:00 UTC; path=/';
            document.cookie = 'NID=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/';
        }
    };

    // Exécuter la gestion des cookies au chargement
    cookieManager.removeBlockedCookies();
    cookieManager.modifyTrackingCookies();

    // ======================
    // 3. FILTRES COSMÉTIQUES
    // ======================
    const applyCosmeticFilters = () => {
        // Styles CSS à injecter
        const style = document.createElement('style');
        style.textContent = `
            /* Masquage des éléments YouTube non essentiels */
            #related, #comments, #secondary-info, #top-level-buttons-computed,
            ytd-comment-renderer, ytd-reel-player-renderer, ytd-guide-renderer,
            tp-yt-paper-tab, ytd-thumbnail, ytd-rich-item-renderer,
            ytd-video-primary-info-renderer #top-level-buttons-computed,
            ytd-video-secondary-info-renderer #description,
            ytd-video-secondary-info-renderer #subscribe-button,
            ytd-video-renderer:not(#player),
            ytd-rich-section-renderer, ytd-item-section-renderer,
            ytd-playlist-panel-renderer, ytd-feed-filter-chip-bar-renderer,
            ytd-notification-topbar-button-renderer, ytd-topbar-menu-button-renderer,
            ytd-masthead, ytd-rich-grid-renderer, ytd-rich-grid-media,
            ytd-video-meta-block, ytd-playlist-video-list-renderer,
            ytd-playlist-header-renderer, ytd-video-owner-renderer {
                display: none !important;
            }

            /* Style personnalisé pour le fond */
            body {
                background-color: #f5f5f5 !important;
                font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif !important;
            }

            /* Style pour les liens */
            a {
                color: #1a73e8 !important;
                text-decoration: none !important;
            }

            /* Style pour les boutons */
            button, ytd-button-renderer {
                background-color: #f1f3f4 !important;
                border: 1px solid #dadce0 !important;
            }
        `;
        document.head.appendChild(style);
    };

    // Appliquer les filtres immédiatement
    applyCosmeticFilters();

    // Réappliquer les filtres si de nouveaux éléments sont ajoutés (MutationObserver)
    const observer = new MutationObserver(() => {
        applyCosmeticFilters();
    });
    observer.observe(document.body, {
        childList: true,
        subtree: true,
        attributes: false,
        characterData: false
    });
})();
