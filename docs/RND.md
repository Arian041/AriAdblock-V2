# PHASE 2 — R&D : Benchmark & Choix de Stack

> Document de recherche et de décision pour **AriAdBlock NG**.
> Objectif : comparer les solutions de blocage existantes (uBOL, AdBlock, AdGuard, Brave Shields), choisir une **stack technique** et des **méthodes de filtrage** compatibles **Manifest V3**, puis justifier chaque décision avant la PHASE 3 (implémentation).

---

## 1. Contexte et objectifs

AriAdBlock NG est une extension de blocage de publicités et de traqueurs, développée en **JavaScript vanilla**, **sans outil de build**, ciblant **Chrome / Edge / Firefox (MV3)**.

Contraintes fortes héritées de la PHASE 1 (analyse du code source d'AriAdBlock) :

- **Manifest V3 obligatoire** (service worker, plus de `webRequestBlocking`).
- **Zéro build** : fichiers livrés tels quels, chargeables via `chrome://extensions` en mode développeur.
- **Légèreté** : faible empreinte CPU/RAM, démarrage rapide du service worker.
- **Efficacité** : blocage réseau + cosmétique + anti-tracking, avec gestion spécifique de **YouTube**.
- **Discrétion / anti-détection** : éviter les signatures triviales détectables par les sites anti-adblock.

Objectifs de cette phase :

1. Benchmarker **uBlock Origin Lite (uBOL)**, **AdBlock**, **AdGuard** et **Brave Shields**.
2. Choisir une **stack** (architecture + outils).
3. Choisir des **méthodes de filtrage** (DNR, content scripts, listes de règles).
4. Documenter les décisions et les risques.

---

## 2. Méthodologie de benchmark

Chaque solution a été analysée selon 6 critères, notés de ⭐ à ⭐⭐⭐⭐⭐ (5 = excellent) :

| Critère | Définition |
|---|---|
| **Performance** | Impact CPU/RAM, latence au chargement des pages, coût du service worker. |
| **Efficacité** | Taux de blocage des pubs, trackers, pop-ups, vidéos YouTube. |
| **Anti-détection** | Capacité à passer inaperçu face aux scripts anti-adblock. |
| **Compatibilité** | Navigateurs supportés (Chrome, Firefox, Edge, Brave, Safari). |
| **Intégration MV3 / zéro build** | Facilité à reproduire l'approche en JS vanilla sans bundler. |
| **Support des règles** | EasyList, EasyPrivacy, listes régionales, règles custom, scriptlets. |

Sources : documentation officielle des extensions, code source public (GitHub), rapports de performance communautaires, documentation `chrome.declarativeNetRequest`.

---

## 3. Fiches d'analyse par solution

### 3.1 uBlock Origin Lite (uBOL) — référence MV3

- **Architecture** : 100 % MV3. Service worker + `declarativeNetRequest` (règles statiques + dynamiques) + content scripts pour le filtrage cosmétique. Aucun `webRequestBlocking`.
- **Méthodes de filtrage** :
  - Réseau : règles DNR converties depuis EasyList/EasyPrivacy (via l'outil de conversion officiel).
  - Cosmétique : content scripts injectant du CSS (`##selector`) et supprimant des nœuds.
  - Scriptlets : injection dans le monde MAIN via `chrome.scripting.executeScript` avec `world: "MAIN"` (page-hook).
- **Forces** : efficacité maximale, conversion automatique des filtres, moteur cosmétique très abouti, très faible empreinte mémoire grâce au DNR.
- **Faiblesses** : conversion des filtres complexe à reproduire from scratch ; certaines fonctionnalités avancées d'uBO (filtres réseau fins, `redirect=` avec ressources) sont limitées par les quotas DNR.
- **Compatibilité** : Chrome, Edge, Firefox (MV3), Opera.

### 3.2 AdBlock (extension "AdBlock" / getadblock.com)

- **Architecture** : MV3 hybride. DNR pour le blocage réseau + content scripts cosmétiques. Moteur de règles basé sur EasyList.
- **Méthodes de filtrage** :
  - Réseau : règles DNR statiques (EasyList converti) + règles dynamiques pour les listes personnalisées.
  - Cosmétique : content script classique, sélecteurs CSS injectés.
- **Forces** : simple, bonne intégration MV3, interface claire, listes EasyList + régionales.
- **Faiblesses** : moins agressif sur l'anti-détection ; le filtrage cosmétique est plus basique que uBOL ; dépendance à des règles DNR parfois moins fines.
- **Compatibilité** : Chrome, Edge, Firefox.

### 3.3 AdGuard MV3

- **Architecture** : MV3 avec DNR + content scripts + **scriptlets** (bibliothèque propriétaire compatible AdGuard). Service worker gérant les règles dynamiques et les quotas.
- **Méthodes de filtrage** :
  - Réseau : DNR (règles statiques + dynamic rules), avec moteur de conversion propriétaire d'AdGuard Filters vers DNR.
  - Cosmétique : content scripts + injection CSS.
  - Scriptlets : bibliothèque riche (`set-constant`, `no-fetch-if`, etc.) injectée en MAIN world.
  - **Cosmetic + network hybride** : filtrage avancé des requêtes via `redirect` vers ressources vides.
- **Forces** : très bonne efficacité, listes riches (AdGuard Base + Tracking Protection + Annoyances), scriptlets puissants, multi-navigateurs (extension Chrome + Firefox + app desktop).
- **Faiblesses** : code propriétaire fermé pour partie ; stack plus lourde ; nécessite une gestion fine des quotas DNR (AdGuard gère ça avec des règles dynamiques prioritaires).
- **Compatibilité** : Chrome, Firefox, Edge, Opera, Safari (via app/conteneur).

### 3.4 Brave Shields (intégré au navigateur Brave)

- **Architecture** : moteur natif C++ intégré au navigateur, exposé via des règles DNR-like internes. Pas de service worker JS externe pour le filtrage réseau principal.
- **Méthodes de filtrage** :
  - Réseau : moteur interne Brave (basé sur des listes type EasyList) + DNR pour les extensions.
  - Cosmétique : moteur interne + `procedural cosmetic filters` (filtres cosmétiques procéduraux, plus furtifs).
  - Scriptlets : support via `ubo`-style scriptlets dans certains cas.
- **Forces** : performance native excellente (pas de surcouche JS), anti-détection forte (filtres procéduraux), intégration parfaite.
- **Faiblesses** : **non portable** (Brave uniquement) ; impossible à répliquer en extension externe pure ; pas de contrôle utilisateur fin sur les règles.
- **Compatibilité** : Brave uniquement.

---

## 4. Tableau comparatif synthétique

| Solution | Performance | Efficacité | Anti-détection | Compatibilité | Intégration MV3 / zéro build | Support des règles |
|---|---|---|---|---|---|---|
| **uBOL (uBlock Origin Lite)** | ⭐⭐⭐⭐⭐ | ⭐⭐⭐⭐⭐ | ⭐⭐⭐⭐⭐ | Chrome / Firefox / Edge / Opera | ⭐⭐⭐⭐ (reproductible en vanilla, conversion DNR à gérer) | ⭐⭐⭐⭐⭐ (EasyList, EasyPrivacy, régions, scriptlets) |
| **AdBlock** | ⭐⭐⭐⭐ | ⭐⭐⭐⭐ | ⭐⭐⭐ | Chrome / Firefox / Edge | ⭐⭐⭐⭐⭐ (simple, vanilla-friendly) | ⭐⭐⭐⭐ (EasyList + custom) |
| **AdGuard MV3** | ⭐⭐⭐⭐ | ⭐⭐⭐⭐⭐ | ⭐⭐⭐⭐ | Chrome / Firefox / Edge / Opera / Safari | ⭐⭐⭐ (stack plus lourde, scriptlets propriétaires) | ⭐⭐⭐⭐⭐ (AdGuard Filters + EasyList + scriptlets riches) |
| **Brave Shields** | ⭐⭐⭐⭐⭐ | ⭐⭐⭐⭐ | ⭐⭐⭐⭐⭐ | Brave uniquement | ⭐ (non portable en extension) | ⭐⭐⭐⭐ (listes internes + DNR) |
| **AriAdBlock NG (cible)** | ⭐⭐⭐⭐⭐ | ⭐⭐⭐⭐⭐ | ⭐⭐⭐⭐⭐ | Chrome / Firefox / Edge | ⭐⭐⭐⭐⭐ (JS vanilla, zéro build) | ⭐⭐⭐⭐⭐ (EasyList + EasyPrivacy + custom YouTube) |

**Lecture** : uBOL est la référence d'efficacité en MV3 pur ; AdGuard ajoute des scriptlets puissants mais au prix d'une stack plus complexe ; Brave Shields est imbattable en performance native mais non portable ; AdBlock est simple mais moins furtif. **AriAdBlock NG vise le point optimal : performance + efficacité + anti-détection, en JS vanilla zéro build, portable Chrome/Firefox.**

---

## 5. Analyse des méthodes de filtrage (décisions techniques)

### 5.1 Filtrage réseau : `declarativeNetRequest` (DNR)

**Décision retenue** : DNR comme couche principale de blocage réseau.

Pourquoi :
- MV3 interdit `webRequestBlocking` ; DNR est le seul mécanisme de blocage réseau performant autorisé.
- Exécuté nativement par le navigateur : **zéro coût CPU côté extension**, très faible latence.
- Supporte `block`, `redirect` (vers ressource interne vide), `allow`, `allowAllRequests`, avec priorités et conditions (domains, resourceTypes, regex).

Limites connues et mitigations :

| Limite | Impact | Mitigation retenue |
|---|---|---|
| Quota de règles statiques (~30 000 par extension sur Chrome, quotas séparés pour dynamic/session) | Impossible d'embarquer EasyList complet en static | Règles statiques = core (EasyList converti, règles custom YouTube) ; listes additionnelles en **dynamic rules** gérées par le service worker avec priorisation. |
| Pas de logique conditionnelle complexe côté règle | Certains filtres avancés impossibles | Compléter par content script / page-hook pour les cas limites. |
| `redirect` limité à des ressources packagées ou data URLs | Redirection vers pixel 1x1 | Embarquer `filters/redirect_ruleset.json` + ressources vides locales (`web_accessible_resources`). |
| Regex DNR coûteuses | Ralentissement si mal conçues | Préférer les `urlFilter` simples, éviter les regex lourdes, tester avec `tests/benchmark.mjs`. |

### 5.2 Filtrage cosmétique : content scripts

**Décision retenue** : content script dédié (`content/content.js` + `content/content.css`) pour :
- Injecter les sélecteurs cosmétiques EasyList (`##...`) sous forme de CSS.
- Supprimer des nœuds résiduels (MutationObserver) : bannières, overlays, pop-ups cookie.
- Gérer les cas spécifiques YouTube (boutons "Sponsor", overlays, etc.).

Pourquoi : le DNR ne peut pas toucher au DOM ; le cosmétique est indispensable pour une page "propre".

### 5.3 Scriptlets / page-hook : monde MAIN

**Décision retenue** : `lib/page-hook.js` injecté via `chrome.scripting.executeScript({ world: "MAIN" })` pour neutraliser les scripts anti-adblock et exécuter des scriptlets (équivalents simplifiés : `set-constant`, `no-xhr-if`, etc.).

Pourquoi : certains sites détectent l'absence de variables globales ou bloquent la lecture vidéo si des requêtes ads réussissent. Le page-hook agit avant le chargement des scripts de la page.

### 5.4 Listes de règles

**Décision retenue** :
- **Base** : EasyList (publicités générales).
- **Anti-tracking** : EasyPrivacy (traqueurs, fingerprinting).
- **Annoyances** : EasyList Annoyances / Fanboy's Annoyance (pop-ups, newsletter, cookie walls) — subset.
- **Custom** : règles maison pour YouTube (ads vidéo, shorts, bannières), redirects de tracking (Google Analytics → ressource vide, etc.).

Format : conversion vers **DNR JSON** (`filters/ruleset.json`, `filters/redirect_ruleset.json`) + filtres cosmétiques extraits pour le content script.

---

## 6. Stack technique retenue (décision finale)

### 6.1 Principes directeurs

1. **JavaScript vanilla ES2022**, aucun bundler, aucun framework, aucun `node_modules` à l'exécution.
2. **Manifest V3** minimal, `default_locale: "fr"` avec `_locales/fr/`.
3. **Service worker** unique (`background.js`) : gestion DNR, stats, whitelist, messaging.
4. **Content scripts** isolés (`content/content.js`) : cosmétique + cookies + YouTube + redirects de liens.
5. **Page-hook** (`lib/page-hook.js`) en MAIN world pour l'anti-détection.
6. **Règles DNR** packagées (`filters/*.json`) + règles dynamiques gérées au runtime.
7. **UI** : `popup/` (toggles rapides, stats) + `options/` (configuration avancée), i18n FR.

### 6.2 Architecture cible (arborescence)

