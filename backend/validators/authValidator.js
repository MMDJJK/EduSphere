import { z } from 'zod'
import { parseSemesterNumber } from '../utils/parsers.js'

const passwordRule = z
  .string()
  .min(8, 'Password must be at least 8 characters long')
  .regex(/[A-Z]/, 'Password must include at least one uppercase letter')
  .regex(/\d/, 'Password must include at least one number')

export const registerSchema = z
  .object({
    fullName: z.string().trim().min(2, 'Full name is required').max(100),
    email: z.string().trim().email('Please provide a valid email address').toLowerCase(),
    password: passwordRule,
    confirmPassword: z.string().min(1, 'Confirm password is required'),
    collegeName: z.string().trim().min(2).max(150).optional(),
    college: z.string().trim().min(2).max(150).optional(),
    course: z.string().trim().min(1, 'Course is required'),
    branch: z.string().trim().min(1, 'Branch is required'),
    academicYear: z.string().trim().min(1, 'Academic year is required'),
    semester: z
      .union([z.number(), z.string()])
      .optional()
      .transform((val) => parseSemesterNumber(val, 1)),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Password and confirm password do not match',
    path: ['confirmPassword'],
  })
  .refine((data) => Boolean((data.collegeName || data.college || '').trim().length >= 2), {
    message: 'College or university name is required',
    path: ['collegeName'],
  })

export const verifyEmailSchema = z.object({
  email: z.string().trim().email('Valid email is required').toLowerCase(),
  otp: z.string().trim().regex(/^\d{6}$/, 'OTP must be a 6-digit numeric code'),
})

export const resendOtpSchema = z.object({
  email: z.string().trim().email('Valid email is required').toLowerCase(),
  purpose: z.enum(['email_verification', 'password_reset']).optional().default('email_verification'),
})

export const loginSchema = z.object({
  email: z.string().trim().email('Valid email is required').toLowerCase(),
  password: z.string().min(1, 'Password is required'),
  rememberMe: z.boolean().optional(),
})

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email('Valid email is required').toLowerCase(),
})

export const resetPasswordSchema = z
  .object({
    email: z.string().trim().email('Valid email is required').toLowerCase(),
    otp: z.string().trim().regex(/^\d{6}$/, 'Reset OTP must be 6 digits'),
    newPassword: passwordRule,
    confirmPassword: z.string().optional(),
  })
  .refine((data) => !data.confirmPassword || data.newPassword === data.confirmPassword, {
    message: 'New password and confirm password do not match',
    path: ['confirmPassword'],
  })
