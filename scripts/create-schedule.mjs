// Run once after the deploy: node --env-file=.env.local scripts/create-schedule.mjs
import { Client } from "@upstash/qstash";
const { QSTASH_TOKEN, APP_URL } = process.env;
if (!QSTASH_TOKEN || !APP_URL) throw new Error("Set QSTASH_TOKEN and APP_URL");
const res = await new Client({ token: QSTASH_TOKEN }).schedules.create({ destination: `${APP_URL.replace(/\/+$/, "")}/api/reminders/tick`, cron: "*/5 * * * *", scheduleId: "messmacro-tick" });
console.log(res);
