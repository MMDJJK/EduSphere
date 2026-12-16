import mongoose from 'mongoose'
import multer from 'multer'
import { ApiError } from '../utils/ApiError.js'

export function notFoundHandler(req, _res, next) {
  next(new ApiError(404, `Route not found: ${req.method} ${req.originalUrl}`))
}

export function errorHandler(err, _req, res, _next) {
  let statusCode = err.statusCode || 500
  let message = err.message || 'Internal server error'
  let errors = Array.isArray(err.errors) ? err.errors : []

  if (err instanceof multer.MulterError) {
    statusCode = 400
    message = err.code === 'LIMIT_FILE_SIZE'
      ? `Uploaded file exceeds maximum allowed size (${process.env.MAX_FILE_SIZE_MB || 25} MB).`
      : err.message
  } else if (err instanceof mongoose.Error.ValidationError) {
    statusCode = 400
    message = 'Validation failed'
    errors = Object.values(err.errors).map((e) => ({ field: e.path, message: e.message }))
  } else if (err instanceof mongoose.Error.CastError) {
    statusCode = 400
    message = `Invalid identifier format for field "${err.path}".`
  } else if (err?.code === 11000) {
    statusCode = 409
    const duplicateKey = Object.keys(err.keyPattern || {})[0] || 'record'
    message = `A record with this ${duplicateKey} already exists.`
  }

  if (statusCode >= 500 && process.env.NODE_ENV === 'production') {
    message = 'An unexpected server error occurred.'
    errors = []
  }

  return res.status(statusCode).json({
    success: false,
    message,
    errors,
  })
}
