import { formatAppointmentWhen, splitDateTime } from "./time.js";
import { reminderLabel } from "./reminderPlan.js";

export function publicUser(user) {
  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    phone: user.phone,
    role: user.role,
    gender: user.gender || "unspecified",
    address: user.address || "",
    dateOfBirth: user.dateOfBirth || "",
    notificationPrefs: {
      inApp: user.notificationPrefs?.inApp !== false,
      email: user.notificationPrefs?.email !== false,
      sms: user.notificationPrefs?.sms !== false,
    },
    active: user.active !== false,
  };
}

export function publicDoctor(doctor) {
  const raw = doctor.userId;
  const user =
    raw && typeof raw === "object" && raw.name
      ? publicUser(raw)
      : { id: String(raw || ""), name: "", email: "", phone: "", role: "doctor" };
  return {
    id: doctor._id.toString(),
    userId: user.id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    specialization: doctor.specialization,
    department: doctor.department,
    bio: doctor.bio || "",
    room: doctor.room || "",
    slotMinutes: doctor.slotMinutes || 30,
    availability: doctor.availability || [],
    active: doctor.active !== false,
  };
}

export function publicAppointment(appointment, extras = {}) {
  const doctorRaw = appointment.doctorId;
  const doctor =
    doctorRaw && typeof doctorRaw === "object" && doctorRaw.specialization
      ? publicDoctor(doctorRaw)
      : null;
  const patientRaw = appointment.patientId;
  const patient =
    patientRaw && typeof patientRaw === "object" && patientRaw.email
      ? publicUser(patientRaw)
      : { id: String(patientRaw || ""), name: "", email: "", phone: "", role: "patient" };

  const { date, time } = splitDateTime(appointment.startsAt, appointment.timeZone);
  return {
    id: appointment._id.toString(),
    status: appointment.status,
    startsAt: appointment.startsAt.toISOString(),
    date,
    time,
    timeZone: appointment.timeZone,
    durationMinutes: appointment.durationMinutes,
    location: appointment.location,
    reason: appointment.reason || "",
    notes: appointment.notes || "",
    displayWhen: formatAppointmentWhen(appointment.startsAt, appointment.timeZone),
    patientConfirmedAt: appointment.patientConfirmedAt,
    cancellationReason: appointment.cancellationReason || "",
    rescheduleCount: appointment.rescheduleCount || 0,
    doctor,
    patient,
    reminders: extras.reminders || [],
  };
}

export function publicReminder(reminder) {
  const appointmentId =
    reminder.appointmentId && typeof reminder.appointmentId === "object" && reminder.appointmentId._id
      ? reminder.appointmentId._id.toString()
      : String(reminder.appointmentId);
  return {
    id: reminder._id.toString(),
    reminderType: reminder.reminderType,
    type: reminderLabel(reminder.reminderType),
    scheduledAt: reminder.scheduledAt.toISOString(),
    sentAt: reminder.sentAt ? new Date(reminder.sentAt).toISOString() : null,
    status: reminder.status,
    retryCount: reminder.retryCount || 0,
    lastError: reminder.lastError || "",
    appointmentId,
    patientId: reminder.patientId ? String(reminder.patientId._id || reminder.patientId) : "",
  };
}
