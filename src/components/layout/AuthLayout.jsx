import { Link } from 'react-router-dom'
import { BookOpen, ShieldCheck, Sparkles, CheckCircle2 } from 'lucide-react'
import { Logo } from '../common/Logo'
import { ThemeToggle } from '../common/ThemeToggle'

const HIGHLIGHTS = [
  {
    icon: BookOpen,
    title: 'Structured Resource Library',
    desc: 'Curated lecture notes, lab manuals, reference books & solved PYQs organized by branch and semester.',
  },
  {
    icon: Sparkles,
    title: 'Smart Study Tools',
    desc: 'Interactive study planner, daily challenges, PYQ mock quizzes, and an API-ready AI assistant.',
  },
  {
    icon: ShieldCheck,
    title: 'Verified Academic Quality',
    desc: 'Peer-shared notes reviewed by faculty and moderators with role-protected access controls.',
  },
]

export function AuthLayout({ children, title, subtitle }) {
  return (
    <div className="min-h-screen grid lg:grid-cols-12 bg-[#F8FAFC] dark:bg-[#0B1120]">
      {/* Left Brand Panel */}
      <aside className="hidden lg:flex lg:col-span-5 xl:col-span-5 flex-col justify-between bg-gradient-to-br from-indigo-950 via-indigo-900 to-violet-900 p-10 text-white relative overflow-hidden">
        <div className="absolute -right-24 -top-24 h-72 w-72 rounded-full bg-indigo-500/20 blur-3xl pointer-events-none" />
        <div className="absolute -left-20 bottom-10 h-64 w-64 rounded-full bg-violet-500/20 blur-3xl pointer-events-none" />

        <div className="relative z-10 flex items-center justify-between">
          <Logo size="lg" showTagline inverted />
        </div>

        <div className="relative z-10 space-y-8 my-auto py-8">
          <div className="space-y-3">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 border border-white/15 px-3 py-1 text-xs font-medium text-indigo-100">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-300" />
              Free & Open Academic Workspace
            </span>
            <h1 className="text-3xl xl:text-4xl font-extrabold tracking-tight leading-tight">
              Your complete academic hub for focused learning.
            </h1>
            <p className="text-sm text-indigo-100/85 leading-relaxed max-w-md">
              Access semester-wise notes, previous year question papers, study planners, and peer-curated materials in one distraction-free platform.
            </p>
          </div>

          <div className="space-y-4">
            {HIGHLIGHTS.map((item) => {
              const Icon = item.icon
              return (
                <div
                  key={item.title}
                  className="flex items-start gap-3.5 rounded-2xl bg-white/5 border border-white/10 p-4 backdrop-blur-sm"
                >
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-500/25 text-indigo-200">
                    <Icon className="h-4.5 w-4.5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-white">{item.title}</h3>
                    <p className="text-xs text-indigo-100/75 mt-0.5 leading-relaxed">{item.desc}</p>
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        <div className="relative z-10 flex items-center justify-between text-xs text-indigo-200/80 border-t border-white/10 pt-5">
          <span>© {new Date().getFullYear()} EduSphere Platform</span>
          <div className="flex items-center gap-4">
            <Link to="/about" className="hover:text-white transition-colors">
              About Us
            </Link>
            <Link to="/contact" className="hover:text-white transition-colors">
              Contact
            </Link>
          </div>
        </div>
      </aside>

      {/* Right Form Panel */}
      <main className="lg:col-span-7 xl:col-span-7 flex flex-col justify-between p-5 sm:p-8 lg:p-12">
        <div className="flex items-center justify-between">
          <div className="lg:hidden">
            <Logo size="md" showTagline />
          </div>
          <div className="hidden lg:flex items-center gap-4 text-xs font-medium text-slate-500 dark:text-slate-400">
            <Link to="/about" className="hover:text-indigo-600 dark:hover:text-indigo-400">
              About EduSphere
            </Link>
            <Link to="/contact" className="hover:text-indigo-600 dark:hover:text-indigo-400">
              Help & Feedback
            </Link>
          </div>
          <ThemeToggle />
        </div>

        <div className="w-full max-w-md mx-auto my-8">
          <div className="mb-6">
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              {title}
            </h2>
            {subtitle && (
              <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">{subtitle}</p>
            )}
          </div>
          {children}
        </div>

        <p className="text-center text-xs text-slate-400 dark:text-slate-500">
          EduSphere — Learn Without Limits • Academic Resource Platform
        </p>
      </main>
    </div>
  )
}
