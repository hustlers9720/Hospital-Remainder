import { Schema, model } from "mongoose";

const NotificationSchema = new Schema(
  {
    recipientId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    appointmentId: { type: Schema.Types.ObjectId, ref: "Appointment", default: null },
    reminderId: { type: Schema.Types.ObjectId, ref: "Reminder", default: null },
    title: { type: String, required: true },
    message: { type: String, required: true },
    channel: { type: String, enum: ["in-app", "email", "sms"], required: true },
    deliveryStatus: { type: String, enum: ["pending", "sent", "failed"], default: "sent" },
    readAt: { type: Date, default: null },
  },
  { timestamps: true },
);

NotificationSchema.index({ recipientId: 1, createdAt: -1 });

export const Notification = model("Notification", NotificationSchema);
