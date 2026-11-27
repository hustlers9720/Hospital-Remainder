import { Schema, model } from "mongoose";
import { REMINDER_TYPES } from "../utils/reminderPlan.js";

export const REMINDER_STATUSES = ["PENDING", "SENT", "FAILED", "CANCELLED"];

const ReminderSchema = new Schema(
  {
    appointmentId: { type: Schema.Types.ObjectId, ref: "Appointment", required: true, index: true },
    patientId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    reminderType: { type: String, enum: REMINDER_TYPES, required: true },
    scheduledAt: { type: Date, required: true, index: true },
    status: { type: String, enum: REMINDER_STATUSES, default: "PENDING", index: true },
    sentAt: { type: Date, default: null },
    retryCount: { type: Number, default: 0 },
    lastError: { type: String, default: "" },
    claimedUntil: { type: Date, default: null },
    channelsAttempted: { type: [String], default: [] },
  },
  { timestamps: true },
);

ReminderSchema.index({ appointmentId: 1, reminderType: 1 }, { unique: true });
ReminderSchema.index({ status: 1, scheduledAt: 1 });

export const Reminder = model("Reminder", ReminderSchema);
