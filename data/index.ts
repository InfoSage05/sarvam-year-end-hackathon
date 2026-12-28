import { DISHES } from "./dishes";
import { INGREDIENTS } from "./ingredients";
export const TABLE = new Map(INGREDIENTS.map((i) => [i.id, i]));
export const DISH = new Map(DISHES.map((d) => [d.id, d]));
export { DISHES, INGREDIENTS };
