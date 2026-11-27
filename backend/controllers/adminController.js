import { Appointment } from "../models/Appointment.js";
import { Doctor } from "../models/Doctor.js";
import { Reminder } from "../models/Reminder.js";
import { Settings } from "../models/Settings.js";
import { User } from "../models/User.js";
import { hashPassword } from "../utils/auth.js";
import { HttpError } from "../utils/httpError.js";
import { requireEmail, requireString } from "../utils/validate.js";

export async function overview(_req, res) {
  const [users, doctors, appointments, reminders, settings, appointmentCount, pendingReminders] = await Promise.all([
    User.find().sort({ createdAt: -1 }),
    Doctor.find().populate("userId"),
    Appointment.find()
      .sort({ startsAt: -1 })
      .limit(50)
      .populate("patientId")
      .populate({ path: "doctorId", populate: { path: "userId" } }),
    Reminder.find().sort({ scheduledAt: -1 }).limit(50),
    Settings.findOne({ key: "hospital" }),
    Appointment.countDocuments(),
    Reminder.countDocuments({ status: "PENDING" }),
  ]);

  res.json({
    settings,
    counts: {
      patients: users.filter((user) => user.role === "patient").length,
      doctors: doctors.length,
      appointments: appointmentCount,
      pendingReminders,
    },
    users: users.map((user) => ({
      id: user._id.toString(),
      name: user.name,
      email: user.email,
      phone: user.phone,
      role: user.role,
      active: user.active !== false,
    })),
    doctors: doctors.map((doctor) => ({
      id: doctor._id.toString(),
      name: doctor.userId?.name || "",
      specialization: doctor.specialization,
      department: doctor.department,
      active: doctor.active !== false,
    })),
    appointments: appointments.map((appointment) => ({
      id: appointment._id.toString(),
      status: appointment.status,
      startsAt: appointment.startsAt,
      patient: appointment.patientId?.name || "",
      doctor: appointment.doctorId?.userId?.name || "",
    })),
    reminders: reminders.map((reminder) => ({
      id: reminder._id.toString(),
      type: reminder.reminderType,
      reminderType: reminder.reminderType,
      status: reminder.status,
      scheduledAt: reminder.scheduledAt,
      appointmentId: String(reminder.appointmentId),
    })),
  });
}

export async function updateSettings(req, res) {
  const body = req.body || {};
  const settings = await Settings.findOneAndUpdate(
    { key: "hospital" },
    {
      $set: {
        ...(typeof body.hospitalName === "string" ? { hospitalName: body.hospitalName } : {}),
        ...(typeof body.location === "string" ? { location: body.location } : {}),
        ...(typeof body.timeZone === "string" ? { timeZone: body.timeZone } : {}),
        ...(typeof body.phone === "string" ? { phone: body.phone } : {}),
        ...(Array.isArray(body.departments) ? { departments: body.departments } : {}),
        ...(typeof body.emailEnabled === "boolean" ? { emailEnabled: body.emailEnabled } : {}),
        ...(typeof body.smsEnabled === "boolean" ? { smsEnabled: body.smsEnabled } : {}),
        ...(typeof body.inAppEnabled === "boolean" ? { inAppEnabled: body.inAppEnabled } : {}),
        ...(typeof body.autoConfirmBookings === "boolean" ? { autoConfirmBookings: body.autoConfirmBookings } : {}),
      },
    },
    { returnDocument: "after", upsert: true },
  );
  res.json({ settings });
}

export async function updateUser(req, res) {
  const user = await User.findById(req.body?.id);
  if (!user) throw new HttpError(404, "User not found.");
  if (typeof req.body?.active === "boolean") user.active = req.body.active;
  if (typeof req.body?.role === "string" && ["patient", "doctor", "admin"].includes(req.body.role)) {
    user.role = req.body.role;
  }
  await user.save();
  res.json({ ok: true });
}

export async function createStaff(req, res) {
  const name = requireString(req.body?.name, "Name", { min: 2, max: 80 });
  const email = requireEmail(req.body?.email);
  const phone = requireString(req.body?.phone, "Phone", { min: 8, max: 20 });
  const role = req.body?.role === "admin" ? "admin" : "doctor";
  const exists = await User.findOne({ email });
  if (exists) throw new HttpError(409, "An account with this email already exists.");

  const user = await User.create({
    name,
    email,
    phone,
    passwordHash: await hashPassword(req.body?.password || "CareLink@123"),
    role,
  });
  if (user.role === "doctor") {
    await Doctor.create({
      userId: user._id,
      specialization: req.body?.specialization || "General Practice",
      department: req.body?.department || "General Medicine",
      room: req.body?.room || "OPD",
      availability: [1, 2, 3, 4, 5].map((dayOfWeek) => ({
        dayOfWeek,
        start: "09:00",
        end: "17:00",
      })),
    });
  }
  res.status(201).json({ id: user._id.toString() });
}
