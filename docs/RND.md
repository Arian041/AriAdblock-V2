# Phase 2 R&D – Benchmark & Stack Technique

## 1. Benchmark des solutions (uBOL, AdBlock, AdGuard, Brave Shields)

| Critère                | uBOL                          | AdBlock (Chrome)              | AdGuard                        | Brave Shields                  |
|------------------------|-------------------------------|-------------------------------|--------------------------------|--------------------------------|
| **Type**               | Liste de blocage universelle  | Extension de blocage          | Extension + Navigateur         | Intégré au navigateur          |
| **Méthode de filtrage**| Déclaratif (MV3)              | Déclaratif + JS dynamique     | Déclaratif + JS dynamique      | Déclaratif (MV3)               |
| **Content Scripts**    | Oui (cosmétique)              | Oui (cosmétique)              | Oui (cosmétique)               | Non (limité aux règles MV3)    |
| **Listes de filtrage** | EasyList, uBlock filters      | EasyList, AdBlock filters     | EasyList, AdGuard filters      | Liste interne Brave            |
| **Performance**        | Très légère (MV3)             | Légère (MV3)                  | Légère (MV3)                   | Intégrée (optimisée)           |
| **Complexité**         | Faible (règles statiques)     | Moyenne (JS dynamique)        | Moyenne (JS dynamique)         | Très faible (règles natives)   |
| **Compatibilité MV3**  | Native                        | Native                        | Native                         | Native                         |
| **Limitations**        | Pas de JS dynamique           | JS dynamique limité (MV3)     | JS dynamique limité (MV3)      | Fonctionnalités réduites       |
| **Transparence**       | Open-source                   | Open-source                   | Open-source                    | Propriétaire (Brave)           |

---

## 2. Choix de la stack technique

### Stack validée : **JS Vanilla MV3**
- **Langage** : JavaScript vanilla (pas de build, pas de dépendances).
- **Architecture** :
  - **Filtrage principal** : `declarativeNetRequest` (règles statiques).
  - **Cosmétique** : Content Scripts pour les modifications DOM.
  - **Listes** : Intégration d'EasyList (fichiers `.txt`).
- **Justification** :
  - **Simplicité** : Pas de build (comme AriAdBlock).
  - **Performance** : `declarativeNetRequest` est optimisé pour MV3.
  - **Compatibilité** : Fonctionne sur tous les navigateurs supportant MV3.
  - **Maintenabilité** : Code simple et modulaire.

### Méthodes de filtrage retenues
1. **Filtrage déclaratif** :
   - Utilisation de `declarativeNetRequest` pour bloquer les requêtes (URLs, domaines).
   - Règles définies dans `manifest.json` (via `rule_resources`).
2. **Content Scripts** :
   - Injection de scripts pour modifier le DOM (ex: cacher des éléments).
   - Communication avec le service worker via `chrome.runtime.sendMessage`.
3. **EasyList** :
   - Intégration des règles d'EasyList pour le filtrage des publicités.
   - Fichiers `.txt` parsés et convertis en règles `declarativeNetRequest`.

---

## 3. Prototypage minimal (Preuve de concept)

### Structure du projet
