import { z } from "zod";
import { DISH } from "@/data";

const ids = z.array(z.string().refine((id) => DISH.has(id))).max(12);
export const menuSchema = z.record(z.string().regex(/^[0-6]$/), z.object({ breakfast: ids.optional(), lunch: ids.optional(), snack: ids.optional(), dinner: ids.optional() }));
