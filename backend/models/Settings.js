import { Schema, model } from "mongoose";
import { HOSPITAL } from "../utils/hospital.js";

const SettingsSchema = new Schema(
  {
    key: { type: String, unique: true, default: "hospital" },
    hospitalName: { type: String, default: HOSPITAL.name },
    location: { type: String, default: HOSPITAL.location },
    timeZone: { type: String, default: HOSPITAL.timezone },
    phone: { type: String, default: HOSPITAL.phone },
    email: { type: String, default: HOSPITAL.email },
    departments: { type: [String], default: [] },
    cancelLeadHours: { type: Number, default: 2 },
    emailEnabled: { type: Boolean, default: true },
    smsEnabled: { type: Boolean, default: true },
    inAppEnabled: { type: Boolean, default: true },
    autoConfirmBookings: { type: Boolean, default: false },
  },
  { timestamps: true },
);

export const Settings = model("Settings", SettingsSchema);
