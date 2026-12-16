import { NavLink } from 'react-router-dom'
import {
  LayoutDashboard,
  Library,
  Bookmark,
  CalendarCheck2,
  FileCheck2,
  Bot,
  Users,
  Bell,
  UserCircle2,
  Shield,
  FolderCog,
  UploadCloud,
  Info,
  MessageSquareHeart,
  X,
} from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useAppData } from '../../context/AppDataContext'
import { Logo } from '../common/Logo'

function NavItem({ to, icon: Icon, label, badge, onClick }) {
  return (
    <NavLink
      to={to}
      end={to === '/admin' || to === '/dashboard'}
      onClick={onClick}
      className={({ isActive }) =>
        `flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition-all ${
          isActive
            ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-600/20'
            : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/80 hover:text-slate-900 dark:hover:text-white'
        }`
      }
    >
      <span className="flex items-center gap-3 min-w-0">
        <Icon className="h-4.5 w-4.5 shrink-0" />
        <span className="truncate">{label}</span>
      </span>
      {badge > 0 && (
        <span className="ml-2 rounded-full bg-violet-500/20 px-2 py-0.5 text-[11px] font-bold text-indigo-700 dark:text-indigo-200">
          {badge}
        </span>
      )}
    </NavLink>
  )
}

export function Sidebar({ mobileOpen, onClose }) {
  const { isAdmin } = useAuth()
  const { unreadNotificationsCount, bookmarks, peerSubmissions } = useAppData()
  const pendingReviews = peerSubmissions.filter((p) => p.status === 'pending').length

  const studentLinks = [
    { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
    { to: '/library', icon: Library, label: 'Resource Library' },
    { to: '/bookmarks', icon: Bookmark, label: 'Bookmarks', badge: bookmarks.length },
    { to: '/planner', icon: CalendarCheck2, label: 'Study Planner' },
    { to: '/pyq', icon: FileCheck2, label: 'PYQ Practice Zone' },
    { to: '/ai-assistant', icon: Bot, label: 'AI Study Assistant' },
    { to: '/peer-sharing', icon: Users, label: 'Peer Sharing' },
  ]

  const accountLinks = [
    { to: '/notifications', icon: Bell, label: 'Notifications', badge: unreadNotificationsCount },
    { to: '/profile', icon: UserCircle2, label: 'My Profile' },
    { to: '/about', icon: Info, label: 'About Us' },
    { to: '/contact', icon: MessageSquareHeart, label: 'Contact & Feedback' },
  ]

  const adminLinks = [
    { to: '/admin', icon: Shield, label: 'Admin Overview', badge: pendingReviews },
    { to: '/admin/resources', icon: FolderCog, label: 'Manage Resources' },
    { to: '/admin/upload', icon: UploadCloud, label: 'Upload Resource' },
  ]

  const content = (
    <div className="flex h-full flex-col bg-white dark:bg-slate-900 border-r border-slate-200/80 dark:border-slate-800">
      <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 dark:border-slate-800">
        <NavLink to={isAdmin ? '/admin' : '/dashboard'} onClick={onClose}>
          <Logo size="md" showTagline />
        </NavLink>
        <button
          onClick={onClose}
          className="lg:hidden rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
          aria-label="Close sidebar"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-3.5 py-4 space-y-6">
        {isAdmin && (
          <div>
            <p className="px-3 mb-2 text-[11px] font-bold uppercase tracking-wider text-violet-600 dark:text-violet-400">
              Admin Console
            </p>
            <nav className="space-y-1">
              {adminLinks.map((item) => (
                <NavItem key={item.to} {...item} onClick={onClose} />
              ))}
            </nav>
          </div>
        )}

        <div>
          <p className="px-3 mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Learning Hub
          </p>
          <nav className="space-y-1">
            {studentLinks.map((item) => (
              <NavItem key={item.to} {...item} onClick={onClose} />
            ))}
          </nav>
        </div>

        <div>
          <p className="px-3 mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Account & Support
          </p>
          <nav className="space-y-1">
            {accountLinks.map((item) => (
              <NavItem key={item.to} {...item} onClick={onClose} />
            ))}
          </nav>
        </div>
      </div>

      <div className="p-4 border-t border-slate-100 dark:border-slate-800">
        <div className="rounded-2xl bg-indigo-50/80 dark:bg-indigo-500/10 border border-indigo-100 dark:border-indigo-500/20 p-3.5">
          <p className="text-xs font-bold text-indigo-900 dark:text-indigo-200">
            Exam Sprint Ready?
          </p>
          <p className="text-[11px] text-indigo-700/80 dark:text-indigo-300/80 mt-0.5 leading-relaxed">
            Press <kbd className="rounded bg-white dark:bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] border border-indigo-200 dark:border-slate-700">Ctrl K</kbd> anytime for smart search.
          </p>
        </div>
      </div>
    </div>
  )

  return (
    <>
      {/* Desktop sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:block lg:w-64">
        {content}
      </aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            onClick={onClose}
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-sm"
          />
          <div className="relative z-10 w-72 max-w-[85vw] h-full">{content}</div>
        </div>
      )}
    </>
  )
}
