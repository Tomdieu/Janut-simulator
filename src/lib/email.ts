import { render, toPlainText } from '@react-email/render';
import type { ReactElement } from 'react';
import nodemailer from 'nodemailer';

interface EmailMessage {
  to: string;
  subject: string;
  react: ReactElement;
}

export async function sendEmail(message: EmailMessage): Promise<void> {
  const host = process.env.SMTP_HOST;
  if (!host) throw new Error('SMTP_HOST must be set to send email.');

  const port = Number(process.env.SMTP_PORT ?? 1025);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('SMTP_PORT must be a valid TCP port.');
  }

  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASSWORD;
  const transporter = nodemailer.createTransport({
    host,
    port,
    secure: process.env.SMTP_SECURE === 'true',
    ...(user && pass ? { auth: { user, pass } } : {}),
  });

  const html = await render(message.react);
  await transporter.sendMail({
    from: process.env.MAIL_FROM ?? 'Janut Simulator <no-reply@localhost>',
    to: message.to,
    subject: message.subject,
    html,
    text: toPlainText(html),
  });
}
