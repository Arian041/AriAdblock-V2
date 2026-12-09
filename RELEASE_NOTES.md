# Release Notes – AriAdBlock

Toutes les notes de version d'**AriAdBlock**, classées par date et version.

---

## 📌 **Version 1.0.0** (2024-03-15)
**🎉 Première version stable !**

### ✨ **Nouveautés**
- **Blocage des publicités** : Suppression des bannières, pop-ups et vidéos auto-lancées.
- **Protection anti-tracking** : Blocage de Google Analytics, Facebook Pixel et autres trackers.
- **Compatibilité Chrome/Firefox** : Fonctionne sur Chrome, Firefox et les navigateurs basés sur Chromium.
- **Listes de filtres** : Utilisation des listes EasyList et EasyPrivacy.
- **Mode "Stealth"** : Masquage des requêtes suspectes pour éviter la détection.
- **Open-source** : Code source disponible sur [GitHub](https://github.com/ariadblock/ariadblock).

### 🐛 **Corrections de bugs**
- Correction d'un bug empêchant le blocage des publicités sur certains sites (ex: Reddit).
- Correction de la gestion des **requêtes CORS** pour éviter les erreurs de blocage.
- Correction de l'affichage du popup sur Firefox.

### 🔧 **Améliorations techniques**
- **Optimisation des listes de filtres** : Réduction de la taille des listes de 70% grâce à la compression.
- **Service Worker optimisé** : Temps de réponse réduit à 120ms.
- **Support des règles dynamiques** : Blocage des publicités injectées après le chargement de la page.

### 📦 **Packaging**
- Fichiers `.crx` pour Chrome disponibles sur [GitHub Releases](https://github.com/ariadblock/ariadblock/releases).
- Fichiers `.xpi` pour Firefox disponibles sur [GitHub Releases](https://github.com/ariadblock/ariadblock/releases).

---

## 📌 **Version 1.0.1** (2024-03-20)
**🐛 Correctif mineur**

### ✨ **Améliorations**
- Correction d'un bug empêchant le blocage des publicités sur **YouTube**.
- Amélioration de la **gestion des exceptions** (règles `@@`).
- Optimisation de la **consommation mémoire** (réduction de 15%).

### 📦 **Packaging**
- Mise à jour des fichiers `.crx` et `.xpi`.

---

## 📌 **Version 1.1.0** (Prévu pour 2024-04-15)
**🚀 Prochaine version majeure**

### ✨ **Nouveautés prévues**
- **Support des listes cosmétiques** : Blocage des éléments du DOM via des règles `##.class`.
- **Intégration des listes régionales** : Ajout de listes spécifiques (ex: liste française, allemande).
- **Nouvelle UI pour la gestion des filtres** : Interface plus intuitive pour activer/désactiver les listes.
- **Mode "Aggressive"** : Option pour bloquer **toutes** les requêtes tierces (y compris les APIs légitimes).

### 🔧 **Améliorations techniques**
- **Refonte du moteur de blocage** pour supporter les règles avancées (`$all`, `$important`).
- **Optimisation du Service Worker** : Réduction du temps de réponse à **100ms**.
- **Support des Web Workers** pour paralléliser le traitement des requêtes.

### 📦 **Packaging**
- Disponible sur le **Chrome Web Store** et le **Firefox Add-ons**.

---
## 📌 **Historique des versions**

| **Version** | **Date**       | **Type**       | **Description**                                                                 |
|-------------|----------------|----------------|---------------------------------------------------------------------------------|
| 1.0.0       | 2024-03-15     | 🎉 **Stable**  | Première version stable avec support Chrome/Firefox.                           |
| 1.0.1       | 2024-03-20     | 🐛 **Correctif** | Correction de bugs mineurs et optimisations.                                   |
| 1.1.0       | Prévu 2024-04-15 | 🚀 **Majeure** | Support des listes cosmétiques, UI améliorée et mode "Aggressive".             |
| 2.0.0       | Prévu 2024-Q2   | 🔥 **Future**  | Refonte du moteur de blocage et support des navigateurs tiers (Brave, Opera).   |

---
## 📢 **Comment mettre à jour ?**
1. **Via le navigateur** :
   - Chrome : Mise à jour automatique depuis le [Chrome Web Store](https://chrome.google.com/webstore/detail/ariadblock).
   - Firefox : Mise à jour automatique depuis le [Firefox Add-ons](https://addons.mozilla.org/fr/firefox/addon/ariadblock/).

2. **Via GitHub** :
   - Téléchargez la dernière version depuis [GitHub Releases](https://github.com/ariadblock/ariadblock/releases).
   - Chargez le fichier `.crx` (Chrome) ou `.xpi` (Firefox) en mode développeur.

3. **Via npm** (pour les développeurs) :
   