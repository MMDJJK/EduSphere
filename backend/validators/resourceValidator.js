import { z } from 'zod'
import { RESOURCE_CATEGORIES } from '../models/Resource.js'
import { normalizeCategory, parseSemesterNumber } from '../utils/parsers.js'

const keywordsTransform = z
  .union([z.array(z.string().trim()), z.string()])
  .optional()
  .transform((val) => {
    if (!val) return []
    if (Array.isArray(val)) return val.filter(Boolean)
    return val
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
  })

export const resourceCreateSchema = z
  .object({
    title: z.string().trim().min(3, 'Title must be at least 3 characters').max(200),
    description: z.string().trim().min(10, 'Description must be at least 10 characters').max(2000),
    subject: z.string().trim().min(1, 'Subject ID or name is required'),
    course: z.string().trim().optional().default('B.Tech'),
    branch: z.string().trim().min(2, 'Branch is required'),
    semester: z
      .union([z.number(), z.string()])
      .transform((val) => parseSemesterNumber(val, 1)),
    academicYear: z.string().trim().min(1, 'Academic year is required'),
    category: z.string().transform((val) => normalizeCategory(val)),
    keywords: keywordsTransform,
    tags: keywordsTransform,
  })
  .refine((data) => RESOURCE_CATEGORIES.includes(data.category), {
    message: 'Invalid resource category',
    path: ['category'],
  })

export const resourceUpdateSchema = z.object({
  title: z.string().trim().min(3).max(200).optional(),
  description: z.string().trim().min(10).max(2000).optional(),
  subject: z.string().trim().min(1).optional(),
  course: z.string().trim().optional(),
  branch: z.string().trim().min(2).optional(),
  semester: z
    .union([z.number(), z.string()])
    .optional()
    .transform((val) => (val !== undefined ? parseSemesterNumber(val) : undefined)),
  academicYear: z.string().trim().min(1).optional(),
  category: z
    .string()
    .optional()
    .transform((val) => (val ? normalizeCategory(val) : undefined)),
  keywords: keywordsTransform,
})

export const reviewSchema = z.object({
  rating: z.coerce.number().int().min(1, 'Rating must be between 1 and 5').max(5),
  comment: z.string().trim().max(1000).optional().default(''),
})
