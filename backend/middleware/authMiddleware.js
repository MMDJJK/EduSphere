import { User } from '../models/User.js'
import { ApiError } from '../utils/ApiError.js'
import { verifyAccessToken } from '../utils/generateToken.js'

export async function requireAuth(req, _res, next) {
  try {
    const authHeader = req.headers.authorization || ''
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : null

    if (!token) {
      return next(new ApiError(401, 'Authentication required. Please sign in.'))
    }

    const decoded = verifyAccessToken(token)
    const user = await User.findById(decoded.sub)

    if (!user) {
      return next(new ApiError(401, 'User account no longer exists.'))
    }
    if (!user.isActive) {
      return next(new ApiError(403, 'Your account has been deactivated. Contact an administrator.'))
    }

    req.user = user
    next()
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return next(new ApiError(401, 'Session access token expired. Please refresh your session.'))
    }
    if (err.name === 'JsonWebTokenError') {
      return next(new ApiError(401, 'Invalid authentication token.'))
    }
    return next(err)
  }
}
