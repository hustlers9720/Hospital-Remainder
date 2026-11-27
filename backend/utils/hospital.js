export const HOSPITAL = {
  name: "CareLink General Hospital",
  shortName: "CareLink",
  location: "120 Health Avenue, Bengaluru, Karnataka 560001",
  phone: "+91 80 4123 4500",
  email: "appointments@carelink.hospital",
  timezone: process.env.HOSPITAL_TIMEZONE || "Asia/Kolkata",
};

export const APPOINTMENT_STATUSES = ["scheduled", "confirmed", "completed", "cancelled", "rejected"];

export const CANCEL_LEAD_MS = 2 * 60 * 60 * 1000;
export const SLOT_MINUTES = 30;
export const MAX_REMINDER_RETRIES = 3;
export const DEPARTMENTS = [
  "Cardiology",
  "Dermatology",
  "General Medicine",
  "Orthopedics",
  "Pediatrics",
  "Neurology",
];
