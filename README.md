# The Recipe Box

A React + Postgres recipe app: a card-index-styled list, an individual
detail page per recipe, and search that queries the database directly
(debounced) rather than filtering in the browser.

```
recipe-box/
├── client/          React app (Vite)
│   └── src/
│       ├── App.jsx      the whole UI — list, detail, search
│       └── main.jsx      entry point
├── server/          Express API
│   └── server.js         /api/recipes and /api/recipes/:id
└── db/
    ├── schema.sql         table definitions
    └── seed.sql           the 8 starter recipes
```

## 1. Set up the database

Requires PostgreSQL installed and running locally.

```bash
createdb recipebox
psql -d recipebox -f db/schema.sql
psql -d recipebox -f db/seed.sql
```

## 2. Start the API server

```bash
cd server
npm install
DATABASE_URL=postgres://localhost:5432/recipebox npm start
```

Runs on `http://localhost:3001`. Adjust `DATABASE_URL` if your Postgres
setup needs a username/password, e.g.
`postgres://user:pass@localhost:5432/recipebox`.

## 3. Start the React app

In a separate terminal:

```bash
cd client
npm install
npm run dev
```

Opens on `http://localhost:5173`. It talks to the API at
`http://localhost:3001` — that's set as `API_BASE` near the top of
`client/src/App.jsx` if you ever need to point it somewhere else.

## Notes

- Search is debounced 300ms and queries Postgres on every keystroke
  (`ILIKE` across name, category, and ingredients) rather than filtering
  a locally-held list.
- The card list only pulls a short ingredient preview per recipe; the
  full ingredient list and steps are fetched when a card is opened.

# The Recipe Box — Documentation

A recipe app with a card-index-styled list, a detail page per recipe,
and search that queries PostgreSQL directly rather than filtering data
already sitting in the browser.

This document covers architecture, the API, the database schema, and
the frontend. For install/run steps, see [`README.md`](../README.md)
in the project root.

---

## 1. Architecture

Three pieces, each a separate process:

```
┌─────────────────┐        HTTP (fetch)        ┌─────────────────┐        SQL         ┌──────────────┐
│  React client    │ ─────────────────────────▶ │  Express server  │ ─────────────────▶ │  PostgreSQL   │
│  (Vite, :5173)   │ ◀───────────────────────── │  (:3001)         │ ◀───────────────── │  (:5432)      │
└─────────────────┘         JSON                └─────────────────┘        rows         └──────────────┘
```

- **Client** (`client/`): renders the UI and holds no recipe data of
  its own — everything comes from the API on mount, on each search
  keystroke (debounced), and when a card is opened.
- **Server** (`server/server.js`): a thin Express layer with two
  routes. It does no business logic beyond assembling query results
  into the shape the client expects.
- **Database** (`db/`): three normalized tables — `recipes`,
  `ingredients`, `steps` — defined in `schema.sql` and populated by
  `seed.sql`.

---

## 2. Project structure

```
recipe-box/
├── client/
│   ├── index.html
│   ├── vite.config.js
│   ├── package.json
│   └── src/
│       ├── main.jsx        mounts <App /> into #root
│       └── App.jsx         all UI: list, detail, search, styling
├── server/
│   ├── package.json
│   └── server.js           Express API — /api/recipes, /api/recipes/:id
├── db/
│   ├── schema.sql          table definitions
│   └── seed.sql            the 8 starter recipes
├── docs/
│   └── DOCUMENTATION.md    this file
└── README.md                setup steps
```

---

## 3. Environment variables

| Variable       | Used by | Default                               | Purpose                    |
| -------------- | ------- | ------------------------------------- | -------------------------- |
| `DATABASE_URL` | server  | `postgres://localhost:5432/recipebox` | Postgres connection string |
| `PORT`         | server  | `3001`                                | Port the API listens on    |

The client has no `.env` — its API base URL is a constant,
`API_BASE`, near the top of `client/src/App.jsx`. Change it there if
the server runs somewhere other than `http://localhost:3001`.

---

## 4. API reference

Base URL: `http://localhost:3001` (or whatever `PORT` is set to).

### `GET /api/recipes`

Returns the card-level fields for every recipe, ordered by name.

**Query parameters**

| Param | Type   | Required | Description                                                                   |
| ----- | ------ | -------- | ----------------------------------------------------------------------------- |
| `q`   | string | no       | Filters recipes whose name, category, or any ingredient matches (`ILIKE %q%`) |

**Response `200`**

```json
[
  {
    "id": "cornbread",
    "name": "Golden Skillet Cornbread",
    "category": "Bread",
    "time_minutes": 35,
    "time": "35 min",
    "servings": "8 wedges",
    "description": "A cast-iron classic with a shattering crust...",
    "ingredientPreview": [
      "1 cup cornmeal",
      "1 cup flour",
      "3 tbsp sugar",
      "1 tbsp baking powder"
    ]
  }
]
```

- `ingredientPreview` is capped at the first 4 ingredients (by
  `sort_order`) — enough for the card, not the full list.
- `time` is a display-formatted convenience field derived from
  `time_minutes`; the client doesn't reformat it.

**Response `500`** — `{ "error": "Failed to load recipes" }` if the
database query fails.

---

### `GET /api/recipes/:id`

Returns one recipe in full, including every ingredient and step.

**Response `200`**

```json
{
  "id": "cornbread",
  "name": "Golden Skillet Cornbread",
  "category": "Bread",
  "time_minutes": 35,
  "time": "35 min",
  "servings": "8 wedges",
  "description": "A cast-iron classic with a shattering crust...",
  "ingredients": ["1 cup cornmeal", "1 cup flour", "..."],
  "steps": ["Preheat oven to 425°F with a cast-iron skillet inside.", "..."]
}
```

**Response `404`** — `{ "error": "Recipe not found" }` if `id`
doesn't match any row.

**Response `500`** — `{ "error": "Failed to load recipe" }` on a
database error.

---

## 5. Database schema

Defined in `db/schema.sql`.

**`recipes`**

| Column         | Type    | Notes                          |
| -------------- | ------- | ------------------------------ |
| `id`           | TEXT PK | slug, e.g. `'cornbread'`       |
| `name`         | TEXT    |                                |
| `category`     | TEXT    | e.g. `Mains`, `Dessert`        |
| `time_minutes` | INTEGER |                                |
| `servings`     | TEXT    | free text, e.g. `'4 servings'` |
| `description`  | TEXT    |                                |

**`ingredients`**

| Column       | Type                                        | Notes                           |
| ------------ | ------------------------------------------- | ------------------------------- |
| `id`         | SERIAL PK                                   |                                 |
| `recipe_id`  | TEXT FK → `recipes.id`, `ON DELETE CASCADE` |                                 |
| `sort_order` | INTEGER                                     | display order within the recipe |
| `text`       | TEXT                                        | e.g. `'1 cup cornmeal'`         |

**`steps`**

| Column        | Type                                        | Notes               |
| ------------- | ------------------------------------------- | ------------------- |
| `id`          | SERIAL PK                                   |                     |
| `recipe_id`   | TEXT FK → `recipes.id`, `ON DELETE CASCADE` |                     |
| `step_number` | INTEGER                                     | order in the method |
| `instruction` | TEXT                                        |                     |

Deleting a row from `recipes` cascades to its `ingredients` and
`steps`, so removing a recipe is a single `DELETE FROM recipes WHERE
id = '...'`.

### Adding a new recipe

There's no admin UI — recipes are managed directly in the database:

```sql
INSERT INTO recipes (id, name, category, time_minutes, servings, description)
VALUES ('lentil-stew', 'Winter Lentil Stew', 'Soup', 40, '4 bowls', 'A description here.');

INSERT INTO ingredients (recipe_id, sort_order, text) VALUES
('lentil-stew', 1, '2 cups green lentils'),
('lentil-stew', 2, '1 onion, diced');

INSERT INTO steps (recipe_id, step_number, instruction) VALUES
('lentil-stew', 1, 'Rinse the lentils.'),
('lentil-stew', 2, 'Sauté the onion until soft.');
```

The `id` must be a unique slug — the client uses it directly in the
`/api/recipes/:id` URL.

---

## 6. Frontend

Everything lives in `client/src/App.jsx`: one file, three components,
and a block of CSS injected via a `<style>` tag (no separate
stylesheet or CSS framework).

### Components

- **`App`** — owns all state and data fetching. Renders either the
  list view or the detail view depending on whether a recipe is
  selected.
- **`RecipeCard`** — a single card in the grid: name, category, a
  rotated "stamp" showing time, and a short ingredient preview.
- **`RecipeDetail`** — the full recipe: description, time/servings
  pills, a checklist of ingredients, and a numbered method.

### State and data flow

| State           | Set by                    | Purpose                                    |
| --------------- | ------------------------- | ------------------------------------------ |
| `query`         | the search input          | current search text                        |
| `recipes`       | `fetchRecipes()`          | the list currently shown                   |
| `listLoading`   | list fetch in flight      | shows a "searching…" indicator             |
| `listError`     | list fetch failure        | shown instead of the grid                  |
| `selectedId`    | clicking a card           | which recipe's detail to load              |
| `selected`      | `fetchRecipe(selectedId)` | the full recipe object for the detail view |
| `detailLoading` | detail fetch in flight    | shows a spinner while loading              |

**Search** is debounced 300ms (see the `useEffect` watching `query`
in `App`): each keystroke resets a timer, and only the last one
within that window actually calls `fetchRecipes`. This means search
is a real database query (`ILIKE`), not a client-side `.filter()`.

**Opening a card** triggers a second fetch for the full recipe —
ingredients and steps aren't loaded until they're needed, keeping the
list request small.

### Styling

Design tokens are CSS custom properties defined once under `:root`
inside the `<style>` block: `--bg`, `--paper`, `--ink`, `--gold`,
`--rust`, etc. Typography uses three Google Fonts loaded via
`@import`: **Fraunces** (display), **Libre Franklin** (body), and
**IBM Plex Mono** (time stamps, labels, ingredient quantities).

---

## 7. Troubleshooting

| Symptom                                            | Likely cause                                                                         |
| -------------------------------------------------- | ------------------------------------------------------------------------------------ |
| Client shows "Couldn't reach the recipe database." | Server isn't running, or is running on a different port than `API_BASE`              |
| Server fails to start with a connection error      | Postgres isn't running, or `DATABASE_URL` doesn't match your local setup             |
| `psql: database "recipebox" does not exist`        | Run `createdb recipebox` before `schema.sql` / `seed.sql`                            |
| CORS error in the browser console                  | Confirm `server.js` still has `app.use(cors())` — it's on by default                 |
| A card opens but the detail page never loads       | Check the network tab for a `404` on `/api/recipes/:id` — the `id` slug may be wrong |
