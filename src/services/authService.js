import {
  apiRequest,
  attemptTokenRefresh,
  isBackendConfigured,
  setAccessToken,
} from './apiClient'

/**
 * EduSphere Authentication Service
 * --------------------------------
 * Production mode: When VITE_API_BASE_URL is configured, all credentials, OTP checks,
 * JWT access tokens, HTTP-only refresh cookies, and role assignments are verified by the backend.
 *
 * Demo Preview mode: When no backend URL is set, a sandboxed in-memory/preview flow
 * demonstrates the full UX without claiming client-side checks are secure.
 */

const DEMO_SESSION_KEY = 'edusphere_demo_preview_session'
const GOOGLE_CLIENT_ID = (import.meta.env.VITE_GOOGLE_CLIENT_ID || '').trim()

const demoAccounts = [
  {
    id: 'stu-demo-1',
    fullName: 'Minal Diwate',
    email: 'student@edusphere.edu',
    role: 'student',
    verified: true,
    college: 'PCCOER Pune',
    course: 'B.Tech',
    academicYear: '2nd Year',
    semester: 'Semester 4',
    branch: 'Computer Science',
    avatarUrl: '',
  },
  {
    id: 'adm-demo-1',
    fullName: 'Dr. Vikram Kulkarni',
    email: 'admin@edusphere.edu',
    role: 'admin',
    verified: true,
    college: 'EduSphere Central Academic Board',
    course: 'Administration',
    academicYear: 'Faculty',
    semester: 'All Semesters',
    branch: 'Computer Science',
    avatarUrl: '',
  },
]

let pendingDemoRegistration = null
let activeDemoOtp = '482910'

function delay(ms = 420) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

export function isGoogleAuthConfigured() {
  return Boolean(GOOGLE_CLIENT_ID && isBackendConfigured())
}

export function getAuthModeInfo() {
  return {
    backendConfigured: isBackendConfigured(),
    googleConfigured: isGoogleAuthConfigured(),
    modeLabel: isBackendConfigured() ? 'Connected Backend Auth' : 'Demo Preview Mode',
  }
}

export async function login({ email, password, rememberMe = false }) {
  if (isBackendConfigured()) {
    try {
      const res = await apiRequest('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password, rememberMe }),
      })
      if (res.accessToken) setAccessToken(res.accessToken)
      return { ...res, isDemoPreview: false }
    } catch (err) {
      if (err.status === 403 && err.details?.data?.requiresVerification) {
        return {
          requiresVerification: true,
          email: err.details.data.email || email,
        }
      }
      throw err
    }
  }

  await delay(450)
  const normalizedEmail = String(email).trim().toLowerCase()
  if (!normalizedEmail || !password || password.length < 6) {
    throw new Error('Invalid email or password format. Password must be at least 6 characters.')
  }

  if (pendingDemoRegistration && pendingDemoRegistration.email === normalizedEmail) {
    if (!pendingDemoRegistration.verified) {
      return {
        requiresVerification: true,
        email: pendingDemoRegistration.email,
        user: pendingDemoRegistration,
        demoOtpHint: activeDemoOtp,
      }
    }
    const session = { user: pendingDemoRegistration, isDemoPreview: true }
    if (rememberMe) {
      sessionStorage.setItem(DEMO_SESSION_KEY, JSON.stringify(session))
    }
    return session
  }

  const matched = demoAccounts.find((acc) => acc.email === normalizedEmail)
  if (!matched) {
    throw new Error(
      'Demo account not found. Use student@edusphere.edu, admin@edusphere.edu, or register a new account.'
    )
  }

  const session = { user: { ...matched }, isDemoPreview: true }
  if (rememberMe) {
    sessionStorage.setItem(DEMO_SESSION_KEY, JSON.stringify(session))
  }
  return session
}

export async function register(payload) {
  if (isBackendConfigured()) {
    const semesterMap = {
      '1st Year': 'Semester 1',
      '2nd Year': 'Semester 3',
      '3rd Year': 'Semester 5',
      '4th Year': 'Semester 7',
    }
    const res = await apiRequest('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        fullName: payload.fullName,
        email: payload.email,
        password: payload.password,
        confirmPassword: payload.confirmPassword,
        collegeName: payload.collegeName || payload.college,
        course: payload.course,
        branch: payload.branch,
        academicYear: payload.academicYear,
        semester: payload.semester || semesterMap[payload.academicYear] || 'Semester 1',
      }),
    })
    if (res.accessToken) setAccessToken(res.accessToken)
    return { ...res, isDemoPreview: false }
  }

  await delay(500)
  const normalizedEmail = String(payload.email || '').trim().toLowerCase()
  if (demoAccounts.some((a) => a.email === normalizedEmail)) {
    throw new Error('An account with this email already exists.')
  }

  const newAccount = {
    id: `stu-${Date.now()}`,
    fullName: payload.fullName.trim(),
    email: normalizedEmail,
    role: 'student',
    verified: true,
    college: payload.college.trim(),
    course: payload.course,
    academicYear: payload.academicYear,
    semester:
      payload.academicYear === '1st Year'
        ? 'Semester 2'
        : payload.academicYear === '2nd Year'
        ? 'Semester 4'
        : payload.academicYear === '3rd Year'
        ? 'Semester 6'
        : 'Semester 8',
    branch: payload.branch,
    avatarUrl: '',
  }

  demoAccounts.push(newAccount)
  const session = { user: newAccount, isDemoPreview: true }
  sessionStorage.setItem(DEMO_SESSION_KEY, JSON.stringify(session))
  return { verified: true, ...session }
}

export async function verifyOtp({ email, otp }) {
  if (isBackendConfigured()) {
    const res = await apiRequest('/api/auth/verify-email', {
      method: 'POST',
      body: JSON.stringify({ email, otp }),
    })
    if (res.accessToken) setAccessToken(res.accessToken)
    return { ...res, isDemoPreview: false }
  }

  await delay(450)
  const cleanOtp = String(otp || '').trim()
  if (cleanOtp.length !== 6) {
    throw new Error('Please enter the complete 6-digit verification code.')
  }

  if (cleanOtp !== activeDemoOtp) {
    throw new Error('Incorrect verification code. Please check the code and try again.')
  }

  const normalizedEmail = String(email || '').trim().toLowerCase()
  if (pendingDemoRegistration && pendingDemoRegistration.email === normalizedEmail) {
    pendingDemoRegistration = { ...pendingDemoRegistration, verified: true }
    demoAccounts.push(pendingDemoRegistration)
    const session = { user: pendingDemoRegistration, isDemoPreview: true }
    sessionStorage.setItem(DEMO_SESSION_KEY, JSON.stringify(session))
    return { verified: true, ...session }
  }

  throw new Error('Verification session expired. Please register or request a new OTP.')
}

export async function resendOtp({ email, purpose = 'email_verification' }) {
  if (isBackendConfigured()) {
    return apiRequest('/api/auth/resend-otp', {
      method: 'POST',
      body: JSON.stringify({ email, purpose }),
    })
  }

  await delay(350)
  activeDemoOtp = String(Math.floor(100000 + Math.random() * 900000))
  return {
    sent: true,
    demoOtpHint: activeDemoOtp,
    message: `A new 6-digit OTP has been dispatched to ${email}.`,
  }
}

export async function forgotPassword({ email }) {
  if (isBackendConfigured()) {
    return apiRequest('/api/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email }),
    })
  }

  await delay(450)
  return {
    sent: true,
    message: `If an account exists for ${email}, password reset instructions have been sent.`,
  }
}

export async function resetPassword({ email, otp, newPassword, confirmPassword }) {
  if (isBackendConfigured()) {
    return apiRequest('/api/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify({ email, otp, newPassword, confirmPassword }),
    })
  }

  await delay(450)
  return {
    reset: true,
    message: 'Password reset simulated in Demo Preview Mode.',
  }
}

export async function getSession() {
  if (isBackendConfigured()) {
    const refreshed = await attemptTokenRefresh()
    if (refreshed?.user) {
      return { user: refreshed.user, isDemoPreview: false }
    }
    try {
      const res = await apiRequest('/api/auth/session', { method: 'GET' }, false)
      return { user: res.user, isDemoPreview: false }
    } catch {
      return null
    }
  }

  try {
    const raw = sessionStorage.getItem(DEMO_SESSION_KEY)
    if (!raw) return null
    return JSON.parse(raw)
  } catch {
    return null
  }
}

export async function logout() {
  if (isBackendConfigured()) {
    try {
      await apiRequest('/api/auth/logout', { method: 'POST' }, false)
    } finally {
      setAccessToken(null)
    }
    return { ok: true }
  }
  sessionStorage.removeItem(DEMO_SESSION_KEY)
  return { ok: true }
}

export async function updateProfile(updates) {
  if (isBackendConfigured()) {
    return apiRequest('/api/user/profile', {
      method: 'PUT',
      body: JSON.stringify({
        ...updates,
        collegeName: updates.collegeName || updates.college,
      }),
    })
  }

  await delay(350)
  const current = await getSession()
  if (!current?.user) throw new Error('No active session.')
  const updatedUser = { ...current.user, ...updates }
  const nextSession = { ...current, user: updatedUser }
  sessionStorage.setItem(DEMO_SESSION_KEY, JSON.stringify(nextSession))
  return nextSession
}

export async function changePassword({ currentPassword, newPassword }) {
  if (isBackendConfigured()) {
    return apiRequest('/api/user/change-password', {
      method: 'PUT',
      body: JSON.stringify({ currentPassword, newPassword }),
    })
  }

  await delay(400)
  if (!currentPassword || !newPassword || newPassword.length < 8) {
    throw new Error('New password must be at least 8 characters long.')
  }
  return {
    updated: true,
    message: 'Password updated in Demo Preview session. Connect backend API for persistent credential storage.',
  }
}
