import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  Bookmark,
  Download,
  FileText,
  User,
  Calendar,
  BookOpen,
  FolderPlus,
  Check,
  Sparkles,
  ExternalLink,
} from 'lucide-react'
import { useAppData } from '../../context/AppDataContext'
import { useToast } from '../../context/ToastContext'
import { generateResourcePdfBlob, triggerResourceDownload } from '../../utils/pdfGenerator'
import { formatDate, formatNumber } from '../../utils/formatters'
import { Badge } from '../../components/common/Badge'
import { Button } from '../../components/common/Button'
import { EmptyState } from '../../components/common/EmptyState'
import { ResourceCard } from '../../components/common/ResourceCard'

export function ResourceViewerPage() {
  const { id } = useParams()
  const {
    resources,
    bookmarks,
    collections,
    toggleBookmark,
    assignToCollection,
    recordResourceView,
    recordResourceDownload,
  } = useAppData()
  const { showToast } = useToast()

  const resource = resources.find((r) => r.id === id)
  const [viewerMode, setViewerMode] = useState('pdf') // 'pdf' | 'notes'
  const [showCollectionsMenu, setShowCollectionsMenu] = useState(false)

  useEffect(() => {
    if (resource?.id) {
      recordResourceView(resource.id)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resource?.id])

  const pdfBlobUrl = useMemo(() => {
    if (!resource) return ''
    const blob = generateResourcePdfBlob(resource)
    return URL.createObjectURL(blob)
  }, [resource])

  useEffect(() => {
    return () => {
      if (pdfBlobUrl) URL.revokeObjectURL(pdfBlobUrl)
    }
  }, [pdfBlobUrl])

  const related = useMemo(() => {
    if (!resource) return []
    return resources
      .filter((r) => r.id !== resource.id && (r.subject === resource.subject || r.branch === resource.branch))
      .slice(0, 3)
  }, [resource, resources])

  if (!resource) {
    return (
      <EmptyState
        icon={FileText}
        title="Resource not found"
        description="This material may have been moved or removed by an administrator."
        action={
          <Link to="/library">
            <Button>Back to Resource Library</Button>
          </Link>
        }
      />
    )
  }

  const isBookmarked = bookmarks.includes(resource.id)

  const handleDownload = () => {
    recordResourceDownload(resource.id)
    triggerResourceDownload(resource)
    showToast({ type: 'success', title: 'Downloading PDF', message: `${resource.title}.pdf` })
  }

  const handleBookmark = () => {
    const added = toggleBookmark(resource.id)
    showToast({
      type: added ? 'success' : 'info',
      title: added ? 'Saved to Bookmarks' : 'Removed from Bookmarks',
      message: resource.title,
    })
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/library"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-400"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Library
        </Link>

        <div className="flex flex-wrap items-center gap-2 relative">
          <Button variant={isBookmarked ? 'secondary' : 'outline'} size="sm" onClick={handleBookmark}>
            <Bookmark className={`h-4 w-4 ${isBookmarked ? 'fill-current' : ''}`} />
            {isBookmarked ? 'Bookmarked' : 'Bookmark'}
          </Button>

          <div className="relative">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowCollectionsMenu((s) => !s)}
            >
              <FolderPlus className="h-4 w-4" />
              Save to Collection
            </Button>

            {showCollectionsMenu && (
              <div className="absolute right-0 mt-2 w-56 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-2 shadow-xl z-20">
                <p className="px-2.5 py-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Study Collections
                </p>
                {collections.map((col) => {
                  const active = col.resourceIds.includes(resource.id)
                  return (
                    <button
                      key={col.id}
                      type="button"
                      onClick={() => {
                        assignToCollection(col.id, resource.id)
                        showToast({
                          type: 'success',
                          title: active ? `Removed from ${col.name}` : `Added to ${col.name}`,
                        })
                      }}
                      className="flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      <span>{col.name}</span>
                      {active && <Check className="h-3.5 w-3.5 text-indigo-600" />}
                    </button>
                  )
                })}
              </div>
            )}
          </div>

          <Button size="sm" onClick={handleDownload}>
            <Download className="h-4 w-4" />
            Download PDF
          </Button>
        </div>
      </div>

      {/* Main Details + Embedded Viewer */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 space-y-5">
          <div className="surface-card p-6">
            <div className="flex flex-wrap items-center gap-2 mb-3">
              <Badge tone="indigo">{resource.category}</Badge>
              <Badge tone="slate">{resource.format}</Badge>
              <Badge tone="violet">{resource.semester}</Badge>
            </div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white leading-snug">
              {resource.title}
            </h1>
            <p className="mt-2.5 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {resource.description}
            </p>
          </div>

          {/* Embedded PDF Viewer & Reader Switcher */}
          <div className="surface-card overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 px-5 py-3.5">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setViewerMode('pdf')}
                  className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors ${
                    viewerMode === 'pdf'
                      ? 'bg-indigo-600 text-white'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  Embedded PDF Viewer
                </button>
                <button
                  type="button"
                  onClick={() => setViewerMode('notes')}
                  className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors ${
                    viewerMode === 'notes'
                      ? 'bg-indigo-600 text-white'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  Structured Study Outline
                </button>
              </div>

              {pdfBlobUrl && (
                <a
                  href={pdfBlobUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
                >
                  Open in new tab <ExternalLink className="h-3.5 w-3.5" />
                </a>
              )}
            </div>

            {viewerMode === 'pdf' ? (
              <div className="bg-slate-100 dark:bg-slate-950 p-3 sm:p-4">
                <iframe
                  title={`PDF Preview - ${resource.title}`}
                  src={pdfBlobUrl}
                  className="w-full h-[540px] rounded-xl border border-slate-200 dark:border-slate-800 bg-white"
                />
              </div>
            ) : (
              <div className="p-6 space-y-5">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-2">
                    Executive Summary
                  </h3>
                  <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    {resource.summaryText}
                  </p>
                </div>

                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-2.5">
                    Included Topics & Sections
                  </h3>
                  <ul className="space-y-2">
                    {(resource.outline || []).map((item) => (
                      <li
                        key={item}
                        className="flex items-start gap-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 px-3.5 py-2.5 text-sm text-slate-700 dark:text-slate-200"
                      >
                        <BookOpen className="h-4 w-4 text-indigo-500 shrink-0 mt-0.5" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-2xl border border-indigo-100 dark:border-indigo-500/30 bg-indigo-50/70 dark:bg-indigo-500/10 p-4">
                  <p className="text-xs font-bold uppercase tracking-wider text-indigo-700 dark:text-indigo-300 mb-1">
                    Key Exam Insight
                  </p>
                  <p className="text-sm text-indigo-950 dark:text-indigo-100 leading-relaxed">
                    {resource.previewContent}
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Metadata Sidebar */}
        <aside className="lg:col-span-4 space-y-5">
          <div className="surface-card p-5 space-y-4">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              Subject & Upload Details
            </h2>

            <dl className="space-y-3 text-xs">
              <div className="flex justify-between gap-3 py-1.5 border-b border-slate-100 dark:border-slate-800">
                <dt className="text-slate-500 dark:text-slate-400">Subject</dt>
                <dd className="font-semibold text-slate-900 dark:text-white text-right">{resource.subject}</dd>
              </div>
              <div className="flex justify-between gap-3 py-1.5 border-b border-slate-100 dark:border-slate-800">
                <dt className="text-slate-500 dark:text-slate-400">Course & Branch</dt>
                <dd className="font-semibold text-slate-900 dark:text-white text-right">
                  {resource.course} • {resource.branch}
                </dd>
              </div>
              <div className="flex justify-between gap-3 py-1.5 border-b border-slate-100 dark:border-slate-800">
                <dt className="text-slate-500 dark:text-slate-400">Academic Year</dt>
                <dd className="font-semibold text-slate-900 dark:text-white">{resource.academicYear}</dd>
              </div>
              <div className="flex justify-between gap-3 py-1.5 border-b border-slate-100 dark:border-slate-800">
                <dt className="text-slate-500 dark:text-slate-400 flex items-center gap-1">
                  <User className="h-3.5 w-3.5" /> Uploaded By
                </dt>
                <dd className="font-semibold text-slate-900 dark:text-white text-right">
                  {resource.uploadedBy}
                </dd>
              </div>
              <div className="flex justify-between gap-3 py-1.5 border-b border-slate-100 dark:border-slate-800">
                <dt className="text-slate-500 dark:text-slate-400 flex items-center gap-1">
                  <Calendar className="h-3.5 w-3.5" /> Upload Date
                </dt>
                <dd className="font-semibold text-slate-900 dark:text-white">
                  {formatDate(resource.uploadDate)}
                </dd>
              </div>
              <div className="flex justify-between gap-3 py-1.5 border-b border-slate-100 dark:border-slate-800">
                <dt className="text-slate-500 dark:text-slate-400">File Info</dt>
                <dd className="font-semibold text-slate-900 dark:text-white">
                  {resource.fileSize || '2.4 MB'} • {resource.pages || 24} pages
                </dd>
              </div>
              <div className="flex justify-between gap-3 py-1.5">
                <dt className="text-slate-500 dark:text-slate-400">Community Stats</dt>
                <dd className="font-semibold text-slate-900 dark:text-white inline-flex items-center gap-1">
                  <Sparkles className="h-3.5 w-3.5 text-amber-500" />
                  {resource.rating} • {formatNumber(resource.downloads)} downloads
                </dd>
              </div>
            </dl>

            {resource.tags?.length > 0 && (
              <div className="pt-2">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-2">
                  Topic Tags
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {resource.tags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-lg bg-slate-100 dark:bg-slate-800 px-2.5 py-1 text-[11px] font-medium text-slate-600 dark:text-slate-300"
                    >
                      #{tag}
                    </span>
                  ))}
                </div>
              </div>
            )}

            <Link to={`/ai-assistant?resourceId=${resource.id}`} className="block pt-2">
              <Button variant="secondary" className="w-full">
                Ask AI Assistant About This Resource
              </Button>
            </Link>
          </div>
        </aside>
      </div>

      {/* Related Resources */}
      {related.length > 0 && (
        <section className="pt-2">
          <h2 className="text-lg font-extrabold text-slate-900 dark:text-white mb-4">
            Related Study Materials
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {related.map((item) => (
              <ResourceCard key={item.id} resource={item} />
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
