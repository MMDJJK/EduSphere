import nodemailer from 'nodemailer'
import { getMailTransporter, isMailConfigured } from '../config/mail.js'
import { ApiError } from './ApiError.js'

let devTransporterPromise = null

async function getDevFallbackTransporter() {
  if (!devTransporterPromise) {
    devTransporterPromise = (async () => {
      try {
        const testAccount = await nodemailer.createTestAccount()
        return nodemailer.createTransport({
          host: testAccount.smtp.host,
          port: testAccount.smtp.port,
          secure: testAccount.smtp.secure,
          auth: {
            user: testAccount.user,
            pass: testAccount.pass,
          },
        })
      } catch {
        // Offline / sandboxed fallback so dev registration never blocks without SMTP
        return nodemailer.createTransport({ jsonTransport: true })
      }
    })()
  }
  return devTransporterPromise
}

export async function sendEmail({ to, subject, html, text }) {
  const from = process.env.EMAIL_FROM || process.env.EMAIL_USER || 'no-reply@edusphere.edu'

  if (!isMailConfigured()) {
    if (process.env.NODE_ENV === 'production') {
      throw new ApiError(
        503,
        'Email service is not configured. Set EMAIL_HOST, EMAIL_USER, and EMAIL_PASSWORD in backend/.env.'
      )
    }

    const devTransporter = await getDevFallbackTransporter()
    const info = await devTransporter.sendMail({ from, to, subject, text, html })
    const previewUrl = nodemailer.getTestMessageUrl(info)
    if (previewUrl) {
      console.log(`[EduSphere Dev Mail] Preview URL for ${to}: ${previewUrl}`)
    }
    return { ...info, previewUrl: previewUrl || null, devMode: true }
  }

  const transporter = getMailTransporter()
  return transporter.sendMail({
    from,
    to,
    subject,
    text,
    html,
  })
}

export function buildOtpEmailTemplate({ fullName, otp, purpose = 'email_verification' }) {
  const isReset = purpose === 'password_reset'
  const heading = isReset ? 'Reset your EduSphere password' : 'Verify your EduSphere email'
  const subtitle = isReset
    ? 'Use the one-time code below to reset your password. It expires in 5 minutes.'
    : 'Welcome to EduSphere! Enter the 6-digit verification code below to activate your student account. It expires in 5 minutes.'

  return {
    subject: isReset
      ? 'EduSphere Password Reset Code'
      : 'Verify Your EduSphere Account (OTP)',
    text: `Hello ${fullName || 'Learner'},\n\n${subtitle}\n\nYour OTP Code: ${otp}\n\nIf you did not request this, you can safely ignore this email.`,
    html: `
      <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 520px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 16px; background: #ffffff;">
        <h2 style="margin: 0 0 8px; color: #312e81;">EduSphere — Learn Without Limits</h2>
        <h3 style="margin: 0 0 12px; color: #0f172a;">${heading}</h3>
        <p style="color: #475569; font-size: 14px; line-height: 1.6;">Hi ${fullName || 'Learner'},<br/>${subtitle}</p>
        <div style="margin: 24px 0; padding: 16px; border-radius: 12px; background: #eef2ff; text-align: center;">
          <span style="font-size: 28px; font-weight: 800; letter-spacing: 8px; color: #3730a3; font-family: monospace;">${otp}</span>
        </div>
        <p style="color: #64748b; font-size: 12px;">Do not share this code with anyone. EduSphere support will never ask for your OTP.</p>
      </div>
    `,
  }
}
