import { Link } from 'react-router-dom'
import { Compass, ArrowLeft } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { Button } from '../../components/common/Button'

export function NotFoundPage() {
  const { isAuthenticated, isAdmin } = useAuth()
  const homePath = isAuthenticated ? (isAdmin ? '/admin' : '/dashboard') : '/login'

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#F8FAFC] dark:bg-[#0B1120] p-6">
      <div className="surface-card max-w-md w-full p-8 text-center space-y-4">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 dark:bg-indigo-500/15 text-indigo-600 dark:text-indigo-400">
          <Compass className="h-7 w-7" />
        </div>
        <p className="text-xs font-extrabold uppercase tracking-widest text-indigo-600 dark:text-indigo-400">
          404 • Page Not Found
        </p>
        <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
          Looks like you wandered off syllabus
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
          The page you are looking for doesn’t exist or may have moved to a new section.
        </p>
        <div className="pt-2 flex justify-center gap-3">
          <Link to={homePath}>
            <Button>
              <ArrowLeft className="h-4 w-4" />
              {isAuthenticated ? 'Back to Dashboard' : 'Go to Sign In'}
            </Button>
          </Link>
        </div>
      </div>
    </div>
  )
}
