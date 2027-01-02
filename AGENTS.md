<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## MessMacro Architecture Quick Reference

- **Pure domain engines (`lib/engine/`)**: Keep all calculation, filtering, progression, Wrapped stats, and fuel-workout logic here so components stay thin and directly unit-testable.
  - `sumItems(items, DISH, TABLE)` in `lib/engine/nutrition.ts` (returns `NutrientRange`, wrap with `mid()`)
  - `targets(profile)` returns `Targets | null` (returns `null` when `!adult || age < 18 || condition`)
  - `burned(type, weightKg, minutes, place)` in `lib/engine/gym.ts` returns `Range` (wrap with `mid()`)
  - `buildWrappedStats(input, mode)` in `lib/engine/wrapped.ts`
  - `resolveFuelPlan(kcal, protein, target, mealsCount, plan)` in `lib/engine/fuelWorkout.ts`
- **Local storage (`lib/db/index.ts`)**: Dexie IndexedDB (`meals`, `expenses`, `sessions`, `kv`, `users`).
- **Verification**: Run `npm run check` (`tsc --noEmit` + `vitest run`) before committing.
- **Windows PowerShell 5.1**: Chain commands with `; if ($LASTEXITCODE -eq 0) { ... }` and use `-LiteralPath` for dynamic `[code]` / `[id]` Next.js routes.
