import { MAX_REMINDER_RETRIES } from "../utils/hospital.js";
import { planReminders, reminderLabel } from "../utils/reminderPlan.js";
import { formatDateLabel, formatTimeLabel } from "../utils/time.js";
import { Appointment } from "../models/Appointment.js";
import { Doctor } from "../models/Doctor.js";
import { Reminder } from "../models/Reminder.js";
import { Settings } from "../models/Settings.js";
import { User } from "../models/User.js";
import { deliverReminder } from "./notify.js";
import { buildReminderEmail } from "../templates/reminderEmail.js";

const ACTIVE = ["scheduled", "confirmed"];

export async function cancelPendingReminders(appointmentId, reason = "Appointment is no longer active") {
  await Reminder.updateMany(
    { appointmentId, status: { $in: ["PENDING", "FAILED"] } },
    { $set: { status: "CANCELLED", lastError: reason, claimedUntil: null } },
  );
}

export async function scheduleRemindersForAppointment(appointment) {
  if (!ACTIVE.includes(appointment.status)) {
    await cancelPendingReminders(appointment._id.toString());
    return Reminder.find({ appointmentId: appointment._id }).sort({ scheduledAt: 1 });
  }

  const patientId = appointment.patientId?._id || appointment.patientId;
  const plans = planReminders(appointment.startsAt, new Date());
  const saved = [];

  for (const plan of plans) {
    const existing = await Reminder.findOne({
      appointmentId: appointment._id,
      reminderType: plan.reminderType,
    });
    const sameTime = existing && existing.scheduledAt.getTime() === plan.scheduledAt.getTime();

    // A delivered reminder for this exact send time is never created again.
    // Pending and failed rows are left alone so retries do not reset.
    // Cancelled rows are replaced when the visit is active again or the time changes.
    if (sameTime && existing.status === "SENT") {
      saved.push(existing);
      continue;
    }
    if (sameTime && plan.status === "PENDING" && (existing.status === "PENDING" || existing.status === "FAILED")) {
      saved.push(existing);
      continue;
    }

    const reminder = await Reminder.findOneAndUpdate(
      { appointmentId: appointment._id, reminderType: plan.reminderType },
      {
        $set: {
          patientId,
          scheduledAt: plan.scheduledAt,
          status: plan.status,
          retryCount: 0,
          lastError: plan.reason,
          sentAt: null,
          claimedUntil: null,
          channelsAttempted: [],
        },
      },
      { upsert: true, returnDocument: "after", setDefaultsOnInsert: true },
    );
    saved.push(reminder);
  }

  return saved;
}

export async function rescheduleReminders(appointment) {
  return scheduleRemindersForAppointment(appointment);
}

async function claimReminder(reminder, now) {
  return Reminder.findOneAndUpdate(
    {
      _id: reminder._id,
      status: reminder.status,
      $or: [{ claimedUntil: null }, { claimedUntil: { $lte: now } }, { claimedUntil: { $exists: false } }],
    },
    { $set: { claimedUntil: new Date(now.getTime() + 2 * 60 * 1000) } },
    { returnDocument: "after" },
  );
}

export async function processDueReminders(limit = 25) {
  const now = new Date();
  const retryCutoff = new Date(now.getTime() - 60 * 1000);
  const due = await Reminder.find({
    $and: [
      {
        $or: [
          { status: "PENDING", scheduledAt: { $lte: now } },
          { status: "FAILED", retryCount: { $lt: MAX_REMINDER_RETRIES }, updatedAt: { $lte: retryCutoff } },
        ],
      },
      {
        $or: [{ claimedUntil: null }, { claimedUntil: { $lte: now } }, { claimedUntil: { $exists: false } }],
      },
    ],
  })
    .sort({ scheduledAt: 1 })
    .limit(limit);

  let sent = 0;
  let failed = 0;
  let skipped = 0;

  for (const reminder of due) {
    const claimed = await claimReminder(reminder, now);
    if (!claimed) continue;

    const appointment = await Appointment.findById(claimed.appointmentId);
    if (!appointment || !ACTIVE.includes(appointment.status) || appointment.startsAt.getTime() <= now.getTime()) {
      claimed.status = "CANCELLED";
      claimed.lastError = appointment ? "Appointment is not eligible for a reminder" : "Appointment not found";
      claimed.claimedUntil = null;
      await claimed.save();
      skipped += 1;
      continue;
    }

    const [patient, doctor, settings] = await Promise.all([
      User.findById(appointment.patientId),
      Doctor.findById(appointment.doctorId).populate("userId"),
      Settings.findOne({ key: "hospital" }),
    ]);

    if (!patient || !doctor) {
      claimed.status = "FAILED";
      claimed.retryCount += 1;
      claimed.lastError = "Missing patient or doctor";
      claimed.claimedUntil = null;
      await claimed.save();
      failed += 1;
      continue;
    }

    const doctorUser = doctor.userId;
    const hospitalName = settings?.hospitalName || "CareLink General Hospital";
    const location = appointment.location || settings?.location || "";
    const email = buildReminderEmail({
      patientName: patient.name,
      doctorName: doctorUser?.name || "your doctor",
      dateLabel: formatDateLabel(appointment.startsAt, appointment.timeZone),
      timeLabel: formatTimeLabel(appointment.startsAt, appointment.timeZone),
      reminderType: claimed.reminderType,
      hospitalName,
      location,
    });

    const result = await deliverReminder({
      recipient: patient,
      title: email.subject,
      message: email.text,
      html: email.html,
      appointmentId: appointment._id.toString(),
      reminderId: claimed._id.toString(),
    });

    claimed.channelsAttempted = result.channels;
    claimed.claimedUntil = null;
    if (result.ok) {
      claimed.status = "SENT";
      claimed.sentAt = new Date();
      claimed.lastError = "";
      sent += 1;
    } else {
      claimed.retryCount += 1;
      claimed.lastError = result.error || "Notification failed";
      claimed.status = "FAILED";
      failed += 1;
      console.error(
        `[reminders] ${reminderLabel(claimed.reminderType)} failed for appointment ${appointment._id}: ${claimed.lastError}`,
      );
    }
    await claimed.save();
  }

  return { processed: due.length, sent, failed, skipped };
}
