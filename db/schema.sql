-- Recipe Box — PostgreSQL schema
-- Run with: psql -U youruser -d yourdb -f schema.sql

DROP TABLE IF EXISTS steps CASCADE;
DROP TABLE IF EXISTS ingredients CASCADE;
DROP TABLE IF EXISTS recipes CASCADE;

CREATE TABLE recipes (
    id           TEXT PRIMARY KEY,        -- slug, e.g. 'cornbread'
    name         TEXT NOT NULL,
    category     TEXT NOT NULL,
    time_minutes INTEGER NOT NULL,
    servings     TEXT NOT NULL,
    description  TEXT NOT NULL
);

CREATE TABLE ingredients (
    id         SERIAL PRIMARY KEY,
    recipe_id  TEXT NOT NULL REFERENCES recipes(id) ON DELETE CASCADE,
    sort_order INTEGER NOT NULL,
    text       TEXT NOT NULL
);

CREATE TABLE steps (
    id          SERIAL PRIMARY KEY,
    recipe_id   TEXT NOT NULL REFERENCES recipes(id) ON DELETE CASCADE,
    step_number INTEGER NOT NULL,
    instruction TEXT NOT NULL
);

CREATE INDEX idx_ingredients_recipe ON ingredients(recipe_id);
CREATE INDEX idx_steps_recipe ON steps(recipe_id);

-- Helpful for the search box: search across name, category, and ingredient text
CREATE INDEX idx_recipes_name_trgm ON recipes USING gin (name gin_trgm_ops);
-- Note: the trigram index above needs the pg_trgm extension:
-- CREATE EXTENSION IF NOT EXISTS pg_trgm;
-- Safe to skip it and just use ILIKE '%term%' queries if you'd rather not add the extension.
