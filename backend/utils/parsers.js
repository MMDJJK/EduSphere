import mongoose from 'mongoose'
import { ApiError } from './ApiError.js'

export function parseSemesterNumber(input, fallback = 1) {
  if (typeof input === 'number' && Number.isInteger(input) && input >= 1 && input <= 12) {
    return input
  }
  const match = String(input || '').match(/\d+/)
  if (match) {
    const num = Number(match[0])
    if (num >= 1 && num <= 12) return num
  }
  return fallback
}

const CATEGORY_ALIASES = {
  'PDF Study Materials': 'Study Materials',
  'Previous Year Papers': 'Previous Year Question Papers',
  'Practical/Lab Manuals': 'Practical Manuals',
  'Reference Books': 'Reference Materials',
}

export function normalizeCategory(category) {
  const clean = String(category || '').trim()
  return CATEGORY_ALIASES[clean] || clean
}

export function assertValidObjectId(id, label = 'ID') {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, `Invalid ${label} format.`)
  }
  return new mongoose.Types.ObjectId(id)
}
