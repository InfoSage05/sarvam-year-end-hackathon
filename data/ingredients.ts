import type { Allergen, Ingredient } from "@/lib/types";

/**
 * PROVISIONAL values for 100 g of the raw food. They are not yet checked against
 * USDA FoodData Central. Run `npm run foods:verify` to compare them.
 * Columns: id, name, USDA search words, kcal, protein, fibre, iron, calcium, diet, jain, allergens.
 */
type Row = [string, string, string, number, number, number, number, number, Ingredient["diet"], boolean, Allergen[]];
const rows: Row[] = [
  ["rice", "Rice, raw", "rice white long-grain raw", 365, 7.1, 1.3, 0.8, 28, "vegan", true, []],
  ["atta", "Wheat flour, whole", "wheat flour whole-grain", 340, 13.2, 10.7, 3.6, 34, "vegan", true, ["gluten"]],
  ["maida", "Wheat flour, refined", "wheat flour white all-purpose", 364, 10.3, 2.7, 1.2, 15, "vegan", true, ["gluten"]],
  ["semolina", "Semolina", "semolina unenriched", 360, 12.7, 3.9, 1.2, 17, "vegan", true, ["gluten"]],
  ["poha", "Flattened rice", "rice white raw", 350, 6.6, 1.5, 8, 20, "vegan", true, []],
  ["toor", "Pigeon pea, split", "pigeon peas mature seeds raw", 343, 21.7, 15, 5.2, 130, "vegan", true, []],
  ["moong", "Green gram", "mung beans mature seeds raw", 347, 23.9, 16.3, 6.7, 132, "vegan", true, []],
  ["urad", "Black gram", "mungo beans mature seeds raw", 341, 25.2, 18.3, 7.6, 138, "vegan", true, []],
  ["chana", "Chickpeas", "chickpeas mature seeds raw", 378, 20.5, 12.2, 4.3, 57, "vegan", true, []],
  ["rajma", "Kidney beans", "kidney beans red mature seeds raw", 337, 22.5, 15.2, 6.7, 83, "vegan", true, []],
  ["roasted-gram", "Roasted chickpeas", "chickpeas dry roasted", 370, 19, 11, 4.6, 60, "vegan", true, []],
  ["soya-chunks", "Soya chunks, dry", "soy protein concentrate", 345, 52, 13, 9, 350, "vegan", true, ["soy"]],
  ["peanut", "Peanuts", "peanuts all types raw", 567, 25.8, 8.5, 4.6, 92, "vegan", true, ["peanut"]],
  ["potato", "Potato", "potatoes flesh and skin raw", 77, 2, 2.1, 0.8, 12, "vegan", false, []],
  ["onion", "Onion", "onions raw", 40, 1.1, 1.7, 0.2, 23, "vegan", false, []],
  ["tomato", "Tomato", "tomatoes red ripe raw", 18, 0.9, 1.2, 0.3, 10, "vegan", true, []],
  ["mixed-veg", "Mixed vegetables", "vegetables mixed frozen unprepared", 65, 3, 4, 1, 25, "vegan", true, []],
  ["spinach", "Spinach", "spinach raw", 23, 2.9, 2.2, 2.7, 99, "vegan", true, []],
  ["cauliflower", "Cauliflower", "cauliflower raw", 25, 1.9, 2, 0.4, 22, "vegan", true, []],
  ["oil", "Vegetable oil", "oil sunflower", 884, 0, 0, 0, 0, "vegan", true, []],
  ["sugar", "Sugar", "sugars granulated", 387, 0, 0, 0, 1, "vegan", true, []],
  ["milk", "Milk", "milk whole 3.25% milkfat", 61, 3.2, 0, 0, 113, "dairy", true, ["milk"]],
  ["curd", "Curd", "yogurt plain whole milk", 61, 3.5, 0, 0.1, 121, "dairy", true, ["milk"]],
  ["paneer", "Paneer", "cheese fresh queso fresco", 290, 19, 0, 0.2, 480, "dairy", true, ["milk"]],
  ["butter", "Butter or ghee", "butter salted", 717, 0.9, 0, 0, 24, "dairy", true, ["milk"]],
  ["cheese", "Cheese", "cheese mozzarella", 300, 22, 0, 0.4, 505, "dairy", true, ["milk"]],
  ["egg", "Egg", "egg whole raw fresh", 143, 12.6, 0, 1.8, 56, "egg", false, ["egg"]],
  ["chicken", "Chicken", "chicken broiler meat only raw", 119, 21.4, 0, 0.9, 12, "meat", false, []],
  ["banana", "Banana", "bananas raw", 89, 1.1, 2.6, 0.3, 5, "vegan", true, []],
  ["guava", "Guava", "guavas common raw", 68, 2.6, 5.4, 0.3, 18, "vegan", true, []],
  ["apple", "Apple", "apples raw with skin", 52, 0.3, 2.4, 0.1, 6, "vegan", true, []],
  ["papaya", "Papaya", "papayas raw", 43, 0.5, 1.7, 0.3, 20, "vegan", true, []],
  ["orange", "Orange", "oranges raw", 47, 0.9, 2.4, 0.1, 40, "vegan", true, []],
];

export const INGREDIENTS: Ingredient[] = rows.map(([id, name, fdcQuery, kcal, protein, fibre, iron, calcium, diet, jain, allergens]) => ({
  id, name, fdcQuery, per100g: { kcal, protein, fibre, iron, calcium }, diet, jain, allergens,
}));
