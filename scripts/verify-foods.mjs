// Compares data/ingredients.ts with USDA FoodData Central. Run: node --env-file=.env.local scripts/verify-foods.mjs
import { readFileSync } from "node:fs";
const key = process.env.FDC_API_KEY || "DEMO_KEY";
const src = readFileSync(new URL("../data/ingredients.ts", import.meta.url), "utf8");
const rows = [...src.matchAll(/^\s*\["([\w-]+)", "[^"]*", "[^"]+", (\d+|null), ([\d.]+), ([\d.]+), ([\d.]+), ([\d.]+), ([\d.]+),/gm)];
if (!rows.length) throw new Error("No rows found in data/ingredients.ts");
const NUTRIENTS = [["kcal", "208"], ["protein", "203"], ["fibre", "291"], ["iron", "303"], ["calcium", "301"]];

// One request for up to 20 foods, because DEMO_KEY has a low hourly limit.
const ids = rows.flatMap((r) => (r[2] === "null" ? [] : [Number(r[2])]));
const foods = new Map();
for (let i = 0; i < ids.length; i += 20) {
  const res = await fetch(`https://api.nal.usda.gov/fdc/v1/foods?api_key=${key}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ fdcIds: ids.slice(i, i + 20) }),
  });
  if (!res.ok) throw new Error(`USDA request failed: ${res.status}`);
  for (const food of await res.json()) foods.set(food.fdcId, food);
}

for (const [, id, fdcId, ...values] of rows) {
  if (fdcId === "null") { console.log("EST  ", id, "no USDA food, estimate"); continue; }
  const food = foods.get(Number(fdcId));
  if (!food) { console.log("CHECK", id, `${fdcId} not found`); process.exitCode = 1; continue; }
  const diffs = NUTRIENTS.flatMap(([name, number], i) => {
    const found = food.foodNutrients.find((n) => n.nutrient.number === number)?.amount;
    const ours = Number(values[i]);
    return found === undefined || Math.abs(found - ours) > 0.01 ? [`${name}: ours ${ours}, USDA ${found}`] : [];
  });
  if (diffs.length) process.exitCode = 1;
  console.log(diffs.length ? "CHECK" : "ok   ", id, `-> "${food.description}" (${fdcId})`, diffs.join("; "));
}
