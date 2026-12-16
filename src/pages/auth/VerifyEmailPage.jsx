import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { MailCheck, AlertCircle, CheckCircle2, RefreshCw, ArrowLeft } from 'lucide-react'
import { AuthLayout } from '../../components/layout/AuthLayout'
import { Button } from '../../components/common/Button'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'

export function VerifyEmailPage() {
  const { pendingVerification, verifyOtp, resendOtp } = useAuth()
  const { showToast } = useToast()
  const navigate = useNavigate()

  const [otp, setOtp] = useState('')
  const [cooldown, setCooldown] = useState(45)
  const [submitting, setSubmitting] = useState(false)
  const [resending, setResending] = useState(false)
  const [error, setError] = useState('')
  const [verifiedSuccess, setVerifiedSuccess] = useState(false)

  const email = pendingVerification?.email || ''

  useEffect(() => {
    if (cooldown <= 0) return
    const timer = setInterval(() => setCooldown((c) => Math.max(0, c - 1)), 1000)
    return () => clearInterval(timer)
  }, [cooldown])

  if (!email && !verifiedSuccess) {
    return (
      <AuthLayout
        title="Verify your email"
        subtitle="Email OTP verification is required before accessing student resources."
      >
        <div className="surface-card p-6 text-center space-y-4">
          <MailCheck className="h-10 w-10 text-indigo-600 mx-auto" />
          <p className="text-sm text-slate-600 dark:text-slate-300">
            No pending verification session found. Please register or sign in first.
          </p>
          <div className="flex justify-center gap-3">
            <Link to="/login">
              <Button variant="outline">Back to Login</Button>
            </Link>
            <Link to="/register">
              <Button>Create Account</Button>
            </Link>
          </div>
        </div>
      </AuthLayout>
    )
  }

  const handleVerify = async (e) => {
    e.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      await verifyOtp({ email, otp })
      setVerifiedSuccess(true)
      showToast({
        type: 'success',
        title: 'Email Verified!',
        message: 'Welcome to EduSphere. Redirecting to your dashboard...',
      })
      setTimeout(() => navigate('/dashboard', { replace: true }), 1100)
    } catch (err) {
      setError(err.message || 'Verification failed.')
    } finally {
      setSubmitting(false)
    }
  }

  const handleResend = async () => {
    if (cooldown > 0) return
    setError('')
    setResending(true)
    try {
      await resendOtp(email)
      setCooldown(60)
      showToast({
        type: 'info',
        title: 'OTP Resent',
        message: `A fresh verification code was sent to ${email}.`,
      })
    } catch (err) {
      setError(err.message || 'Could not resend OTP.')
    } finally {
      setResending(false)
    }
  }

  return (
    <AuthLayout
      title="Verify your email address"
      subtitle={`We sent a 6-digit verification code to ${email}`}
    >
      {verifiedSuccess ? (
        <div className="surface-card p-6 text-center space-y-3 border-emerald-200 dark:border-emerald-800">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 dark:bg-emerald-500/15 text-emerald-600">
            <CheckCircle2 className="h-7 w-7" />
          </div>
          <h3 className="text-lg font-bold text-slate-900 dark:text-white">
            Email Verified Successfully
          </h3>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Your student account is now active. Entering your dashboard...
          </p>
        </div>
      ) : (
        <>
          {pendingVerification?.demoOtpHint && (
            <div className="mb-4 rounded-xl border border-indigo-200 dark:border-indigo-500/30 bg-indigo-50 dark:bg-indigo-500/10 p-3.5 text-xs text-indigo-900 dark:text-indigo-200">
              <p className="font-semibold">Development OTP Delivery</p>
              <p className="mt-1 text-indigo-700 dark:text-indigo-300">
                SMTP is not configured in <code className="font-mono">backend/.env</code>. Use verification code:{' '}
                <button
                  type="button"
                  onClick={() => setOtp(pendingVerification.demoOtpHint)}
                  className="font-mono font-bold underline"
                >
                  {pendingVerification.demoOtpHint}
                </button>
              </p>
            </div>
          )}

          {error && (
            <div className="mb-4 flex items-start gap-2.5 rounded-xl border border-rose-200 dark:border-rose-800/60 bg-rose-50 dark:bg-rose-500/10 px-3.5 py-3 text-xs text-rose-700 dark:text-rose-300">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleVerify} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                6-Digit Verification Code
              </label>
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                placeholder="Enter 6-digit OTP"
                className="input-field text-center font-mono text-lg tracking-[0.45em]"
                required
              />
            </div>

            <Button type="submit" loading={submitting} className="w-full" size="lg">
              Verify & Continue
            </Button>
          </form>

          <div className="mt-5 flex items-center justify-between text-xs">
            <button
              type="button"
              disabled={cooldown > 0 || resending}
              onClick={handleResend}
              className="inline-flex items-center gap-1.5 font-semibold text-indigo-600 dark:text-indigo-400 disabled:text-slate-400 disabled:cursor-not-allowed hover:underline"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${resending ? 'animate-spin' : ''}`} />
              {cooldown > 0 ? `Resend OTP in ${cooldown}s` : 'Resend OTP'}
            </button>

            <Link
              to="/login"
              className="inline-flex items-center gap-1 font-medium text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Change email
            </Link>
          </div>
        </>
      )}
    </AuthLayout>
  )
}
