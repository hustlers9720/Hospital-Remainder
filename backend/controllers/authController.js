import { User } from "../models/User.js";
import { hashPassword, signToken, verifyPassword } from "../utils/auth.js";
import { HttpError } from "../utils/httpError.js";
import { publicUser } from "../utils/serialize.js";
import { optionalString, requireEmail, requireString } from "../utils/validate.js";

function sessionFor(user) {
  return { id: user._id.toString(), name: user.name, email: user.email, role: user.role };
}

export async function register(req, res) {
  const name = requireString(req.body?.name, "Name", { min: 2, max: 80 });
  const email = requireEmail(req.body?.email);
  const phone = requireString(req.body?.phone, "Phone", { min: 8, max: 20 });
  const password = requireString(req.body?.password, "Password", { min: 8, max: 72 });

  const exists = await User.findOne({ email });
  if (exists) throw new HttpError(409, "An account with this email already exists.");

  const user = await User.create({
    name,
    email,
    phone,
    passwordHash: await hashPassword(password),
    role: "patient",
  });
  res.status(201).json({ user: publicUser(user), token: signToken(sessionFor(user)) });
}

export async function login(req, res) {
  const email = requireEmail(req.body?.email);
  const password = requireString(req.body?.password, "Password", { min: 1, max: 72 });
  const role = req.body?.role;
  if (role && !["patient", "doctor", "admin"].includes(role)) {
    throw new HttpError(400, "Choose a valid portal.");
  }

  const user = await User.findOne({ email });
  if (!user || !(await verifyPassword(password, user.passwordHash))) {
    throw new HttpError(401, "Invalid email or password.");
  }
  if (user.active === false) throw new HttpError(403, "This account is disabled.");
  if (role && user.role !== role && user.role !== "admin") {
    throw new HttpError(403, "Use the correct portal for this account.");
  }
  res.json({ user: publicUser(user), token: signToken(sessionFor(user)) });
}

export async function logout(_req, res) {
  res.json({ ok: true });
}

export async function me(req, res) {
  const user = await User.findById(req.user.id);
  if (!user || user.active === false) return res.json({ user: null });
  res.json({ user: publicUser(user) });
}

export async function updateMe(req, res) {
  const user = await User.findById(req.user.id);
  if (!user) throw new HttpError(404, "User not found.");
  const body = req.body || {};
  if (typeof body.name === "string") user.name = requireString(body.name, "Name", { min: 2, max: 80 });
  if (typeof body.phone === "string") user.phone = requireString(body.phone, "Phone", { min: 8, max: 20 });
  if (typeof body.address === "string") user.address = optionalString(body.address, "Address", 200);
  if (typeof body.gender === "string") {
    if (!["female", "male", "other", "unspecified"].includes(body.gender)) {
      throw new HttpError(400, "Choose a valid gender.");
    }
    user.gender = body.gender;
  }
  if (typeof body.dateOfBirth === "string") user.dateOfBirth = optionalString(body.dateOfBirth, "Date of birth", 20);
  if (body.notificationPrefs) {
    user.notificationPrefs = {
      inApp: body.notificationPrefs.inApp !== false,
      email: body.notificationPrefs.email !== false,
      sms: body.notificationPrefs.sms !== false,
    };
  }
  await user.save();
  res.json({ user: publicUser(user) });
}
