# tracking_cinemantle

Tableau de bord **Next.js 14** (App Router, TypeScript, Tailwind CSS, composants type **shadcn/ui** sur Radix) pour suivre un service **Cloud Run** : métriques via **Google Cloud Monitoring**, logs via **Cloud Logging**, listes de services / révisions via **Cloud Run API**. Tous les appels GCP passent par des **Route Handlers** (`app/api/*`) : la clé du compte de service ne quitte jamais le serveur.

## Prérequis

- **Node.js 18+**
- Projet GCP avec **Monitoring** et **Logging** activés
- Compte de service avec des rôles du type *Cloud Run Viewer*, *Monitoring Viewer*, *Logs Viewer* (et accès Cloud Run pour lister services et révisions)

## Installation

```bash
npm install
```

## Configuration

1. Copier l’exemple d’environnement :

   ```bash
   cp .env.local.example .env.local
   ```

2. Placer la clé JSON du compte de service (par ex. `credentials/service-account.json`) et pointer `GOOGLE_APPLICATION_CREDENTIALS` vers ce fichier (chemin relatif à la racine du dépôt accepté).

3. Variables **obligatoires** dans `.env.local` :

   | Variable | Rôle |
   |----------|------|
   | `GCP_PROJECT_ID` | ID du projet GCP |
   | `GCP_SERVICE_NAME` | Nom du service Cloud Run |
   | `GOOGLE_APPLICATION_CREDENTIALS` | Chemin vers la clé JSON |

4. Optionnel :

   | Variable | Défaut | Rôle |
   |----------|--------|------|
   | `GCP_REGION` | `europe-west1` | Région du service |
   | `CLOUD_RUN_CPU` | `1` | vCPU alloués (modèle de coût) |
   | `CLOUD_RUN_MEMORY_GIB` | `0.5` | Mémoire en GiB (modèle de coût) |
   | `PRICE_VCPU_SECOND` | indicatif eu-west | Tarif indicatif vCPU·s (USD) |
   | `PRICE_GIB_SECOND` | indicatif | Tarif indicatif GiB·s (USD) |
   | `PRICE_REQUESTS_PER_MILLION` | `0.4` | Au-delà du free tier (USD / M req) |

5. **Postgres (Neon)** — pour les données jeu (Drizzle) : renseigner `DATABASE_URL` (URI `postgresql://…` fournie par Neon). Sans cette variable, le dashboard Cloud Run fonctionne encore ; les futures routes qui appellent `getDb()` exigeront la base.

## Base de données (Drizzle + Neon)

- Schéma : `lib/db/schema.ts` (`users`, `puzzles`, `attempts`, `plays`, `streaks`).
- Config CLI : `drizzle.config.ts` (dialecte PostgreSQL, dossier de sortie `drizzle/`).
- Migrations versionnées : `drizzle/*.sql` + métadonnées dans `drizzle/meta/`.

### Faire appliquer le schéma

**Option A — déploiement guidé par fichiers SQL (recommandé prod / CI)**  
Après avoir modifié le schéma TypeScript, régénérer une migration si besoin : `npm run db:generate`.  
Pousser les migrations sur la base (variable `DATABASE_URL` pointant vers la bonne instance) :

```bash
export DATABASE_URL="postgresql://…"
npm run db:migrate
```

**Option B — itération rapide en local**  
Synchroniser le schéma directement sans nouveau fichier SQL (pratique en dev, à manier avec prudence si la base contient déjà des données) :

```bash
export DATABASE_URL="postgresql://…"
npm run db:push
```

**Inspecter les tables** : `npm run db:studio` (Drizzle Studio, lecture/édition via l’URL affichée).

Le client applicatif côté serveur : `getDb()` dans `lib/db/client.ts` (driver **Neon HTTP** + `drizzle-orm/neon-http`).

## Lancer en local

```bash
npm run dev
```

Ouvrir [http://localhost:3000](http://localhost:3000).

## Navigation (zones du dashboard)

- **Vue d’ensemble** — cartes métriques, rafraîchissement SWR
- **Trafic** — panneau engagement (approx.) : en ligne (fenêtre courte), visiteurs sur 7 j. (IPs client uniques dans les logs, plafonné / échantillonné), pages vues dérivées du volume horaire, graphiques 7 j. ; voir les notes ci-dessous
- **Logs** — flux **SSE**, filtres sévérité, recherche surlignée, pause / reprise
- **Courbes** — Recharts avec **Brush**, plages 30m–7j, export **PNG** par graphique
- **Révisions** — comparateur (p99, erreurs, cold starts, part de trafic)
- **Coût** — estimation requêtes + CPU / mémoire sur 24 h + sparkline
- **Alertes** — règles (localStorage), bannière, toasts, notifications navigateur
- **Heatmap** — grille 7×24 h
- **Charge** — simulateur (Web Worker) vers une URL (CORS requis hors même origine)
- **Géo** — origines des requêtes (serveur → **ip-api.com**, carte **react-simple-maps**)
- **Incidents** — signaux côté client (pics 5xx, latence, instances à 0) + fiche latérale
- **Réglages** — service, région, polling, thème (**next-themes**), layout compact, export **CSV** 24 h
- **Puzzles** — heatmap difficulté année en cours, **archive** par année, **fiche** par date, **candidats** (mock + APIs internes, rafraîchissement SWR)

## API internes (aperçu)

| Route | Usage |
|-------|--------|
| `GET /api/today/live`, `GET /api/today/attempts`, `GET /api/today/first-guesses` | Cockpit **Today** (mock + merge optionnel Redis `ccc:today:online_players`, `ccc:today:attempts_total`) |
| `GET /api/insights?page=today` | Bannières insights (mock V1) |
| `GET /api/players/overview`, `…/retention`, `…/streaks`, `…/funnel`, `…/segments` | Section **Joueurs** (données mock ; prêt branchement Drizzle / PostHog) |
| `GET /api/puzzles/list?year=`, `GET /api/puzzles/heatmap-year?year=`, `GET /api/puzzles/candidates`, `GET /api/puzzles/[date]` | Section **Puzzles** (liste / heatmap / file candidats / fiche jour, mock) |
| `GET /api/system/metrics`, `GET /api/system/metrics/series` | Instantané / séries temporelles |
| `GET /api/system/logs/recent`, `GET /api/system/logs/stream` | Logs récents / flux SSE |
| `GET /api/system/services`, `GET /api/system/revisions`, `GET /api/system/revisions/compare` | Cloud Run |
| `GET /api/system/export/csv` | Export CSV 24 h |

## Scripts npm

| Commande | Description |
|----------|-------------|
| `npm run dev` | Serveur de développement |
| `npm run build` | Build production |
| `npm run start` | Serveur après build |
| `npm run lint` | ESLint (Next) |
| `npm run db:generate` | Génère une migration SQL depuis `lib/db/schema.ts` |
| `npm run db:migrate` | Applique les migrations SQL (`drizzle/`) sur `DATABASE_URL` |
| `npm run db:push` | Pousse le schéma sans fichier de migration (dev) |
| `npm run db:studio` | Ouvre Drizzle Studio |

## Raccourcis clavier

- `R` — Rafraîchir les métriques  
- `L` — Focus sur la recherche dans les logs  
- `T` — Cycle sur la plage temporelle des courbes  
- `D` — Bascule clair / sombre  
- `?` — Aide raccourcis  

## Notes importantes

- **Trafic / visiteurs** : les « visiteurs » et « en ligne » s’appuient sur des **IPs distinctes dans les logs** (budgets de lecture limités) : ce sont des **ordres de grandeur**, pas des analytics produit exactes.
- **Simulateur de charge** : les requêtes partent du **navigateur** ; les domaines externes doivent autoriser le **CORS**.
- **Carte géo** : appel **ip-api.com** depuis le serveur Next (gratuit, HTTP selon leur offre).
- **Coûts** : montants **indicatifs** à partir des métriques d’allocation et des tarifs configurables dans `.env.local`.
