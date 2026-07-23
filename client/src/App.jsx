import React, { useState, useEffect, useRef } from "react";
import { Search, Clock, ArrowLeft, ChefHat, Users, X, Loader2 } from "lucide-react";

// ---------------------------------------------------------------------------
// API layer — talks to the Express + Postgres server (see server.js).
// Point this at wherever that server is actually running.
// ---------------------------------------------------------------------------
const API_BASE = "http://localhost:3001";

async function fetchRecipes(query) {
  const url = query
    ? `${API_BASE}/api/recipes?q=${encodeURIComponent(query)}`
    : `${API_BASE}/api/recipes`;
  const res = await fetch(url);
  if (!res.ok) throw new Error("Failed to load recipes");
  return res.json();
}

async function fetchRecipe(id) {
  const res = await fetch(`${API_BASE}/api/recipes/${id}`);
  if (!res.ok) throw new Error("Failed to load recipe");
  return res.json();
}

const TOTAL_RECIPE_COUNT = 8; // for the "x of 8 cards" counter before any search narrows it

/* Reference only — the shape data used to take as a local array before
   moving into Postgres (see schema.sql / seed.sql). Not used by the app.
const RECIPES_REFERENCE = [
  {
    id: "cornbread",
    name: "Golden Skillet Cornbread",
    category: "Bread",
    time: "35 min",
    servings: "8 wedges",
    description:
      "A cast-iron classic with a shattering crust and a honey-sweet crumb, baked hot enough to sing when it hits the pan.",
    ingredients: [
      "1 cup cornmeal",
      "1 cup flour",
      "3 tbsp sugar",
      "1 tbsp baking powder",
      "1 tsp salt",
      "1 cup buttermilk",
      "2 eggs",
      "4 tbsp butter, melted",
      "2 tbsp honey",
    ],
    steps: [
      "Preheat oven to 425°F with a cast-iron skillet inside.",
      "Whisk cornmeal, flour, sugar, baking powder, and salt in a bowl.",
      "In a separate bowl, beat buttermilk, eggs, melted butter, and honey.",
      "Fold wet ingredients into dry until just combined — do not overmix.",
      "Carefully remove the hot skillet, add a pat of butter to coat, and pour in the batter.",
      "Bake 18–20 minutes until the top is golden and a toothpick comes out clean.",
      "Rest 5 minutes before slicing into wedges.",
    ],
  },
  {
    id: "tomato-bean-soup",
    name: "Smoky Tomato & White Bean Soup",
    category: "Soup",
    time: "40 min",
    servings: "4 bowls",
    description:
      "Slow-blistered tomatoes and smoked paprika turn a pot of beans into something you'll want to make again by Thursday.",
    ingredients: [
      "2 tbsp olive oil",
      "1 onion, diced",
      "3 cloves garlic, sliced",
      "1 tbsp smoked paprika",
      "1 can crushed tomatoes",
      "2 cans white beans, drained",
      "4 cups vegetable stock",
      "1 parmesan rind (optional)",
      "Crusty bread, to serve",
    ],
    steps: [
      "Warm olive oil in a heavy pot over medium heat.",
      "Cook onion until soft and edges turn gold, about 8 minutes.",
      "Add garlic and smoked paprika, stirring until fragrant, 1 minute.",
      "Pour in crushed tomatoes and simmer 5 minutes to deepen the color.",
      "Add white beans, stock, and parmesan rind if using.",
      "Simmer uncovered 20 minutes, mashing a few beans against the pot to thicken.",
      "Season with salt and pepper, and serve with torn crusty bread.",
    ],
  },
  {
    id: "lemon-herb-chicken",
    name: "Charred Lemon Herb Chicken",
    category: "Mains",
    time: "45 min",
    servings: "4 servings",
    description:
      "Skin-on thighs seared until the edges blister, finished under charred lemon halves for a bright, smoky pan sauce.",
    ingredients: [
      "4 bone-in chicken thighs",
      "2 lemons, halved",
      "3 sprigs rosemary",
      "4 sprigs thyme",
      "4 cloves garlic, smashed",
      "3 tbsp olive oil",
      "1 tsp salt",
      "1/2 tsp cracked pepper",
    ],
    steps: [
      "Pat chicken thighs dry and season generously with salt and pepper.",
      "Heat olive oil in a heavy skillet over medium-high until shimmering.",
      "Lay chicken skin-side down and press flat; sear undisturbed 7 minutes.",
      "Flip chicken, scatter garlic, rosemary, and thyme around the pan.",
      "Nestle lemon halves cut-side down among the chicken to char.",
      "Reduce heat to medium and cook 10–12 minutes more until juices run clear.",
      "Rest 5 minutes, then squeeze the charred lemons over the top before serving.",
    ],
  },
  {
    id: "espresso-cake",
    name: "Midnight Chocolate Espresso Cake",
    category: "Dessert",
    time: "55 min",
    servings: "10 slices",
    description:
      "Deep, bittersweet, and barely sweet enough — a single layer cake built for coffee drinkers who also love chocolate.",
    ingredients: [
      "1 3/4 cups flour",
      "3/4 cup cocoa powder",
      "1 1/2 cups sugar",
      "1 1/2 tsp baking soda",
      "1 tsp salt",
      "2 eggs",
      "1 cup buttermilk",
      "1/2 cup vegetable oil",
      "1 cup hot brewed espresso",
    ],
    steps: [
      "Preheat oven to 350°F and grease a deep 9-inch cake pan.",
      "Whisk flour, cocoa, sugar, baking soda, and salt together.",
      "Add eggs, buttermilk, and oil, beating until smooth.",
      "Slowly stir in hot espresso — the batter will turn thin, which is correct.",
      "Pour into the prepared pan and bake 32–35 minutes until a skewer comes out clean.",
      "Cool completely in the pan before turning out.",
      "Dust with cocoa or glaze with ganache before slicing.",
    ],
  },
  {
    id: "peanut-noodle-salad",
    name: "Crunchy Peanut Noodle Salad",
    category: "Salad",
    time: "20 min",
    servings: "4 servings",
    description:
      "Cold noodles tossed in a glossy peanut-lime dressing with enough crunch to keep every bite interesting.",
    ingredients: [
      "8 oz rice noodles",
      "1/3 cup peanut butter",
      "2 tbsp soy sauce",
      "1 tbsp rice vinegar",
      "1 tbsp lime juice",
      "1 tsp chili crisp",
      "1 carrot, julienned",
      "1/2 cucumber, julienned",
      "1/4 cup crushed peanuts",
      "Handful of cilantro",
    ],
    steps: [
      "Cook rice noodles according to package instructions, then rinse under cold water.",
      "Whisk peanut butter, soy sauce, rice vinegar, lime juice, and chili crisp until smooth.",
      "Thin the dressing with a splash of warm water until pourable.",
      "Toss noodles with carrot and cucumber in a large bowl.",
      "Pour dressing over and toss until every strand is coated.",
      "Top with crushed peanuts and cilantro just before serving.",
    ],
  },
  {
    id: "squash-risotto",
    name: "Roasted Squash & Sage Risotto",
    category: "Mains",
    time: "50 min",
    servings: "4 servings",
    description:
      "Caramelized squash folded into a slow-stirred risotto, finished with crisp fried sage for a little bit of crunch.",
    ingredients: [
      "2 cups butternut squash, cubed",
      "1 1/2 cups arborio rice",
      "1/2 cup white wine",
      "5 cups warm vegetable stock",
      "1 shallot, minced",
      "3 tbsp butter",
      "1/2 cup parmesan, grated",
      "8 sage leaves",
      "Olive oil, salt, pepper",
    ],
    steps: [
      "Roast squash at 400°F with olive oil, salt, and pepper for 25 minutes until caramelized.",
      "Meanwhile, fry sage leaves in 1 tbsp butter until crisp; set aside.",
      "In the same pot, cook shallot in remaining butter until soft.",
      "Add rice and toast 2 minutes, stirring, until edges turn translucent.",
      "Pour in wine and stir until absorbed.",
      "Add warm stock one ladle at a time, stirring often, until rice is creamy, about 20 minutes.",
      "Fold in roasted squash and parmesan, and top with crisp sage.",
    ],
  },
  {
    id: "shishito-shrimp",
    name: "Blistered Shishito & Garlic Shrimp",
    category: "Mains",
    time: "15 min",
    servings: "2 servings",
    description:
      "A screaming-hot skillet turns shishitos and shrimp into a smoky, garlicky plate in less time than it takes to set the table.",
    ingredients: [
      "1 lb shrimp, peeled and deveined",
      "8 oz shishito peppers",
      "4 cloves garlic, minced",
      "2 tbsp neutral oil",
      "1 tbsp butter",
      "1 lemon, juiced",
      "Flaky salt",
      "Red pepper flakes",
    ],
    steps: [
      "Heat oil in a skillet over high heat until nearly smoking.",
      "Add shishito peppers and let them blister undisturbed, about 3 minutes.",
      "Push peppers aside, add shrimp in a single layer, and sear 90 seconds per side.",
      "Add garlic and butter, tossing everything together until fragrant.",
      "Remove from heat and squeeze lemon juice over the top.",
      "Finish with flaky salt and a pinch of red pepper flakes.",
    ],
  },
  {
    id: "ginger-pancakes",
    name: "Maple Ginger Oat Pancakes",
    category: "Breakfast",
    time: "25 min",
    servings: "12 pancakes",
    description:
      "Hearty oat pancakes warmed through with fresh ginger, best stacked tall and drenched in maple syrup.",
    ingredients: [
      "1 cup rolled oats",
      "1 cup flour",
      "2 tbsp brown sugar",
      "2 tsp baking powder",
      "1 tsp ground cinnamon",
      "1 tbsp fresh ginger, grated",
      "1 1/4 cups milk",
      "1 egg",
      "2 tbsp melted butter",
      "Maple syrup, to serve",
    ],
    steps: [
      "Pulse rolled oats in a blender until roughly ground.",
      "Whisk ground oats, flour, brown sugar, baking powder, and cinnamon together.",
      "In another bowl, combine grated ginger, milk, egg, and melted butter.",
      "Stir wet into dry ingredients until just combined; small lumps are fine.",
      "Let batter rest 5 minutes while a griddle heats over medium heat.",
      "Cook pancakes 2–3 minutes per side until bubbles form and edges set.",
      "Serve warm, stacked, with plenty of maple syrup.",
    ],
  },
];

*/

const STAMP_ROTATIONS = [-7, 5, -4, 8, -9, 3, -6, 6];

// ---------------------------------------------------------------------------
// Recipe card
// ---------------------------------------------------------------------------
function RecipeCard({ recipe, index, onOpen }) {
  return (
    <button className="card" onClick={() => onOpen(recipe.id)}>
      <span className="card-punch" aria-hidden="true" />
      <span
        className="card-stamp"
        style={{ transform: `rotate(${STAMP_ROTATIONS[index % STAMP_ROTATIONS.length]}deg)` }}
      >
        <Clock size={12} strokeWidth={2.5} />
        {recipe.time}
      </span>

      <span className="card-category">{recipe.category}</span>
      <h3 className="card-title">{recipe.name}</h3>
      <p className="card-desc">{recipe.description}</p>

      <div className="card-divider" />

      <div className="card-ingredients">
        <span className="card-ingredients-label">Calls for</span>
        <p className="card-ingredients-list">
          {recipe.ingredientPreview
            .map((i) => i.replace(/^[\d./]+\s*(cup|cups|tbsp|tsp|lb|oz|can|cans)?\s*/i, ""))
            .join(" · ")}
          {" · …"}
        </p>
      </div>
    </button>
  );
}

// ---------------------------------------------------------------------------
// Detail view
// ---------------------------------------------------------------------------
function RecipeDetail({ recipe, onBack }) {
  return (
    <div className="detail">
      <button className="back-btn" onClick={onBack}>
        <ArrowLeft size={16} strokeWidth={2.5} />
        Back to the box
      </button>

      <div className="detail-card">
        <span className="card-category">{recipe.category}</span>
        <h2 className="detail-title">{recipe.name}</h2>
        <p className="detail-desc">{recipe.description}</p>

        <div className="detail-meta">
          <span className="meta-pill">
            <Clock size={14} strokeWidth={2.5} /> {recipe.time}
          </span>
          <span className="meta-pill">
            <Users size={14} strokeWidth={2.5} /> {recipe.servings}
          </span>
        </div>

        <div className="detail-divider" />

        <div className="detail-body">
          <div className="detail-ingredients">
            <h3 className="section-label">Ingredients</h3>
            <ul>
              {recipe.ingredients.map((ing, i) => (
                <li key={i}>
                  <span className="check" />
                  {ing}
                </li>
              ))}
            </ul>
          </div>

          <div className="detail-steps">
            <h3 className="section-label">Method</h3>
            <ol>
              {recipe.steps.map((step, i) => (
                <li key={i}>
                  <span className="step-num">{String(i + 1).padStart(2, "0")}</span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// App
// ---------------------------------------------------------------------------
export default function App() {
  const [query, setQuery] = useState("");
  const [recipes, setRecipes] = useState([]);
  const [listLoading, setListLoading] = useState(true);
  const [listError, setListError] = useState(null);

  const [selectedId, setSelectedId] = useState(null);
  const [selected, setSelected] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const debounceRef = useRef(null);

  // Fetch the list on mount, then again on every keystroke — debounced by
  // 300ms so a fast typist doesn't fire a query per letter.
  useEffect(() => {
    clearTimeout(debounceRef.current);

    debounceRef.current = setTimeout(
      () => {
        setListLoading(true);
        setListError(null);
        fetchRecipes(query.trim())
          .then(setRecipes)
          .catch(() => setListError("Couldn't reach the recipe database."))
          .finally(() => setListLoading(false));
      },
      query ? 300 : 0
    );

    return () => clearTimeout(debounceRef.current);
  }, [query]);

  // Fetch the full recipe (ingredients + steps) only when a card is opened.
  useEffect(() => {
    if (!selectedId) {
      setSelected(null);
      return;
    }
    setDetailLoading(true);
    fetchRecipe(selectedId)
      .then(setSelected)
      .catch(() => setListError("Couldn't load that recipe."))
      .finally(() => setDetailLoading(false));
  }, [selectedId]);

  return (
    <div className="app">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,500;0,9..144,600;0,9..144,900;1,9..144,600&family=Libre+Franklin:wght@400;500;600;700&family=IBM+Plex+Mono:wght@500;600&display=swap');

        :root {
          --bg: #2E3B29;
          --bg-deep: #232C1F;
          --paper: #F7EFDA;
          --paper-shadow: #E7DBB8;
          --ink: #2A2118;
          --ink-soft: #6B5F4B;
          --gold: #C89B3C;
          --rust: #A8432C;
          --line: #D8C9A3;
        }

        * { box-sizing: border-box; }

        .app {
          background: var(--bg);
          background-image:
            radial-gradient(circle at 15% 10%, rgba(255,255,255,0.04), transparent 40%),
            radial-gradient(circle at 85% 90%, rgba(0,0,0,0.15), transparent 45%);
          min-height: 100vh;
          font-family: 'Libre Franklin', sans-serif;
          color: var(--ink);
          padding: 48px 24px 80px;
        }

        .header {
          max-width: 980px;
          margin: 0 auto 40px;
          text-align: center;
        }

        .eyebrow {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          font-family: 'IBM Plex Mono', monospace;
          font-size: 12px;
          letter-spacing: 0.16em;
          text-transform: uppercase;
          color: var(--gold);
          margin-bottom: 14px;
        }

        .title {
          font-family: 'Fraunces', serif;
          font-weight: 900;
          font-size: clamp(38px, 6vw, 64px);
          color: var(--paper);
          letter-spacing: -0.01em;
          margin: 0 0 10px;
        }

        .subtitle {
          color: rgba(247,239,218,0.7);
          font-size: 16px;
          max-width: 480px;
          margin: 0 auto 32px;
          line-height: 1.5;
        }

        .search-wrap {
          max-width: 440px;
          margin: 0 auto;
          position: relative;
        }

        .search-wrap svg.search-icon {
          position: absolute;
          left: 18px;
          top: 50%;
          transform: translateY(-50%);
          color: var(--ink-soft);
        }

        .search-input {
          width: 100%;
          padding: 14px 42px;
          border-radius: 999px;
          border: 1px solid var(--line);
          background: var(--paper);
          font-family: 'Libre Franklin', sans-serif;
          font-size: 15px;
          color: var(--ink);
          outline: none;
          box-shadow: 0 8px 24px rgba(0,0,0,0.25);
        }

        .search-input::placeholder { color: var(--ink-soft); }
        .search-input:focus { box-shadow: 0 0 0 3px rgba(200,155,60,0.5), 0 8px 24px rgba(0,0,0,0.25); }

        .clear-btn {
          position: absolute;
          right: 14px;
          top: 50%;
          transform: translateY(-50%);
          background: none;
          border: none;
          cursor: pointer;
          color: var(--ink-soft);
          display: flex;
          padding: 4px;
        }
        .clear-btn:hover { color: var(--rust); }

        .result-count {
          text-align: center;
          font-family: 'IBM Plex Mono', monospace;
          font-size: 12px;
          color: rgba(247,239,218,0.55);
          margin-top: 14px;
          letter-spacing: 0.04em;
        }

        .grid {
          max-width: 1080px;
          margin: 40px auto 0;
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(250px, 1fr));
          gap: 26px;
        }

        .card {
          position: relative;
          background: var(--paper);
          border: 1px solid var(--paper-shadow);
          border-radius: 4px;
          padding: 26px 22px 22px;
          text-align: left;
          cursor: pointer;
          font-family: inherit;
          box-shadow: 0 10px 0 -6px var(--paper-shadow), 0 14px 24px rgba(0,0,0,0.22);
          transition: transform 0.18s ease, box-shadow 0.18s ease;
        }

        .card:hover {
          transform: translateY(-4px) rotate(-0.4deg);
          box-shadow: 0 10px 0 -6px var(--paper-shadow), 0 20px 30px rgba(0,0,0,0.3);
        }

        .card:focus-visible {
          outline: 2px solid var(--gold);
          outline-offset: 3px;
        }

        .card-punch {
          position: absolute;
          top: 14px;
          left: 14px;
          width: 10px;
          height: 10px;
          border-radius: 50%;
          background: var(--bg);
          box-shadow: inset 0 1px 2px rgba(0,0,0,0.4);
        }

        .card-stamp {
          position: absolute;
          top: -12px;
          right: 16px;
          background: var(--paper);
          border: 1.5px dashed var(--rust);
          color: var(--rust);
          font-family: 'IBM Plex Mono', monospace;
          font-size: 11px;
          font-weight: 600;
          padding: 5px 9px;
          border-radius: 999px;
          display: inline-flex;
          align-items: center;
          gap: 5px;
          white-space: nowrap;
        }

        .card-category {
          display: inline-block;
          font-family: 'IBM Plex Mono', monospace;
          font-size: 11px;
          letter-spacing: 0.1em;
          text-transform: uppercase;
          color: var(--gold);
          margin-bottom: 8px;
          padding-left: 16px;
        }

        .card-title {
          font-family: 'Fraunces', serif;
          font-weight: 600;
          font-size: 22px;
          line-height: 1.2;
          margin: 0 0 10px;
          padding-left: 16px;
        }

        .card-desc {
          font-size: 13.5px;
          line-height: 1.55;
          color: var(--ink-soft);
          margin: 0;
          padding-left: 16px;
        }

        .card-divider {
          height: 1px;
          background: repeating-linear-gradient(to right, var(--line) 0 6px, transparent 6px 11px);
          margin: 18px 0 14px;
        }

        .card-ingredients-label {
          font-family: 'IBM Plex Mono', monospace;
          font-size: 10.5px;
          letter-spacing: 0.1em;
          text-transform: uppercase;
          color: var(--ink-soft);
        }

        .card-ingredients-list {
          font-size: 13px;
          margin: 6px 0 0;
          line-height: 1.5;
          color: var(--ink);
        }

        .empty {
          text-align: center;
          color: rgba(247,239,218,0.7);
          margin-top: 60px;
          font-size: 15px;
        }
        .empty strong { color: var(--gold); }

        .loading-inline {
          display: inline-flex;
          align-items: center;
          gap: 6px;
        }

        .spin {
          animation: spin 0.8s linear infinite;
        }

        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }

        .detail-loading {
          display: flex;
          justify-content: center;
          padding: 100px 0;
          color: var(--paper);
        }

        /* Detail view */
        .detail {
          max-width: 760px;
          margin: 0 auto;
        }

        .back-btn {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          background: none;
          border: none;
          color: var(--paper);
          font-family: 'IBM Plex Mono', monospace;
          font-size: 12.5px;
          letter-spacing: 0.06em;
          text-transform: uppercase;
          cursor: pointer;
          margin-bottom: 24px;
          opacity: 0.85;
        }
        .back-btn:hover { opacity: 1; color: var(--gold); }

        .detail-card {
          background: var(--paper);
          border-radius: 6px;
          padding: 44px clamp(24px, 5vw, 56px);
          box-shadow: 0 20px 50px rgba(0,0,0,0.3);
        }

        .detail-title {
          font-family: 'Fraunces', serif;
          font-weight: 900;
          font-size: clamp(28px, 4vw, 40px);
          margin: 6px 0 14px;
          line-height: 1.1;
        }

        .detail-desc {
          font-size: 15.5px;
          line-height: 1.6;
          color: var(--ink-soft);
          margin: 0 0 22px;
          max-width: 58ch;
        }

        .detail-meta { display: flex; gap: 10px; margin-bottom: 26px; }

        .meta-pill {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          background: var(--bg);
          color: var(--paper);
          font-family: 'IBM Plex Mono', monospace;
          font-size: 12px;
          padding: 6px 12px;
          border-radius: 999px;
        }

        .detail-divider {
          height: 1px;
          background: repeating-linear-gradient(to right, var(--line) 0 8px, transparent 8px 14px);
          margin-bottom: 30px;
        }

        .detail-body {
          display: grid;
          grid-template-columns: 1fr 1.5fr;
          gap: 40px;
        }

        .section-label {
          font-family: 'IBM Plex Mono', monospace;
          font-size: 12px;
          letter-spacing: 0.12em;
          text-transform: uppercase;
          color: var(--rust);
          margin: 0 0 16px;
        }

        .detail-ingredients ul {
          list-style: none;
          padding: 0;
          margin: 0;
          display: flex;
          flex-direction: column;
          gap: 11px;
        }

        .detail-ingredients li {
          display: flex;
          align-items: flex-start;
          gap: 10px;
          font-size: 14.5px;
          line-height: 1.4;
        }

        .check {
          width: 13px;
          height: 13px;
          border: 1.5px solid var(--gold);
          border-radius: 3px;
          margin-top: 2px;
          flex-shrink: 0;
        }

        .detail-steps ol {
          list-style: none;
          padding: 0;
          margin: 0;
          display: flex;
          flex-direction: column;
          gap: 18px;
        }

        .detail-steps li {
          display: flex;
          gap: 14px;
          font-size: 15px;
          line-height: 1.6;
        }

        .step-num {
          font-family: 'IBM Plex Mono', monospace;
          font-size: 13px;
          font-weight: 600;
          color: var(--gold);
          flex-shrink: 0;
          padding-top: 1px;
        }

        @media (max-width: 640px) {
          .detail-body { grid-template-columns: 1fr; }
          .detail-card { padding: 30px 20px; }
        }
      `}</style>

      {!selectedId && (
        <>
          <div className="header">
            <span className="eyebrow">
              <ChefHat size={14} strokeWidth={2.5} /> A well-worn collection
            </span>
            <h1 className="title">The Recipe Box</h1>
            <p className="subtitle">
              Eight cards, each one tested, spattered, and kept. Search by name, category, or an ingredient you already have.
            </p>
            <div className="search-wrap">
              <Search size={17} className="search-icon" />
              <input
                className="search-input"
                type="text"
                placeholder="Search recipes, e.g. “ginger” or “soup”…"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
              {query && (
                <button className="clear-btn" onClick={() => setQuery("")} aria-label="Clear search">
                  <X size={16} />
                </button>
              )}
            </div>
            <div className="result-count">
              {listLoading ? (
                <span className="loading-inline">
                  <Loader2 size={12} className="spin" /> searching…
                </span>
              ) : (
                `${recipes.length} of ${TOTAL_RECIPE_COUNT} cards`
              )}
            </div>
          </div>

          {listError ? (
            <p className="empty">
              <strong>{listError}</strong> Make sure the API server is running on {API_BASE}.
            </p>
          ) : recipes.length > 0 ? (
            <div className="grid">
              {recipes.map((r, i) => (
                <RecipeCard key={r.id} recipe={r} index={i} onOpen={setSelectedId} />
              ))}
            </div>
          ) : !listLoading ? (
            <p className="empty">
              No cards match <strong>“{query}”</strong>. Try a different name, category, or ingredient.
            </p>
          ) : null}
        </>
      )}

      {selectedId && detailLoading && (
        <div className="detail-loading">
          <Loader2 size={22} className="spin" />
        </div>
      )}

      {selectedId && !detailLoading && selected && (
        <RecipeDetail recipe={selected} onBack={() => setSelectedId(null)} />
      )}
    </div>
  );
}
