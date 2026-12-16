import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { Search, X, Clock, Sparkles, ArrowRight, FileText, BookOpen } from 'lucide-react'
import { useAppData } from '../../context/AppDataContext'
import { SEMESTERS } from '../../data/mockData'
import { Badge } from './Badge'

const SUGGESTED_TOPICS = [
  'AVL Trees',
  'Dijkstra',
  'Normalization',
  'Operating Systems',
  'Dynamic Programming',
  'Computer Networks PYQ',
  'Machine Learning',
  'SQL',
]

export function GlobalSearchModal() {
  const {
    searchModalOpen,
    setSearchModalOpen,
    resources,
    recentSearches,
    addSearchHistory,
    categories,
  } = useAppData()
  const navigate = useNavigate()

  const [query, setQuery] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('All')
  const [selectedSemester, setSelectedSemester] = useState('All')

  useEffect(() => {
    const handleShortcut = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setSearchModalOpen((prev) => !prev)
      } else if (e.key === 'Escape' && searchModalOpen) {
        setSearchModalOpen(false)
      }
    }
    window.addEventListener('keydown', handleShortcut)
    return () => window.removeEventListener('keydown', handleShortcut)
  }, [searchModalOpen, setSearchModalOpen])

  const results = useMemo(() => {
    const q = query.trim().toLowerCase()
    return resources
      .filter((r) => {
        if (selectedCategory !== 'All' && r.category !== selectedCategory) return false
        if (selectedSemester !== 'All' && r.semester !== selectedSemester) return false
        if (!q) return true
        const haystack = [
          r.title,
          r.subject,
          r.description,
          r.category,
          r.branch,
          ...(r.tags || []),
          ...(r.outline || []),
        ]
          .join(' ')
          .toLowerCase()
        return haystack.includes(q)
      })
      .slice(0, 8)
  }, [query, selectedCategory, selectedSemester, resources])

  const openResource = (resource) => {
    if (query.trim()) addSearchHistory(query)
    setSearchModalOpen(false)
    navigate(`/resources/${resource.id}`)
  }

  const runSearchInLibrary = () => {
    if (query.trim()) addSearchHistory(query)
    setSearchModalOpen(false)
    const params = new URLSearchParams()
    if (query.trim()) params.set('q', query.trim())
    if (selectedCategory !== 'All') params.set('category', selectedCategory)
    if (selectedSemester !== 'All') params.set('semester', selectedSemester)
    navigate(`/library?${params.toString()}`)
  }

  return (
    <AnimatePresence>
      {searchModalOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center pt-16 sm:pt-24 px-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSearchModalOpen(false)}
            className="fixed inset-0 bg-slate-950/55 backdrop-blur-sm"
          />

          <motion.div
            initial={{ opacity: 0, y: -12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -12, scale: 0.98 }}
            transition={{ duration: 0.16 }}
            className="relative z-10 w-full max-w-2xl rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden"
          >
            {/* Input Row */}
            <div className="flex items-center gap-3 border-b border-slate-100 dark:border-slate-800 px-4 py-3.5">
              <Search className="h-5 w-5 text-indigo-500 shrink-0" />
              <input
                autoFocus
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') runSearchInLibrary()
                }}
                placeholder="Search subjects, topics, PYQs, or keywords (e.g., Dijkstra, BCNF)..."
                className="w-full bg-transparent text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none"
              />
              {query && (
                <button
                  onClick={() => setQuery('')}
                  className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                  aria-label="Clear search"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
              <button
                onClick={() => setSearchModalOpen(false)}
                className="rounded-lg border border-slate-200 dark:border-slate-700 px-2 py-0.5 text-[11px] font-medium text-slate-500 dark:text-slate-400"
              >
                ESC
              </button>
            </div>

            {/* Quick Filters */}
            <div className="flex flex-wrap items-center gap-2 border-b border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 px-4 py-2.5">
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1 text-xs font-medium text-slate-700 dark:text-slate-200 focus:outline-none"
              >
                <option value="All">All Resource Types</option>
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>

              <select
                value={selectedSemester}
                onChange={(e) => setSelectedSemester(e.target.value)}
                className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1 text-xs font-medium text-slate-700 dark:text-slate-200 focus:outline-none"
              >
                <option value="All">All Semesters</option>
                {SEMESTERS.map((sem) => (
                  <option key={sem} value={sem}>
                    {sem}
                  </option>
                ))}
              </select>

              {(selectedCategory !== 'All' || selectedSemester !== 'All') && (
                <button
                  onClick={() => {
                    setSelectedCategory('All')
                    setSelectedSemester('All')
                  }}
                  className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline ml-auto"
                >
                  Reset filters
                </button>
              )}
            </div>

            {/* Body */}
            <div className="max-h-[60vh] overflow-y-auto p-4 space-y-4">
              {!query.trim() && (
                <>
                  {recentSearches.length > 0 && (
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-2 flex items-center gap-1.5">
                        <Clock className="h-3.5 w-3.5" /> Recent Searches
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {recentSearches.map((term) => (
                          <button
                            key={term}
                            onClick={() => setQuery(term)}
                            className="rounded-full border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-1 text-xs font-medium text-slate-700 dark:text-slate-300 hover:border-indigo-300 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors"
                          >
                            {term}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-2 flex items-center gap-1.5">
                      <Sparkles className="h-3.5 w-3.5 text-violet-500" /> Topic Suggestions
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {SUGGESTED_TOPICS.map((topic) => (
                        <button
                          key={topic}
                          onClick={() => setQuery(topic)}
                          className="rounded-full bg-indigo-50 dark:bg-indigo-500/15 px-3 py-1 text-xs font-medium text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-500/25 transition-colors"
                        >
                          {topic}
                        </button>
                      ))}
                    </div>
                  </div>
                </>
              )}

              <div>
                <div className="flex items-center justify-between mb-2">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    {query.trim() ? `Matching Resources (${results.length})` : 'Recommended Materials'}
                  </p>
                  <button
                    onClick={runSearchInLibrary}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
                  >
                    Open full results <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>

                {results.length > 0 ? (
                  <div className="space-y-1.5">
                    {results.map((item) => (
                      <button
                        key={item.id}
                        onClick={() => openResource(item)}
                        className="w-full flex items-center justify-between gap-3 rounded-xl border border-transparent hover:border-indigo-200 dark:hover:border-indigo-500/30 hover:bg-indigo-50/50 dark:hover:bg-slate-800/80 p-3 text-left transition-all"
                      >
                        <div className="flex items-start gap-3 min-w-0">
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-50 dark:bg-indigo-500/15 text-indigo-600 dark:text-indigo-400">
                            <FileText className="h-4 w-4" />
                          </div>
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                              {item.title}
                            </p>
                            <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                              {item.subject} • {item.semester} • {item.format}
                            </p>
                          </div>
                        </div>
                        <Badge tone="slate" className="shrink-0 hidden sm:inline-flex">
                          {item.category}
                        </Badge>
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="rounded-2xl border border-dashed border-slate-200 dark:border-slate-700 p-6 text-center">
                    <BookOpen className="h-8 w-8 mx-auto text-slate-400 mb-2" />
                    <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                      No matching resources found for “{query}”
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                      Try searching broader terms like “Trees”, “DBMS”, “PYQ”, or reset your semester/type filters.
                    </p>
                    <div className="mt-3 flex flex-wrap justify-center gap-1.5">
                      {['Data Structures', 'Operating Systems', 'PYQ'].map((suggestion) => (
                        <button
                          key={suggestion}
                          onClick={() => {
                            setSelectedCategory('All')
                            setSelectedSemester('All')
                            setQuery(suggestion)
                          }}
                          className="rounded-full bg-indigo-50 dark:bg-indigo-500/15 px-3 py-1 text-xs font-medium text-indigo-600 dark:text-indigo-300"
                        >
                          Try “{suggestion}”
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}
