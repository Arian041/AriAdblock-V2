# AriAdBlock - Extension de blocage de publicités

![AriAdBlock Logo](assets/logo.png)

AriAdBlock est une extension légère et performante pour bloquer les publicités intrusives sur les navigateurs Chrome et Firefox. Conçue pour améliorer l'expérience de navigation, elle offre une protection en temps réel tout en respectant la vie privée des utilisateurs.

---

## 🚀 **Fonctionnalités**

✅ **Blocage intelligent des publicités**
- Filtrage des annonces intrusives (bannières, pop-ups, vidéos)
- Protection contre les trackers tiers
- Liste de filtrage personnalisable (EasyList, EasyPrivacy)

✅ **Compatibilité multi-navigateurs**
- Chrome (v100+)
- Firefox (v90+)
- Edge (basé sur Chromium)

✅ **Performance optimisée**
- Impact mémoire minimal (< 5 Mo)
- Temps de chargement < 100 ms
- Pas de ralentissement perceptible

✅ **Fonctionnalités avancées**
- Mode "Stealth" pour masquer les éléments bloqués
- Journalisation des éléments bloqués (optionnel)
- Synchronisation des listes de filtrage (via cloud)

✅ **Open Source**
- Code disponible sur [GitHub](https://github.com/ariadblock/ariadblock)
- Contributions bienvenues !

---

## 📥 **Installation**

### **Google Chrome**
1. **Télécharger l'extension** :
   - Récupérer le fichier `.crx` ou le dossier source depuis [Releases](https://github.com/ariadblock/ariadblock/releases).
   - *Alternative* : Cloner le dépôt (`git clone https://github.com/ariadblock/ariadblock.git`).

2. **Activer le mode développeur** :
   - Ouvrir Chrome et aller dans `chrome://extensions/`.
   - Activer le **Mode développeur** (interrupteur en haut à droite).

3. **Charger l'extension** :
   - Cliquer sur **"Charger l'extension non empaquetée"** et sélectionner le dossier `dist/chrome`.
   - L'extension est prête à l'emploi !

---

### **Mozilla Firefox**
1. **Télécharger l'extension** :
   - Récupérer le fichier `.xpi` ou le dossier source depuis [Releases](https://github.com/ariadblock/ariadblock/releases).
   - *Alternative* : Cloner le dépôt (`git clone https://github.com/ariadblock/ariadblock.git`).

2. **Activer le mode développeur** :
   - Ouvrir Firefox et aller dans `about:debugging#/runtime/this-firefox`.
   - Cliquer sur **"Charger un module complémentaire temporaire"**.

3. **Charger l'extension** :
   - Sélectionner le dossier `dist/firefox` ou le fichier `.xpi`.
   - L'extension est installée !

---

## 🛠 **Utilisation**

### **Fonctionnalités de base**
- **Blocage automatique** : AriAdBlock bloque les publicités dès l'activation.
- **Liste blanche** : Ajouter des sites où les publicités sont autorisées (ex: créateurs de contenu).
- **Journal des blocages** : Consulter les éléments bloqués dans `chrome://extensions/` > **AriAdBlock** > **Options**.

### **Options avancées**
1. **Personnaliser les listes de filtrage** :
   - Dans les paramètres, ajouter/supprimer des listes (ex: `Fanboy's Annoyance List`).
2. **Activer le mode "Stealth"** :
   - Masque les éléments bloqués pour un rendu plus propre.
3. **Exporter/Importer des configurations** :
   - Sauvegarder vos paramètres pour les réutiliser sur un autre appareil.

### **Désinstallation**
- **Chrome** : `chrome://extensions/` > Supprimer AriAdBlock.
- **Firefox** : `about:addons` > Supprimer l'extension.

---

## 🏗 **Architecture Technique**

| Composant          | Description                                                                 | Fichier                     |
|--------------------|-----------------------------------------------------------------------------|-----------------------------|
| **Background**     | Gère les requêtes réseau et les mises à jour des listes de filtrage.       | `src/background/background.js` |
| **Content Script** | Injecté dans les pages pour bloquer les éléments (DOM manipulation).       | `src/content/content.js`    |
| **Popup**          | Interface utilisateur pour configurer l'extension.                          | `src/popup/popup.html`      |
| **Options**        | Page de configuration avancée.                                             | `src/options/options.html`  |
| **Manifest**       | Fichier de configuration principal de l'extension.                         | `src/manifest.json`         |

---

## 📂 **Arborescence du Projet**

