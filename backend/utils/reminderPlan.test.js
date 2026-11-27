import assert from "node:assert/strict";
import test from "node:test";
import { planReminders } from "./reminderPlan.js";

const env = {
  REMINDER_TEST_MODE: "false",
  REMINDER_1_HOUR_MINUTES: "60",
  REMINDER_30_MINUTES: "30",
};

test("a 5:00 PM visit booked earlier in the day gets two pending reminders", () => {
  const startsAt = new Date("2026-11-27T11:30:00.000Z");
  const now = new Date("2026-11-27T06:30:00.000Z");
  const plans = planReminders(startsAt, now, env);

  assert.equal(plans.length, 2);
  assert.equal(plans[0].reminderType, "1_HOUR");
  assert.equal(plans[0].status, "PENDING");
  assert.equal(plans[0].scheduledAt.toISOString(), "2026-11-27T10:30:00.000Z");
  assert.equal(plans[1].reminderType, "30_MINUTES");
  assert.equal(plans[1].status, "PENDING");
  assert.equal(plans[1].scheduledAt.toISOString(), "2026-11-27T11:00:00.000Z");
});

test("booking less than one hour ahead cancels only the one-hour reminder", () => {
  const startsAt = new Date("2026-11-27T11:30:00.000Z");
  const now = new Date("2026-11-27T10:45:00.000Z");
  const plans = planReminders(startsAt, now, env);

  assert.equal(plans[0].status, "CANCELLED");
  assert.equal(plans[1].status, "PENDING");
  assert.equal(plans[1].scheduledAt.toISOString(), "2026-11-27T11:00:00.000Z");
});

test("booking less than 30 minutes ahead cancels both reminders", () => {
  const startsAt = new Date("2026-11-27T11:30:00.000Z");
  const now = new Date("2026-11-27T11:10:00.000Z");
  const plans = planReminders(startsAt, now, env);

  assert.equal(plans[0].status, "CANCELLED");
  assert.equal(plans[1].status, "CANCELLED");
});

test("a visit that is already in the past does not produce sendable reminders", () => {
  const startsAt = new Date("2026-11-27T11:30:00.000Z");
  const now = new Date("2026-11-27T12:00:00.000Z");
  const plans = planReminders(startsAt, now, env);

  assert.equal(plans.length, 2);
  assert.ok(plans.every((plan) => plan.status === "CANCELLED"));
});

test("test mode schedules short delays that still stay before the visit", () => {
  const startsAt = new Date("2026-11-27T11:30:00.000Z");
  const now = new Date("2026-11-27T10:00:00.000Z");
  const plans = planReminders(startsAt, now, {
    REMINDER_TEST_MODE: "true",
    REMINDER_TEST_1_HOUR_SECONDS: "70",
    REMINDER_TEST_30_MIN_SECONDS: "40",
  });

  assert.equal(plans[0].status, "PENDING");
  assert.equal(plans[0].scheduledAt.toISOString(), "2026-11-27T10:01:10.000Z");
  assert.equal(plans[1].scheduledAt.toISOString(), "2026-11-27T10:00:40.000Z");
});
