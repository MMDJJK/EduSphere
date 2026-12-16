import { Link } from 'react-router-dom'
import { Bookmark, Download, Eye, FileText, Calendar, User, Sparkles } from 'lucide-react'
import { useAppData } from '../../context/AppDataContext'
import { useToast } from '../../context/ToastContext'
import { triggerResourceDownload } from '../../utils/pdfGenerator'
import { formatDate, formatNumber } from '../../utils/formatters'
import { Badge } from './Badge'
import { Button } from './Button'

const CATEGORY_TONES = {
  'Lecture Notes': 'indigo',
  'PDF Study Materials': 'blue',
  'Previous Year Question Papers': 'violet',
  'Programming Resources': 'emerald',
  'Practical/Lab Manuals': 'amber',
  Assignments: 'slate',
  'Reference Books': 'indigo',
  'Video Tutorials': 'rose',
}

export function ResourceCard({ resource, compact = false }) {
  const { bookmarks, toggleBookmark, recordResourceDownload } = useAppData()
  const { showToast } = useToast()
  const isBookmarked = bookmarks.includes(resource.id)

  const handleBookmark = (e) => {
    e.preventDefault()
    e.stopPropagation()
    const added = toggleBookmark(resource.id)
    showToast({
      type: added ? 'success' : 'info',
      title: added ? 'Saved to Bookmarks' : 'Removed from Bookmarks',
      message: resource.title,
    })
  }

  const handleDownload = (e) => {
    e.preventDefault()
    e.stopPropagation()
    recordResourceDownload(resource.id)
    triggerResourceDownload(resource)
    showToast({
      type: 'success',
      title: 'Download Started',
      message: `${resource.title}.pdf`,
    })
  }

  return (
    <article className="surface-card-interactive flex flex-col justify-between p-5 h-full">
      <div>
        <div className="flex items-start justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge tone={CATEGORY_TONES[resource.category] || 'indigo'}>
              {resource.category}
            </Badge>
            <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-[11px] font-semibold text-slate-600 dark:text-slate-300">
              <FileText className="h-3 w-3" />
              {resource.format}
            </span>
          </div>

          <button
            type="button"
            onClick={handleBookmark}
            aria-label={isBookmarked ? 'Remove bookmark' : 'Bookmark resource'}
            title={isBookmarked ? 'Remove bookmark' : 'Save to bookmarks'}
            className={`rounded-xl p-2 transition-colors ${
              isBookmarked
                ? 'bg-indigo-50 text-indigo-600 dark:bg-indigo-500/20 dark:text-indigo-300'
                : 'text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200'
            }`}
          >
            <Bookmark className={`h-4 w-4 ${isBookmarked ? 'fill-current' : ''}`} />
          </button>
        </div>

        <Link to={`/resources/${resource.id}`} className="group block mt-3">
          <h3 className="text-base font-bold text-slate-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors line-clamp-2">
            {resource.title}
          </h3>
        </Link>

        <div className="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-medium text-indigo-600 dark:text-indigo-400">
          <span>{resource.subject}</span>
          <span className="text-slate-300 dark:text-slate-600">•</span>
          <span className="text-slate-500 dark:text-slate-400">{resource.semester}</span>
        </div>

        {!compact && (
          <p className="mt-2.5 text-sm text-slate-600 dark:text-slate-300 line-clamp-2 leading-relaxed">
            {resource.description}
          </p>
        )}
      </div>

      <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
          <span className="inline-flex items-center gap-1.5 truncate max-w-[55%]">
            <User className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">{resource.uploadedBy}</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Calendar className="h-3.5 w-3.5 shrink-0" />
            {formatDate(resource.uploadDate)}
          </span>
        </div>

        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 dark:text-slate-400">
            <Sparkles className="h-3.5 w-3.5 text-amber-500" />
            {resource.rating} • {formatNumber(resource.downloads)} downloads
          </span>
          <div className="flex items-center gap-2">
            <Link to={`/resources/${resource.id}`}>
              <Button variant="secondary" size="sm">
                <Eye className="h-3.5 w-3.5" />
                Preview
              </Button>
            </Link>
            <Button variant="outline" size="sm" onClick={handleDownload}>
              <Download className="h-3.5 w-3.5" />
              Download
            </Button>
          </div>
        </div>
      </div>
    </article>
  )
}
