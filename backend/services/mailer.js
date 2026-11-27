import nodemailer from "nodemailer";

let transporter;

function mailer() {
  if (transporter !== undefined) return transporter;
  const host = process.env.EMAIL_HOST;
  const user = process.env.EMAIL_USER;
  const pass = process.env.EMAIL_PASS;
  if (!host || !user || !pass) {
    transporter = null;
    return transporter;
  }
  transporter = nodemailer.createTransport({
    host,
    port: Number(process.env.EMAIL_PORT || 587),
    secure: Number(process.env.EMAIL_PORT || 587) === 465,
    auth: { user, pass },
  });
  return transporter;
}

export function emailConfigured() {
  return Boolean(process.env.EMAIL_HOST && process.env.EMAIL_USER && process.env.EMAIL_PASS);
}

export async function sendEmail({ to, subject, text, html }) {
  const transport = mailer();
  if (!transport) {
    console.info(`[email:log] SMTP is not configured. Message logged instead of sent.\nto=${to}\nsubject=${subject}\n${text}`);
    return { logged: true };
  }
  await transport.sendMail({
    from: process.env.EMAIL_FROM || process.env.EMAIL_USER,
    to,
    subject,
    text,
    html,
  });
  return { logged: false };
}
