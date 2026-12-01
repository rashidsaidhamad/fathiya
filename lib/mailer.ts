import nodemailer from "nodemailer";

// Uses the same SMTP settings as the contact form. Returns false when email is not configured.
export async function sendNotificationEmail({ subject, text, replyTo }: { subject: string; text: string; replyTo?: string }) {
  const host = process.env.SMTP_HOST;
  const port = Number(process.env.SMTP_PORT || "587");
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  if (!host || !user || !pass) return false;

  const to = process.env.NOTIFY_EMAIL || process.env.COMPANY_EMAIL || "archipelagoproperties.zanzibar@gmail.com";
  const from = process.env.SMTP_FROM || process.env.SMTP_FROM_EMAIL || user;
  const transport = nodemailer.createTransport({ host, port, secure: port === 465, auth: { user, pass } });
  await transport.sendMail({ to, from: `"Archipelago Website" <${from}>`, replyTo, subject, text });
  return true;
}
