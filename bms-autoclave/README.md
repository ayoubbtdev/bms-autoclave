# BMS - Biomedical Maintenance Simulator

## Simulateur de dépannage d'autoclave pour techniciens biomédicaux

BMS est une application web complète de formation à la maintenance biomédicale, centrée sur le diagnostic des pannes d'autoclaves. L'application enseigne le raisonnement diagnostique plutôt que la mémorisation de solutions.

---

## 🚀 Installation rapide

### Prérequis
- Node.js (v18+)
- npm ou yarn

### 1. Cloner / extraire le projet

```bash
cd bms-autoclave
```

### 2. Installer les dépendances

```bash
# Installation globale (backend + frontend)
npm install

# Installation backend
cd server && npm install && cd ..

# Installation frontend
cd client && npm install && cd ..
```

### 3. Lancer l'application

```bash
# Mode développement (backend + frontend simultanés)
npm run dev
```

Ou séparément :
```bash
# Terminal 1 - Backend
cd server && npm run dev

# Terminal 2 - Frontend
cd client && npm run dev
```

### 4. Accéder à l'application

- **Frontend** : http://localhost:3000
- **Backend API** : http://localhost:5000

---

## 📁 Structure du projet

```
bms-autoclave/
├── server/                 # Backend Node.js + Express + SQLite
│   ├── server.js          # API principale
│   ├── data/              # Base de données SQLite
│   └── package.json
├── client/                 # Frontend React + Vite + Tailwind
│   ├── src/
│   │   ├── pages/         # Pages de l'application
│   │   ├── components/    # Composants réutilisables
│   │   ├── context/       # Contexte React (auth)
│   │   └── App.jsx        # Router principal
│   └── package.json
├── package.json           # Scripts globaux
└── README.md
```

---

## 🎯 Fonctionnalités

### Formation interactive
- **Module 1** : Présentation générale des autoclaves
- **Module 2** : Fonctionnement complet (circuits eau, vapeur, pneumatique, électrique, électronique)
- **Module 3** : Les cycles de stérilisation (121°C, 134°C)
- **Module 4** : Les composants (fiches techniques détaillées)

### Simulateur de dépannage
- 12 scénarios de panne réalistes
- Moteur de simulation avec résultats dynamiques
- 15 contrôles disponibles (mesures, inspections, tests)
- Mode "Pourquoi ?" pour l'apprentissage du raisonnement
- Schéma SVG interactif de l'autoclave
- Validation du diagnostic avec cheminement logique

### Bibliothèque de composants
- 15 composants modélisés
- Fiches techniques complètes : fonction, principe, valeurs normales, pannes, contrôles, réparations
- Navigation par catégorie et recherche

### Administration
- Dashboard avec statistiques globales
- Liste des utilisateurs inscrits
- Suivi des sessions et diagnostics
- Taux de réussite et scores moyens

---

## 🔐 Comptes par défaut

| Email | Mot de passe | Rôle |
|-------|-------------|------|
| admin@bms.com | admin123 | Admin |

Créez des comptes utilisateurs via la page d'inscription.

---

## 🛠️ Stack technique

| Couche | Technologie |
|--------|-------------|
| Frontend | React 18, Vite, Tailwind CSS, React Router, Lucide Icons |
| Backend | Node.js, Express |
| Base de données | SQLite (fichier local) |
| Auth | JWT + bcryptjs |
| API | REST JSON |

---

## 📊 Données incluses

- **15 composants** modélisés avec fiches complètes
- **12 scénarios de panne** couvrant : électrique, mécanique, capteurs, électronique, thermique
- **4 modules de formation** avec contenu pédagogique
- **15 actions de contrôle** : mesures, inspections, tests

---

## 🎓 Philosophie pédagogique

Le simulateur ne donne **jamais** la solution directement. Le joueur doit :

1. **Observer** les symptômes initiaux
2. **Formuler** des hypothèses
3. **Choisir** les contrôles pertinents
4. **Interpréter** les résultats
5. **Identifier** la panne
6. **Proposer** la réparation

Le mode "Pourquoi ?" explique après chaque contrôle :
- Pourquoi ce contrôle est pertinent
- Comment interpréter le résultat
- Quelles hypothèses sont renforcées/éliminées
- Quel contrôle faire ensuite

---

## 🔮 Évolutions possibles

L'architecture permet d'ajouter facilement :
- Nouveaux scénarios de panne
- Nouveaux composants
- Autres équipements biomédicaux (respirateurs, moniteurs, défibrillateurs, etc.)
- Schémas 2D plus détaillés
- Photos réelles des composants
- Mode multijoueur / compétition
- Certificats de formation

---

## 📄 Licence

Projet éducatif - Libre d'utilisation pour la formation biomédicale.

---

## 👨‍💻 Développé par

Étudiant en 3ème année Génie Biomédical - Projet de simulateur de dépannage.
