# Lab 0458.1 Chemical Map

3D map of the chemicals stored in lab 0458.1. Each chemical sits on its real shelf or cabinet with its hazard level, handling, protection and storage. Built with React, CSS, three.js and Supabase.

## Project structure

```
src/
  App.jsx               page layout and shared state
  App.css               all styles
  components/
    Header.jsx          title, search and hazard filters
    Stage.jsx           3D view, legend and view buttons
    Panel.jsx           side panel: overview, locations, chemical details
  lab/
    scene.js            three.js model of the room, containers and labels
    layout.js           default locations, supplies and hazard colors
  lib/
    supabase.js         Supabase client
    data.js             loads the inventory (Supabase, or public/data.json as backup)
supabase/
  schema.sql            tables, indexes and read-only access rules
  seed.sql              current inventory (11 locations, 599 chemicals)
public/data.json        same inventory, used when Supabase is not configured
.github/workflows/      automatic deploy to GitHub Pages
```

## 1. Database (Supabase)

1. Create an account at supabase.com and a new project (for example `lab-chemical-map`, region East US).
2. Open **SQL Editor**, paste `supabase/schema.sql` and run it.
3. In a new query, paste `supabase/seed.sql` and run it.
4. In **Project Settings → API**, copy the **Project URL** and the **publishable (anon) key**.

Tables:

| Table | What it holds |
|---|---|
| `locations` | Each storage place: key, name, description, Drive photo |
| `chemicals` | One row per container: product, hazard level, handling, PPE, storage, amount, brand, catalog, lot, CAS, notes, Drive photo |
| `supplies` | Supplies kept at each bench side (tips, gloves, glassware…) |

The public key can only read. To add or edit chemicals, use **Table Editor** in Supabase; the page shows the changes the next time it loads.

## 2. Run it on your computer

```bash
npm install
cp .env.example .env      # then paste your Project URL and key in .env
npm run dev
```

Open http://localhost:5173. Edits to the code show up in the browser right away. Without a `.env`, the page uses `public/data.json`.

## 3. Publish it (GitHub Pages)

1. Create a GitHub account and a new empty repository, for example `lab-chemical-map`.
2. Push the project:

   ```bash
   git remote add origin https://github.com/YOUR-USER/lab-chemical-map.git
   git push -u origin main
   ```

3. In the repository go to **Settings → Secrets and variables → Actions** and add two secrets:
   `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
4. In **Settings → Pages**, set **Source** to **GitHub Actions**.
5. Every push to `main` builds and publishes the page at `https://YOUR-USER.github.io/lab-chemical-map/`.

## Updating the inventory from the Drive sheet

`npm run seed` rebuilds `supabase/seed.sql` from `public/data.json`.
