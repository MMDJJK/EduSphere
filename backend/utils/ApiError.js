export class ApiError extends Error {
  constructor(statusCode, message, errors = []) {
    super(message)
    this.statusCode = statusCode
    this.errors = errors
    this.isOperational = true
    Error.captureStackTrace(this, this.constructor)
  }
}

export function sendSuccess(res, { statusCode = 200, message = 'Operation completed successfully', data = {} } = {}) {
  return res.status(statusCode).json({
    success: true,
    message,
    data,
  })
}

export function asyncHandler(fn) {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next)
  }
}
