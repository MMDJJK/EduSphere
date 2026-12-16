import { ApiError } from '../utils/ApiError.js'

export function validateBody(schema) {
  return (req, _res, next) => {
    const result = schema.safeParse(req.body)
    if (!result.success) {
      const errors = result.error.issues.map((issue) => ({
        field: issue.path.join('.') || 'body',
        message: issue.message,
      }))
      return next(new ApiError(400, errors[0]?.message || 'Validation error', errors))
    }
    req.body = result.data
    next()
  }
}

export function sanitizeInput(req, _res, next) {
  const stripMongoOperators = (obj) => {
    if (!obj || typeof obj !== 'object') return obj
    if (Array.isArray(obj)) return obj.map(stripMongoOperators)
    const clean = {}
    for (const [k, v] of Object.entries(obj)) {
      if (k.startsWith('$') || k.includes('.')) continue
      clean[k] = stripMongoOperators(v)
    }
    return clean
  }

  if (req.body && typeof req.body === 'object') req.body = stripMongoOperators(req.body)
  if (req.query && typeof req.query === 'object') req.query = stripMongoOperators(req.query)
  if (req.params && typeof req.params === 'object') req.params = stripMongoOperators(req.params)
  next()
}
