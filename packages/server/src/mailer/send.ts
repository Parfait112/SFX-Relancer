import nodemailer from 'nodemailer'
import type { SmtpConfigRow } from '../db/web'

export async function sendEmail(
  smtp: SmtpConfigRow,
  to: string,
  subject: string,
  html: string
): Promise<void> {
  const transporter = nodemailer.createTransport({
    host: 'smtp.gmail.com',
    port: 587,
    secure: false,
    auth: {
      user: smtp.email_expediteur,
      pass: smtp.password,
    },
    tls: { rejectUnauthorized: false },
  })

  await transporter.sendMail({
    from: smtp.email_expediteur,
    to,
    subject,
    html,
  })
}
