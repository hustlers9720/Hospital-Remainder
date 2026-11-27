import { Schema, model } from "mongoose";
import { APPOINTMENT_STATUSES } from "../utils/hospital.js";

const AppointmentSchema = new Schema(
  {
    patientId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    doctorId: { type: Schema.Types.ObjectId, ref: "Doctor", required: true, index: true },
    startsAt: { type: Date, required: true, index: true },
    durationMinutes: { type: Number, required: true, default: 30 },
    timeZone: { type: String, required: true },
    status: { type: String, enum: APPOINTMENT_STATUSES, default: "scheduled", index: true },
    location: { type: String, required: true },
    reason: { type: String, default: "" },
    notes: { type: String, default: "" },
    patientConfirmedAt: { type: Date, default: null },
    cancellationReason: { type: String, default: "" },
    rescheduleCount: { type: Number, default: 0 },
  },
  { timestamps: true },
);

AppointmentSchema.index(
  { doctorId: 1, startsAt: 1 },
  {
    unique: true,
    partialFilterExpression: { status: { $in: ["scheduled", "confirmed"] } },
  },
);

export const Appointment = model("Appointment", AppointmentSchema);
