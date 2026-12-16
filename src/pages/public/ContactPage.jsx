import { useState } from 'react'
import { Link } from 'react-router-dom'
import { MessageSquareHeart, Send, CheckCircle2, Mail, HelpCircle } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import { submitContactFeedback } from '../../services/plannerService'
import { validateEmail } from '../../utils/formatters'
import { Logo } from '../../components/common/Logo'
import { Button } from '../../components/common/Button'
import { ThemeToggle } from '../../components/common/ThemeToggle'

export function ContactPage() {
  const { user, isAuthenticated } = useAuth()
  const { showToast } = useToast()

  const [form, setForm] = useState({
    name: user?.fullName || '',
    email: user?.email || '',
    topic: 'Feature Request',
    message: '',
  })
  const [submitting, setSubmitting] = useState(false)
  const [submittedTicket, setSubmittedTicket] = useState('')
  const [error, setError] = useState('')

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    if (form.name.trim().length < 2) {
      setError('Please enter your name.')
      return
    }
    if (!validateEmail(form.email)) {
      setError('Please enter a valid email address.')
      return
    }
    if (form.message.trim().length < 10) {
      setError('Please share at least 10 characters of feedback.')
      return
    }

    setSubmitting(true)
    try {
      const res = await submitContactFeedback(form)
      setSubmittedTicket(res.ticketId)
      setForm((p) => ({ ...p, message: '' }))
      showToast({
        type: 'success',
        title: 'Feedback Sent',
        message: `Reference ID: ${res.ticketId}`,
      })
    } catch (err) {
      setError(err.message || 'Could not send feedback.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-[#0B1120] text-slate-900 dark:text-slate-100">
      {!isAuthenticated && (
        <header className="border-b border-slate-200/80 dark:border-slate-800 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
            <Link to="/login">
              <Logo size="md" showTagline />
            </Link>
            <div className="flex items-center gap-3">
              <ThemeToggle />
              <Link to="/login">
                <Button variant="outline" size="sm">Sign In</Button>
              </Link>
            </div>
          </div>
        </header>
      )}

      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 space-y-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Contact & Student Feedback
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Request missing subjects, report resource issues, or share suggestions to improve EduSphere.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
          <div className="md:col-span-5 space-y-4">
            <div className="surface-card p-5 space-y-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 dark:bg-indigo-500/15 text-indigo-600 dark:text-indigo-400">
                <Mail className="h-5 w-5" />
              </div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">Academic Support</h2>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                Need a specific semester syllabus or university question bank added? Let our curation team know.
              </p>
            </div>

            <div className="surface-card p-5 space-y-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-50 dark:bg-violet-500/15 text-violet-600 dark:text-violet-400">
                <HelpCircle className="h-5 w-5" />
              </div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">Quick Links</h2>
              <ul className="space-y-1.5 text-xs font-medium text-indigo-600 dark:text-indigo-400">
                <li>
                  <Link to="/about" className="hover:underline">About EduSphere Platform →</Link>
                </li>
                <li>
                  <Link to={isAuthenticated ? '/peer-sharing' : '/login'} className="hover:underline">
                    Submit Peer Study Notes →
                  </Link>
                </li>
              </ul>
            </div>
          </div>

          <div className="md:col-span-7 surface-card p-6">
            {submittedTicket ? (
              <div className="py-8 text-center space-y-3">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 dark:bg-emerald-500/15 text-emerald-600">
                  <CheckCircle2 className="h-6 w-6" />
                </div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Thank you for your feedback!
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  Your submission has been logged under ticket <span className="font-mono font-bold">{submittedTicket}</span>.
                </p>
                <Button variant="secondary" size="sm" onClick={() => setSubmittedTicket('')}>
                  Send Another Message
                </Button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <MessageSquareHeart className="h-4.5 w-4.5 text-indigo-500" /> Send a Message
                </h2>

                {error && (
                  <p className="rounded-xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-800 px-3.5 py-2.5 text-xs text-rose-700 dark:text-rose-300">
                    {error}
                  </p>
                )}

                <div className="grid sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold mb-1">Your Name</label>
                    <input
                      type="text"
                      value={form.name}
                      onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                      className="input-field"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">Email Address</label>
                    <input
                      type="email"
                      value={form.email}
                      onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
                      className="input-field"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1">Feedback Category</label>
                  <select
                    value={form.topic}
                    onChange={(e) => setForm((p) => ({ ...p, topic: e.target.value }))}
                    className="input-field"
                  >
                    <option value="Feature Request">Feature Request</option>
                    <option value="Resource Request">Request Notes / PYQ Paper</option>
                    <option value="Bug Report">Bug Report</option>
                    <option value="General Feedback">General Feedback</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1">Message</label>
                  <textarea
                    rows={4}
                    value={form.message}
                    onChange={(e) => setForm((p) => ({ ...p, message: e.target.value }))}
                    placeholder="Tell us how we can make EduSphere better for you..."
                    className="input-field"
                    required
                  />
                </div>

                <Button type="submit" loading={submitting} className="w-full">
                  <Send className="h-4 w-4" /> Submit Feedback
                </Button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
