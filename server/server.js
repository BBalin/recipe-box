// Recipe Box — API server
// Serves recipe data from PostgreSQL to the React app.
//
// Setup (run from the server/ folder):
//   npm install
//   createdb recipebox
//   psql -d recipebox -f ../db/schema.sql
//   psql -d recipebox -f ../db/seed.sql
//   DATABASE_URL=postgres://user:pass@localhost:5432/recipebox npm start

const express = require("express");
const cors = require("cors");
const { Pool } = require("pg");

const pool = new Pool({
  connectionString: process.env.DATABASE_URL || "postgres://localhost:5432/recipebox",
});

const app = express();
app.use(cors());
app.use(express.json());

// GET /api/recipes            -> all recipes, card-level fields only
// GET /api/recipes?q=ginger   -> filtered by name, category, or ingredient text
app.get("/api/recipes", async (req, res) => {
  const { q } = req.query;

  try {
    let result;
    if (q) {
      result = await pool.query(
        `SELECT DISTINCT r.id, r.name, r.category, r.time_minutes, r.servings, r.description
         FROM recipes r
         LEFT JOIN ingredients i ON i.recipe_id = r.id
         WHERE r.name ILIKE $1
            OR r.category ILIKE $1
            OR i.text ILIKE $1
         ORDER BY r.name`,
        [`%${q}%`]
      );
    } else {
      result = await pool.query(
        `SELECT id, name, category, time_minutes, servings, description
         FROM recipes ORDER BY name`
      );
    }

    // attach a short ingredient preview per card, same as the frontend used to slice locally
    const ids = result.rows.map((r) => r.id);
    const previews = ids.length
      ? await pool.query(
          `SELECT recipe_id, text FROM ingredients
           WHERE recipe_id = ANY($1) AND sort_order <= 4
           ORDER BY recipe_id, sort_order`,
          [ids]
        )
      : { rows: [] };

    const previewMap = {};
    for (const row of previews.rows) {
      (previewMap[row.recipe_id] ||= []).push(row.text);
    }

    res.json(
      result.rows.map((r) => ({
        ...r,
        time: `${r.time_minutes} min`,
        ingredientPreview: previewMap[r.id] || [],
      }))
    );
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to load recipes" });
  }
});

// GET /api/recipes/:id -> full recipe with ingredients and steps
app.get("/api/recipes/:id", async (req, res) => {
  const { id } = req.params;

  try {
    const recipeResult = await pool.query("SELECT * FROM recipes WHERE id = $1", [id]);
    if (recipeResult.rows.length === 0) {
      return res.status(404).json({ error: "Recipe not found" });
    }

    const [ingredients, steps] = await Promise.all([
      pool.query(
        "SELECT text FROM ingredients WHERE recipe_id = $1 ORDER BY sort_order",
        [id]
      ),
      pool.query(
        "SELECT instruction FROM steps WHERE recipe_id = $1 ORDER BY step_number",
        [id]
      ),
    ]);

    res.json({
      ...recipeResult.rows[0],
      time: `${recipeResult.rows[0].time_minutes} min`,
      ingredients: ingredients.rows.map((r) => r.text),
      steps: steps.rows.map((r) => r.instruction),
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to load recipe" });
  }
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => console.log(`Recipe Box API running on port ${PORT}`));
