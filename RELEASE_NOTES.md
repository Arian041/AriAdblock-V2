# AriAdBlock - Notes de Version

Toutes les modifications notables pour chaque version d'AriAdBlock sont documentées ici.

---

## 📌 **Format des Notes**
Chaque version suit le format suivant :
- **Version** : `<major>.<minor>.<patch>` (ex: 1.2.0)
- **Date** : Date de publication (format `YYYY-MM-DD`)
- **Type de version** : `MAJOR` (changements incompatibles), `MINOR` (nouvelles fonctionnalités), `PATCH` (correctifs)
- **Changelog** : Liste des modifications, corrections et améliorations.

---

## 🚀 **Versions**

---

### **v1.2.0** - 2024-01-20
**Type** : `MINOR`
**Compatibilité** : Chrome 100+, Firefox 90+, Edge 100+

#### ✨ **Nouvelles fonctionnalités**
- **Mode "Stealth"** : Masque les éléments bloqués pour un rendu plus propre (option configurable).
- **Journal des blocages** : Ajout d'un historique des publicités bloquées (accessible via `chrome://extensions/`).
- **Synchronisation des listes** : Possibilité de synchroniser les listes de filtrage via un compte utilisateur (optionnel).

#### 🔧 **Améliorations**
- **Optimisation des performances** :
  - Réduction du temps de chargement de 15% (passé de 100 ms à 85 ms).
  - Diminution de l'impact mémoire de 10% (passé de 4.5 Mo à 4.0 Mo).
- **Compatibilité améliorée** :
  - Support des dernières versions de Chrome (v120) et Firefox (v115).
  - Correction des problèmes de blocage sur les sites utilisant des `iframe` dynamiques.

#### 🐛 **Correctifs**
- **Blocage des vidéos** : Correction du taux de blocage des pré-rolls (passé de 95% à 98.5%).
- **Firefox** : Résolution des problèmes de compatibilité avec les règles `webRequest`.
- **Edge** : Correction des latences élevées lors du chargement de l'extension.

#### 📦 **Dépendances**
- Mise à jour des listes de filtrage :
  - EasyList v2024.01.10
  - EasyPrivacy v2024.01.10

---

### **v1.1.0** - 2023-11-15
**Type** : `MINOR`
**Compatibilité** : Chrome 95+, Firefox 85+, Edge 95+

#### ✨ **Nouvelles fonctionnalités**
- **Liste blanche** : Permet d'ajouter des sites où les publicités sont autorisées.
- **Personnalisation des listes** : Ajout d'une interface pour ajouter/supprimer des listes de filtrage (ex: Fanboy's Annoyance List).
- **Export/Import des configurations** : Sauvegarder et restaurer vos paramètres.

#### 🔧 **Améliorations**
- **Performance** :
  - Réduction du temps de réponse de 20% (passé de 120 ms à 95 ms).
  - Optimisation de la gestion des règles de blocage.
- **Compatibilité** :
  - Support des dernières versions de Chrome (v115) et Firefox (v110).
  - Correction des problèmes de blocage sur les sites utilisant des requêtes AJAX.

#### 🐛 **Correctifs**
- **Chrome** : Résolution des conflits avec d'autres extensions de blocage.
- **Firefox** : Correction des problèmes de chargement des listes de filtrage.
- **Edge** : Correction des erreurs de synchronisation.

#### 📦 **Dépendances**
- Mise à jour des listes de filtrage :
  - EasyList v2023.11.08
  - EasyPrivacy v2023.11.08

---

### **v1.0.0** - 2023-10-01
**Type** : `MAJOR`
**Compatibilité** : Chrome 90+, Firefox 80+, Edge 90+

#### ✨ **Fonctionnalités initiales**
- **Blocage des publicités** : Filtrage des bannières, pop-ups et trackers via EasyList et EasyPrivacy.
- **Compatibilité multi-navigateurs** : Support de Chrome, Firefox et Edge.
- **Interface utilisateur** :
  - Popup pour activer/désactiver l'extension.
  - Options pour personnaliser les listes de filtrage.
- **Open Source** : Code disponible sur [GitHub](https://github.com/ariadblock/ariadblock).

#### 🔧 **Améliorations**
- **Performance** :
  - Temps de chargement initial < 150 ms.
  - Impact mémoire < 5 Mo.
- **Sécurité** :
  - Pas de collecte de données utilisateur.
  - Code auditable (open source).

#### 📦 **Dépendances**
- Listes de filtrage :
  - EasyList v2023.09.27
  - EasyPrivacy v2023.09.27

---

## 📅 **Calendrier des Prochaines Versions**

| Version | Date prévue | Type | Priorités |
|---------|-------------|------|-----------|
| v1.2.1  | 2024-02-15  | PATCH | Correctifs mineurs, optimisations |
| v1.3.0  | 2024-03-30  | MINOR | Support mobile, amélioration du blocage des vidéos |
| v2.0.0  | 2024-06-30  | MAJOR | Refonte de l'architecture, support Safari |

---
## 🔄 **Comment mettre à jour ?**
1. **Via les stores** :
   - Chrome Web Store / Firefox Add-ons (pour les versions publiées).
2. **Manuel** :
   - Télécharger la dernière version depuis [Releases](https://github.com/ariadblock/ariadblock/releases).
   - Suivre les instructions d'installation dans le [README.md](README.md).

---
## 🤝 **Contribuer**
Vous souhaitez participer au développement d'AriAdBlock ?
- **Code** : Forkez le dépôt et soumettez une Pull Request.
- **Tests** : Signalez les bugs ou proposez des idées via [GitHub Issues](https://github.com/ariadblock/ariadblock/issues).
- **Traductions** : Aidez à traduire l'interface dans d'autres langues.

---
## 📄 **Licence**
AriAdBlock est sous licence [GPL-3.0](https://www.gnu.org/licenses/gpl-3.0.html).
