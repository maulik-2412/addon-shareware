import nodemailer from "nodemailer";

type ConfirmationDetails = {
  to: string;
  name: string;
  eventName: string;
  registrationId: string;
  eventUrl: string;
};

export async function sendRegistrationConfirmation(details: ConfirmationDetails) {
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASSWORD, MAIL_FROM } = process.env;
  if (!SMTP_HOST || !SMTP_PORT || !SMTP_USER || !SMTP_PASSWORD || !MAIL_FROM) {
    console.info(`Email confirmation not sent: SMTP is not configured (${details.registrationId}).`);
    return;
  }

  const transporter = nodemailer.createTransport({
    host: SMTP_HOST,
    port: Number(SMTP_PORT),
    secure: Number(SMTP_PORT) === 465,
    auth: { user: SMTP_USER, pass: SMTP_PASSWORD },
  });
  await transporter.sendMail({
    from: MAIL_FROM,
    to: details.to,
    subject: `You're registered for ${details.eventName}`,
    text: `Hi ${details.name},\n\nYour registration is confirmed.\nRegistration ID: ${details.registrationId}\nEvent details: ${details.eventUrl}\n`,
  });
}
