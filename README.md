# MessMacro

One assistant for food, money and gym. For adults in a hostel, PG or shared flat.
Built for the Sarvam Year-End Hackathon (track: Hit the Gym).

## What it does

- **Food:** logs a mess meal with one tap. Shows protein and calories as ranges. Gives low-cost additions.
- **Menu and orders:** reads a photo of the mess menu, an order screenshot or a bill. You check the result before you save it.
- **Eat outside:** shows dish types that fit your money and food needs. Opens Google Maps, Swiggy or Zomato.
- **Money:** shows the money that you spent, the money that stays and a safe amount for today.
- **Gym:** plans sessions, times them and moves a missed session. Sends reminders.
- **One microphone:** say or type what you did. The app shows what changed. You can undo it.
- **Week:** shows a habit score.

Screens are in English and Hindi. Some text is in English only.
No account is necessary. Your logs stay on your phone.
Use "Try the sample person" to test the app without your own data.

## Rules

- A model does not write nutrition numbers. Code calculates them from a food table.
- A model can only select actions from a fixed list.
- This app is not medical advice.

## Folder map

| Folder | Content |
|---|---|
| `app/` | Screen and API routes |
| `components/` | Screen parts |
| `lib/engine/` | Nutrition, money, gym, habit and planner calculations |
| `lib/actions/` | Action list, checks, save and undo |
| `lib/guard/` | Request limits, safety words, speech sentences, menu check |
| `lib/sarvam/` | Sarvam calls |
| `lib/push/` | Reminders on the server |
| `lib/client/`, `lib/db/` | Browser code and phone storage |
| `data/` | Food, dish, exercise and sample data |
| `messages/` | English and Hindi text |
| `public/` | Icon, manifest, service worker |
| `scripts/` | Smoke test, schedule, food check |
| `tests/` | Engine tests (`npm test`) |
| `evals/` | Voice action eval |

## Sarvam products

| Product | Use | File |
|---|---|---|
| Saaras v4 (`saaras:v4`) | Changes speech to text | `lib/sarvam/speech.ts` |
| Sarvam-105B (`sarvam-105b`) | Changes a message into actions | `lib/sarvam/understand.ts` |
| Prism (`sarvam-prism`) | Checks if a message is unclear or unsafe | `lib/sarvam/prism.ts` |
| Bulbul v4 Flash (`bulbul:v4-flash`) | Speaks short replies in English or Hindi | `lib/sarvam/speech.ts` |
| Document AI Extract (`sarvam-vision-v1`) | Reads menus, order screenshots and bills | `lib/sarvam/documents.ts` |
| Embeddings (`embeddinggemma-2`) | Matches dish names with different spellings | `lib/sarvam/embeddings.ts` |

## Setup on Windows

You need Node.js and a Sarvam API key. Use PowerShell in the project folder.

```powershell
npm i
Copy-Item .env.example .env.local
npm run vapid
```

Open `.env.local` and set these values:

| Name | Needed for |
|---|---|
| `SARVAM_API_KEY` | All Sarvam calls (required) |
| `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` | Reminders. Copy them from `npm run vapid` |
| `VAPID_SUBJECT` | Reminders. Your email, as `mailto:...` |
| `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | Reminders, hostel codes, shared request limits |
| `QSTASH_TOKEN`, `QSTASH_CURRENT_SIGNING_KEY`, `QSTASH_NEXT_SIGNING_KEY` | Reminders |
| `APP_URL` | The schedule script |

Then run:

```powershell
npm run dev
```

Open http://localhost:3000.

To test the Sarvam key, run this command. `npm run smoke` alone does not read `.env.local`.

```powershell
node --env-file=.env.local scripts/smoke-sarvam.mjs
```

The smoke test calls Sarvam-105B, Prism, Bulbul and embeddings. It does not test Saaras or Document AI.

Never commit `.env.local`.

## Deploy on Vercel

1. Push the repository to GitHub.
2. In Vercel, select **Add New > Project** and import the repository.
3. Add the values from `.env.local` in **Settings > Environment Variables**.
4. Deploy.
5. Set `APP_URL` to the live address, with no `/` at the end. Do this in Vercel and in `.env.local`.

## Reminder schedule (QStash)

Run this one time after the deploy:

```powershell
node --env-file=.env.local scripts/create-schedule.mjs
```

QStash then calls `/api/reminders/tick` every 5 minutes.
On iPhone, add the app to the Home Screen first. The calendar file is a second way to get gym alarms.

## Honest limits

- Most ingredient values are from USDA FoodData Central (SR Legacy). Poha, paneer, roasted gram and soya chunks are estimates. Recipes and portions are assumptions.
- Prices are typical values, not live prices. The app has no live restaurant menus.
- No live Sarvam call is tested yet.
- Accuracy and speed are not measured. The [eval](evals/README.md) is not yet run.
- The browser asks for the result of a scan again and again. The app does not use Vercel Workflow. If you close the page, the scan result is lost.
- The app does not use next-intl or Recharts.
- Without Upstash, request limits are kept in server memory only, and reminders and hostel codes do not work.
