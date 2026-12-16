import { useState } from 'react'
import { Link, Outlet } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Sidebar } from './Sidebar'
import { Navbar } from './Navbar'
import { GlobalSearchModal } from '../common/GlobalSearchModal'

export function DashboardLayout() {
  const [mobileOpen, setMobileOpen] = useState(false)

  return (
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-[#0B1120] text-slate-900 dark:text-slate-100">
      <Sidebar mobileOpen={mobileOpen} onClose={() => setMobileOpen(false)} />
      <GlobalSearchModal />

      <div className="lg:pl-64 flex flex-col min-h-screen">
        <Navbar onOpenSidebar={() => setMobileOpen(true)} />

        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 max-w-7xl w-full mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2 }}
          >
            <Outlet />
          </motion.div>
        </main>

        <footer className="border-t border-slate-200/70 dark:border-slate-800/80 px-4 sm:px-6 lg:px-8 py-4 text-xs text-slate-500 dark:text-slate-400">
          <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
            <span>EduSphere — Learn Without Limits • Built for Modern Academic Excellence</span>
            <div className="flex items-center gap-4">
              <Link to="/library" className="hover:text-indigo-600 dark:hover:text-indigo-400">
                Library
              </Link>
              <Link to="/about" className="hover:text-indigo-600 dark:hover:text-indigo-400">
                About Us
              </Link>
              <Link to="/contact" className="hover:text-indigo-600 dark:hover:text-indigo-400">
                Contact & Feedback
              </Link>
            </div>
          </div>
        </footer>
      </div>
    </div>
  )
}
