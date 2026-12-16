import { Link } from 'react-router-dom'
import { GraduationCap, BookOpen, ShieldCheck, Users, Globe2, ArrowRight } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { Logo } from '../../components/common/Logo'
import { Button } from '../../components/common/Button'
import { ThemeToggle } from '../../components/common/ThemeToggle'

const PILLARS = [
  {
    icon: BookOpen,
    title: 'Open, Structured Knowledge',
    desc: 'Every note, lab manual, and previous year paper is indexed by course, branch, academic year, and semester so students never waste hours hunting scattered links.',
  },
  {
    icon: Users,
    title: 'Peer Collaboration with Quality Control',
    desc: 'Students can contribute handwritten notes and revision sheets, reviewed by academic moderators before becoming publicly available.',
  },
  {
    icon: ShieldCheck,
    title: 'Built for Academic Integrity & Security',
    desc: 'Role-separated student and admin workflows, email OTP verification architecture, and transparent API boundaries for real backend deployment.',
  },
]

export function AboutPage() {
  const { isAuthenticated } = useAuth()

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
              <Link to="/register">
                <Button size="sm">Get Started</Button>
              </Link>
            </div>
          </div>
        </header>
      )}

      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10 space-y-10">
        <section className="surface-card p-8 sm:p-10 text-center space-y-4">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 dark:bg-indigo-500/15 px-3.5 py-1 text-xs font-bold text-indigo-700 dark:text-indigo-300">
            <Globe2 className="h-3.5 w-3.5" /> Aligned with UN SDG 4: Quality Education
          </span>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            EduSphere — Learn Without Limits
          </h1>
          <p className="max-w-2xl mx-auto text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
            EduSphere is a modern smart learning resource platform built to give every student free, organized access to quality lecture notes, solved PYQs, study planners, and interactive exam preparation tools.
          </p>
          <div className="pt-2 flex flex-wrap justify-center gap-3">
            <Link to={isAuthenticated ? '/library' : '/register'}>
              <Button size="lg">
                {isAuthenticated ? 'Explore Resource Library' : 'Join EduSphere Free'}
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
            <Link to="/contact">
              <Button variant="outline" size="lg">Share Feedback</Button>
            </Link>
          </div>
        </section>

        <section className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {PILLARS.map((item) => {
            const Icon = item.icon
            return (
              <div key={item.title} className="surface-card p-6 space-y-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-indigo-50 dark:bg-indigo-500/15 text-indigo-600 dark:text-indigo-400">
                  <Icon className="h-5 w-5" />
                </div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white">{item.title}</h2>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  {item.desc}
                </p>
              </div>
            )
          })}
        </section>

        <section className="surface-card p-6 sm:p-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-violet-50 dark:bg-violet-500/15 text-violet-600 dark:text-violet-400">
              <GraduationCap className="h-6 w-6" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Built for Colleges, Students & Faculty Mentors
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Designed with clean modular services ready to integrate with any REST or GraphQL backend.
              </p>
            </div>
          </div>
          <Link to={isAuthenticated ? '/dashboard' : '/login'}>
            <Button variant="secondary">
              {isAuthenticated ? 'Go to Dashboard' : 'Sign In'}
            </Button>
          </Link>
        </section>
      </div>
    </div>
  )
}
