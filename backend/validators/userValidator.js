import { z } from 'zod'
import { parseSemesterNumber } from '../utils/parsers.js'

export const updateProfileSchema = z.object({
  fullName: z.string().trim().min(2).max(100).optional(),
  collegeName: z.string().trim().min(2).max(150).optional(),
  college: z.string().trim().min(2).max(150).optional(),
  course: z.string().trim().min(1).optional(),
  branch: z.string().trim().min(1).optional(),
  academicYear: z.string().trim().min(1).optional(),
  semester: z
    .union([z.number(), z.string()])
    .optional()
    .transform((val) => (val !== undefined ? parseSemesterNumber(val) : undefined)),
  profilePicture: z.string().trim().max(500).optional(),
})

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: z
    .string()
    .min(8, 'New password must be at least 8 characters')
    .regex(/[A-Z]/, 'New password must contain an uppercase letter')
    .regex(/\d/, 'New password must contain a number'),
})

export const studyTaskSchema = z.object({
  title: z.string().trim().min(2, 'Task title is required').max(200),
  description: z.string().trim().max(1000).optional().default(''),
  subject: z.string().trim().min(1, 'Subject ID or name is required'),
  dueDate: z.string().min(1, 'Due date is required'),
  priority: z
    .string()
    .optional()
    .default('medium')
    .transform((v) => v.toLowerCase())
    .refine((v) => ['low', 'medium', 'high'].includes(v), {
      message: 'Priority must be low, medium, or high',
    }),
  durationMin: z.coerce.number().int().min(5).max(600).optional().default(45),
})
