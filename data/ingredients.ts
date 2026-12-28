import type { Allergen, Ingredient } from "@/lib/types";

/**
 * Values for 100 g of the raw food. A row with an fdcId is from that food in USDA FoodData Central
 * (SR Legacy, CC0). A row with `null` has no matching USDA food: it is an unverified estimate.
 * Run `npm run foods:verify` to compare the rows with USDA.
 * Columns: id, name, USDA search words, fdcId, kcal, protein, fibre, iron, calcium, diet, jain, allergens.
 */
type Row = [string, string, string, number | null, number, number, number, number, number, Ingredient["diet"], boolean, Allergen[]];
const rows: Row[] = [
  ["rice", "Rice, raw", "rice white long-grain raw", 169756, 365, 7.13, 1.3, 0.8, 28, "vegan", true, []],
  ["atta", "Wheat flour, whole", "wheat flour whole-grain", 168893, 340, 13.21, 10.7, 3.6, 34, "vegan", true, ["gluten"]],
  ["maida", "Wheat flour, refined", "wheat flour white all-purpose", 169761, 364, 10.33, 2.7, 1.17, 15, "vegan", true, ["gluten"]],
  ["semolina", "Semolina", "semolina unenriched", 168933, 360, 12.68, 3.9, 1.23, 17, "vegan", true, ["gluten"]],
  ["poha", "Flattened rice", "rice white raw", null, 350, 6.6, 1.5, 8, 20, "vegan", true, []],
  ["toor", "Pigeon pea, split", "pigeon peas mature seeds raw", 172436, 343, 21.7, 15, 5.23, 130, "vegan", true, []],
  ["moong", "Green gram", "mung beans mature seeds raw", 174256, 347, 23.86, 16.3, 6.74, 132, "vegan", true, []],
  ["urad", "Black gram", "mungo beans mature seeds raw", 174259, 341, 25.21, 18.3, 7.57, 138, "vegan", true, []],
  ["chana", "Chickpeas", "chickpeas mature seeds raw", 173756, 378, 20.47, 12.2, 4.31, 57, "vegan", true, []],
  ["rajma", "Kidney beans", "kidney beans red mature seeds raw", 173744, 337, 22.53, 15.2, 6.69, 83, "vegan", true, []],
  ["roasted-gram", "Roasted chickpeas", "chickpeas dry roasted", null, 370, 19, 11, 4.6, 60, "vegan", true, []],
  ["soya-chunks", "Soya chunks, dry", "soy protein concentrate", null, 345, 52, 13, 9, 350, "vegan", true, ["soy"]],
  ["peanut", "Peanuts", "peanuts all types raw", 172430, 567, 25.8, 8.5, 4.58, 92, "vegan", true, ["peanut"]],
  ["potato", "Potato", "potatoes flesh and skin raw", 170026, 77, 2.05, 2.1, 0.81, 12, "vegan", false, []],
  ["onion", "Onion", "onions raw", 170000, 40, 1.1, 1.7, 0.21, 23, "vegan", false, []],
  ["tomato", "Tomato", "tomatoes red ripe raw", 170457, 18, 0.88, 1.2, 0.27, 10, "vegan", true, []],
  ["mixed-veg", "Mixed vegetables", "vegetables mixed frozen unprepared", 170471, 72, 3.33, 4, 0.95, 25, "vegan", false, []],
  ["spinach", "Spinach", "spinach raw", 168462, 23, 2.86, 2.2, 2.71, 99, "vegan", true, []],
  ["cauliflower", "Cauliflower", "cauliflower raw", 169986, 25, 1.92, 2, 0.42, 22, "vegan", true, []],
  ["oil", "Vegetable oil", "oil sunflower", 171025, 884, 0, 0, 0, 0, "vegan", true, []],
  ["sugar", "Sugar", "sugars granulated", 169655, 387, 0, 0, 0.05, 1, "vegan", true, []],
  ["milk", "Milk", "milk whole 3.25% milkfat", 171265, 61, 3.15, 0, 0.03, 113, "dairy", true, ["milk"]],
  ["curd", "Curd", "yogurt plain whole milk", 171284, 61, 3.47, 0, 0.05, 121, "dairy", true, ["milk"]],
  ["paneer", "Paneer", "cheese fresh queso fresco", null, 290, 19, 0, 0.2, 480, "dairy", true, ["milk"]],
  ["butter", "Butter or ghee", "butter salted", 173410, 717, 0.85, 0, 0.02, 24, "dairy", true, ["milk"]],
  ["cheese", "Cheese", "cheese mozzarella", 170845, 299, 22.17, 0, 0.44, 505, "dairy", true, ["milk"]],
  ["egg", "Egg", "egg whole raw fresh", 171287, 143, 12.56, 0, 1.75, 56, "egg", false, ["egg"]],
  ["chicken", "Chicken", "chicken broiler meat only raw", 171052, 119, 21.39, 0, 0.89, 12, "meat", false, []],
  ["banana", "Banana", "bananas raw", 173944, 89, 1.09, 2.6, 0.26, 5, "vegan", true, []],
  ["guava", "Guava", "guavas common raw", 173044, 68, 2.55, 5.4, 0.26, 18, "vegan", true, []],
  ["apple", "Apple", "apples raw with skin", 171688, 52, 0.26, 2.4, 0.12, 6, "vegan", true, []],
  ["papaya", "Papaya", "papayas raw", 169926, 43, 0.47, 1.7, 0.25, 20, "vegan", true, []],
  ["orange", "Orange", "oranges raw", 169097, 47, 0.94, 2.4, 0.1, 40, "vegan", true, []],
  ["garlic", "Garlic", "garlic raw", 169230, 149, 6.36, 2.1, 1.7, 181, "vegan", false, []],
  ["cashew", "Cashew nuts", "nuts cashew nuts raw", 170162, 553, 18.22, 3.3, 6.68, 37, "vegan", true, ["nuts"]],
  ["soy-sauce", "Soy sauce", "soy sauce made from soy and wheat (shoyu)", 174277, 53, 8.14, 0.8, 1.45, 33, "vegan", true, ["soy", "gluten"]],
];

/** `fdcId` is absent for an estimate. */
export const INGREDIENTS: (Ingredient & { fdcId?: number })[] = rows.map(([id, name, fdcQuery, fdcId, kcal, protein, fibre, iron, calcium, diet, jain, allergens]) => ({
  id, name, fdcQuery, fdcId: fdcId ?? undefined, per100g: { kcal, protein, fibre, iron, calcium }, diet, jain, allergens,
}));
