import { Appointment } from "../models/Appointment.js";
import { Doctor } from "../models/Doctor.js";
import { Reminder } from "../models/Reminder.js";
import { Settings } from "../models/Settings.js";
import { HOSPITAL, SLOT_MINUTES, CANCEL_LEAD_MS } from "../utils/hospital.js";
import { HttpError } from "../utils/httpError.js";
import { publicAppointment, publicReminder } from "../utils/serialize.js";
import { zonedLocalToUtc } from "../utils/time.js";
import { optionalString, requireDate, requireString, requireTime } from "../utils/validate.js";
import { listOpenSlots } from "../services/slotService.js";
import {
  cancelPendingReminders,
  rescheduleReminders,
  scheduleRemindersForAppointment,
} from "../services/reminderService.js";

const ACTIVE = ["scheduled", "confirmed"];

function loadAppointment(id) {
  return Appointment.findById(id)
    .populate({ path: "doctorId", populate: { path: "userId" } })
    .populate("patientId");
}

async function canAccess(user, appointment) {
  if (!appointment) return false;
  if (user.role === "admin") return true;
  if (user.role === "patient") return String(appointment.patientId?._id || appointment.patientId) === user.id;
  if (user.role === "doctor") {
    const doctor = await Doctor.findOne({ userId: user.id });
    const doctorId = appointment.doctorId?._id || appointment.doctorId;
    return doctor ? String(doctorId) === String(doctor._id) : false;
  }
  return false;
}

async function withReminders(appointment) {
  const reminders = await Reminder.find({ appointmentId: appointment._id }).sort({ scheduledAt: 1 });
  return publicAppointment(appointment, { reminders: reminders.map(publicReminder) });
}

export async function listAppointments(req, res) {
  const scope = req.query.scope || "mine";
  const patientId = req.query.patientId;
  const filter = {};

  if (req.user.role === "patient") {
    filter.patientId = req.user.id;
  } else if (req.user.role === "doctor") {
    const doctor = await Doctor.findOne({ userId: req.user.id });
    if (!doctor) return res.json({ appointments: [] });
    filter.doctorId = doctor._id;
    if (patientId) filter.patientId = patientId;
  } else if (patientId) {
    filter.patientId = patientId;
  } else if (scope === "mine") {
    filter.patientId = req.user.id;
  }

  const appointments = await Appointment.find(filter)
    .sort({ startsAt: 1 })
    .populate({ path: "doctorId", populate: { path: "userId" } })
    .populate("patientId");
  res.json({ appointments: appointments.map((item) => publicAppointment(item)) });
}

export async function createAppointment(req, res) {
  if (!["patient", "admin"].includes(req.user.role)) {
    throw new HttpError(403, "You do not have access to this action.");
  }
  const doctorId = requireString(req.body?.doctorId, "Doctor");
  const date = requireDate(req.body?.date);
  const time = requireTime(req.body?.time);
  const reason = optionalString(req.body?.reason, "Reason", 300);

  const doctor = await Doctor.findById(doctorId).populate("userId");
  if (!doctor || doctor.active === false) throw new HttpError(404, "Doctor not available.");

  const settings = await Settings.findOne({ key: "hospital" });
  const timeZone = settings?.timeZone || HOSPITAL.timezone;
  const open = await listOpenSlots(doctor, date, 1, timeZone);
  if (!open.some((slot) => slot.date === date && slot.time === time)) {
    throw new HttpError(400, "That slot is not available.");
  }

  const startsAt = zonedLocalToUtc(date, time, timeZone);
  if (startsAt.getTime() < Date.now() + 10 * 60 * 1000) {
    throw new HttpError(400, "Please choose a later time slot.");
  }

  const clash = await Appointment.findOne({
    doctorId: doctor._id,
    startsAt,
    status: { $in: ACTIVE },
  });
  if (clash) throw new HttpError(409, "That slot was just taken. Pick another time.");

  const autoConfirm = settings?.autoConfirmBookings === true;
  const appointment = await Appointment.create({
    patientId: req.user.id,
    doctorId: doctor._id,
    startsAt,
    durationMinutes: doctor.slotMinutes || SLOT_MINUTES,
    timeZone,
    status: autoConfirm ? "confirmed" : "scheduled",
    location: `${settings?.hospitalName || HOSPITAL.name} · ${doctor.room || HOSPITAL.location}`,
    reason,
  });

  await scheduleRemindersForAppointment(appointment);
  const populated = await loadAppointment(appointment._id);
  res.status(201).json({ appointment: await withReminders(populated) });
}

export async function getAppointment(req, res) {
  const appointment = await loadAppointment(req.params.id);
  if (!appointment || !(await canAccess(req.user, appointment))) {
    throw new HttpError(404, "Appointment not found.");
  }
  res.json({ appointment: await withReminders(appointment) });
}

export async function updateAppointment(req, res) {
  const appointment = await loadAppointment(req.params.id);
  if (!appointment || !(await canAccess(req.user, appointment))) {
    throw new HttpError(404, "Appointment not found.");
  }

  const action = req.body?.action;
  const allowed = ["cancel", "reschedule", "confirm-attendance", "accept", "reject", "complete", "set-status", "notes"];
  if (!allowed.includes(action)) throw new HttpError(400, "Unknown appointment action.");

  const doctorId = appointment.doctorId?._id || appointment.doctorId;

  if (action === "cancel") {
    if (appointment.startsAt.getTime() - Date.now() < CANCEL_LEAD_MS && req.user.role === "patient") {
      throw new HttpError(400, "Cancellations must be made at least 2 hours before the appointment.");
    }
    appointment.status = "cancelled";
    appointment.cancellationReason = optionalString(req.body?.reason, "Reason", 300) || "Cancelled by user";
    await appointment.save();
    await cancelPendingReminders(appointment._id.toString());
  }

  if (action === "reschedule") {
    const date = requireDate(req.body?.date);
    const time = requireTime(req.body?.time);
    if (appointment.startsAt.getTime() - Date.now() < CANCEL_LEAD_MS && req.user.role === "patient") {
      throw new HttpError(400, "Reschedules must be made at least 2 hours before the appointment.");
    }
    const doctor = await Doctor.findById(doctorId);
    const open = await listOpenSlots(doctor, date, 1, appointment.timeZone);
    const startsAt = zonedLocalToUtc(date, time, appointment.timeZone);
    const sameSlot = appointment.startsAt.getTime() === startsAt.getTime();
    if (!sameSlot && !open.some((slot) => slot.date === date && slot.time === time)) {
      throw new HttpError(400, "That slot is not available.");
    }
    const clash = await Appointment.findOne({
      _id: { $ne: appointment._id },
      doctorId,
      startsAt,
      status: { $in: ACTIVE },
    });
    if (clash) throw new HttpError(409, "That slot is not available.");
    appointment.startsAt = startsAt;
    appointment.rescheduleCount = (appointment.rescheduleCount || 0) + 1;
    appointment.patientConfirmedAt = null;
    if (appointment.status === "rejected" || appointment.status === "cancelled") {
      appointment.status = "scheduled";
    }
    await appointment.save();
    await rescheduleReminders(appointment);
  }

  if (action === "notes") {
    if (req.user.role !== "doctor" && req.user.role !== "admin") {
      throw new HttpError(403, "Only doctors can add clinical notes.");
    }
    appointment.notes = optionalString(req.body?.notes, "Notes", 2000);
    await appointment.save();
  }

  if (action === "confirm-attendance") {
    appointment.patientConfirmedAt = new Date();
    if (appointment.status === "scheduled") appointment.status = "confirmed";
    await appointment.save();
    await scheduleRemindersForAppointment(appointment);
  }

  if (["accept", "reject", "complete", "set-status"].includes(action)) {
    if (req.user.role !== "doctor" && req.user.role !== "admin") {
      throw new HttpError(403, "Only doctors can update this status.");
    }
    if (action === "accept") appointment.status = "confirmed";
    if (action === "reject") {
      appointment.status = "rejected";
      appointment.cancellationReason = optionalString(req.body?.reason, "Reason", 300) || "Declined by doctor";
    }
    if (action === "complete") appointment.status = "completed";
    if (action === "set-status") {
      const status = req.body?.status;
      if (!["scheduled", "confirmed", "completed", "cancelled", "rejected"].includes(status)) {
        throw new HttpError(400, "Choose a valid status.");
      }
      appointment.status = status;
    }
    await appointment.save();
    if (ACTIVE.includes(appointment.status)) {
      await scheduleRemindersForAppointment(appointment);
    } else {
      await cancelPendingReminders(appointment._id.toString());
    }
  }

  const updated = await loadAppointment(req.params.id);
  res.json({ appointment: await withReminders(updated) });
}
