import { GraduationCap } from 'lucide-react'

export function Logo({ size = 'md', showTagline = false, inverted = false }) {
  const iconSize = size === 'sm' ? 'h-8 w-8 rounded-xl' : size === 'lg' ? 'h-11 w-11 rounded-2xl' : 'h-9 w-9 rounded-xl'
  const textSize = size === 'sm' ? 'text-base' : size === 'lg' ? 'text-2xl' : 'text-lg'

  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <div
        className={`${iconSize} flex items-center justify-center bg-gradient-to-br from-indigo-600 via-indigo-700 to-violet-600 text-white shadow-md shadow-indigo-500/25`}
      >
        <GraduationCap className={size === 'lg' ? 'h-6 w-6' : 'h-5 w-5'} />
      </div>
      <div className="leading-tight">
        <span
          className={`${textSize} font-extrabold tracking-tight ${
            inverted ? 'text-white' : 'text-slate-900 dark:text-white'
          }`}
        >
          Edu<span className="text-indigo-600 dark:text-indigo-400">Sphere</span>
        </span>
        {showTagline && (
          <p
            className={`text-[11px] font-medium tracking-wide ${
              inverted ? 'text-indigo-200' : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            Learn Without Limits
          </p>
        )}
      </div>
    </div>
  )
}
