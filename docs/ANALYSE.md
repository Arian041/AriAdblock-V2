# **PHASE 1 R&D – Analyse Technique d'AriAdblock (MV3)**
*Version : 1.0*
*Date : <à compléter>*
*Analyste : <à compléter>*

---

## **1. Contexte & Objectifs**
### **1.1. Présentation du Projet**
AriAdblock est une extension de blocage de publicités, cookies et redirections pour navigateur, conçue pour :
- Bloquer les publicités (y compris sur YouTube).
- Supprimer les bannières de consentement aux cookies.
- Contourner les systèmes anti-adblock (ex. Twitch).
- Protéger la vie privée via des règles DNR (Declarative Net Request) et des hashes pour SponsorBlock.

**Technologie** : Manifest V3 (Chrome/Edge/Firefox compatible avec adaptations).
**Architecture** : Service Worker (background.js) + Content Scripts + Règles DNR statiques/dynamiques.

---

## **2. Analyse par Composant**

### **2.1. Manifest (`manifest.json`)**
#### **Points Forts**
✅ **MV3 Complet** :
- Utilisation de `declarativeNetRequest` et `declarativeNetRequestWithHostAccess` pour un blocage efficace sans `webRequestBlocking` (interdit en MV3).
- Règles DNR organisées en `rule_resources` (fichiers JSON externes pour modularité).
- Permissions minimales (`storage`, `activeTab`, `scripting`, `alarms`) sans surcharge.
- `default_locale: "fr"` requis pour la compatibilité avec `_locales/`.

✅ **Structure Modulaire** :
- Séparation claire des ressources (popup, options, content scripts).
- `web_accessible_resources` bien défini pour les scripts partagés (`lib/filters.js`, `lib/page-hook.js`).

✅ **Optimisations** :
- `run_at: "document_start"` pour les content scripts (blocage précoce des pubs).
- `all_frames: true` pour couvrir les iframes.

#### **Faiblesses & Risques**
⚠ **Permissions Étendues** :
- `host_permissions: ["<all_urls>"]` : Risque de rejet par les stores (nécessite justification claire dans la description).
- `scripting` : Permet l'injection dynamique de scripts (utile pour les cosmétiques, mais peut être abusé).

⚠ **Règles DNR Limitées** :
- Pas de gestion des `resourceTypes` avancés (ex. `beacon`, `ping` bloqués partiellement).
- Limite de 30 000 règles dynamiques (Chrome) → `MAX_DYNAMIC = 12 000` dans `background.js` (compromis performance/couverture).

⚠ **Absence de Fallback** :
- Pas de mécanisme de repli si les règles DNR échouent (ex. désactivation silencieuse en cas de conflit).

#### **Décisions**
✔ **À Garder** :
- Structure MV3 complète avec DNR.
- Organisation des `rule_resources` en fichiers externes (`filters/ruleset.json`, `filters/redirect_ruleset.json`).
- `default_locale: "fr"` pour la compatibilité.

❌ **À Rejeter/Améliorer** :
- **Supprimer `<all_urls>`** dans `host_permissions` → Remplacer par une liste blanche de domaines critiques (ex. `*.twitch.tv`, `*.youtube.com`).
- **Ajouter un fallback** pour les règles DNR (ex. désactiver le blocage si `chrome.declarativeNetRequest` n'est pas disponible).

---

### **2.2. Service Worker (`background.js`)**
#### **Points Forts**
✅ **Gestion des Règles Dynamiques** :
- Mise à jour automatique des règles EasyList/EasyPrivacy via `updateEasyLists()` (24h).
- Utilisation de `crypto.subtle.digest` pour hasher les IDs vidéo dans SponsorBlock (protection vie privée).

✅ **Contournement Anti-Adblock** :
- **Twitch** : Règles de session (`SESSION_RULE_BASE_ID`) pour autoriser les domaines critiques (ex. `gql.twitch.tv`, `ttvnw.net`) → Évite l'écran noir.
- **Pop-ups de redirection** : Fermeture automatique des onglets suspects (ex. `adf.ly`, `linkvertise.com`) avec délai de 1,2 s pour éviter les faux positifs.
- **YouTube** : Détection des classes `.ad-showing` et clic automatique sur le bouton "Passer l'annonce".

✅ **Statistiques** :
- Suivi des blocages par onglet (`chrome.storage.session`) et cumul global (`chrome.storage.sync`).
- Nettoyage automatique des stats à la fermeture de l'onglet.

✅ **Modularité** :
- Séparation des responsabilités :
  - `refreshSessionRules()` : Gestion des sites désactivés.
  - `refreshRulesets()` : Activation/désactivation des rulesets DNR.
  - `refreshTwitchProtect()` : Contournement anti-adblock pour Twitch.
  - `updateEasyLists()` : Mise à jour des règles dynamiques.

#### **Faiblesses & Risques**
⚠ **Complexité des Règles de Session** :
- Logique de `SESSION_RULE_BASE_ID` (100 000-199 999) et `TWITCH_SESSION_BASE` (300 000+) peut devenir ingérable à long terme.
- Risque de conflits si plusieurs extensions utilisent des plages similaires.

⚠ **Performances** :
- `updateEasyLists()` télécharge et parse **toutes les règles EasyList** à chaque mise à jour (24h). Peut impacter la RAM/CPU sur les machines low-end.
- Pas de cache local des règles EasyList → Téléchargement systématique.

⚠ **Gestion des Erreurs** :
- Peu de gestion des erreurs dans `fetchSponsorSegments()` (ex. timeout, réseau indisponible).
- Pas de mécanisme de retry pour les mises à jour de règles.

⚠ **Twitch** :
- La logique de `twitchAdSkip` (mode "saut des pubs m3u8") dépend du page-hook (`lib/page-hook.js`). Si ce script échoue, le contournement est incomplet.

#### **Décisions**
✔ **À Garder** :
- Architecture modulaire avec fonctions dédiées (`refreshSessionRules`, `refreshRulesets`, etc.).
- Utilisation de `withDnr()` pour éviter les courses conditionnelles.
- Contournement anti-adblock pour Twitch (indispensable pour les utilisateurs de la plateforme).

❌ **À Rejeter/Améliorer** :
- **Simplifier les plages d'IDs DNR** :
  - Utiliser des plages plus petites et documentées (ex. 100 000-100 100 pour les règles de session).
  - Ajouter un mécanisme de vérification des conflits (ex. `chrome.declarativeNetRequest.getSessionRules()` avant l'ajout).
- **Optimiser `updateEasyLists()`** :
  - **Ajouter un cache local** : Stocker les règles EasyList en local et ne les rafraîchir que si le fichier distant a changé (via `ETag` ou `Last-Modified`).
  - **Limiter la taille des règles** : Filtrer les règles inutiles (ex. celles ciblant des domaines non critiques).
  - **Paralléliser les téléchargements** : Utiliser `Promise.all` pour télécharger EasyList et EasyPrivacy en parallèle.
- **Améliorer la gestion des erreurs** :
  - Ajouter des timeouts et retries pour `fetchSponsorSegments()`.
  - Logger les erreurs critiques (ex. échec de mise à jour des règles).
- **Documenter les dépendances** :
  - Ajouter un commentaire dans `background.js` listant les domaines critiques pour Twitch (ex. `gql.twitch.tv`, `ttvnw.net`).

---

### **2.3. Content Scripts (`content.js`, `content/content.js`)**
#### **Points Forts**
✅ **Blocage Précoce** :
- Injection à `document_start` pour bloquer les pubs avant qu'elles ne chargent.
- Utilisation de `lib/filters.js` pour partager les sélecteurs cosmétiques entre le background et les content scripts.

✅ **Fonctionnalités Clés** :
- **YouTube** :
  - Détection des classes `.ad-showing` et clic automatique sur le bouton "Passer l'annonce".
  - Masquage des overlays publicitaires (`.ytp-ad-overlay-container`).
- **Cookies** :
  - Détection et masquage des bannières de consentement (via `lib/filters.js`).
  - Clic automatique sur les boutons "Tout refuser" (ex. "Reject All").
- **Twitch** :
  - Injection de CSS pour masquer les overlays publicitaires.
  - Contournement des sondes anti-adblock via le page-hook (`lib/page-hook.js`).

✅ **Performance** :
- Utilisation de `MutationObserver` pour détecter dynamiquement les éléments publicitaires (ex. overlays qui apparaissent après le chargement de la page).

#### **Faiblesses & Risques**
⚠ **Complexité du Code** :
- `content.js` (37 451 octets) et `content/content.js` (43 583 octets) sont très volumineux → Risque de bugs et de maintenance difficile.
- Logique de détection des pubs YouTube/Twitch mélangée avec le masquage des cookies.

⚠ **Dépendance au DOM** :
- Si le DOM est modifié par une extension tierce (ex. Dark Reader), les sélecteurs peuvent ne plus matcher.
- Pas de fallback si un élément publicitaire n'est pas détecté (ex. pubs générées dynamiquement via JavaScript).

⚠ **Sécurité** :
- Injection de CSS/JS arbitraire via `lib/filters.js` → Risque de XSS si un sélecteur malveillant est ajouté.
- Pas de sandboxing pour les scripts injectés.

#### **Décisions**
✔ **À Garder** :
- Injection à `document_start` pour un blocage précoce.
- Utilisation de `MutationObserver` pour les éléments dynamiques.
- Partage des sélecteurs via `lib/filters.js`.

❌ **À Rejeter/Améliorer** :
- **Découpler les fonctionnalités** :
  - Séparer la logique YouTube, Twitch et cookies dans des fichiers distincts (ex. `content/youtube.js`, `content/twitch.js`, `content/cookies.js`).
  - Utiliser un système de plugins pour ajouter des fonctionnalités sans alourdir `content.js`.
- **Optimiser les sélecteurs** :
  - Remplacer les sélecteurs génériques (`[class*="ad"]`) par des sélecteurs plus précis (ex. `div[data-ad-slot]`).
  - Ajouter des garde-fous pour éviter les faux positifs (ex. vérifier la taille de l'élément avant de le masquer).
- **Sécuriser les injections** :
  - Utiliser `chrome.scripting.executeScript` avec `world: "ISOLATED"` pour isoler les scripts injectés.
  - Valider les sélecteurs avant injection (ex. rejeter les sélecteurs contenant `javascript:`).

---
### **2.4. Librairie (`lib/filters.js`, `lib/page-hook.js`)**
#### **Points Forts**
✅ **Sélecteurs Cosmétiques** :
- `lib/filters.js` contient une liste exhaustive de sélecteurs pour :
  - Publicités génériques.
  - Bannières de cookies (OneTrust, Didomi, etc.).
  - Overlays Twitch/YouTube.
- Mots-clés pour les boutons "Tout refuser" (ex. "Reject All").

✅ **Page Hook pour Twitch** :
- `lib/page-hook.js` injecte du JavaScript dans le contexte de la page pour :
  - Contourner les sondes anti-adblock de Twitch.
  - Masquer les overlays publicitaires.

#### **Faiblesses & Risques**
⚠ **Maintenance** :
- `lib/filters.js` est un fichier monolithique de 11 313 octets → Difficile à maintenir.
- Les sélecteurs peuvent devenir obsolètes rapidement (ex. changement de structure DOM par les sites).

⚠ **Performance** :
- Injection de CSS/JS dans **toutes les pages** (`<all_urls>`) → Impact sur les performances des sites légitimes.
- Pas de mécanisme de cache pour les sélecteurs.

#### **Décisions**
✔ **À Garder** :
- Liste exhaustive des sélecteurs pour les bannières de cookies.
- `lib/page-hook.js` pour Twitch (indispensable pour le contournement anti-adblock).

❌ **À Rejeter/Améliorer** :
- **Modulariser `lib/filters.js`** :
  - Séparer les sélecteurs par catégorie (ex. `filters/cosmetics.js`, `filters/cookies.js`, `filters/youtube.js`).
  - Utiliser un système de plugins pour ajouter des sélecteurs personnalisés.
- **Optimiser les injections** :
  - Ne charger `lib/filters.js` que sur les domaines ciblés (ex. `twitch.tv`, `youtube.com`).
  - Utiliser `chrome.scripting.executeScript` avec `target: {tabId}` pour limiter la portée.
- **Ajouter un système de mise à jour des sélecteurs** :
  - Charger les sélecteurs depuis un endpoint distant (ex. GitHub) pour les maintenir à jour.

---
### **2.5. Règles DNR (`filters/ruleset.json`, `filters/redirect_ruleset.json`)**
#### **Points Forts**
✅ **Modularité** :
- Règles statiques organisées en fichiers JSON externes.
- `ruleset.json` : Règles de blocage standard (ex. `||doubleclick.net^`).
- `redirect_ruleset.json` : Règles de redirection (ex. bloquer les trackers).

✅ **Couverture** :
- Règles pour bloquer les pubs YouTube, les trackers de cookies, et les redirections agressives (ex. `adf.ly`).

#### **Faiblesses & Risques**
⚠ **Maintenance** :
- Les règles DNR statiques peuvent devenir obsolètes rapidement (ex. nouveaux domaines de pubs).
- Pas de mécanisme de mise à jour automatique (contrairement à EasyList).

⚠ **Complexité** :
- `ruleset.json` (19 940 octets) et `redirect_ruleset.json` (7 630 octets) sont volumineux → Peut impacter les performances de Chrome.

#### **Décisions**
✔ **À Garder** :
- Organisation en fichiers JSON externes pour une maintenance facile.

❌ **À Rejeter/Améliorer** :
- **Automatiser la mise à jour des règles DNR** :
  - Télécharger les règles depuis un endpoint (ex. GitHub) à l'installation ou au démarrage.
  - Utiliser un système de diff pour ne mettre à jour que les règles modifiées.
- **Optimiser la taille des fichiers** :
  - Supprimer les règles redondantes ou obsolètes.
  - Utiliser des expressions régulières compactes (ex. `||*^` au lieu de lister tous les domaines).

---
### **2.6. Autres Composants**
#### **Popup & Options (`popup/`, `options/`)**
✅ **Points Forts** :
- Interface utilisateur simple et intuitive.
- Permet de désactiver le blocage par site (`disabledSites`).

⚠ **Faiblesses** :
- Pas de documentation intégrée pour expliquer les options avancées (ex. "Twitch Protect").
- Pas de système de feedback pour les utilisateurs (ex. rapport de bugs).

✔ **À Améliorer** :
- Ajouter une documentation contextuelle (ex. tooltip sur "Twitch Protect").
- Intégrer un système de logs pour aider au débogage.

---
## **3. Synthèse des Forces & Faiblesses**

| **Catégorie**          | **Forces**                                                                 | **Faiblesses**                                                                 |
|------------------------|----------------------------------------------------------------------------|---------------------------------------------------------------------------------|
| **Architecture MV3**   | DNR, modularité, séparation des responsabilités.                          | Complexité des règles de session, dépendance à `<all_urls>`.                   |
| **Background.js**      | Gestion avancée des règles dynamiques, contournement anti-adblock.        | Code complexe, pas de cache pour EasyList, gestion des erreurs limitée.        |
| **Content Scripts**    | Blocage précoce, détection dynamique, fonctionnalités YouTube/Twitch.     | Code monolithique, dépendance au DOM, risques de faux positifs.                |
| **Librairie**          | Sélecteurs cosmétiques exhaustifs, page-hook pour Twitch.                  | Fichiers monolithiques, maintenance difficile, impact performance.            |
| **Règles DNR**         | Modularité, couverture étendue.                                            | Maintenance manuelle, taille des fichiers.                                     |
| **Interface**          | Simple et intuitive.                                                       | Manque de documentation et de feedback utilisateur.                            |

---
## **4. Recommandations Prioritaires**

### **🔴 Hautes Priorités (Bloquant pour la PHASE 2)**
1. **Supprimer `<all_urls>` dans `host_permissions`** :
   - Remplacer par une liste blanche de domaines critiques (ex. `*.twitch.tv`, `*.youtube.com`, `*.doubleclick.net`).
   - *Impact* : Réduction des risques de rejet par les stores.

2. **Optimiser `updateEasyLists()`** :
   - Ajouter un cache local (via `chrome.storage.local`) pour éviter de télécharger les règles à chaque mise à jour.
   - Utiliser `Promise.all` pour paralléliser les téléchargements.
   - *Impact* : Réduction de la consommation CPU/RAM.

3. **Simplifier les plages d'IDs DNR** :
   - Documenter et réduire les plages (ex. 100 000-100 100 pour les règles de session).
   - Ajouter un mécanisme de vérification des conflits.
   - *Impact* : Meilleure maintenabilité.

### **🟡 Moyennes Priorités (Améliorations)**
4. **Modulariser `lib/filters.js` et `content.js`** :
   - Séparer les sélecteurs par catégorie (cosmétiques, cookies, YouTube, Twitch).
   - Utiliser des plugins pour ajouter des fonctionnalités.
   - *Impact* : Code plus maintenable.

5. **Améliorer la gestion des erreurs** :
   - Ajouter des timeouts et retries pour `fetchSponsorSegments()`.
   - Logger les erreurs critiques dans `background.js`.
   - *Impact* : Meilleure robustesse.

6. **Sécuriser les injections de scripts** :
   - Utiliser `chrome.scripting.executeScript` avec `world: "ISOLATED"`.
   - Valider les sélecteurs avant injection.
   - *Impact* : Réduction des risques XSS.

### **🟢 Basses Priorités (Optimisations)**
7. **Automatiser la mise à jour des règles DNR** :
   - Télécharger les règles depuis un endpoint (ex. GitHub) à l'installation.
   - *Impact* : Maintenance simplifiée.

8. **Ajouter un système de feedback utilisateur** :
   - Intégrer un bouton "Signaler un bug" dans l'interface.
   - *Impact* : Meilleure expérience utilisateur.

9. **Documenter les dépendances critiques** :
   - Ajouter un commentaire dans `background.js` listant les domaines critiques pour Twitch.
   - *Impact* : Meilleure maintenabilité.

---
## **5. Ce Qu'on Garde / Ce Qu'on Rejette**

| **À Garder**                                                                 | **À Rejeter/Améliorer**                                                                 |
|------------------------------------------------------------------------------|-----------------------------------------------------------------------------------------|
| Architecture MV3 complète avec DNR.                                          | `<all_urls>` dans `host_permissions`.                                                  |
| Règles DNR organisées en fichiers JSON externes.                             | Complexité des règles de session (plages d'IDs).                                        |
| Contournement anti-adblock pour Twitch (indispensable).                      | Pas de cache pour EasyList → Téléchargement systématique.                              |
| Injection à `document_start` pour un blocage précoce.                        | Code monolithique dans `content.js` et `lib/filters.js`.                               |
| Utilisation de `MutationObserver` pour les éléments dynamiques.              | Pas de gestion des erreurs dans `fetchSponsorSegments()`.                               |
| Sélecteurs cosmétiques exhaustifs pour les bannières de cookies.             | Dépendances au DOM → Risque de faux positifs.                                           |
| Statistiques de blocage par onglet et cumul global.                          | Pas de système de fallback si les règles DNR échouent.                                  |
| Page-hook pour Twitch (`lib/page-hook.js`).                                  | Maintenance manuelle des règles DNR statiques.                                          |

---
## **6. Roadmap pour la PHASE 2 (Implémentation)**
1. **Semaine 1** :
   - Supprimer `<all_urls>` dans `host_permissions`.
   - Optimiser `updateEasyLists()` (cache local + parallélisation).
   - Simplifier les plages d'IDs DNR.

2. **Semaine 2** :
   - Modulariser `lib/filters.js` et `content.js`.
   - Améliorer la gestion des erreurs dans `background.js`.
   - Sécuriser les injections de scripts.

3. **Semaine 3** :
   - Automatiser la mise à jour des règles DNR.
   - Ajouter un système de feedback utilisateur.
   - Documenter les dépendances critiques.

4. **Semaine 4** :
   - Tests de performance (CPU/RAM) après optimisations.
   - Tests de compatibilité (Chrome, Edge, Firefox).
   - Préparation pour la soumission aux stores.

---
## **7. Annexes**
### **7.1. Outils Recommandés**
- **Analyse de performance** : Chrome DevTools (onglet "Performance"), Lighthouse.
- **Tests de compatibilité** : BrowserStack, LambdaTest.
- **Maintenance des règles** : Script Python pour générer les fichiers DNR à partir de listes publiques (ex. EasyList).

### **7.2. Références**
- [Chrome Extensions Manifest V3](https://developer.chrome.com/docs/extensions/mv3/)
- [Declarative Net Request](https://developer.chrome.com/docs/extensions/reference/declarativeNetRequest/)
- [SponsorBlock API](https://sponsor.ajay.app/)

---
**Fin du rapport**
*Prochaine étape : Validation par le chef de projet avant passage à la PHASE 2 (implémentation).*
