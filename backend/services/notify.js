import { Notification } from "../models/Notification.js";
import { Settings } from "../models/Settings.js";
import { sendEmail } from "./mailer.js";

async function sendSms(to, text) {
  if (!process.env.TWILIO_ACCOUNT_SID || !process.env.TWILIO_AUTH_TOKEN || !process.env.TWILIO_FROM) {
    return false;
  }
  const sid = process.env.TWILIO_ACCOUNT_SID;
  const token = process.env.TWILIO_AUTH_TOKEN;
  const body = new URLSearchParams({ To: to, From: process.env.TWILIO_FROM, Body: text });
  const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`, {
    method: "POST",
    headers: {
      Authorization: `Basic ${Buffer.from(`${sid}:${token}`).toString("base64")}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body,
  });
  if (!res.ok) throw new Error(`SMS failed (${res.status})`);
  return true;
}

async function alreadyDelivered(reminderId, channel) {
  if (!reminderId) return false;
  const existing = await Notification.findOne({ reminderId, channel, deliveryStatus: "sent" });
  return Boolean(existing);
}

export async function deliverReminder({ recipient, title, message, html, appointmentId, reminderId }) {
  const settings = await Settings.findOne({ key: "hospital" });
  const prefs = recipient.notificationPrefs || { inApp: true, email: true, sms: true };
  const channels = [];
  if (settings?.inAppEnabled !== false && prefs.inApp !== false) channels.push("in-app");
  if (settings?.emailEnabled !== false && prefs.email !== false) channels.push("email");
  if (settings?.smsEnabled !== false && prefs.sms !== false && process.env.TWILIO_ACCOUNT_SID) channels.push("sms");
  if (channels.length === 0) channels.push("in-app");

  const results = [];
  for (const channel of channels) {
    if (await alreadyDelivered(reminderId, channel)) {
      results.push({ channel, ok: true, skipped: true });
      continue;
    }
    try {
      if (channel === "email") {
        await sendEmail({ to: recipient.email, subject: title, text: message, html });
      } else if (channel === "sms") {
        await sendSms(recipient.phone, message);
      }
      await Notification.create({
        recipientId: recipient._id,
        appointmentId: appointmentId || null,
        reminderId: reminderId || null,
        title,
        message,
        channel,
        deliveryStatus: "sent",
      });
      results.push({ channel, ok: true });
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Delivery failed";
      await Notification.create({
        recipientId: recipient._id,
        appointmentId: appointmentId || null,
        reminderId: reminderId || null,
        title,
        message,
        channel,
        deliveryStatus: "failed",
      });
      results.push({ channel, ok: false, error: errorMessage });
    }
  }

  const emailResult = results.find((item) => item.channel === "email");
  const emailRequired = channels.includes("email");
  const ok = emailRequired ? Boolean(emailResult?.ok) : results.some((item) => item.ok);
  return {
    ok,
    channels: results.map((item) => item.channel),
    error: ok ? "" : results.map((item) => item.error).filter(Boolean).join("; ") || "Notification failed",
  };
}
