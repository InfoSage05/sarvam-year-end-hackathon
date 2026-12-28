// Phone walk through of the main flows. Run: BASE=http://localhost:3122 node e2e/smoke.cjs [screenshot-dir]
const { chromium } = require("playwright");
const BASE = process.env.BASE || "http://localhost:3000";
const DIR = process.argv[2];
const EXAMPLES = ["teen roti, dal nahi li", "aaj gym nahi gaya", "egg biryani order ki, 160 rupaye"];

(async () => {
  const browser = await chromium.launch();
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  const page = await context.newPage();
  // The Next.js dev badge covers the first tab. It is not part of the app.
  await page.addInitScript(() => addEventListener("DOMContentLoaded", () => { const s = document.createElement("style"); s.textContent = "nextjs-portal{display:none}"; document.head.append(s); }));
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => m.type() === "error" && !m.text().includes("502") && errors.push(m.text()));
  page.on("dialog", (d) => d.accept());
  let n = 0;
  const shot = async (name) => {
    await page.waitForTimeout(400);
    const wide = await page.evaluate(() => document.documentElement.scrollWidth);
    if (wide > 390) errors.push(`${name}: page is ${wide}px wide`);
    if (DIR) await page.screenshot({ path: `${DIR}/${String(++n).padStart(2, "0")}-${name}.png`, fullPage: true });
  };
  const click = (name, exact = true) => page.getByRole("button", { name, exact }).first().click();
  const tab = (name) => page.locator("nav").getByRole("button", { name }).click();
  const text = () => page.locator("main").innerText();
  const step = async (name, fn) => { try { await fn(); await shot(name); console.log("ok", name); } catch (e) { errors.push(`${name}: ${e.message.split("\n")[0]}`); await shot(name + "-FAIL"); } };

  await page.goto(BASE);
  await step("start", async () => page.getByText("Try the sample person").waitFor({ timeout: 60000 }));
  await step("sample", async () => { await click("Try the sample person"); await page.getByText("Sample data").waitFor(); });
  await step("ate", async () => { await click("I ate this"); await page.getByRole("button", { name: "Undo" }).waitFor(); });
  await step("undo", async () => { await click("Undo"); await page.getByRole("button", { name: "Undo" }).waitFor({ state: "detached" }); });
  await step("not-mess", async () => { await click("Not mess today", false); await page.getByText("Prices are typical").waitFor(); });
  await step("gym-start", async () => { await tab("Gym"); if (await page.getByRole("button", { name: "Start", exact: true }).count()) { await click("Start"); await shot("gym-started"); await click("Finish"); await page.getByText("kcal").waitFor(); } else throw new Error("no session today"); });
  await tab("Today");
  for (const [i, sentence] of EXAMPLES.entries()) {
    await step(`mic-${i + 1}`, async () => {
      if (i === 0) await page.getByRole("button", { name: "Speak" }).click();
      await click(sentence);
      await page.getByText("Saved example").waitFor({ timeout: 60000 });
      await page.waitForTimeout(300);
    });
  }
  await step("mic-close", async () => click("Close"));
  await step("missed-day", async () => {
    await page.evaluate(() => new Promise((ok, no) => {
      const open = indexedDB.open("messmacro");
      open.onsuccess = () => {
        const d = new Date(); d.setDate(d.getDate() - 1);
        const date = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
        const tx = open.result.transaction("sessions", "readwrite");
        tx.objectStore("sessions").put({ id: "missed", date, type: "upper", status: "planned" });
        tx.oncomplete = ok; tx.onerror = no;
      };
    }));
    await page.reload(); await tab("Gym"); await page.getByText("Did you train").waitFor();
    await shot("missed-question");
    await click("No, move it");
  });
  await step("money", async () => { await tab("Money"); await page.getByPlaceholder("₹").fill("45"); await page.getByPlaceholder("For what?").fill("Guava and banana"); await click("+"); await page.getByText("Guava and banana").waitFor(); });
  await step("money-too-big", async () => { await page.getByPlaceholder("₹").fill("9000"); await click("+"); await page.getByText("5000").waitFor({ timeout: 3000 }); });
  await step("settings-save", async () => { await tab("Settings"); await click("Save"); await page.getByText("Saved.").waitFor(); });
  await step("usual-empty", async () => { await click("Save usual meals"); await page.getByText("Write at least one dish").waitFor({ timeout: 3000 }); });
  await step("usual-meals", async () => { await page.getByPlaceholder("lunch: roti, dal").fill("Roti, dal, pizzaa"); await click("Save usual meals"); await page.getByText("pizzaa").waitFor({ timeout: 3000 }); });
  await step("week", async () => { await tab("Week"); await page.getByText("Habit score").waitFor(); });
  await step("reload", async () => { await page.reload(); await tab("Money"); await page.getByText("Guava and banana").waitFor(); await tab("Today"); });
  await step("hindi", async () => { await tab("Settings"); await page.locator("select").filter({ hasText: "हिन्दी" }).selectOption("hi"); await page.waitForTimeout(300); await shot("hindi-settings"); await tab("आज"); });
  await step("hindi-gym", async () => tab("जिम"));
  // Without a Sarvam key the voice and speech routes answer 502, and the saved examples take over.
  console.log(errors.length ? "PROBLEMS:\n" + errors.join("\n") : "No problems.");
  process.exitCode = errors.length ? 1 : 0;
  await browser.close();
})();
