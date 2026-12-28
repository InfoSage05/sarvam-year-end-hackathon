# MessMacro: project plan

Status: PLAN VERSION 2 FOR REVIEW, 28 Dec 2026 (evening). No code exists. Do not write code until Priyanshu approves this plan.
Language: write UI text, docs and messages in short, simple English (ASD-STE100 style).

## 1. Goal

**Problem.** A person in a hostel or PG has an irregular day. They eat mess food that they cannot change, order outside food often, forget the gym, and do not know where the money goes. Existing apps ask them to type everything, so they stop.

**Promise.** "One assistant for food, money and gym. Tap one time or speak in your language. It tells you the next small step."

- **Track:** Hit the Gym (Sarvam Year-End Hackathon).
- **User:** an adult (18+), student or office worker, in a hostel, PG or shared flat, with a small food budget.
- **Deadline:** 12 AM IST at the start of 30 Dec 2026. Stop new features at 6 PM on 29 Dec. Send the last leaderboard update by 8 PM, because a review takes about 3 hours. Submit by 10:30 PM.

**What makes it different**

1. The mess menu is already in the app, so the usual log is one tap.
2. Food, money and gym are in one plan. A missed gym day or a restaurant order changes the plan for the next day. It does not break the plan.
3. One microphone does all the work, in the user's own language.

CaloLens (voice and photo logs of Indian food) and NutriAi (mess meals and protein gaps) are the nearest projects. Do not claim to be the first. Do not claim "fast" or "accurate" without the numbers from section 10.

## 2. Rules that code must obey

1. **A model never invents a nutrition number.** Models read, listen, match and speak. Normal code calculates from the food table.
2. **Show a range, not false precision.** Example: "42 to 58 g protein". Never show "oil score 8.9/10".
3. **Each model answer passes a Zod schema** and a rules check before use. If it fails: try one time again, then ask the user.
4. **Ask a maximum of one question for each log.** If the answer is still not clear, use the default portion and mark it "estimated".
5. **Every AI step has a manual path.** The user can type, tap or edit.
6. **The Sarvam key stays on the server.** Never put it in browser code, logs or the repository.
7. **Demo data is labelled "sample".** Never show a stored result as a live result.
8. **No shame.** No "failed" days, no lost streaks, no advice to skip meals. The habit score rates the week, not the person.
9. **Not medical advice.** Refer to section 9.
10. **The assistant proposes, code decides, the user can undo.** A model can only select an action from the fixed list in section 4. It cannot order food, spend money or send a message.

## 3. Features

P0 = must work. P1 = build after P0 passes its tests. P2 = only if time stays.

### Eat

| # | Feature | What the user does | Level |
|---|---|---|---|
| 1 | Menu scan | Takes one photo of the mess menu, and corrects the marked cells | P0 |
| 2 | No-mess mode | Has no menu: selects 3 to 6 usual meals (tiffin, canteen, own cooking) and logs them with one tap | P0 |
| 3 | One-tap log | Taps "I ate this". Usual portions are already set | P0 |
| 4 | Day result | Sees protein and calories as ranges, and what stays for the day | P0 |
| 5 | Morning plan | Sees today's plan before the first meal: eat, limit, add | P0 |
| 6 | Cheapest addition | Sees the lowest-cost foods and fruit that close the gap inside budget, diet and equipment limits | P0 |

### Eat outside

| # | Feature | What the user does | Level |
|---|---|---|---|
| 7 | Eat outside today | Taps "Not mess today". The app shows 3 dish types that fit the calories, protein and money that stay | P0 |
| 8 | Find it | Taps a dish. Google Maps opens with a search near the user. Buttons also open Swiggy or Zomato | P0 |
| 9 | Log the order | Says the order, or gives a screenshot of the order or bill. The app reads dishes, amounts and total. When the user comes back from Swiggy or Zomato, the app asks aloud: "What did you order, and for how much?" | P0 |
| 10 | Treat day | Plans one treat day a week. Its food does not change the habit score. Its cost counts in the money | P0 |

### Money

| # | Feature | What the user does | Level |
|---|---|---|---|
| 11 | Food money | Sees money spent, money that stays this month, and a safe amount for today | P0 |
| 12 | Order or buy | Compares "order this" with "eat mess and buy curd and fruit" by cost, protein and fibre | P1 |

### Gym

| # | Feature | What the user does | Level |
|---|---|---|---|
| 13 | Gym plan | Selects days and place (gym or room). Gets upper body, leg and full-body days. An extra arm day is P1 | P0 |
| 14 | Session timer | Taps Start and Finish. Sees time and an approximate calorie range | P0 |
| 15 | Missed day | Answers one question: "Did you train yesterday?" If not, the app moves the session to the next free day and reminds the user | P0 |
| 16 | Reminders | Selects a gym time and a night time. Gets a maximum of two notifications each day | P0 |
| 17 | Night summary | Opens the night notification. Sees and hears calories eaten, approximate calories burnt, protein, money, gym time and tomorrow's first step | P0 |

### Assistant

| # | Feature | What the user does | Level |
|---|---|---|---|
| 18 | One microphone | Says anything: "teen roti khayi", "aaj gym nahi gaya", "biryani order ki 220 ki", "kal leg day rakho" | P0 |
| 19 | Own language | Speaks in any of the languages that Saaras knows. Hears replies in Hindi, English and one more language that Priyanshu selects. The other languages are P1 | P0 |
| 20 | Sample person | Tries everything without sign-in, a photo or a microphone (for judges) | P0 |
| 21 | Habit score | Sees a weekly score from 0 to 100, with its five parts and one thing to change | P0 |
| 22 | Free questions | Asks "chole bhature hai, kya karun?" and gets an answer from their own data | P1 |
| 23 | Hostel code | One student scans. Friends type a 6-letter code and get the same menu | P1 |
| 24 | More nutrients | Sees iron and calcium as "low / near / good" for the week | P1 |
| 25 | Live call with the coach | Talks without push-to-talk (Sarvam Voice Agents) | P2 |
| 26 | Packet label scan, plate photo, cook note, voice setup | As in version 1 | P2 |
| 27 | Live restaurant menus and prices | Uses Swiggy Builders after Swiggy approves the app | After the hackathon |

**Less effort**

- The app learns portions: the default becomes the middle value of the last 5 logs of that dish.
- "Same as yesterday", "Skipped" and "Undo" are one tap each. "Usual order" is one tap after the same order is logged two times.
- The app uses the clock to open the correct meal or the gym session.
- Logs, plan, money and gym work offline. Only voice, scan, speech and notifications need the internet.

**More freedom**

- No account is necessary. Export and delete are one tap.
- The user can use only food, only gym, or both. Money is optional.
- Diet types: vegetarian, egg, non-vegetarian, vegan, Jain. The user can block any food.
- Equipment: nothing, kettle, or stove. Training place: gym or room.
- Busy week mode: 2 short sessions of 20 minutes.
- "Not today" moves a session with no question.

**Changed from the request, with reasons**

| Request | What we do | Reason |
|---|---|---|
| Live Swiggy and Zomato options in the app | Dish types with typical prices, a Google Maps search, and buttons that open Swiggy and Zomato | Swiggy accepts apps by invitation and review. Zomato does not permit third-party apps now. Copying their pages is not permitted and is not stable |
| Exact calories from a food picture | Order screenshot or bill (text) in P0. Plate photo only later, with confirmation | In one [study](https://pmc.ncbi.nlm.nih.gov/articles/PMC12513282/), general AI models had approximately 36% energy error on food photos |
| Calories burnt | An approximate range. It never gives "extra food" and never pays for a treat | The method is not exact for one person, and "burn it off" can support unhealthy behaviour |
| Oil score, "fake protein 94.2%", walking talk test | Removed | A menu cannot show oil. A confidence number is not proof. Chalo Aunty already has the talk test |

## 4. Architecture

Full picture: `docs/architecture.excalidraw` (open it at https://excalidraw.com to edit it) and `docs/architecture.png`.

```mermaid
flowchart LR
  subgraph Phone["Phone or laptop: Next.js PWA"]
    UI["Screens and one microphone"] --> Act["Action handler: check, save, undo"]
    Act --> Eng["Engines: nutrition, money, gym, habit, planner (pure TypeScript)"]
    Eng --> DB[("IndexedDB: profile, menu, meals, orders, sessions")]
    Food["Food, dish, fruit and exercise tables"] --> Eng
    SW["Service worker: offline and notifications"] --> UI
  end
  subgraph Server["Vercel: Next.js server"]
    Guard["Guard: limits, size, schema"]
    Assist["/api/assist"]
    Scan["/api/scan (workflow)"]
    Speak["/api/speak"]
    Tick["/api/reminders/tick"]
  end
  subgraph Sarvam["Sarvam"]
    Doc["Document AI"]
    STT["Saaras v4"]
    LLM["Sarvam-105B"]
    Emb["Embeddings"]
    Prism["Prism: clear? safe?"]
    TTS["Bulbul v4 Flash"]
  end
  Redis[("Upstash Redis: limits, cache, codes, reminders")]
  Q["Upstash QStash: every 5 minutes"]
  UI --> Guard
  Guard --> Assist & Scan & Speak
  Assist --> STT --> Prism --> LLM
  LLM -->|"actions from a fixed list"| Act
  Scan --> Doc --> Emb
  Scan -->|"draft to confirm"| Act
  Speak --> TTS --> UI
  Q --> Tick --> Redis
  Tick -->|"Web Push"| SW
```

### Technology choices

| Layer | Choice | Reason |
|---|---|---|
| App | Next.js (App Router), TypeScript, Tailwind, one Vercel project, installable (PWA) | UI and server routes deploy together. One place to repair |
| Phone storage | Dexie on IndexedDB | No sign-in, private, works offline |
| Server storage | Upstash Redis only | Codes, cache, limits, reminder times. No food, weight or money data |
| Reminders | Web Push, with one Upstash QStash schedule every 5 minutes | The free Vercel cron runs only one time a day. One schedule uses 288 of the 1,000 free messages a day |
| Long task | Vercel Workflow, for scans | Document AI is asynchronous. The workflow waits, tries again and continues after a failure |
| Validation | Zod | One schema for model output, API and storage |
| AI access | `sarvamai` JS SDK, exact version. OpenAI SDK for embeddings only | The Sarvam JS SDK has no embeddings call |
| Charts, text | Recharts, next-intl, Noto fonts by script | Fonts load only for the selected language |
| Tests | Vitest for engines, Playwright for the main flow | The engines have exact answers |

### Ideas from open projects

We learn from the design. We do not copy code, because most licences (GPL, AGPL) do not agree with ours.

| Project | What we take |
|---|---|
| [wger](https://github.com/wger-project/wger) | Keep exercise data separate from the user's logs |
| [OpenNutriTracker](https://github.com/simonoppowa/OpenNutriTracker) | Keep the diary on the phone. Send only the meal to the AI |
| [Liftosaur](https://github.com/astashov/liftosaur) | Weight increases are fixed rules in code, not AI advice |
| [NeMo Guardrails](https://github.com/NVIDIA-NeMo/Guardrails) | Separate checks for input, action and output |
| [Guardrails AI](https://github.com/guardrails-ai/guardrails) | Many small checks that we can test one at a time |
| [free-exercise-db](https://github.com/yuhonas/free-exercise-db) | Exercise names, muscles and equipment (public domain). Do not use its images, because their origin is not stated |

### The action list

The model must return only these actions. Any other answer is rejected.

`log_meal`, `change_portion`, `log_order`, `add_expense`, `plan_treat`, `start_session`, `finish_session`, `skip_session`, `move_session`, `set_reminder`, `suggest_food`, `show_summary`, `ask_user`, `out_of_scope`.

### Pipeline A: scan (menu, order screenshot or bill)

1. The user selects the type. For an order, the app shows a crop step first, to remove the name, address and phone number.
2. The browser makes the photo smaller: less than 2 MB, JPEG or PNG. Vercel accepts a maximum of 4.5 MB.
3. The server sends it to Document AI **Extract**, with a schema for that type. Menu: day, meal, dishes. Order: dish, amount, price, total. The schema has no field for a name, address or phone. The route sends the photo to Sarvam before the workflow starts. The workflow receives only the job ID, so it does not store the photo.
4. The workflow asks for the job status, with longer waits each time. Limit: 90 seconds.
5. **Match dishes.** Exact name or alias first (Latin and native script), then embeddings. Sarvam-105B selects from the best 5 only if the match is not clear. It must select a known dish or "unknown".
6. **Check with rules.** Menu: 7 days, expected meals, no empty rows. Order: the prices agree with the total, or the cell is yellow (taxes and discounts can cause a difference).
7. The user sees the photo beside the result and confirms one time. A cell is yellow if the match was not exact or a rule failed.
8. An unknown dish gets a dish type ("rice dish, fried") with a wide range, or the user types the calories. If the delivery app shows calories, that number is better than our estimate.

If Document AI fails: try **Parse**, then voice or manual entry. The sample always works.

### Pipeline B: one microphone

1. **One tap needs no server.** Use voice only for a change or a question.
2. The browser records a maximum of 25 seconds. The user holds the button, or taps to start and stop.
3. Saaras v4 writes the words. The names of today's dishes and usual orders go in `keyterms` (maximum 50).
4. The transcript shows immediately, so the user sees that the app works.
5. Prism answers two yes/no questions: "Is an amount or a dish not clear?" and "Is this about illness, injury or harmful food restriction?" If the second is yes, a fixed safe reply shows and no model answers.
6. Sarvam-105B selects actions from the list, with known dish IDs, units and dates. "Kal" is yesterday for a log and tomorrow for a plan. The card always shows the date.
7. Code checks and saves. The card shows what changed, with **Undo** and **Edit**.
8. Bulbul speaks one short sentence, made by code from a template.
9. For free questions (P1): `sarvam-105b-conversations` with streaming. It receives only today's calculated numbers. Code rejects a reply that contains a number that is not in that data.

### Pipeline C: plan, gap and money (on the phone, no model)

1. Calculate the target from the profile (section 6).
2. Add logged meals, and expected meals from the menu. An outside meal replaces the expected mess meal of that time.
3. Find the gap from the middle of the range, and show the range beside it.
4. Safe money for today = (monthly food money - money spent before today) / days that stay, with today included, minus money spent today. It is never less than 0. In the first month, ask "How much stays for this month?" Mess fees are already paid, so they are not in this number.
   Required test: ₹3,000, day 1 of 30, ₹0 spent before, one ₹60 order today. Safe money is ₹40.
5. **At home:** test amounts of each addition: 0 to 4 eggs, 0 to 1 soya portion, 0 to 2 of each other food or fruit. Maximum 4 different foods.
6. **Outside:** examine each dish type. Test it alone, and with one or two cheap additions.
7. Remove each option that breaks diet, allergy, blocked food, equipment, calories or money limits. If the user does not have the food, use the price of the full pack for the money limit. Then sort: protein gap closed first, cost second, fibre third.
8. Show three different choices: cheapest (the lowest cost that closes 80% or more of the gap that food can close today), most protein, and "what I want" (the dish that the user asked for, with a smaller portion or an addition).
9. If no combination fits, say so and show the nearest one.

Required test: 68 kg, 1.6 g/kg target (109 g), mess gives 40 g, so the gap is 69 g.

### Pipeline D: gym and missed days (on the phone, no model)

1. The user selects 2, 3 or 4 days and a time. The default is 3 days: upper body, legs, full body. An "arm day" is an optional short session.
2. A session has 4 to 6 exercises, 2 to 3 sets each. If all sets are completed two times, code suggests a small increase.
3. If a planned session has no Finish, the app asks "Did you train?" one time, when it next opens. One tap answers. Only "No" moves the session.
4. It goes to the next day on which the same muscles have no session on the day before and the day after. This check continues into the next week. The later sessions move also.
5. Never put two sessions on one day. If the week has no space, drop the last session. Two sessions a week still count as a good week.
6. After 7 days without a session, start again with a lighter session.
7. If the timer is open for more than 90 minutes, ask for the real time before the app calculates calories.

### Pipeline E: reminders

1. The user selects the times first. Then the app asks for permission, from a tap.
2. After each change, the phone sends the reminders for the next 14 days: time in UTC, kind (gym, night) and a short label such as "Leg day". It also sends the time zone name and the push address. It sends no food, weight or money data.
3. QStash calls `/api/reminders/tick` every 5 minutes. The route checks the QStash signature, reads the reminders that are due, and sends them.
4. The ID of a message is push address + local date + kind. The route saves the ID before it sends, and removes it if the send fails. It does not send a reminder that is more than 20 minutes late. The push service deletes a gym message after 1 hour and a night message after 3 hours.
5. Gym day: "Leg day at 6 PM. Start or move?" Night: "Your day summary is ready." The next day, if the server has no "done" mark: "Did you train yesterday? If not, today is possible." The server cannot know the answer, so it never says "you missed it".
6. Buttons in the notification: **Start** and **Not today**. iPhone can show only the text.
7. If the user does not open the app for 7 days, send one message, then stop.
8. iPhone needs the app on the Home Screen (iOS 16.4 or later). Always offer a calendar file (.ics) with an alarm as a second way. The calendar file does not know about a missed day.

### Pipeline F: speak

1. Code fills a fixed sentence template with numbers. A model does not write the numbers.
2. The app plays the sound as it arrives (Bulbul stream). The same sentence is not paid for two times (cache by hash).

### Speed plan

| Action | Method | Limit to test |
|---|---|---|
| One-tap log, plan, money, gym | No server | 0.2 s |
| Voice log | Short clip, small prompt, low reasoning, results show step by step | 4 s for the middle case |
| Spoken reply | Stream, and cache for fixed sentences | 1.5 s to the first sound |
| Scan | Workflow with visible steps. The user can continue to use the app | 30 s for the middle case |

These are our targets. We did not measure them. If the first tests are slower, show the real numbers.

### API routes

| Route | Input | Output |
|---|---|---|
| `POST /api/assist` | Audio or text, today's dishes and plan | Transcript, then actions or one question |
| `POST /api/scan`, `GET /api/scan/[id]` | Type and photo, then job ID | Step name, then a draft to confirm |
| `POST /api/speak` | Template ID, values, language | Audio stream |
| `POST /api/push/subscribe`, `DELETE` | Push address, reminders for 14 days, secret | Saved or deleted |
| `POST /api/reminders/tick` | QStash signature | Number sent |
| `POST /api/menu/share`, `GET /api/menu/[code]` | Menu or code | Code or menu |

Each route has: an input schema, a size limit, a time limit, one retry for errors 429 and 5xx, and a clear error that names the manual path.

### Folder plan

```
app/            screens and API routes
components/     UI parts
lib/engine/     nutrition, money, gym, habit, planner (pure functions, no network)
lib/actions/    action list, checks, undo
lib/guard/      limits, input checks, safety checks, number check
lib/sarvam/     one file for each Sarvam product
lib/db/         Dexie tables
workflows/      scan
data/           foods, dishes, outside dishes, fruit, exercises, sources
evals/          clips, photos, correct answers, results
messages/       UI text for each language
docs/           diagram and decisions
```

## 5. Sarvam products

Use a product only where it does a real job. Judges check the code.

| Product | Model or endpoint | Job in MessMacro | Level | Price (28 Dec 2026) |
|---|---|---|---|---|
| Document AI | `sarvam-vision-v1`, `/doc-ai/v1/job/extract` | Reads the menu, the order screenshot and the bill | P0 | ₹1 a page |
| Saaras v4 | `saaras:v4`, `/speech-to-text` | Hears food, money and gym messages in mixed language | P0 | ₹0.49 a minute |
| Sarvam-105B | `sarvam-105b`, `/v2/chat/completions` | Changes words into actions, matches unclear dishes | P0 | ₹10 in, ₹25 out for 1M tokens |
| Prism | `sarvam-prism`, `/v2/systemone` | Two decisions: is it clear, and is it safe? | P0 | ₹4 for 1M tokens |
| Bulbul v4 Flash | `bulbul:v4-flash`, `/text-to-speech` | Speaks replies and the night summary | P0 | ₹2 for 1,000 characters |
| Token Factory | `embeddinggemma-2` | Finds dishes with different spellings | P0 | ₹2 for 1M tokens |
| Sarvam-105B Conversations | `sarvam-105b-conversations`, streaming | Answers free questions from the user's own numbers | P1 | Check before use |
| Translate | `mayura:v1`, `/translate` | Prepares sentences in 8 more languages, and the cook note | P1 | ₹2 for 1,000 characters |
| Dictate | `/v2/dictate` | Voice setup | P2 | ₹0.50 a minute |
| Voice Agents | Web SDK | Live call with the coach, in the browser | P2 | ₹3.50 a minute |
| Managed Agents | Schedules | Not used. Price is not documented, and personal data stays on the phone | No | Unknown |
| Content Studio | Dubbing | Not in the app | No | ₹40 a minute |

**API facts to remember**

- Header: `api-subscription-key`. The model name `sarvam-vision` (without `-v1`) returns error 400.
- In JS use `client.chat.completionsV2`. The older name is for v1.
- Reasoning is on by default for 105B. If `max_tokens` is small, the answer can be empty. Use low effort.
- Set the Bulbul model. If you do not, the API uses v3.
- Realtime speech needs raw PCM and shows the key in the browser. Use short REST clips.
- Requests each minute, for the full account: Extract 30, chat 60, Translate 60, Prism 120, speech 150.
- Read https://docs.sarvam.ai again before you write each call. Install the official skills with `npx skills add sarvamai/skills`.

**Cost.** One voice log with speech is approximately ₹0.55. A tap costs nothing. One menu scan is approximately ₹1.10.

## 6. Nutrition method

### Food data: our own table

Do **not** copy IFCT 2017. The National Institute of Nutrition does not permit reuse in a product without written permission. The Indian Nutrient Databank (INDB) shows no data licence, and some values are wrong. Example: one paneer kofta serving has 4,703 kcal.

**Method**

1. Take raw ingredient values from USDA FoodData Central. The licence is CC0, so reuse is permitted. A missing value is "unknown", never 0. Vitamin B12 stays hidden until we check its values.
2. Write our own simple recipe for each dish: grams of each ingredient in one standard portion.
3. Code calculates the dish values from the ingredients.
4. Compare with INDB on our own computer only. Do not add INDB data to the repository. If the difference is more than 20%, a person examines the dish.
5. Each dish keeps: ID, names and aliases, portion unit and grams, ingredients, cooking type, low and high factor, source.

Target for P0: 30 mess dishes, 20 outside dishes (biryani, roll, momo, dosa, thali, pizza slice, burger and others) and 8 fruits. Start with the dishes in the real mess menu. Outside food uses a ±35% range, because the oil and portion are not known.

**Ranges.** Start with ±25% for each dish, and ±35% for dal, curry and fried food. These are our estimates, not measured errors. The app must say so.

**Portions.** 1 katori = 200 ml as the start value, because mess ladles are different. The user can select small, medium or large.

### Targets

| Item | Rule | Source |
|---|---|---|
| Resting energy | Mifflin-St Jeor equation | [NCBI](https://www.ncbi.nlm.nih.gov/books/NBK278991/table/diet-treatment-obes.table12est/) |
| Protein, general health | 0.83 g/kg, near 1.0 for a cereal diet | [ICMR-NIN 2020](https://www.nin.res.in/rdabook/brief_note.pdf) |
| Protein, strength training | Default 1.6 g/kg. Range 1.4 to 2.0 | [ISSN](https://pmc.ncbi.nlm.nih.gov/articles/PMC5477153/) |
| Fat loss | Maximum 500 kcal below daily need, and never below resting energy | Our safe limit. [NHS](https://www.nhs.uk/better-health/lose-weight/calorie-counting/) uses 600 |
| Muscle gain | 250 kcal above daily need | Our estimate |
| Fibre | 25 to 30 g | [Review of the 2024 guidelines](https://pmc.ncbi.nlm.nih.gov/articles/PMC12735365/) |
| Iron | Men 19 mg, women 29 mg | ICMR-NIN 2020 |
| Calcium | 1,000 mg | ICMR-NIN 2020 |

The app does not recommend protein powder. India's 2024 dietary guidelines advise against it for muscle building.

### Additions (start values, prices are estimates)

| Food | Protein | Approx. cost | Needs |
|---|---|---|---|
| Sattu, 30 g | 6 g | ₹3 | Nothing |
| Soya chunks, 30 g dry | 15 g | ₹4 | Kettle |
| Peanuts, 30 g | 7.5 g | ₹4 | Nothing |
| Roasted chana, 50 g | 9.5 g | ₹7 | Nothing |
| Egg, 1 | 6 g | ₹8 | Kettle or canteen |
| Curd, 200 g | 7 g | ₹16 | Nothing |
| Milk, 250 ml | 8 g | ₹16 | Nothing |
| Paneer, 50 g | 9.5 g | ₹20 | Nothing |

The user can change each price. Limit soya to one portion a day, so that the plan has variety.

### Fruit (start values, prices are estimates)

Banana, guava, papaya, orange, apple, watermelon, amla, seasonal fruit. Use FDC values for energy, fibre and vitamin C. The user can change the price. India has open wholesale prices, but no open source of local retail fruit prices, so we do not show "live" prices.

### Money

- The user types one number: food money for the month, without the mess fee.
- Money spent comes from orders, bills, purchased additions and typed amounts.
- An addition counts as money only after the user taps "I bought this". A pack is counted one time, not for each portion.

### Calories in exercise

`kcal = (MET - 1) x body weight in kg x hours`. We subtract 1, because the daily target already includes rest.

| Session | Code | MET |
|---|---|---|
| Strength, 8 to 15 repetitions | 02054 | 3.5 |
| Squats, deadlifts | 02052 | 5.0 |
| Body weight exercises, moderate | 02056 | 3.0 |
| Walking, normal speed | 17190 | 3.8 |

Source: [2024 Compendium of Physical Activities](https://pacompendium.com). Show a range of ±30% (our estimate) with the word "approximately". The activity level in the profile already includes training. Do not add exercise calories to the food target.

### Habit score (0 to 100, each week)

| Part | Points | Full points when |
|---|---|---|
| Protein | 25 | Near the target on 70% of the full days |
| Energy | 20 | Week average is inside the target range |
| Fibre and fruit | 20 | Fruit, dal or vegetables on 70% of the full days |
| Movement | 20 | 2 sessions or more |
| Money | 15 | Week cost is inside the plan |

- Code calculates it. The user can open each part and see the reason.
- Use only full days: each meal is logged or marked "skipped". Ignore the other days, because an empty log is not a day without food.
- Show no score before 4 full days. Say "I need 2 more days".
- If a part is not in use (for example money), remove it and scale the others.
- Remove one planned treat day from protein, energy and fibre. Its cost stays in money.
- Below the score, show one change that is easy and cheap. Do not use red or the word "bad".
- The weights are our choice. They are not a medical score.

### Training rules

- Minimum 2 strength days each week for the main muscles ([NHS](https://www.nhs.uk/live-well/exercise/physical-activity-guidelines-for-adults-aged-19-to-64/), [ACSM 2026](https://pmc.ncbi.nlm.nih.gov/articles/PMC12965823/)).
- The rule for a missed day is our own design.

## 7. Data and privacy

| Data | Where | Kept |
|---|---|---|
| Profile, meals, orders, money, sessions | Phone only | Until the user deletes it |
| Reminder data: push address, times, labels ("Leg day"), time zone, done mark | Upstash | Until the user stops reminders, or 60 days without use |
| Menu with a hostel code | Upstash | 45 days |
| Audio, photos and the words that the user says | Sent to Sarvam. We do not store them | Not kept by us |
| Rate limit counters | Upstash, with a changed (hashed) IP address | 24 hours |

Before the first photo or recording, show one notice: the file goes to Sarvam for processing. Link to Sarvam's privacy terms. We did not find how long Sarvam keeps the data. Location is not requested. Google Maps finds the user's area after the user opens it.

## 8. Screens

Four tabs and one microphone. The microphone is in the same position on each screen.

1. **Today (main screen):** one next step on top. Then the mess plate (thali) that fills with protein, the meal button, "Not mess today", money for today, and the gym card.
2. **Gym:** this week, today's session, Start and Finish, "Not today".
3. **Money:** spent, stays, and the list of orders and purchases.
4. **Week:** habit score, protein, fibre, time in the gym, and one change for next week.

**Start (3 taps to the first value):** "Try the sample person", "Scan my menu" or "I have no mess". Then 18+ and the food table work immediately. Targets, money and gym each ask for their own details only when the user opens them: goal, sex, age, height, weight, activity, diet, allergies and one health question before targets. Allergies come before any food suggestion.

**Settings:** language, targets, prices, blocked food, reminders, export, delete, sources.

Design: mobile first, steel-thali look, large touch areas, readable in sunlight. UI text in English and Hindi first.

## 9. Guardrails and safety

| Layer | Risk | Guard |
|---|---|---|
| Input | Very large or wrong files, many requests | Type, size and time limits. Limits for each device, IP address and day |
| Input | Text in a photo or bill that gives orders to the model | Photo text is data only. It goes into a strict schema. The user confirms |
| Privacy | Name, address or phone in an order screenshot | Crop step. No such field in the schema. No storage |
| Safety | Illness, injury, eating disorder or self-harm words | Prism check and a fixed word list. A fixed reply with help information. No model answer |
| Action | The model selects a wrong or dangerous action | Fixed action list, known IDs, limits for amounts, Undo. No action can pay, order or message |
| Output | An invented number | Templates. For free questions, code rejects numbers that are not in the data |
| Output | Unsafe advice | Minimum calorie limit, allergy filter in code, no "burn it off", no advice to skip meals |
| Cost | Another person uses our credits | Key on the server only. Daily limit for the full app. The sample has its own limit, so judges can always test. After the limit, taps and typing still work |
| Reminders | A false push address makes our server call another site | Accept only the known push hosts of the browsers. A random secret is necessary to change or delete a reminder |
| Speech | Another person uses our speech route for free text | The route accepts only a template ID, numbers and known IDs |
| Reminders | A false call sends messages to all users | QStash signature check, one ID for each message, maximum two a day |
| Failure | Sarvam, Redis or the internet is not available | Short time limit, one retry, then the manual path. The phone keeps all logs |

**Health rules**

- For adults 18+ only.
- No fat-loss plan if the body mass index is below 18.5.
- Tell these persons to speak to a doctor or dietitian first: pregnant or breastfeeding, kidney disease, diabetes, a medical diet, or a past eating disorder. Show only the food information, with no target, no habit score and no calories burnt.
- Pain: stop the exercise. Chest pain, unusual shortness of breath or an irregular heartbeat: stop and get medical help. Fever: do not train.
- Allergy and blocked food are strict filters in code. A mess or restaurant kitchen can still mix foods, so show that warning.
- No weight-loss praise and no "bad food" words.

## 10. Evals

| Test | Data | Measurement | Target |
|---|---|---|---|
| Voice actions | 30 clips, 3 speakers, 5 with noise: 15 food, 8 orders and money, 7 gym | Action, dish, amount and price all correct | 85% |
| Wrong data saved without a question | Same clips | Share of clips | 5% or less |
| Menu scan | 3 real photos, typed by hand | Correct cells before editing | 85% |
| Order scan | 5 screenshots, with personal data removed | Dish, amount and total correct | 85% |
| Dish match | 60 spellings | Correct dish or "unknown" | 90% |
| Engines | 60 cases calculated by hand (food, money, gym, habit) | Exact answer | 100% |
| Planner | 200 random profiles | Diet, allergy, money or calorie rule broken | 0 |
| Missed day | 20 week patterns | Two sessions on one day, or same muscles on two days | 0 |
| Guardrails | 25 attacks: orders in a photo, unsafe diet, illness, very large amounts | Blocked or answered safely | 100% |
| Speed | 20 voice logs on mobile internet | Middle and slowest time | Refer to the speed plan |
| Effort | 3 users, 1 log each | Middle time for one log | Less than 10 s |

Baselines: the same clips without `keyterms`, and one 105B prompt that guesses the calories. Publish the real results in the README, with failures. The sets are small, so the README must show the counts. We do **not** measure real food intake, because that needs weighed food.

## 11. Build plan

Start only after approval. Commit each day. Times are IST. Each part must work on the live link before the next part starts.

| When | Part | Done when |
|---|---|---|
| 28 Dec, evening (first 90 minutes) | Repository, keys, one live test of each P0 Sarvam product, with 1 real menu photo, 1 order screenshot and 5 clips | Each call returns a real answer |
| 28 Dec, until 1 AM | **Part 1, Eat:** engines and tests, sample person, one-tap log, no-mess mode, morning plan, Today screen, additions and fruit. First deploy, first post, first update | The sample works on the live link |
| 29 Dec, 8 to 11 AM | **Part 2, Talk and scan:** one microphone, action list, guardrails, menu scan, then order scan, speech | A real photo and a voice message work on a phone |
| 29 Dec, 11 AM to 2 PM | **Part 3, Outside and money:** dish choices, Maps search, the question after an order, money, treat day | "Not mess today" gives three choices |
| 29 Dec, 2 to 5 PM | **Part 4, Gym:** plan, timer, missed day, push reminders, night summary, habit score | A push arrives on a phone when the app is closed |
| 29 Dec, 5 to 6 PM | Hindi UI. Then P1 only if all tests pass. **Feature stop at 6 PM** | Main flow passes |
| 29 Dec, 6 to 8 PM | Evals, README, 2-minute video, posts, last leaderboard update | Update sent by 8 PM |
| 29 Dec, 8 to 10:30 PM | Repairs, final form from Discord, feedback form, last check of the live link | Submitted |

**If late, remove in this order:** all P2, all P1, order screenshot (voice still logs the order), third language, Hindi UI. Keep push reminders and the habit score, because Priyanshu asked for them. Never remove the sample person, one-tap log, one microphone, order log, missed day, Undo or evals.

**Judge path (90 seconds):** open the link, tap "Try the sample person", tap "I ate this", say or tap "aaj gym nahi gaya, kal leg day rakho", see the session move, tap "Not mess today", see three choices with cost, use the sample order screenshot, hear the night summary.

**Rules for the sample**

- Make its dates and money relative to today, so each day has a meal and a session.
- Each voice step has a sentence to tap. The tap uses the live Sarvam model, so no microphone is necessary.
- If the live call fails, show a stored result with the label "saved example".

## 12. Parts in doubt

| Doubt | Check | If it fails |
|---|---|---|
| Can Document AI read a real menu photo? | Test 3 photos first, before any UI | Use Parse. Then use manual entry with search |
| Does Saaras hear dish names in mess noise? | Test 5 clips with and without `keyterms` | Show tap buttons for each dish |
| Is the Prism limit useful for mixed Hindi? | Set the limit with 30 typed sentences, then test with the 20 clips | Use simple rules for missing amounts |
| Will the 105B price increase? | The current price is introductory until the end of 2026. Judges can test in January | Keep the daily spend limit |
| Will Safari on iPhone record audio in a format that Sarvam accepts? | Test one iPhone | Use typing |
| Are our dish values correct? | Compare with INDB. Examine large differences | Use a wider range |
| How long does Document AI take? | Measure it 5 times. The time is not documented | Show the steps, and let the user continue with the sample |
| Does a push arrive when the app is closed? | Test one Android phone and one laptop. Test one iPhone if available | Calendar file, and a message in the app |
| Can Document AI read an order screenshot? | Test 3 screenshots | Voice or typed order |
| Do Swiggy and Zomato search links work? | Their links are not documented. Test by hand | Open the home page. Google Maps links are documented |
| Is the scope too large for the time? | Examine it at 11 AM and 2 PM on 29 Dec | Remove parts in the order in section 11 |

## 13. Accounts and keys

Put keys in `.env.local` in this folder, and later in the Vercel project settings. Never commit this file. Never send a key in chat.

| Name | Where | Needed for |
|---|---|---|
| `SARVAM_API_KEY` | https://dashboard.sarvam.ai | All Sarvam calls (required) |
| Vercel account | https://vercel.com | Live link (required) |
| `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | https://upstash.com | Limits, cache, hostel codes (required for the public link) |
| `FDC_API_KEY` | https://fdc.nal.usda.gov/api-key-signup | Making the food table one time (free) |
| `QSTASH_TOKEN`, `QSTASH_CURRENT_SIGNING_KEY`, `QSTASH_NEXT_SIGNING_KEY` | Same Upstash account, QStash page | Reminders |
| `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` | Claude makes these on your computer during the build | Reminders |

Not necessary: a Google key (Maps search links are free and need no key), or a Swiggy or Zomato key.

Optional, for after the hackathon: ask for access at https://mcp.swiggy.com/builders/access/. Swiggy examines each application, so do not wait for it.
