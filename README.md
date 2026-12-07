# Application « notion like »

> **Ce dépôt sert à la semaine d'ateliers AI SDLC, du 7 au 11 décembre 2026.**
> Il contient le code de l'application « notion like », le produit fil rouge des ateliers, ainsi qu'un petit site de présentation dans `docs/`. Les supports des ateliers (guide, kits, consignes) se trouvent dans un autre dépôt.
>
> - Guide participant : [viviencolas.github.io/ai-shift-sdlc-workshop](https://viviencolas.github.io/ai-shift-sdlc-workshop/)
> - Site de la semaine (déroulé des ateliers) : [viviencolas.github.io/AI-SDLC-Application-Notion-Like](https://viviencolas.github.io/AI-SDLC-Application-Notion-Like/)
> - Présentation fonctionnelle du produit : [produit.html](https://viviencolas.github.io/AI-SDLC-Application-Notion-Like/produit.html)
> - Démo en ligne : [https://notion-like-atelier.vercel.app](https://notion-like-atelier.vercel.app)

## Présentation

L'application est un petit éditeur de type Notion : des **pages imbriquées** faites de **blocs**, avec une barre latérale (recherche rapide, arborescence, modèles, corbeille), une icône et une couverture par page, et un éditeur de blocs (menu « / », raccourcis Markdown, poignée ⋮⋮ pour réordonner). C'est la base sur laquelle les participants ajoutent des fonctionnalités pendant les ateliers. Elle ne gère ni commentaires ni comptes utilisateurs.

- **Blocs** : texte, titres de niveau 1 à 3, liste à puces, liste numérotée, case à cocher, bascule, citation, encadré, séparateur et code. On tape « / » pour choisir un type, ou l'un des raccourcis suivants en début de ligne : `# `, `## `, `### `, `- `, `1. `, `[] `, `> `, `---`.
- **Réordonner** : on glisse la poignée ⋮⋮, on passe par son menu (Monter, Descendre, Dupliquer, Transformer en…, Supprimer), ou on utilise Ctrl/⌘ + Maj + ↑/↓.
- **Corbeille** : une page y part avec ses sous-pages ; on peut ensuite la restaurer ou la supprimer définitivement depuis la corbeille.

**Deux versions du produit** : [Nova Notes](https://notes.nova-projects.net/) est notre version client, plus aboutie et plus stylée, accessible avec une connexion Google. Ce dépôt reste notre version de travail, le framework de fondation : son code et l'application déployée sur Vercel sont la base des ateliers de la semaine. La page produit compare les deux dans la section [« Deux versions du produit »](https://viviencolas.github.io/AI-SDLC-Application-Notion-Like/produit.html#versions).

La description détaillée de l'écran, des règles et des limites du produit se trouve sur la page [« Notre produit »](https://viviencolas.github.io/AI-SDLC-Application-Notion-Like/produit.html) du site de la semaine.

**Stack technique** : Node 20 ou plus (testé avec Node 22), TypeScript, un serveur `node:http` sans framework en local et un front TypeScript sans framework. Les données sont stockées dans **Postgres** : Neon sur Vercel, et PGlite (un Postgres embarqué) en local. Les dépendances se limitent à `pg`, plus `@electric-sql/pglite` en développement uniquement. L'application n'utilise aucune clé et ne stocke aucune donnée personnelle.

## Installation et lancement local

Le code de l'application se trouve à la racine du dépôt.

```bash
git clone https://github.com/viviencolas/AI-SDLC-Application-Notion-Like
cd AI-SDLC-Application-Notion-Like
npm install
npm run dev        # compile puis démarre sur http://localhost:3000
```

En local, la base est un dossier `data/pglite`, créé au premier démarrage avec des pages d'exemple. Pour repartir de zéro, il suffit de supprimer le dossier `data/`.

### Variables d'environnement

Toutes les variables sont optionnelles en local ; le fichier `.env.example` en donne la liste.

| Variable | Valeur par défaut | Rôle |
|----------|-------------------|------|
| `PORT` | `3000` | Port du serveur local. |
| `PGLITE_DIR` | `data/pglite` | Dossier de la base locale. La valeur `memory://` donne une base jetable. |
| `DATABASE_URL` | aucune | Adresse de la base Postgres. Elle est fournie par l'intégration Neon sur Vercel ; en local, on la laisse vide pour utiliser PGlite. |

`DATABASE_URL` ne doit jamais être écrite dans le dépôt, ni dans un fichier `.env` commité.

## Tests

```bash
npm test           # tests du modèle de page, de l'API et des règles de l'éditeur (base jetable en mémoire)
npm run typecheck  # vérification des types, côté serveur et côté front
```

## Base de données et migrations

- Le schéma est décrit dans les fichiers `migrations/NNN_nom.sql`. Les migrations sont uniquement additives : on crée des tables ou on ajoute des colonnes. On ne modifie jamais une migration déjà appliquée ; on ajoute un nouveau fichier à la place.
- En local, PGlite applique les migrations au démarrage. Sur Vercel, `npm run build` exécute `scripts/migrate.mjs` sur la base Neon.
- Toutes les requêtes passent par la fonction `sql(texte, paramètres)` de `src/server/db.ts`, qui utilise Postgres si `DATABASE_URL` est définie et PGlite sinon (en local uniquement). Les valeurs sont toujours passées en paramètres (`$1`, `$2`…).

## Déploiement sur Vercel (avec Neon)

La démo est en ligne sur https://notion-like-theta.vercel.app (projet Vercel `notion-like`, base Neon `notion-like-db`). Le projet Vercel est relié à ce dépôt GitHub : chaque push sur `main` met à jour la production, et chaque push sur une autre branche crée un déploiement de preview. Pour un déploiement manuel avec la CLI, on lance `vercel deploy --prod` depuis la racine du dépôt.

Le projet s'importe tel quel. Le fichier `vercel.json` fixe la commande de build (`npm run build`, qui compile puis exécute les migrations) et le dossier de sortie (`public/`). Les routes de l'API sont les fonctions `api/pages/index.js` et `api/pages/[id].js`. La seule variable nécessaire est `DATABASE_URL`, fournie par l'intégration Neon.

### Créer son propre déploiement

La procédure se fait une seule fois, avec un compte GitHub :

1. Rendez-vous sur [vercel.com/signup](https://vercel.com/signup) et choisissez **Continue with GitHub**. L'offre gratuite « Hobby » suffit.
2. Cliquez sur **Add New… > Project**, puis, dans « Import Git Repository », choisissez ce dépôt (ou votre fork). S'il n'apparaît pas, cliquez sur « Adjust GitHub App Permissions » et autorisez-le.
3. Sur l'écran de configuration, laissez la racine du dépôt comme dossier du projet, « Framework Preset : Other » et les commandes par défaut, qui viennent de `vercel.json`. Ne saisissez rien dans « Environment Variables ».
4. Cliquez sur **Deploy**. Ce premier déploiement **échoue volontairement** avec le message « DATABASE_URL manquant », car la base n'existe pas encore.
5. Dans le projet, ouvrez l'onglet **Storage > Create Database** (ou « Marketplace »), choisissez **Neon**, acceptez les conditions, gardez la région proposée et créez la base. À la question « Connect to project », choisissez ce projet et cochez les environnements Production et Preview. Neon ajoute alors `DATABASE_URL`, ce que l'on peut vérifier dans **Settings > Environment Variables**.
6. Dans l'onglet **Deployments**, ouvrez le dernier déploiement, puis utilisez le menu **… > Redeploy**. Cette fois, le build crée les tables et les pages d'exemple, et le site est mis en ligne.
7. L'URL publique est affichée sur le projet, sous la forme `https://<projet>.vercel.app` (voir aussi **Settings > Domains**). Chaque push sur `main` redéploie automatiquement le site. Si l'URL demande une connexion à Vercel, allez dans **Settings > Deployment Protection** et désactivez la protection pour la production.

### Vérifier un déploiement

Depuis un clone du dépôt, avec Node 20 ou plus et sans avoir besoin de `npm install` :

```bash
npm run smoke -- https://<projet>.vercel.app
```

Le script crée une page et une sous-page, les relit, les modifie, puis passe par la corbeille (mise à la corbeille, restauration, suppression définitive). Il s'arrête à la première erreur, avec un code de sortie non nul. Pour finir, ouvrez l'URL dans deux navigateurs : une page créée dans l'un doit apparaître dans l'autre après rechargement.

## Site de la semaine (GitHub Pages)

Le dossier `docs/` contient un petit site statique, indépendant de l'application : `index.html` présente le contexte et le déroulé de la semaine, et `produit.html` présente le produit « notion like ». GitHub Pages le publie depuis la branche `main`, dossier `/docs`, à l'adresse https://viviencolas.github.io/AI-SDLC-Application-Notion-Like/. Le fichier `docs/.nojekyll` désactive le traitement Jekyll, et `docs/` est exclu des déploiements Vercel par `.vercelignore`.

Pour le consulter en local, il suffit de servir le dossier :

```bash
python3 -m http.server 8000 --directory docs   # puis ouvrir http://localhost:8000
```

## Architecture

```
src/
  shared/
    types.d.ts        Modèle de données (Page, Block, BlockType, PageSummary)
    validation.ts     Validation des titres, icônes, couvertures et blocs (pure, sans base ni HTTP)
  server/
    index.ts          Serveur local : fichiers de public/ et routes /api/*
    handler.ts        Routes de l'API en signature web (Request -> Response), partagées avec les fonctions Vercel
    pages.ts          Modèle de page : règles métier et requêtes SQL (arborescence, corbeille, suppression)
    db.ts             Accès à la base : sql(), Postgres ou PGlite, migrations locales
    errors.ts         HttpError (code HTTP + message en français)
  client/
    app.ts            Écran de page (fil d'Ariane, icône, couverture, titre, enregistrement auto), routage #/pages/<id>
    sidebar.ts        Barre latérale : arborescence des pages, recherche, modèles, corbeille
    editor.ts         Éditeur de blocs : menu « / », raccourcis, poignée ⋮⋮, glisser-déposer
    shortcuts.ts      Règles pures de l'éditeur (raccourcis Markdown, filtre du menu « / »), testées
    modals.ts         Recherche, modèles, corbeille, choix d'icône et de couverture
    templates.ts      Contenu des modèles
    icons.ts          Icônes Lucide (licence ISC) en SVG
    api.ts            Appels à l'API
    dom.ts            Petits utilitaires DOM (éléments, icônes, menus, popovers, messages)
api/pages/            Fonctions Vercel (index.js, [id].js) : appellent dist/server/handler.js
vercel.json           Configuration du build et de la sortie pour Vercel
migrations/           Schéma SQL et pages d'exemple
scripts/migrate.mjs   Applique les migrations sur Postgres au build
scripts/smoke.mjs     Test de fumée d'un déploiement (npm run smoke -- <url>)
public/               index.html et style.css ; le front compilé va dans public/js/
tests/                Tests node:test : modèle de page, API, règles de l'éditeur (shortcuts.test.ts)
docs/                 Site statique de la semaine publié par GitHub Pages (index.html, produit.html, captures/), sans lien avec l'application
```

Voici le parcours d'une requête : `handler.ts` lit la requête et appelle une fonction de `pages.ts`, qui valide l'entrée (`shared/validation.ts`) puis interroge la base avec `sql()`. Les erreurs sont des `HttpError`, renvoyées en JSON sous la forme `{ "error": "…" }`.

### API (JSON)

| Méthode | Route | Effet |
|---------|-------|-------|
| GET | `/api/pages` | Pages actives (id, titre, icône, `parentId`, `position`, dates) |
| GET | `/api/pages?trashed=1` | Pages dans la corbeille |
| POST | `/api/pages` | Crée une page (`title`, `blocks`, `icon`, `cover`, `parentId`, tous optionnels) |
| GET | `/api/pages/:id` | Lit une page avec ses blocs |
| PUT | `/api/pages/:id` | Modifie `title`, `blocks`, `icon`, `cover` ; `trashed: true` met la page et ses sous-pages à la corbeille, `trashed: false` les restaure |
| DELETE | `/api/pages/:id` | Supprime définitivement une page de la corbeille et ses sous-pages (409 si elle n'y est pas) |

Les données sont stockées dans la table `pages` : `parent_id` (page parente, `null` à la racine), `icon` (emoji), `cover` (`sunset`, `ocean`, `forest`, `dusk`, `sand` ou `slate`), `position` (ordre parmi les pages sœurs), `trashed_at` (date de mise à la corbeille) et `blocks` (tableau JSON ordonné d'objets `{ id, type, text }`, avec en plus `checked` pour une case à cocher, `body` pour une bascule et `icon` pour un encadré).

### Où ajouter une fonctionnalité

- **Données** : une nouvelle migration `migrations/NNN_….sql` et une mise à jour de `src/shared/types.d.ts`.
- **Règles métier et requêtes** : un nouveau module à côté de `pages.ts`.
- **Routes** : `handler.ts`.
- **Écran** : `src/client/`.
- **Tests** : un nouveau fichier `tests/*.test.ts`.

Le build compile `src/` vers `dist/` pour le serveur et vers `public/js/` pour le front.

## Pour les animateurs

Une solution de référence complète existe sur la branche `solution-commentaires` du [dépôt des ateliers](https://github.com/viviencolas/ai-shift-sdlc-workshop). Ne la partagez pas aux participants avant la fin de l'atelier. Elle date d'avant le passage à Postgres et stocke ses données dans un fichier JSON.

## Suivi

On ouvre une pull request par story, en citant sa clé Jira (`AS2-…`). Les conventions sont décrites dans le [guide participant](https://viviencolas.github.io/ai-shift-sdlc-workshop/guide-participant/index.html#conventions).

## Crédits

Icônes : [Lucide](https://lucide.dev) (licence ISC). Aucun logo ni élément graphique de Notion n'est utilisé.
