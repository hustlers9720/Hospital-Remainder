import { Schema, model } from "mongoose";

const WindowSchema = new Schema(
  {
    dayOfWeek: { type: Number, required: true, min: 0, max: 6 },
    start: { type: String, required: true },
    end: { type: String, required: true },
  },
  { _id: false },
);

const DoctorSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, unique: true },
    specialization: { type: String, required: true },
    department: { type: String, required: true },
    bio: { type: String, default: "" },
    room: { type: String, default: "" },
    slotMinutes: { type: Number, default: 30 },
    availability: { type: [WindowSchema], default: [] },
    active: { type: Boolean, default: true },
  },
  { timestamps: true },
);

DoctorSchema.index({ specialization: 1 });
DoctorSchema.index({ department: 1 });

export const Doctor = model("Doctor", DoctorSchema);
