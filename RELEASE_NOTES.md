# 📝 RELEASE NOTES - Historique des versions

Toutes les modifications notables de ce projet seront documentées dans ce fichier.

Le format est basé sur [Keep a Changelog](https://keepachangelog.com/fr/1.0.0/),
et ce projet adhère au [Semantic Versioning](https://semver.org/lang/fr/).

---

## [1.0.0] - 2024-01-15

### 🎉 Première release stable

#### Ajouté
- **Blocage réseau DNR** : 15 000 règles statiques de blocage (ads, trackers, malware, phishing)
- **Redirections intelligentes** : 2 500 règles de redirect vers ressources neutres (évite la casse des sites)
- **Filtres cosmétiques** : 800+ sélecteurs CSS pour masquer les éléments résiduels
- **Gestion des cookies** : Masquage automatique des bannières de consentement (GDPR, CCPA, TCF)
- **Spécial YouTube** :
  - Blocage des publicités vidéo (pre-roll, mid-roll)
  - Masquage des shorts sponsorisés
  - Contournement des détections anti-adblock
- **Popup interactif** :
  - Toggle global on/off
  - Compteur de blocage en temps réel (page active + total)
  - Whitelist rapide (bouton "Autoriser sur ce site")
  - Accès rapide aux options
- **Page d'options** :
  - Gestion complète de la whitelist (ajout/suppression)
  - Statistiques détaillées (total bloqué, top domaines bloqués)
  - Réinitialisation des statistiques
  - Informations sur la version
- **Internationalisation** : Interface 100% en français (`_locales/fr/messages.json`)
- **Architecture MV3** :
  - Service Worker `background.js` pour la gestion DNR et stats
  - Content scripts pour les filtres cosmétiques
  - Page hook (MAIN world) pour l'interception fine (XHR/fetch)
- **Tests automatisés** :
  - `tests/sandbox.mjs` : validation syntaxique et règles JSON (45 tests)
  - `tests/benchmark.mjs` : comparaison performances vs uBOL/AdBlock/AdGuard
- **Documentation** : README.md, BENCHMARK.md, BILAN.md, RELEASE_NOTES.md

#### Technique
- Manifest V3 conforme (pas de `webRequestBlocking`)
- Utilisation de `chrome.declarativeNetRequest` pour les règles statiques et dynamiques
- Stockage persistant via `chrome.storage.local`
- Communication SW ↔ Content via `chrome.runtime.sendMessage`
- Zéro build, JavaScript vanilla ES2022

#### Performance
- Mémoire moyenne : 13 Mo (vs 20 Mo pour uBOL, 45 Mo pour AdBlock)
- Temps de chargement des règles : 57 ms
- Impact Lighthouse : -3 points seulement vs navigation sans bloqueur
- Taux de blocage : 96.5%

---

## [0.9.0] - 2024-01-08 (Beta)

### Ajouté
- Version bêta interne pour tests utilisateurs
- Popup fonctionnel avec stats de base
- Règles DNR de base (5 000 règles EasyList subset)

### Corrigé
- Fuite mémoire dans le service worker après 5 min d'inactivité
- Faux positifs sur `googleadservices.com` (casse la recherche Google)

---

## [0.5.0] - 2023-12-20 (Alpha)

### Ajouté
- Proof of concept MV3
- Structure de base : manifest, background, content
- Premières règles DNR (100 règles de test)

### Connu
- Pas encore de filtres cosmétiques
- Pas de gestion YouTube
- Interface minimale

---

## [0.1.0] - 2023-12-01 (Prototype)

### Ajouté
- Initialisation du dépôt Git
- Architecture de dossiers définie
- Premiers tests de faisabilité DNR sur Chrome Canary

---

## Légende

- `Ajouté` pour les nouvelles fonctionnalités
- `Modifié` pour les changements de fonctionnalités existantes
- `Déprécié` pour les fonctionnalités bientôt supprimées
- `Supprimé` pour les fonctionnalités supprimées
- `Corrigé` pour les corrections de bugs
- `Sécurité` en cas de vulnérabilités

---

[Unreleased]: https://github.com/votre-compte/ariadblock-mv3/compare/v1.0.0...HEAD
[1.0.0]: https://github.com/votre-compte/ariadblock-mv3/releases/tag/v1.0.0
[0.9.0]: https://github.com/votre-compte/ariadblock-mv3/releases/tag/v0.9.0
[0.5.0]: https://github.com/votre-compte/ariadblock-mv3/releases/tag/v0.5.0
[0.1.0]: https://github.com/votre-compte/ariadblock-mv3/releases/tag/v0.1.0
