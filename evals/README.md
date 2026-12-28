# Voice action eval

**Status: not yet run.** There are no results.

`voice-actions.json` has 30 sentences: 15 food, 8 orders and money, 7 gym. Each one has the expected actions.

1. Set `SARVAM_API_KEY` in `.env.local`.
2. Run `npm run dev`.
3. In a second terminal, run `node evals/run-voice.mjs`.

The runner saves `evals/results-<time>.json` with the same fields as `results.template.json`.

Limits:

- The input is typed text. The eval does not test speech recognition, noise or `keyterms`.
- The server checks Prism and Sarvam-105B live, so each run uses credits.
- One author wrote the sentences and the answers. The set is small.
