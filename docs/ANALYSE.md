# ANALYSE R&D — AriAdBlock (Arian041/AriAdBlock)

**Phase** : 1 — R&D / Analyse du code source cloné localement
**Objectif** : Comprendre l'architecture MV3 d'AriAdBlock, identifier forces et faiblesses, et décider ce que le projet **AriAdBlock NG** garde, rejette ou modifie.
**Date** : analyse basée sur la structure fournie (v1.4.5)

---

## 1. Résumé exécutif

AriAdBlock est une extension **Manifest V3 100 % vanilla JS, zéro build** : pas de bundler, pas de framework, pas de dépendances npm. Le blocage réseau repose sur **declarativeNetRequest (DNR)** — deux rulesets statiques (`filters/ruleset.json`, `filters/redirect_ruleset.json`) complétés par des **règles dynamiques** (EasyList/EasyPrivacy parsées à la volée) et des **règles de session** (whitelist par site, protection Twitch). Le filtrage cosmétique (bannières cookies, overlays pub, YouTube, Twitch, SponsorBlock) est assuré par un **content script** exécuté à `document_start` sur toutes les frames, avec un **page-hook** injecté dans le contexte page pour les manipulations fines (playlists m3u8 Twitch, hooks d'API).

Verdict global : **architecture saine et moderne**, quelques points de fragilité (code mort, double listener de messages, parsing EasyList simplifié, absence de tests) que NG corrigera.

---

## 2. Arborescence du dépôt et rôle de chaque fichier

