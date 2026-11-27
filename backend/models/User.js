import { Schema, model } from "mongoose";

export const ROLES = ["patient", "doctor", "admin"];

const UserSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    phone: { type: String, required: true, trim: true },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ROLES, required: true, default: "patient" },
    gender: { type: String, enum: ["female", "male", "other", "unspecified"], default: "unspecified" },
    address: { type: String, default: "" },
    dateOfBirth: { type: String, default: "" },
    notificationPrefs: {
      inApp: { type: Boolean, default: true },
      email: { type: Boolean, default: true },
      sms: { type: Boolean, default: true },
    },
    active: { type: Boolean, default: true },
  },
  { timestamps: true },
);

export const User = model("User", UserSchema);
