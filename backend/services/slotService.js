import { HOSPITAL } from "../utils/hospital.js";
import { addDaysYmd, dayOfWeekInZone, splitDateTime, zonedLocalToUtc } from "../utils/time.js";
import { Appointment } from "../models/Appointment.js";

function toMinutes(hhmm) {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
}

function fromMinutes(total) {
  const h = Math.floor(total / 60);
  const m = total % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

export async function listOpenSlots(doctor, fromYmd, days = 14, timeZone = HOSPITAL.timezone) {
  const slotMinutes = doctor.slotMinutes || 30;
  const rangeStart = zonedLocalToUtc(fromYmd, "00:00", timeZone);
  const endYmd = addDaysYmd(fromYmd, days);
  const rangeEnd = zonedLocalToUtc(endYmd, "23:59", timeZone);

  const taken = await Appointment.find({
    doctorId: doctor._id,
    startsAt: { $gte: rangeStart, $lte: rangeEnd },
    status: { $in: ["scheduled", "confirmed"] },
  }).select("startsAt");

  const takenSet = new Set(taken.map((item) => item.startsAt.toISOString()));
  const now = Date.now() + 15 * 60 * 1000;
  const result = [];

  for (let i = 0; i < days; i += 1) {
    const ymd = addDaysYmd(fromYmd, i);
    const dow = dayOfWeekInZone(ymd, timeZone);
    const windows = (doctor.availability || []).filter((window) => window.dayOfWeek === dow);
    for (const window of windows) {
      for (let t = toMinutes(window.start); t + slotMinutes <= toMinutes(window.end); t += slotMinutes) {
        if (t >= toMinutes("13:00") && t < toMinutes("14:00")) continue;
        const time = fromMinutes(t);
        const startsAt = zonedLocalToUtc(ymd, time, timeZone);
        if (startsAt.getTime() < now) continue;
        if (takenSet.has(startsAt.toISOString())) continue;
        result.push({ date: ymd, time, startsAt: startsAt.toISOString() });
      }
    }
  }
  return result;
}

export function todayYmd() {
  return splitDateTime(new Date(), HOSPITAL.timezone).date;
}
