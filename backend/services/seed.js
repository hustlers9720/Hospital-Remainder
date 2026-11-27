import { HOSPITAL, SLOT_MINUTES, DEPARTMENTS } from "../utils/hospital.js";
import { hashPassword } from "../utils/auth.js";
import { scheduleRemindersForAppointment } from "./reminderService.js";
import { User } from "../models/User.js";
import { Doctor } from "../models/Doctor.js";
import { Appointment } from "../models/Appointment.js";
import { Settings } from "../models/Settings.js";

const weekdayHours = [1, 2, 3, 4, 5].map((dayOfWeek) => ({
  dayOfWeek,
  start: "09:00",
  end: "17:00",
}));

let seedPromise = null;

export function seedIfEmpty() {
  if (!seedPromise) seedPromise = runSeed();
  return seedPromise;
}

async function runSeed() {
  const existing = await User.countDocuments();
  if (existing > 0) {
    await Settings.findOneAndUpdate({ key: "hospital" }, {}, { upsert: true, setDefaultsOnInsert: true });
    return;
  }

  const passwordHash = await hashPassword("CareLink@123");

  await Settings.create({
    key: "hospital",
    hospitalName: HOSPITAL.name,
    location: HOSPITAL.location,
    timeZone: HOSPITAL.timezone,
    phone: HOSPITAL.phone,
    email: HOSPITAL.email,
    departments: DEPARTMENTS,
    autoConfirmBookings: false,
  });

  await User.create({
    name: "Hospital Admin",
    email: "admin@carelink.hospital",
    phone: "+91 80 4000 0001",
    passwordHash,
    role: "admin",
  });

  const patient = await User.create({
    name: "Anita Rao",
    email: "patient@carelink.hospital",
    phone: "+91 98765 11111",
    passwordHash,
    role: "patient",
    address: "Koramangala, Bengaluru",
  });

  const doctorUsers = await User.insertMany([
    {
      name: "Dr. Meera Sharma",
      email: "meera.sharma@carelink.hospital",
      phone: "+91 80 4000 1101",
      passwordHash,
      role: "doctor",
    },
    {
      name: "Dr. Arjun Patel",
      email: "arjun.patel@carelink.hospital",
      phone: "+91 80 4000 1102",
      passwordHash,
      role: "doctor",
    },
    {
      name: "Dr. Priya Nair",
      email: "priya.nair@carelink.hospital",
      phone: "+91 80 4000 1103",
      passwordHash,
      role: "doctor",
    },
    {
      name: "Dr. Rohan Iyer",
      email: "rohan.iyer@carelink.hospital",
      phone: "+91 80 4000 1104",
      passwordHash,
      role: "doctor",
    },
  ]);

  const doctors = await Doctor.insertMany([
    {
      userId: doctorUsers[0]._id,
      specialization: "Interventional Cardiology",
      department: "Cardiology",
      bio: "Focuses on preventive heart care and follow-up clinics.",
      room: "Cardio Wing, Room 204",
      slotMinutes: SLOT_MINUTES,
      availability: weekdayHours,
    },
    {
      userId: doctorUsers[1]._id,
      specialization: "Internal Medicine",
      department: "General Medicine",
      bio: "Treats common illnesses and coordinates specialist referrals.",
      room: "OPD Block, Room 12",
      slotMinutes: SLOT_MINUTES,
      availability: weekdayHours,
    },
    {
      userId: doctorUsers[2]._id,
      specialization: "Pediatric Care",
      department: "Pediatrics",
      bio: "Provides child wellness visits and vaccination planning.",
      room: "Children's Clinic, Room 3",
      slotMinutes: SLOT_MINUTES,
      availability: weekdayHours,
    },
    {
      userId: doctorUsers[3]._id,
      specialization: "Sports Orthopedics",
      department: "Orthopedics",
      bio: "Manages joint pain, fractures, and physiotherapy plans.",
      room: "Ortho Suite, Room 18",
      slotMinutes: SLOT_MINUTES,
      availability: weekdayHours,
    },
  ]);

  const soon = new Date(Date.now() + 90 * 60 * 1000);
  const later = new Date(Date.now() + 26 * 60 * 60 * 1000);

  const nearTerm = await Appointment.create({
    patientId: patient._id,
    doctorId: doctors[0]._id,
    startsAt: soon,
    durationMinutes: SLOT_MINUTES,
    timeZone: HOSPITAL.timezone,
    status: "confirmed",
    location: `${HOSPITAL.name} · ${doctors[0].room}`,
    reason: "Follow-up consultation",
  });

  const upcoming = await Appointment.create({
    patientId: patient._id,
    doctorId: doctors[1]._id,
    startsAt: later,
    durationMinutes: SLOT_MINUTES,
    timeZone: HOSPITAL.timezone,
    status: "confirmed",
    location: `${HOSPITAL.name} · ${doctors[1].room}`,
    reason: "General check-up",
  });

  await scheduleRemindersForAppointment(nearTerm);
  await scheduleRemindersForAppointment(upcoming);
}
