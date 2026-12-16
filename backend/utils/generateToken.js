import crypto from 'crypto'
import jwt from 'jsonwebtoken'

function getAccessSecret() {
  const secret = process.env.JWT_ACCESS_SECRET
  if (!secret) throw new Error('JWT_ACCESS_SECRET is not configured.')
  return secret
}

function getRefreshSecret() {
  const secret = process.env.JWT_REFRESH_SECRET
  if (!secret) throw new Error('JWT_REFRESH_SECRET is not configured.')
  return secret
}

export function generateAccessToken(user) {
  return jwt.sign(
    {
      sub: user._id.toString(),
      role: user.role,
      verified: Boolean(user.isEmailVerified),
    },
    getAccessSecret(),
    { expiresIn: process.env.JWT_ACCESS_EXPIRES_IN || '15m' }
  )
}

export function generateRefreshToken(user, tokenId = crypto.randomUUID()) {
  return {
    tokenId,
    token: jwt.sign(
      {
        sub: user._id.toString(),
        jti: tokenId,
      },
      getRefreshSecret(),
      { expiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d' }
    ),
  }
}

export function verifyAccessToken(token) {
  return jwt.verify(token, getAccessSecret())
}

export function verifyRefreshToken(token) {
  return jwt.verify(token, getRefreshSecret())
}

export function hashToken(token) {
  return crypto.createHash('sha256').update(String(token)).digest('hex')
}

export function getRefreshCookieOptions() {
  const isProd = process.env.NODE_ENV === 'production'
  return {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? 'strict' : 'lax',
    path: '/api/auth',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  }
}
