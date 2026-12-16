import nodemailer from 'nodemailer'

let transporter = null

export function isMailConfigured() {
  return Boolean(
    process.env.EMAIL_HOST &&
      process.env.EMAIL_USER &&
      process.env.EMAIL_PASSWORD
  )
}

export function getMailTransporter() {
  if (!isMailConfigured()) return null
  if (!transporter) {
    const port = Number(process.env.EMAIL_PORT || 587)
    transporter = nodemailer.createTransport({
      host: process.env.EMAIL_HOST,
      port,
      secure: port === 465,
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASSWORD,
      },
    })
  }
  return transporter
}
