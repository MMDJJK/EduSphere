import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Search, SlidersHorizontal, RotateCcw, ArrowUpDown, BookOpen } from 'lucide-react'
import { useAppData } from '../../context/AppDataContext'
import { ACADEMIC_YEARS, BRANCHES, COURSES, SEMESTERS } from '../../data/mockData'
import { ResourceCard } from '../../components/common/ResourceCard'
import { ResourceCardSkeleton } from '../../components/common/Skeleton'
import { EmptyState } from '../../components/common/EmptyState'
import { Button } from '../../components/common/Button'

export function LibraryPage() {
  const { resources, categories, subjects, addSearchHistory } = useAppData()
  const [searchParams, setSearchParams] = useSearchParams()

  const [query, setQuery] = useState(searchParams.get('q') || '')
  const [course, setCourse] = useState('All')
  const [branch, setBranch] = useState('All')
  const [academicYear, setAcademicYear] = useState('All')
  const [semester, setSemester] = useState(searchParams.get('semester') || 'All')
  const [subject, setSubject] = useState('All')
  const [category, setCategory] = useState(searchParams.get('category') || 'All')
  const [sortBy, setSortBy] = useState('recent')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const timer = setTimeout(() => setLoading(false), 260)
    return () => clearTimeout(timer)
  }, [])

  const resetFilters = () => {
    setQuery('')
    setCourse('All')
    setBranch('All')
    setAcademicYear('All')
    setSemester('All')
    setSubject('All')
    setCategory('All')
    setSortBy('recent')
    setSearchParams({})
  }

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    const list = resources.filter((item) => {
      if (course !== 'All' && item.course !== course) return false
      if (branch !== 'All' && item.branch !== branch) return false
      if (academicYear !== 'All' && item.academicYear !== academicYear) return false
      if (semester !== 'All' && item.semester !== semester) return false
      if (subject !== 'All' && item.subject !== subject) return false
      if (category !== 'All' && item.category !== category) return false

      if (!q) return true
      const text = [
        item.title,
        item.subject,
        item.description,
        item.category,
        item.uploadedBy,
        ...(item.tags || []),
      ]
        .join(' ')
        .toLowerCase()
      return text.includes(q)
    })

    return [...list].sort((a, b) => {
      if (sortBy === 'downloads') return (b.downloads || 0) - (a.downloads || 0)
      if (sortBy === 'popular') return (b.views || 0) - (a.views || 0)
      if (sortBy === 'alpha') return a.title.localeCompare(b.title)
      return new Date(b.uploadDate) - new Date(a.uploadDate)
    })
  }, [resources, query, course, branch, academicYear, semester, subject, category, sortBy])

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Resource Library
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Browse verified lecture notes, solved PYQs, lab manuals, reference books, and video tutorials.
          </p>
        </div>
        <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
          Showing <span className="text-indigo-600 dark:text-indigo-400 font-bold">{filtered.length}</span> of {resources.length} resources
        </div>
      </div>

      {/* Category Pills */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {['All', ...categories].map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategory(cat)}
            className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all ${
              category === cat
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:border-indigo-300'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Filter & Search Bar */}
      <div className="surface-card p-4 sm:p-5 space-y-4">
        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onBlur={() => query.trim() && addSearchHistory(query)}
              placeholder="Search by title, subject, topic, or keyword..."
              className="input-field pl-10"
            />
          </div>

          <div className="flex items-center gap-2">
            <div className="relative flex-1 sm:flex-none">
              <ArrowUpDown className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                aria-label="Sort resources"
                className="input-field pl-8 pr-8 text-xs font-semibold"
              >
                <option value="recent">Recently Uploaded</option>
                <option value="downloads">Most Downloaded</option>
                <option value="popular">Most Popular</option>
                <option value="alpha">Alphabetical (A–Z)</option>
              </select>
            </div>

            <Button variant="outline" size="md" onClick={resetFilters}>
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </Button>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
          <SlidersHorizontal className="h-3.5 w-3.5" />
          <span>Academic Filters</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <select value={course} onChange={(e) => setCourse(e.target.value)} className="input-field text-xs">
            <option value="All">All Courses</option>
            {COURSES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>

          <select value={branch} onChange={(e) => setBranch(e.target.value)} className="input-field text-xs">
            <option value="All">All Branches</option>
            {BRANCHES.map((b) => (
              <option key={b} value={b}>{b}</option>
            ))}
          </select>

          <select value={academicYear} onChange={(e) => setAcademicYear(e.target.value)} className="input-field text-xs">
            <option value="All">All Academic Years</option>
            {ACADEMIC_YEARS.map((y) => (
              <option key={y} value={y}>{y}</option>
            ))}
          </select>

          <select value={semester} onChange={(e) => setSemester(e.target.value)} className="input-field text-xs">
            <option value="All">All Semesters</option>
            {SEMESTERS.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>

          <select value={subject} onChange={(e) => setSubject(e.target.value)} className="input-field text-xs">
            <option value="All">All Subjects</option>
            {subjects.map((sub) => (
              <option key={sub} value={sub}>{sub}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Results Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <ResourceCardSkeleton key={n} />
          ))}
        </div>
      ) : filtered.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filtered.map((resource) => (
            <ResourceCard key={resource.id} resource={resource} />
          ))}
        </div>
      ) : (
        <EmptyState
          icon={BookOpen}
          title="No study materials match your filters"
          description="Try clearing one or more filters (like branch or semester), or search using broader topic keywords."
          action={
            <Button onClick={resetFilters} variant="secondary">
              Clear All Filters
            </Button>
          }
        />
      )}
    </div>
  )
}
