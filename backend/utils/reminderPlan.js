export const REMINDER_TYPES = ["1_HOUR", "30_MINUTES"];

export function reminderLabel(type) {
  if (type === "1_HOUR") return "1 hour";
  if (type === "30_MINUTES") return "30 minutes";
  return type;
}

export function getReminderConfig(env = process.env) {
  const testMode = env.REMINDER_TEST_MODE === "true";
  if (testMode) {
    return {
      testMode: true,
      leadsMs: {
        "1_HOUR": Number(env.REMINDER_TEST_1_HOUR_SECONDS || 70) * 1000,
        "30_MINUTES": Number(env.REMINDER_TEST_30_MIN_SECONDS || 40) * 1000,
      },
    };
  }
  return {
    testMode: false,
    leadsMs: {
      "1_HOUR": Number(env.REMINDER_1_HOUR_MINUTES || 60) * 60 * 1000,
      "30_MINUTES": Number(env.REMINDER_30_MINUTES || 30) * 60 * 1000,
    },
  };
}

/**
 * Always returns exactly two reminder plans.
 * A plan is CANCELLED when its send time is already in the past,
 * when it would fall at or after the appointment, or when the visit itself is past.
 * Cancelled plans are stored so each appointment still has two records, and the cron job never emails them.
 */
export function planReminders(startsAt, now = new Date(), env = process.env) {
  const start = new Date(startsAt);
  const config = getReminderConfig(env);
  const graceMs = 5000;

  return REMINDER_TYPES.map((reminderType) => {
    const scheduledAt = config.testMode
      ? new Date(now.getTime() + config.leadsMs[reminderType])
      : new Date(start.getTime() - config.leadsMs[reminderType]);

    const appointmentPast = start.getTime() <= now.getTime();
    const alreadyExpired = scheduledAt.getTime() < now.getTime() - graceMs;
    const notBeforeVisit = scheduledAt.getTime() >= start.getTime();
    const expired = appointmentPast || alreadyExpired || notBeforeVisit;

    return {
      reminderType,
      scheduledAt,
      status: expired ? "CANCELLED" : "PENDING",
      reason: expired ? "Reminder time already passed" : "",
    };
  });
}
