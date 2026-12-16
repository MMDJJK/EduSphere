import { BookOpen } from 'lucide-react'

export function EmptyState({
  icon: Icon = BookOpen,
  title = 'Nothing here yet',
  description = 'Try adjusting your filters or explore the resource library.',
  action,
}) {
  return (
    <div className="surface-card flex flex-col items-center justify-center text-center px-6 py-14">
      <div className="relative mb-4">
        <div className="h-16 w-16 rounded-2xl bg-indigo-50 dark:bg-indigo-500/15 flex items-center justify-center text-indigo-600 dark:text-indigo-400 border border-indigo-100 dark:border-indigo-500/20">
          <Icon className="h-7 w-7" />
        </div>
        <span className="absolute -right-1.5 -top-1.5 h-4 w-4 rounded-full bg-violet-400/30 dark:bg-violet-400/20" />
      </div>
      <h3 className="text-base font-bold text-slate-900 dark:text-white">{title}</h3>
      <p className="mt-1.5 max-w-md text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
        {description}
      </p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}
