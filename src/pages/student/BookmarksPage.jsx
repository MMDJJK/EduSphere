import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Bookmark, FolderPlus, Search, Trash2, FolderOpen } from 'lucide-react'
import { useAppData } from '../../context/AppDataContext'
import { useToast } from '../../context/ToastContext'
import { ResourceCard } from '../../components/common/ResourceCard'
import { EmptyState } from '../../components/common/EmptyState'
import { Button } from '../../components/common/Button'
import { Modal } from '../../components/common/Modal'

export function BookmarksPage() {
  const {
    resources,
    bookmarks,
    collections,
    createCollection,
    deleteCollection,
    assignToCollection,
  } = useAppData()
  const { showToast } = useToast()

  const [activeCollectionId, setActiveCollectionId] = useState('all')
  const [search, setSearch] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [newCollectionName, setNewCollectionName] = useState('')

  const bookmarkedResources = useMemo(
    () => resources.filter((r) => bookmarks.includes(r.id)),
    [resources, bookmarks]
  )

  const displayedResources = useMemo(() => {
    let list = bookmarkedResources
    if (activeCollectionId !== 'all') {
      const col = collections.find((c) => c.id === activeCollectionId)
      const ids = col?.resourceIds || []
      list = list.filter((r) => ids.includes(r.id))
    }
    const q = search.trim().toLowerCase()
    if (!q) return list
    return list.filter(
      (r) =>
        r.title.toLowerCase().includes(q) ||
        r.subject.toLowerCase().includes(q) ||
        r.category.toLowerCase().includes(q)
    )
  }, [bookmarkedResources, activeCollectionId, collections, search])

  const handleCreateCollection = (e) => {
    e.preventDefault()
    const created = createCollection(newCollectionName)
    if (!created) return
    setNewCollectionName('')
    setModalOpen(false)
    setActiveCollectionId(created.id)
    showToast({ type: 'success', title: 'Collection Created', message: created.name })
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Bookmarks & Study Collections
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Organize saved notes, exam prep bundles, and practical files into focused collections.
          </p>
        </div>

        <Button onClick={() => setModalOpen(true)}>
          <FolderPlus className="h-4 w-4" />
          New Collection
        </Button>
      </div>

      {/* Collections Tabs + Search */}
      <div className="surface-card p-4 space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveCollectionId('all')}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all ${
              activeCollectionId === 'all'
                ? 'bg-indigo-600 text-white'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
            }`}
          >
            All Bookmarks ({bookmarkedResources.length})
          </button>

          {collections.map((col) => (
            <div key={col.id} className="inline-flex items-center gap-1">
              <button
                type="button"
                onClick={() => setActiveCollectionId(col.id)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all ${
                  activeCollectionId === col.id
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                {col.name} ({col.resourceIds.filter((id) => bookmarks.includes(id)).length})
              </button>
              {!['col-1', 'col-2', 'col-3'].includes(col.id) && (
                <button
                  type="button"
                  onClick={() => {
                    deleteCollection(col.id)
                    if (activeCollectionId === col.id) setActiveCollectionId('all')
                  }}
                  aria-label={`Delete ${col.name}`}
                  className="p-1 text-slate-400 hover:text-rose-500"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          ))}
        </div>

        <div className="relative max-w-md">
          <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search inside saved bookmarks..."
            className="input-field pl-10"
          />
        </div>
      </div>

      {/* Bookmarked Grid */}
      {displayedResources.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {displayedResources.map((resource) => (
            <div key={resource.id} className="space-y-2">
              <ResourceCard resource={resource} />
              <div className="flex flex-wrap items-center gap-1.5 px-1">
                <span className="text-[11px] font-medium text-slate-400 mr-1">Collections:</span>
                {collections.map((col) => {
                  const assigned = col.resourceIds.includes(resource.id)
                  return (
                    <button
                      key={col.id}
                      type="button"
                      onClick={() => assignToCollection(col.id, resource.id)}
                      className={`rounded-lg px-2 py-0.5 text-[11px] font-medium border transition-colors ${
                        assigned
                          ? 'border-indigo-300 bg-indigo-50 text-indigo-700 dark:border-indigo-500/40 dark:bg-indigo-500/15 dark:text-indigo-300'
                          : 'border-slate-200 dark:border-slate-700 text-slate-500 hover:border-indigo-200'
                      }`}
                    >
                      {assigned ? '✓ ' : '+ '}
                      {col.name}
                    </button>
                  )
                })}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <EmptyState
          icon={activeCollectionId === 'all' ? Bookmark : FolderOpen}
          title={
            bookmarkedResources.length === 0
              ? 'No saved resources yet'
              : 'No bookmarks in this collection'
          }
          description={
            bookmarkedResources.length === 0
              ? 'Bookmark lecture notes, lab manuals, and PYQs from the Resource Library to access them quickly before exams.'
              : 'Assign saved materials to this collection using the quick collection tags or explore the library.'
          }
          action={
            <Link to="/library">
              <Button>Browse Resource Library</Button>
            </Link>
          }
        />
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Create Study Collection"
        subtitle="Group saved materials for an upcoming subject, lab, or exam."
      >
        <form onSubmit={handleCreateCollection} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Collection Name
            </label>
            <input
              autoFocus
              type="text"
              value={newCollectionName}
              onChange={(e) => setNewCollectionName(e.target.value)}
              placeholder="e.g., End-Sem DSA Revision"
              className="input-field"
              required
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Create Collection</Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
