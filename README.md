# GoRéparr — Frontend (Client SPA & PWA)

> Plateforme de mise en relation rapide entre particuliers/entreprises et artisans qualifiés & certifiés au Bénin (Porto-Novo, Cotonou et environs).

---

## 🚀 Présentation du Projet

GoRéparr Frontend est une application web moderne (SPA) progressive (PWA) conçue pour offrir une expérience fluide, instantanée et mobile-first :
* **Découverte & Réservation** : Choix du domaine d'intervention (Plomberie, Électricité, Climatisation, Menuiserie, Peinture, etc.), géolocalisation GPS, description avec photo et planification du créneau.
* **Offres B2B & Partenariats Immobiliers (`/entreprises` / `/b2b`)** : Contrats de maintenance globale pour entreprises/institutions (3 packs) et SAV officiel pour promoteurs & agences immobilières, avec formulaire de qualification connecté à l'API.
* **Blog & Actualités (`/blog`, `/blog/:slug`)** : Articles, scoops sur l'artisanat, opportunités et conseils pratiques, pilotés depuis l'espace rédaction (`/redaction`).
* **Paiement Mobile Money Sécurisé** : Intégration SasPay (MTN MoMo, Moov Money, Celtiis Cash) en Push USSD avec création de commande préalable (`order_ref` serveur), compte séquestre et frais de déplacement sur devis (`3 000 FCFA` par défaut).
* **Portails Métier Dédiés** :
  * 👤 **Espace Client** (`/dashboard/*`) : Suivi des commandes en direct, notation des artisans, historique et dépôt de réclamations.
  * 🛠️ **Espace Artisan Pro** (`/artisans/*`) : Gestion des missions, switch de disponibilité (En ligne / Hors ligne), portefeuille et demandes de retraits (Payouts).
  * 🛡️ **Espace Super-Admin** (`/go/*`) : Modération des artisans avec visionneuse de CNI, gestion des utilisateurs, graphe visiteurs en courbe (`TrafficLineChart`), statistiques financières et validation des retraits.
  * ✍️ **Espace Rédaction** (`/redaction`) : Portail isolé pour le rôle `blog_editor` (création, brouillons, publication et gestion des articles du blog).
  * ⚖️ **Espace Modération** (`/moderation/*`) : Validation des pièces justificatives et contrôle qualité.
  * 💼 **Espace Support Clientèle** (`/service-client/*`) : Traitement des réclamations clients et assistance.
  * 📊 **Direction Financière & Fiscale** (`/direction-financiere/*`) : Comptabilité SYSCOHADA, états de trésorerie et conformité fiscale DGI Bénin.

---

## 🎨 Charte Graphique & Design System

* **Bleu Nuit Institutionnel** : `#0E3864` (Nuances sombres `#051930` / `brand.navy`)
* **Orange Signature** : `#FD6D00` (Boutons d'action, accents, badges d'état)
* **Typographie** :
  * Titres & Headings : `Satoshi Variable`
  * Corps de texte : `Montserrat`
* **Icônes** : Utilisation exclusive de la librairie officielle `lucide-react` (aucune émoticône textuelle dans l'UI).
* **PWA** : Icône officielle générée depuis `LOGO8.png` avec fond teinté `#0E3864`, compatible Android & iOS (Apple Touch Icon).

---

## 🛠️ Stack Technique

* **Framework** : [React 19](https://react.dev/) + [Vite](https://vitejs.dev/)
* **Styles** : [Tailwind CSS 3](https://tailwindcss.com/)
* **Routage** : [React Router DOM v7](https://reactrouter.com/)
* **Icônes** : [Lucide React](https://lucide.dev/)
* **PWA & Offline** : Service Worker natif (`sw.js`) + Manifest Web App (`manifest.json`)
* **Tests** : [Vitest](https://vitest.dev/) + [Testing Library](https://testing-library.com/) + [Playwright](https://playwright.dev/) (e2e)
* **CI/CD** : GitHub Actions (`.github/workflows/ci.yml`)

---

## 📦 Installation & Démarrage Local

### Prérequis
* [Node.js](https://nodejs.org/) v20+
* Gestionnaire de paquets `npm` ou `yarn`

### 1. Cloner le projet et installer les dépendances
```bash
git clone https://github.com/7Bhil/GoReparr-front.git
cd GoReparr-front
npm install
```

### 2. Configuration des variables d'environnement
Créez un fichier `.env` à la racine de `client/` :
```env
# URL du Backend Laravel REST API
VITE_API_BASE_URL=http://localhost:8001/api/v1
```

### 3. Lancer le serveur de développement
```bash
npm run dev
```
L'application est accessible sur `http://localhost:5173`.

### 4. Commandes Utiles
```bash
# Vérification et compilation pour la production
npm run build

# Prévisualisation du bundle de production
npm run preview

# Lancer la suite de tests unitaires
npm run test

# Lancer les tests End-to-End
npm run test:e2e
```

---

## 📱 Installation sur Mobile (PWA)

* **Sur Android** : Un bandeau d'installation automatique vous propose d'ajouter l'application à votre écran d'accueil.
* **Sur iPhone (iOS)** : Ouvrez le site dans Safari, touchez le bouton **Partager** ($\uparrow$) puis sélectionnez **« Sur l'écran d'accueil »**.

---

## 📄 Licence
Projet privé — Tous droits réservés à GoRéparr Bénin.
