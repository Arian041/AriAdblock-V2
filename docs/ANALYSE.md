# **PHASE 1 R&D – Analyse Technique d'AriAdblock (MV3)**
*Rapport complet : Architecture, Forces/Faiblesses, Recommandations*

---

## **1. Contexte & Objectifs**
AriAdblock est un bloqueur de publicités **MV3** (Chrome/Firefox) axé sur :
- Blocage des pubs (y compris YouTube), cookies, redirections.
- Intégration de **Declarative Net Request (DNR)** pour des performances optimales.
- Gestion avancée des **règles dynamiques** (EasyList/EasyPrivacy) et **sessions**.
- Fonctionnalités spécifiques : **Twitch Protect**, **SponsorBlock**, **fermeture de pop-ups agressifs**.

**Objectif** : Analyser l’architecture, identifier les bonnes pratiques, les faiblesses, et proposer une synthèse pour la **PHASE 2**.

---

## **2. Architecture MV3 – Cartographie**

### **2.1. Schéma Global**
