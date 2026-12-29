# REVIEW.md — MessMacro

Stack: Next.js App Router, TypeScript, Tailwind CSS v4, Dexie (IndexedDB), Sarvam AI APIs, Vitest.
Track: Sarvam Year-End Hackathon — Hit the Gym.

## Review Output Format
- Start your summary with a count: e.g. `2 findings (1 Important, 1 Nit, 0 Pre-existing)` or `0 findings — nothing to fix.`
- Tag every finding with one severity: `Important`, `Nit`, or `Pre-existing`.
- **Nit cap**: At most **3 `Nit` comments** per review. Drop style-only nits handled by tooling.
- **Evidence required**: Every finding must cite `path/to/file.ts:line` and quote the offending pattern. Never guess from filenames.
- **Flag the class of bug**: If a pattern repeats across files, list all `file:line` sites in one finding so every instance is fixed together.

## What Failure Looks Like (Always `Important`)
1. **Model-invented nutrition numbers**: Any AI/LLM output directly writes or displays calories, protein, fibre, iron, or calcium instead of computing from `data/` tables via `lib/engine/nutrition.ts`.
2. **False precision instead of ranges**: UI or API drops min–max nutrition ranges or confidence disclaimers for estimated meals.
3. **Unvalidated AI output**: Any Sarvam response (`sarvam-105b`, `sarvam-vision-v1`, `sarvam-prism`, `saaras:v4`, `bulbul:v4-flash`, `embeddinggemma-2`) is used without Zod `.parse()` / `.safeParse()` validation.
4. **Missing manual fallback**: Any AI flow (voice, scan, TTS) lacks a working tap/type/edit fallback on 429, 5xx, timeout, offline, or schema failure.
5. **Client-side `SARVAM_API_KEY` leak**: `SARVAM_API_KEY` appears in any `'use client'` file, `NEXT_PUBLIC_*` variable, client bundle, log, or Dexie record.
6. **Shame-based UX copy or colors**: Any string, badge, streak state, or color uses guilt, punitive red (`text-red-*` / `bg-red-*`), "failed day", or "lost streak" language. Use calm amber/violet/slate states instead.
7. **Broken allergy or diet filters**: Any food suggestion or expected-meal calculation bypasses `allowed()` or omits an allergen from `Allergen` (`milk`, `egg`, `peanut`, `soy`, `gluten`, `fish`, `nuts`).
8. **Android mobile breakage**: Fixed widths overflowing `360px` viewports, interactive touch targets below `44×44px` (`48×48dp` target), blocking `window.alert()`, unrevoked object URLs, or `hover:`-only controls.

## Verification & Pre-PR Evidence
- "All tests pass" is not proof when an agent wrote both code and tests. Verify tests assert real requirements from `CLAUDE.md` (allergen exclusion, Zod rejection, safety guardrails, range formatting, non-shaming streak math) and run `npm run typecheck`, `npm test`, and `npm run build` showing real output.
- Flag changes that make `CLAUDE.md` or Dexie schema versions out of date.

## Convergence Rules
- **3-round cap**: After 3 review rounds on the same change, step back and reconsider the approach.
- **Diff-only re-review**: On round 2+, review only newly changed lines and verify prior findings.
- **No repeats**: Never re-post a finding already fixed or dismissed with a reason.

## Risk Tiers
- **Low** (copy tweaks, docs, README, isolated styling): Automated typecheck + tests + build green.
- **Medium** (UI components, Dexie queries, progression/gamification, Vitest specs): 1 human review required.
- **High** (`app/api/**`, `SARVAM_API_KEY` handling, `lib/engine/nutrition.ts`, `lib/engine/planner.ts`, `lib/actions/schema.ts`, `lib/guard/**`, Dexie migrations): Line-by-line review of data/filter boundaries before merge.

## Paths to Skip
- `node_modules/`, `.next/`, `out/`, `coverage/`, `package-lock.json`, `public/**` (binary icons)
- Do **not** skip `data/**` (nutrition and allergen seed data).
