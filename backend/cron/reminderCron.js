import cron from "node-cron";
import { processDueReminders } from "../services/reminderService.js";

let started = false;

export function startReminderCron() {
  if (started) return;
  started = true;
  const expression = process.env.REMINDER_CRON || "*/30 * * * * *";

  const tick = async () => {
    try {
      const result = await processDueReminders();
      if (result.processed > 0) console.info("[reminders]", result);
    } catch (error) {
      console.error("[reminders] cron failed", error);
    }
  };

  void tick();
  if (!cron.validate(expression)) {
    console.error(`[reminders] Invalid REMINDER_CRON "${expression}". Using every 30 seconds.`);
  }
  const schedule = cron.validate(expression) ? expression : "*/30 * * * * *";
  cron.schedule(schedule, () => {
    void tick();
  });
  console.info(`[reminders] Cron started (${schedule}). Test mode: ${process.env.REMINDER_TEST_MODE === "true"}`);
}
