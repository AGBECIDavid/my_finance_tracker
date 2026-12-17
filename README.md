# 💰 My Finance Tracker

Application personnelle de suivi de finances : revenus, dépenses, cashflow, solde cumulé.
Installable sur mobile (PWA), hébergée gratuitement sur Cloudflare.

- **Devise par défaut : franc CFA (XOF), pays : Bénin.** Le pays et la devise se changent dans *Paramètres*
  (choisir un pays sélectionne sa devise ; on peut aussi forcer une autre devise : EUR, USD…).
- **Mono-utilisateur** : seul le premier compte peut être créé. Les inscriptions se ferment ensuite
  (variable `ALLOW_REGISTRATION=true` pour les rouvrir).

## Fonctionnalités

- Tableau de bord par période (ce mois, mois dernier, 3 mois, année) : revenus, dépenses, cashflow,
  variation vs période précédente, solde cumulé, graphe 12 mois, répartition des dépenses
- Transactions : ajout rapide (bouton **+** sur mobile), modification, suppression, recherche,
  filtres (type, catégorie, dates), pagination, totaux filtrés, **export CSV** (compatible Excel)
- Catégories personnalisables (icône, couleur), créées par défaut à l'inscription
- Paramètres : nom, pays, devise, changement de mot de passe (déconnecte les autres appareils)
- **Sauvegardes automatiques** dans une base D1 séparée (`my-finance-tracker-backups`) : tous les
  jours à 02:17 UTC (03:17 au Bénin), 30 dernières conservées, bouton « Sauvegarder maintenant »
  dans les Paramètres. Rien à exporter à la main (l'export CSV reste disponible en option)
- **Thème clair / sombre** (ou automatique selon le système), bouton dans le menu et les Paramètres
- Interface plein écran et responsive : barre latérale sur PC, barre d'onglets en bas sur mobile
- PWA : installable sur l'écran d'accueil, interface disponible hors ligne (les données restent en ligne)

## Stack

| Partie | Techno |
| --- | --- |
| Frontend | React 18, React Router 7, Tailwind CSS 3, Recharts, Vite 6, vite-plugin-pwa |
| API | [Hono](https://hono.dev) sur **Cloudflare Workers** |
| Base de données | **Cloudflare D1** (SQLite managé) |
| Auth | Mot de passe PBKDF2-SHA256, session JWT en cookie `HttpOnly; Secure; SameSite=Strict` |
| Tests | Vitest + Miniflare (vraie base D1 locale) |

Un seul Worker sert à la fois le site (fichiers statiques de `dist/`) et l'API (`/api/*`) :
même origine → pas de CORS, cookie de session sécurisé.

## Structure

```
├── src/                  # Frontend React
│   ├── pages/            # Dashboard, Transactions, Categories, Settings, Login, Register
│   ├── components/       # Layout, Modal, formulaires, graphiques…
│   ├── context/          # Auth (utilisateur + devise), notifications
│   └── lib/              # Client API, formatage (devise, dates)
├── worker/               # API (Cloudflare Worker)
│   ├── app.js            # Routes /api/*, sécurité, gestion d'erreurs
│   ├── routes/           # auth, settings, categories, transactions, dashboard
│   └── lib/              # session, mot de passe, validation (zod), argent, dates
├── shared/currencies.js  # Pays ↔ devises (utilisé par l'API et l'interface)
├── migrations/           # Schéma SQL D1
├── tests/                # Tests API + utilitaires
├── public/               # Icônes PWA, en-têtes de sécurité (_headers)
└── wrangler.jsonc        # Config Cloudflare (Worker + D1 + fichiers statiques)
```

### Choix importants

- **Montants en entiers** (centièmes) en base : aucune erreur d'arrondi. L'API reçoit/renvoie des unités.
- **Dates en `AAAA-MM-JJ`** (date calendaire) : pas de décalage de fuseau horaire.
- **Le type (revenu/dépense) vient de la catégorie** : impossible d'avoir une transaction incohérente.
- Changer de devise ne convertit pas les montants (c'est un réglage d'affichage).

## Développement local

Prérequis : Node.js 22+.

```bash
npm install
cp .dev.vars.example .dev.vars   # puis mets une longue valeur aléatoire dans JWT_SECRET
npm run dev                      # build + base locale + http://localhost:8787
```

Pour travailler sur l'interface avec rechargement à chaud : `npm run dev:api` dans un terminal,
`npm run dev:web` dans un autre (http://localhost:5173, l'API est relayée vers le port 8787).

```bash
npm test          # tests de l'API (base D1 locale en mémoire)
npm run icons     # régénère les icônes PNG depuis public/icons/icon.svg
```

## Déploiement (Cloudflare, gratuit)

Ressources en place sur le compte Cloudflare :
- Worker `my-finance-tracker` → https://my-finance-tracker.my-finance-tracker.workers.dev
- Base D1 `my-finance-tracker` (région Europe de l'Ouest), id dans `wrangler.jsonc`
- Secret `JWT_SECRET` défini sur le Worker

**Déploiement automatique** : le Worker est relié au dépôt GitHub (Workers Builds).
Chaque push sur la branche `main` lance `npm run build` puis `npx wrangler deploy`.

Déploiement manuel depuis un ordinateur (avec `npx wrangler login`) :

```bash
npm run deploy    # build + migrations D1 distantes + wrangler deploy
```

Les tables de sauvegarde (`backups`, `backup_chunks`) sont créées automatiquement dans la base
`BACKUP` à la première sauvegarde. Le déclencheur cron est défini dans `wrangler.jsonc`.

Nouvelle migration SQL : ajouter `migrations/000X_nom.sql`, puis `npm run db:migrate:remote`.

### Limites du plan gratuit (largement suffisant pour un usage perso)

Workers : 100 000 requêtes/jour. D1 : 5 Go, 5 millions de lectures/jour, 100 000 écritures/jour.

## Installer l'application sur le téléphone

- **Android (Chrome)** : ouvrir le site → menu ⋮ → *Installer l'application*.
- **iPhone (Safari)** : ouvrir le site → bouton Partager → *Sur l'écran d'accueil*.
