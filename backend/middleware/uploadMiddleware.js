import path from 'path'
import multer from 'multer'
import { ApiError } from '../utils/ApiError.js'

const ALLOWED_MIME_TYPES = new Set([
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
])

const ALLOWED_EXTENSIONS = new Set(['.pdf', '.doc', '.docx'])

const maxMb = Number(process.env.MAX_FILE_SIZE_MB || 25)
const maxBytes = maxMb * 1024 * 1024

const storage = multer.memoryStorage()

function fileFilter(_req, file, cb) {
  const ext = path.extname(file.originalname || '').toLowerCase()
  const mime = (file.mimetype || '').toLowerCase()

  if (!ALLOWED_EXTENSIONS.has(ext) || !ALLOWED_MIME_TYPES.has(mime)) {
    return cb(
      new ApiError(400, 'Invalid file type. Only PDF, DOC, and DOCX documents are allowed.')
    )
  }
  cb(null, true)
}

export const uploadDocument = multer({
  storage,
  limits: {
    fileSize: maxBytes,
    files: 1,
  },
  fileFilter,
})
