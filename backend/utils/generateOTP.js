import crypto from 'crypto'

/**
 * Generates a cryptographically secure 6-digit numeric OTP and its SHA-256 hash.
 * Plaintext OTPs are never persisted in MongoDB.
 */
export function generateOTP() {
  const code = crypto.randomInt(100000, 1000000).toString()
  const hashedOTP = hashOTP(code)
  return { code, hashedOTP }
}

export function hashOTP(otp) {
  return crypto.createHash('sha256').update(String(otp).trim()).digest('hex')
}
