import nodemailer from 'nodemailer'
import type { SmtpConfigRow } from '../db/web'

export async function sendEmail(
  smtp: SmtpConfigRow,
  to: string,
  subject: string,
  html: string
): Promise<void> {
  const password = smtp.password.replace(/\s/g, '')

  const transporter = nodemailer.createTransport({
    host: smtp.host,
    port: smtp.port,
    secure: false,
    auth: {
      user: smtp.email_expediteur,
      pass: password,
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
