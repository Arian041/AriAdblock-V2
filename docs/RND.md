# R&D - Benchmark et Choix Technique pour un Bloqueur de Publicités (MV3)

## Tableau Comparatif des Solutions

| Critère                     | uBlock Origin (uBOL)       | AdBlock Plus              | AdGuard                   | Brave Shields             |
|-----------------------------|----------------------------|---------------------------|---------------------------|---------------------------|
| **Type**                    | Open Source                | Open Source (partiellement) | Propriétaire (gratuit)   | Intégré (Brave)           |
| **MV3 Support**             | Oui (via WebExtension)     | Oui (limité)              | Oui (limité)              | Oui (natif)               |
| **Filtrage Réseau**         | Oui (déclaratif + JS)      | Oui (déclaratif)          | Oui (déclaratif + JS)     | Oui (déclaratif)          |
| **Filtrage Cosmétique**     | Oui (via Cosmetic Filtering) | Oui (limité)              | Oui (via CSS/JS)          | Oui (CSS/JS)              |
| **Performance**             | Excellente (léger)         | Bonne                     | Très bonne                | Bonne                     |
| **Compatibilité Navigateurs** | Chrome, Firefox, Edge, etc. | Chrome, Firefox, Edge     | Chrome, Firefox, Edge     | Brave (Chrome-based)      |
| **Complexité d'Intégration** | Moyenne (MV2/MV3)          | Moyenne                   | Élevée (propriétaire)     | Faible (intégré)          |
| **Personnalisation**        | Très élevée                | Limitée                   | Élevée                    | Limitée                   |
| **Licence**                 | GPL-3.0                    | GPL-3.0 (partiellement)   | Propriétaire (gratuit)    | Open Source (MPL-2.0)     |
| **Mises à Jour des Règles** | Communautaire (EasyList)   | Communautaire             | Propriétaire              | Communautaire             |
| **Support des Règles**      | DéclarativeNetRequest + JS | DéclarativeNetRequest     | DéclarativeNetRequest + JS | DéclarativeNetRequest     |
| **Facilité de Déploiement** | Moyenne                    | Moyenne                   | Difficile (propriétaire)  | Très facile (intégré)     |

---

## Décisions Techniques

### Stack Technique Choisie

1. **Langage et Framework**
   - **JavaScript Vanilla MV3** : Choix retenu pour éviter les dépendances de build et garantir une compatibilité maximale avec les navigateurs modernes.
   - **Justification** :
     - Pas de besoin pour des frameworks lourds (React, Vue, etc.).
     - Meilleure performance et légèreté.
     - Compatibilité native avec MV3 (pas de transpilation nécessaire).

2. **Moteur de Filtrage**
   - **`declarativeNetRequest`** : Utilisé pour le filtrage réseau (blocage des requêtes).
     - **Justification** :
       - MV3 impose l'utilisation de cette API pour le filtrage réseau.
       - Performant et optimisé pour les bloqueurs de publicités.
   - **`contentScripts`** : Utilisés pour les modifications cosmétiques (CSS/JS).
     - **Justification** :
       - Permet d'injecter des règles CSS ou des scripts pour modifier l'affichage des pages.
       - Compatible avec MV3.

3. **Base de Règles**
   - **EasyList** : Choix retenu comme base de règles de filtrage.
     - **Justification** :
       - Open Source et maintenu par la communauté.
       - Large couverture (publicités, trackers, etc.).
       - Compatible avec la plupart des bloqueurs de publicités.
   - **Sources supplémentaires** :
     - EasyPrivacy (pour les trackers).
     - Liste des domaines malveillants (ex : MalwareDomainList).

4. **Navigateurs Cibles**
   - **Chrome/Edge** (MV3 natif) et **Firefox** (MV3 supporté via WebExtension).
   - **Justification** :
     - MV3 est le standard pour les extensions Chrome/Edge.
     - Firefox supporte MV3 depuis la version 109+.

---

## Architecture Proposée

