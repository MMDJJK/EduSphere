import { useState } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { Eye, EyeOff, Mail, Lock, AlertCircle, CheckCircle2, Sparkles } from 'lucide-react'
import { AuthLayout } from '../../components/layout/AuthLayout'
import { Button } from '../../components/common/Button'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import { validateEmail } from '../../utils/formatters'

export function LoginPage() {
  const { login, authModeInfo } = useAuth()
  const { showToast } = useToast()
  const navigate = useNavigate()
  const location = useLocation()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [rememberMe, setRememberMe] = useState(true)
  const [showPassword, setShowPassword] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [successMsg, setSuccessMsg] = useState('')

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setSuccessMsg('')

    if (!validateEmail(email)) {
      setError('Please enter a valid email address.')
      return
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.')
      return
    }

    setSubmitting(true)
    try {
      const res = await login({ email, password, rememberMe })
      if (res.requiresVerification) {
        showToast({
          type: 'info',
          title: 'Verification Required',
          message: 'Please verify your email OTP before accessing your dashboard.',
        })
        navigate('/verify-email')
        return
      }
      setSuccessMsg('Sign in successful! Redirecting to your workspace...')
      showToast({
        type: 'success',
        title: `Welcome back, ${res.user.fullName}`,
        message: res.user.role === 'admin' ? 'Signed in as Administrator.' : 'Ready to continue learning.',
      })
      const target = location.state?.from?.pathname || (res.user.role === 'admin' ? '/admin' : '/dashboard')
      navigate(target, { replace: true })
    } catch (err) {
      setError(err.message || 'Unable to sign in. Please verify your credentials.')
    } finally {
      setSubmitting(false)
    }
  }

  const handleGoogleSignIn = () => {
    if (!authModeInfo.googleConfigured) {
      showToast({
        type: 'info',
        title: 'Google Sign-In Not Configured',
        message: 'Set VITE_GOOGLE_CLIENT_ID and VITE_API_BASE_URL to enable Google OAuth verification.',
      })
      return
    }
    window.location.href = `${import.meta.env.VITE_API_BASE_URL}/api/auth/google`
  }

  const fillDemoAccount = (role) => {
    setError('')
    if (role === 'admin') {
      setEmail('admin@edusphere.edu')
      setPassword('AdminDemo@123')
    } else {
      setEmail('student@edusphere.edu')
      setPassword('StudentDemo@123')
    }
  }

  return (
    <AuthLayout
      title="Welcome back"
      subtitle="Sign in to access your personalized study hub, notes, and planner."
    >
      {!authModeInfo.backendConfigured && (
        <div className="mb-5 rounded-2xl border border-indigo-200 dark:border-indigo-500/30 bg-indigo-50/70 dark:bg-indigo-500/10 p-3.5">
          <div className="flex items-start gap-2.5">
            <Sparkles className="h-4 w-4 text-indigo-600 dark:text-indigo-400 shrink-0 mt-0.5" />
            <div className="text-xs text-slate-700 dark:text-slate-300 space-y-2">
              <p className="font-semibold text-indigo-950 dark:text-indigo-200">
                Demo Preview Mode (Backend Auth Ready)
              </p>
              <p className="leading-relaxed text-slate-600 dark:text-slate-400">
                Frontend API services are decoupled for backend OTP, password, and role verification. Quick-fill a preview role to explore:
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => fillDemoAccount('student')}
                  className="rounded-lg bg-white dark:bg-slate-900 border border-indigo-200 dark:border-indigo-500/40 px-2.5 py-1 font-semibold text-indigo-700 dark:text-indigo-300 hover:bg-indigo-50 transition-colors"
                >
                  Fill Student Demo
                </button>
                <button
                  type="button"
                  onClick={() => fillDemoAccount('admin')}
                  className="rounded-lg bg-white dark:bg-slate-900 border border-violet-200 dark:border-violet-500/40 px-2.5 py-1 font-semibold text-violet-700 dark:text-violet-300 hover:bg-violet-50 transition-colors"
                >
                  Fill Admin Demo
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {error && (
        <div className="mb-4 flex items-start gap-2.5 rounded-xl border border-rose-200 dark:border-rose-800/60 bg-rose-50 dark:bg-rose-500/10 px-3.5 py-3 text-xs text-rose-700 dark:text-rose-300">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {successMsg && (
        <div className="mb-4 flex items-start gap-2.5 rounded-xl border border-emerald-200 dark:border-emerald-800/60 bg-emerald-50 dark:bg-emerald-500/10 px-3.5 py-3 text-xs text-emerald-700 dark:text-emerald-300">
          <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
          <span>{successMsg}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
            Email Address
          </label>
          <div className="relative">
            <Mail className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@university.edu"
              autoComplete="email"
              className="input-field pl-10"
              required
            />
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Password
            </label>
            <Link
              to="/forgot-password"
              className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
            >
              Forgot password?
            </Link>
          </div>
          <div className="relative">
            <Lock className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              autoComplete="current-password"
              className="input-field pl-10 pr-10"
              required
            />
            <button
              type="button"
              onClick={() => setShowPassword((s) => !s)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>

        <label className="flex items-center gap-2.5 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={rememberMe}
            onChange={(e) => setRememberMe(e.target.checked)}
            className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
          />
          <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
            Remember me on this device
          </span>
        </label>

        <Button type="submit" loading={submitting} className="w-full" size="lg">
          Sign In to EduSphere
        </Button>
      </form>

      <div className="my-5 flex items-center gap-3">
        <div className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
        <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
          Or continue with
        </span>
        <div className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
      </div>

      <button
        type="button"
        onClick={handleGoogleSignIn}
        className="w-full inline-flex items-center justify-center gap-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2.5 text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
      >
        <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
          <path
            fill="#4285F4"
            d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
          />
          <path
            fill="#34A853"
            d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
          />
          <path
            fill="#FBBC05"
            d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
          />
          <path
            fill="#EA4335"
            d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
          />
        </svg>
        Continue with Google
        {!authModeInfo.googleConfigured && (
          <span className="ml-1 rounded-full bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-[10px] font-medium text-slate-500">
            Config needed
          </span>
        )}
      </button>

      <p className="mt-6 text-center text-sm text-slate-600 dark:text-slate-400">
        New to EduSphere?{' '}
        <Link to="/register" className="font-bold text-indigo-600 dark:text-indigo-400 hover:underline">
          Create a student account
        </Link>
      </p>
    </AuthLayout>
  )
}
