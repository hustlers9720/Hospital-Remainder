import { reminderLabel } from "../utils/reminderPlan.js";

function doctorDisplayName(name) {
  return String(name || "your doctor").replace(/^Dr\.\s*/i, "");
}

export function buildReminderEmail({
  patientName,
  doctorName,
  dateLabel,
  timeLabel,
  reminderType,
  hospitalName,
  location,
}) {
  const whenLabel = reminderLabel(reminderType);
  const doctor = doctorDisplayName(doctorName);
  const subject = "Reminder: Your Doctor Appointment is Coming Up!";
  const text = [
    `Hello ${patientName},`,
    "",
    "This is a friendly reminder about your upcoming hospital appointment.",
    "",
    `Doctor: Dr. ${doctor}`,
    `Appointment Date: ${dateLabel}`,
    `Appointment Time: ${timeLabel}`,
    "",
    `Reminder: Your appointment is scheduled in ${whenLabel}.`,
    "",
    "Please arrive a few minutes early.",
    "",
    "Thank you for choosing our hospital.",
    "",
    "Regards,",
    "Hospital Appointment Team",
    hospitalName,
    location,
  ].join("\n");

  const html = `<!DOCTYPE html>
<html lang="en">
  <body style="margin:0;padding:0;background:#f3f7fb;font-family:Segoe UI,Arial,sans-serif;color:#12314a;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f3f7fb;padding:24px 12px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #d7e6f5;">
            <tr>
              <td style="background:#0b6bcb;padding:20px 24px;color:#ffffff;">
                <div style="font-size:12px;letter-spacing:0.08em;text-transform:uppercase;opacity:0.85;">CareLink Hospital</div>
                <div style="font-size:22px;font-weight:700;margin-top:6px;">Appointment reminder</div>
              </td>
            </tr>
            <tr>
              <td style="padding:24px;">
                <p style="margin:0 0 12px;">Hello ${escapeHtml(patientName)},</p>
                <p style="margin:0 0 16px;line-height:1.5;">This is a friendly reminder about your upcoming hospital appointment.</p>
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f3f7fb;border-radius:12px;">
                  <tr><td style="padding:14px 16px;font-size:14px;line-height:1.6;">
                    <strong>Doctor:</strong> Dr. ${escapeHtml(doctor)}<br/>
                    <strong>Appointment Date:</strong> ${escapeHtml(dateLabel)}<br/>
                    <strong>Appointment Time:</strong> ${escapeHtml(timeLabel)}<br/>
                    <strong>Reminder:</strong> Your appointment is scheduled in ${escapeHtml(whenLabel)}.
                  </td></tr>
                </table>
                <p style="margin:16px 0 0;line-height:1.5;">Please arrive a few minutes early.</p>
                <p style="margin:16px 0 0;line-height:1.5;">Thank you for choosing our hospital.</p>
                <p style="margin:20px 0 0;">Regards,<br/><strong>Hospital Appointment Team</strong><br/>${escapeHtml(hospitalName)}<br/>${escapeHtml(location)}</p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;

  return { subject, text, html };
}

function escapeHtml(value) {
  return String(value || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
