// Sends the typed sentences to a running /api/assist and compares the actions.
// Run: node evals/run-voice.mjs [url]   (default http://localhost:3000)
// It uses live Sarvam calls, so it uses credits.
import { readFileSync, writeFileSync } from "node:fs";

const url = (process.argv[2] ?? "http://localhost:3000").replace(/\/$/, "");
const { cases } = JSON.parse(readFileSync(new URL("./voice-actions.json", import.meta.url), "utf8"));

// A null day is today in the app.
const fits = (want, got) =>
  Object.entries(want).every(([key, value]) => {
    const actual = key === "day" ? (got.day ?? "today") : got[key];
    return (Array.isArray(value) ? value : [value]).includes(actual);
  }) && (want.day !== undefined || (got.day ?? "today") === "today");

// Each expected action needs its own actual action. Extra actions are wrong.
const same = (want, got) =>
  want.length === got.length &&
  (want.length === 0 || got.some((g, i) => fits(want[0], g) && same(want.slice(1), got.filter((_, j) => j !== i))));

const results = [];
for (const c of cases) {
  const form = new FormData();
  form.set("meta", JSON.stringify({ slot: c.slot, today: c.today, text: c.text }));
  const start = Date.now();
  let row;
  try {
    const res = await fetch(`${url}/api/assist`, { method: "POST", body: form });
    const body = await res.json();
    if (!res.ok) throw new Error(`${res.status} ${body.error ?? ""}`);
    const pass = body.safe && same(c.expected, body.actions);
    row = { id: c.id, text: c.text, pass, question: body.question, safe: body.safe, actions: body.actions };
  } catch (e) {
    row = { id: c.id, text: c.text, pass: false, error: e.message };
  }
  row.ms = Date.now() - start;
  results.push(row);
  console.log(row.error ? "ERR " : row.pass ? "ok  " : "FAIL", c.id, c.text, row.error ?? "");
}

const answered = results.filter((r) => !r.error);
const times = answered.map((r) => r.ms).sort((a, b) => a - b);
const half = Math.floor(times.length / 2);
const summary = {
  status: answered.length === cases.length ? "complete" : "incomplete",
  runAt: new Date().toISOString(),
  url,
  input: "typed text",
  total: cases.length,
  passed: results.filter((r) => r.pass).length,
  errors: results.length - answered.length,
  // Wrong actions that the app saves with no question to the user.
  wrongWithoutQuestion: answered.filter((r) => !r.pass && !r.question && r.actions.length).length,
  medianMs: times.length ? Math.round((times[half] + times[times.length - 1 - half]) / 2) : null,
  slowestMs: times.at(-1) ?? null,
  cases: results,
};
const file = new URL(`./results-${summary.runAt.replace(/[:.]/g, "-")}.json`, import.meta.url);
writeFileSync(file, JSON.stringify(summary, null, 2) + "\n");
console.log(`\n${summary.passed}/${summary.total} passed, ${summary.errors} errors. Saved ${file.pathname}`);
if (summary.passed < summary.total) process.exitCode = 1;
