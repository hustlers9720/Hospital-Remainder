import { Appointment } from "../models/Appointment.js";
import { Doctor } from "../models/Doctor.js";
import { Reminder } from "../models/Reminder.js";
import { publicReminder } from "../utils/serialize.js";
import { processDueReminders } from "../services/reminderService.js";

export async function listReminders(req, res) {
  let appointmentIds = [];
  if (req.user.role === "patient") {
    appointmentIds = (await Appointment.find({ patientId: req.user.id }).select("_id")).map((item) => item._id);
  } else if (req.user.role === "doctor") {
    const doctor = await Doctor.findOne({ userId: req.user.id });
    appointmentIds = doctor
      ? (await Appointment.find({ doctorId: doctor._id }).select("_id")).map((item) => item._id)
      : [];
  } else {
    appointmentIds = (await Appointment.find().select("_id")).map((item) => item._id);
  }
  const reminders = await Reminder.find({ appointmentId: { $in: appointmentIds } }).sort({ scheduledAt: -1 });
  res.json({ reminders: reminders.map(publicReminder) });
}

export async function runReminders(_req, res) {
  const result = await processDueReminders();
  res.json(result);
}
