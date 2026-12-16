import { User } from '../models/User.js'
import { OTP } from '../models/OTP.js'
import { RefreshSession } from '../models/RefreshSession.js'
import { ApiError, asyncHandler, sendSuccess } from '../utils/ApiError.js'
import { generateOTP, hashOTP } from '../utils/generateOTP.js'
import {
  generateAccessToken,
  generateRefreshToken,
  getRefreshCookieOptions,
  hashToken,
  verifyRefreshToken,
} from '../utils/generateToken.js'
import { buildOtpEmailTemplate, sendEmail } from '../utils/sendEmail.js'
import { isMailConfigured } from '../config/mail.js'
import { parseSemesterNumber } from '../utils/parsers.js'
import { runInTransaction } from '../utils/runTransaction.js'

const OTP_TTL_MS = 5 * 60 * 1000 // 5 minutes
const RESEND_COOLDOWN_MS = 60 * 1000 // 60 seconds
const MAX_OTP_ATTEMPTS = 5
const REFRESH_TTL_MS = 7 * 24 * 60 * 60 * 1000

function formatUserResponse(user) {
  return {
    id: user._id,
    fullName: user.fullName,
    email: user.email,
    collegeName: user.collegeName,
    college: user.collegeName,
    course: user.course,
    branch: user.branch,
    academicYear: user.academicYear,
    semester: `Semester ${user.semester}`,
    semesterNumber: user.semester,
    profilePicture: user.profilePicture,
    role: user.role,
    isEmailVerified: user.isEmailVerified,
    verified: user.isEmailVerified,
    isActive: user.isActive,
    createdAt: user.createdAt,
  }
}

function inferSemesterNumber(academicYear) {
  if (academicYear === '1st Year') return 1
  if (academicYear === '2nd Year') return 3
  if (academicYear === '3rd Year') return 5
  return 7
}

export const register = asyncHandler(async (req, res) => {
  const {
    fullName,
    email,
    password,
    collegeName,
    college,
    course,
    branch,
    academicYear,
    semester,
  } = req.body

  const existing = await User.findOne({ email })
  if (existing) {
    throw new ApiError(409, 'An account with this email address already exists.')
  }

  const user = await User.create({
    fullName,
    email,
    password,
    collegeName: collegeName || college,
    course,
    branch,
    academicYear,
    semester: semester || inferSemesterNumber(academicYear),
    role: 'student',
    isEmailVerified: true,
  })

  const accessToken = generateAccessToken(user)
  const { token: refreshToken } = generateRefreshToken(user)

  await RefreshSession.create({
    userId: user._id,
    tokenHash: hashToken(refreshToken),
    expiresAt: new Date(Date.now() + REFRESH_TTL_MS),
    lastUsedAt: new Date(),
  })

  res.cookie('refreshToken', refreshToken, getRefreshCookieOptions())

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Registration successful. Welcome to EduSphere!',
    data: {
      verified: true,
      accessToken,
      user: formatUserResponse(user),
      redirectTo: '/dashboard',
    },
  })
})

export const verifyEmail = asyncHandler(async (req, res) => {
  const { email, otp } = req.body

  const user = await User.findOne({ email })
  if (!user) {
    throw new ApiError(404, 'Account not found for this email address.')
  }
  if (user.isEmailVerified) {
    throw new ApiError(400, 'Email address is already verified. Please sign in.')
  }

  const otpRecord = await OTP.findOne({ email, purpose: 'email_verification' })
  if (!otpRecord || otpRecord.expiresAt < new Date()) {
    if (otpRecord) await otpRecord.deleteOne()
    throw new ApiError(400, 'Verification OTP has expired or does not exist. Please request a new one.')
  }

  if (otpRecord.attempts >= MAX_OTP_ATTEMPTS) {
    await otpRecord.deleteOne()
    throw new ApiError(429, 'Maximum verification attempts exceeded. Please request a new OTP.')
  }

  if (hashOTP(otp) !== otpRecord.hashedOTP) {
    otpRecord.attempts += 1
    await otpRecord.save()
    const remaining = Math.max(0, MAX_OTP_ATTEMPTS - otpRecord.attempts)
    throw new ApiError(400, `Invalid OTP code. ${remaining} attempt(s) remaining.`)
  }

  const accessToken = generateAccessToken({ ...user.toObject(), isEmailVerified: true })
  const { token: refreshToken } = generateRefreshToken(user)

  await runInTransaction(async (session) => {
    const opts = session ? { session } : {}
    user.isEmailVerified = true
    await user.save(opts)
    await OTP.deleteMany({ email, purpose: 'email_verification' }, opts)
    await RefreshSession.create(
      [
        {
          userId: user._id,
          tokenHash: hashToken(refreshToken),
          expiresAt: new Date(Date.now() + REFRESH_TTL_MS),
          lastUsedAt: new Date(),
        },
      ],
      opts
    )
  })

  res.cookie('refreshToken', refreshToken, getRefreshCookieOptions())

  return sendSuccess(res, {
    message: 'Email verified successfully.',
    data: {
      verified: true,
      accessToken,
      user: formatUserResponse(user),
      redirectTo: user.role === 'admin' ? '/admin' : '/dashboard',
    },
  })
})

export const resendOtp = asyncHandler(async (req, res) => {
  const { email, purpose = 'email_verification' } = req.body

  const user = await User.findOne({ email })
  if (!user) {
    throw new ApiError(404, 'No account found with this email address.')
  }
  if (purpose === 'email_verification' && user.isEmailVerified) {
    throw new ApiError(400, 'This account is already verified.')
  }

  const existing = await OTP.findOne({ email, purpose })
  if (existing && Date.now() - existing.lastSentAt.getTime() < RESEND_COOLDOWN_MS) {
    const waitSec = Math.ceil((RESEND_COOLDOWN_MS - (Date.now() - existing.lastSentAt.getTime())) / 1000)
    throw new ApiError(429, `Please wait ${waitSec}s before requesting another OTP.`)
  }

  const { code, hashedOTP } = generateOTP()
  await OTP.deleteMany({ email, purpose })
  await OTP.create({
    email,
    hashedOTP,
    purpose,
    expiresAt: new Date(Date.now() + OTP_TTL_MS),
    lastSentAt: new Date(),
  })

  const template = buildOtpEmailTemplate({
    fullName: user.fullName,
    otp: code,
    purpose,
  })
  await sendEmail({ to: user.email, ...template })

  return sendSuccess(res, {
    message: `A fresh 6-digit OTP has been sent to ${email}.`,
    data: {
      sent: true,
      ...(process.env.NODE_ENV !== 'production' && !isMailConfigured()
        ? { demoOtpHint: code }
        : {}),
    },
  })
})

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body

  const user = await User.findOne({ email }).select('+password')
  if (!user) {
    throw new ApiError(401, 'Invalid email or password.')
  }

  const passwordMatches = await user.comparePassword(password)
  if (!passwordMatches) {
    throw new ApiError(401, 'Invalid email or password.')
  }

  if (!user.isActive) {
    throw new ApiError(403, 'Your account has been deactivated by an administrator.')
  }

  const accessToken = generateAccessToken(user)
  const { token: refreshToken } = generateRefreshToken(user)

  await RefreshSession.create({
    userId: user._id,
    tokenHash: hashToken(refreshToken),
    expiresAt: new Date(Date.now() + REFRESH_TTL_MS),
    lastUsedAt: new Date(),
  })

  res.cookie('refreshToken', refreshToken, getRefreshCookieOptions())

  return sendSuccess(res, {
    message: 'Login successful.',
    data: {
      accessToken,
      user: formatUserResponse(user),
      redirectTo: user.role === 'admin' ? '/admin' : '/dashboard',
    },
  })
})

export const refreshSession = asyncHandler(async (req, res) => {
  const token = req.cookies?.refreshToken
  if (!token) {
    throw new ApiError(401, 'Refresh token missing. Please sign in.')
  }

  let decoded
  try {
    decoded = verifyRefreshToken(token)
  } catch {
    throw new ApiError(401, 'Invalid or expired refresh session.')
  }

  const user = await User.findById(decoded.sub)
  if (!user || !user.isActive || !user.isEmailVerified) {
    throw new ApiError(401, 'Account unavailable or unverified.')
  }

  const tokenHash = hashToken(token)
  const sessionDoc = await RefreshSession.findOne({ userId: user._id, tokenHash })

  if (!sessionDoc || sessionDoc.revokedAt || sessionDoc.expiresAt <= new Date()) {
    // Possible refresh token reuse: revoke all active sessions for user
    await RefreshSession.updateMany(
      { userId: user._id, revokedAt: null },
      { $set: { revokedAt: new Date() } }
    )
    res.clearCookie('refreshToken', getRefreshCookieOptions())
    throw new ApiError(401, 'Session revoked. Please sign in again.')
  }

  const { token: nextRefreshToken } = generateRefreshToken(user)

  await runInTransaction(async (session) => {
    const opts = session ? { session } : {}
    sessionDoc.revokedAt = new Date()
    sessionDoc.lastUsedAt = new Date()
    await sessionDoc.save(opts)

    await RefreshSession.create(
      [
        {
          userId: user._id,
          tokenHash: hashToken(nextRefreshToken),
          expiresAt: new Date(Date.now() + REFRESH_TTL_MS),
          lastUsedAt: new Date(),
        },
      ],
      opts
    )
  })

  const accessToken = generateAccessToken(user)
  res.cookie('refreshToken', nextRefreshToken, getRefreshCookieOptions())

  return sendSuccess(res, {
    message: 'Session refreshed.',
    data: {
      accessToken,
      user: formatUserResponse(user),
    },
  })
})

export const logout = asyncHandler(async (req, res) => {
  const token = req.cookies?.refreshToken
  if (token) {
    await RefreshSession.findOneAndUpdate(
      { tokenHash: hashToken(token), revokedAt: null },
      { $set: { revokedAt: new Date() } }
    ).catch(() => {})
  }

  res.clearCookie('refreshToken', getRefreshCookieOptions())
  return sendSuccess(res, { message: 'Logged out successfully.' })
})

export const getCurrentSession = asyncHandler(async (req, res) => {
  return sendSuccess(res, {
    message: 'Active session verified.',
    data: { user: formatUserResponse(req.user) },
  })
})

export const forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.body
  const user = await User.findOne({ email })

  if (user && user.isActive) {
    const { code, hashedOTP } = generateOTP()
    await OTP.deleteMany({ email, purpose: 'password_reset' })
    await OTP.create({
      email,
      hashedOTP,
      purpose: 'password_reset',
      expiresAt: new Date(Date.now() + OTP_TTL_MS),
      lastSentAt: new Date(),
    })

    const template = buildOtpEmailTemplate({
      fullName: user.fullName,
      otp: code,
      purpose: 'password_reset',
    })
    await sendEmail({ to: user.email, ...template })
  }

  return sendSuccess(res, {
    message: `If an account exists for ${email}, a password reset OTP has been sent.`,
    data: { sent: true },
  })
})

export const resetPassword = asyncHandler(async (req, res) => {
  const { email, otp, newPassword } = req.body

  const user = await User.findOne({ email }).select('+password')
  if (!user) {
    throw new ApiError(404, 'Account not found.')
  }

  const otpRecord = await OTP.findOne({ email, purpose: 'password_reset' })
  if (!otpRecord || otpRecord.expiresAt < new Date()) {
    if (otpRecord) await otpRecord.deleteOne()
    throw new ApiError(400, 'Reset OTP has expired or is invalid.')
  }

  if (otpRecord.attempts >= MAX_OTP_ATTEMPTS) {
    await otpRecord.deleteOne()
    throw new ApiError(429, 'Too many failed reset attempts. Request a new OTP.')
  }

  if (hashOTP(otp) !== otpRecord.hashedOTP) {
    otpRecord.attempts += 1
    await otpRecord.save()
    throw new ApiError(400, 'Invalid password reset OTP.')
  }

  await runInTransaction(async (session) => {
    const opts = session ? { session } : {}
    user.password = newPassword
    await user.save(opts)
    await OTP.deleteMany({ email, purpose: 'password_reset' }, opts)
    await RefreshSession.updateMany(
      { userId: user._id, revokedAt: null },
      { $set: { revokedAt: new Date() } },
      opts
    )
  })

  res.clearCookie('refreshToken', getRefreshCookieOptions())

  return sendSuccess(res, {
    message: 'Password has been reset successfully. Please sign in with your new password.',
  })
})

export { parseSemesterNumber }
