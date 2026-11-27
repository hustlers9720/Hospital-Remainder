import { Doctor } from "../models/Doctor.js";
import { Settings } from "../models/Settings.js";
import { HOSPITAL } from "../utils/hospital.js";
import { HttpError } from "../utils/httpError.js";
import { publicDoctor } from "../utils/serialize.js";
import { splitDateTime } from "../utils/time.js";
import { listOpenSlots, todayYmd } from "../services/slotService.js";

export async function listDoctors(req, res) {
  const q = String(req.query.q || "").trim();
  const specialization = String(req.query.specialization || "");
  const department = String(req.query.department || "");
  const filter = { active: true };
  if (specialization) filter.specialization = new RegExp(specialization.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
  if (department) filter.department = new RegExp(department.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");

  const doctors = await Doctor.find(filter).populate("userId");
  const filtered = doctors.filter((doctor) => {
    if (!q) return true;
    const user = doctor.userId;
    const hay = `${user?.name || ""} ${doctor.specialization} ${doctor.department}`.toLowerCase();
    return hay.includes(q.toLowerCase());
  });
  res.json({ doctors: filtered.map(publicDoctor) });
}

export async function doctorSlots(req, res) {
  const doctor = await Doctor.findById(req.params.id);
  if (!doctor || doctor.active === false) throw new HttpError(404, "Doctor not found.");
  const settings = await Settings.findOne({ key: "hospital" });
  const timeZone = settings?.timeZone || HOSPITAL.timezone;
  const from = req.query.from || splitDateTime(new Date(), timeZone).date || todayYmd();
  const slots = await listOpenSlots(doctor, from, 14, timeZone);
  res.json({ slots });
}

export async function hospitalInfo(_req, res) {
  const settings = await Settings.findOne({ key: "hospital" });
  res.json({
    name: settings?.hospitalName || HOSPITAL.name,
    location: settings?.location || HOSPITAL.location,
    timezone: settings?.timeZone || HOSPITAL.timezone,
    phone: settings?.phone || HOSPITAL.phone,
    email: settings?.email || HOSPITAL.email,
  });
}

export async function myDoctorProfile(req, res) {
  const doctor = await Doctor.findOne({ userId: req.user.id }).populate("userId");
  if (!doctor) throw new HttpError(404, "Doctor profile not found.");
  res.json({ doctor: publicDoctor(doctor) });
}

export async function updateDoctorProfile(req, res) {
  const doctor = await Doctor.findOne({ userId: req.user.id });
  if (!doctor) throw new HttpError(404, "Doctor profile not found.");
  const body = req.body || {};
  if (typeof body.specialization === "string") doctor.specialization = body.specialization.trim();
  if (typeof body.department === "string") doctor.department = body.department.trim();
  if (typeof body.bio === "string") doctor.bio = body.bio;
  if (typeof body.room === "string") doctor.room = body.room;
  if (typeof body.slotMinutes === "number" && body.slotMinutes >= 10 && body.slotMinutes <= 120) {
    doctor.slotMinutes = body.slotMinutes;
  }
  if (Array.isArray(body.availability)) {
    doctor.availability = body.availability
      .filter((window) => window && Number.isInteger(window.dayOfWeek) && window.start && window.end)
      .map((window) => ({
        dayOfWeek: window.dayOfWeek,
        start: String(window.start),
        end: String(window.end),
      }));
  }
  await doctor.save();
  const populated = await Doctor.findById(doctor._id).populate("userId");
  res.json({ doctor: publicDoctor(populated) });
}
