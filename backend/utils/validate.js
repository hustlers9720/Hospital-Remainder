import { HttpError } from "./httpError.js";

export function requireString(value, field, { min = 1, max = 300 } = {}) {
  if (typeof value !== "string") throw new HttpError(400, `${field} is required.`);
  const trimmed = value.trim();
  if (trimmed.length < min || trimmed.length > max) {
    throw new HttpError(400, `${field} must be between ${min} and ${max} characters.`);
  }
  return trimmed;
}

export function requireEmail(value) {
  const email = requireString(value, "Email", { min: 5, max: 120 }).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new HttpError(400, "Enter a valid email address.");
  }
  return email;
}

export function optionalString(value, field, max = 300) {
  if (value == null || value === "") return "";
  if (typeof value !== "string") throw new HttpError(400, `${field} is invalid.`);
  const trimmed = value.trim();
  if (trimmed.length > max) throw new HttpError(400, `${field} must be at most ${max} characters.`);
  return trimmed;
}

export function requireDate(value) {
  const date = requireString(value, "Date", { min: 10, max: 10 });
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new HttpError(400, "Choose a valid date.");
  return date;
}

export function requireTime(value) {
  const time = requireString(value, "Time", { min: 5, max: 5 });
  if (!/^\d{2}:\d{2}$/.test(time)) throw new HttpError(400, "Choose a valid time.");
  return time;
}
