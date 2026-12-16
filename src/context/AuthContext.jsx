import { createContext, useContext, useEffect, useState } from 'react'
import * as authService from '../services/authService'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [pendingVerification, setPendingVerification] = useState(null)
  const [isDemoPreview, setIsDemoPreview] = useState(false)

  useEffect(() => {
    let active = true
    authService
      .getSession()
      .then((session) => {
        if (!active) return
        if (session?.user) {
          setUser(session.user)
          setIsDemoPreview(Boolean(session.isDemoPreview))
        }
      })
      .catch(() => {
        // No active session
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  const login = async (credentials) => {
    const res = await authService.login(credentials)
    if (res.requiresVerification) {
      setPendingVerification({
        email: res.email,
        demoOtpHint: res.demoOtpHint || null,
      })
      return res
    }
    setUser(res.user)
    setIsDemoPreview(Boolean(res.isDemoPreview))
    setPendingVerification(null)
    return res
  }

  const register = async (formData) => {
    const res = await authService.register(formData)
    if (res.user) {
      setUser(res.user)
      setIsDemoPreview(Boolean(res.isDemoPreview))
      setPendingVerification(null)
    }
    return res
  }

  const verifyOtp = async ({ email, otp }) => {
    const res = await authService.verifyOtp({ email, otp })
    if (res.user) {
      setUser(res.user)
      setIsDemoPreview(Boolean(res.isDemoPreview))
      setPendingVerification(null)
    }
    return res
  }

  const resendOtp = async (email) => {
    const res = await authService.resendOtp({ email })
    setPendingVerification((prev) => ({
      ...(prev || {}),
      email,
      demoOtpHint: res.demoOtpHint || prev?.demoOtpHint || null,
    }))
    return res
  }

  const logout = async () => {
    await authService.logout()
    setUser(null)
    setPendingVerification(null)
    setIsDemoPreview(false)
  }

  const updateProfile = async (updates) => {
    const res = await authService.updateProfile(updates)
    if (res?.user) setUser(res.user)
    return res
  }

  const changePassword = async (payload) => authService.changePassword(payload)

  const value = {
    user,
    loading,
    isAuthenticated: Boolean(user),
    isAdmin: Boolean(user && user.role === 'admin'),
    isDemoPreview,
    pendingVerification,
    setPendingVerification,
    authModeInfo: authService.getAuthModeInfo(),
    login,
    register,
    verifyOtp,
    resendOtp,
    logout,
    updateProfile,
    changePassword,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}
