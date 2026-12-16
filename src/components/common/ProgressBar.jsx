import { motion } from 'framer-motion'

export function ProgressBar({ value = 0, max = 100, color = 'indigo', height = 'h-2', showLabel = false }) {
  const pct = Math.min(100, Math.max(0, Math.round((value / (max || 1)) * 100)))
  const barColors = {
    indigo: 'bg-indigo-600 dark:bg-indigo-500',
    violet: 'bg-violet-600 dark:bg-violet-500',
    blue: 'bg-blue-600 dark:bg-blue-500',
    emerald: 'bg-emerald-600 dark:bg-emerald-500',
    amber: 'bg-amber-500',
  }

  return (
    <div className="w-full">
      {showLabel && (
        <div className="flex justify-between text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
          <span>Progress</span>
          <span>{pct}%</span>
        </div>
      )}
      <div className={`w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800 ${height}`}>
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${pct}%` }}
          transition={{ duration: 0.5, ease: 'easeOut' }}
          className={`h-full rounded-full ${barColors[color] || barColors.indigo}`}
        />
      </div>
    </div>
  )
}
