import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Edit3, Trash2, UploadCloud, Search, Eye } from 'lucide-react'
import { useAppData } from '../../context/AppDataContext'
import { useToast } from '../../context/ToastContext'
import { SEMESTERS } from '../../data/mockData'
import { formatDate } from '../../utils/formatters'
import { Badge } from '../../components/common/Badge'
import { Button } from '../../components/common/Button'
import { ConfirmDialog, Modal } from '../../components/common/Modal'

export function AdminResourcesPage() {
  const { resources, subjects, categories, updateResource, deleteResource } = useAppData()
  const { showToast } = useToast()

  const [query, setQuery] = useState('')
  const [editTarget, setEditTarget] = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(null)

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return resources
    return resources.filter(
      (r) =>
        r.title.toLowerCase().includes(q) ||
        r.subject.toLowerCase().includes(q) ||
        r.category.toLowerCase().includes(q)
    )
  }, [resources, query])

  const handleSaveEdit = (e) => {
    e.preventDefault()
    if (!editTarget) return
    updateResource(editTarget.id, {
      title: editTarget.title,
      subject: editTarget.subject,
      semester: editTarget.semester,
      category: editTarget.category,
      description: editTarget.description,
    })
    setEditTarget(null)
    showToast({ type: 'success', title: 'Resource Updated', message: editTarget.title })
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Manage Resources
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Edit metadata, update categories, or remove outdated study materials.
          </p>
        </div>

        <Link to="/admin/upload">
          <Button>
            <UploadCloud className="h-4 w-4" /> Upload New Resource
          </Button>
        </Link>
      </div>

      <div className="surface-card p-4">
        <div className="relative max-w-md">
          <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter resources by title, subject, or category..."
            className="input-field pl-10"
          />
        </div>
      </div>

      <div className="surface-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
              <tr>
                <th className="px-5 py-3.5 font-semibold">Resource Title</th>
                <th className="px-4 py-3.5 font-semibold">Subject & Semester</th>
                <th className="px-4 py-3.5 font-semibold">Category</th>
                <th className="px-4 py-3.5 font-semibold">Uploaded</th>
                <th className="px-4 py-3.5 font-semibold">Downloads</th>
                <th className="px-5 py-3.5 text-right font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filtered.map((res) => (
                <tr key={res.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                  <td className="px-5 py-3.5 max-w-xs">
                    <p className="font-bold text-slate-900 dark:text-white truncate">{res.title}</p>
                    <p className="text-[11px] text-slate-500 truncate">{res.uploadedBy}</p>
                  </td>
                  <td className="px-4 py-3.5 text-slate-600 dark:text-slate-300">
                    <p className="font-medium">{res.subject}</p>
                    <p className="text-[11px] text-slate-400">{res.semester}</p>
                  </td>
                  <td className="px-4 py-3.5">
                    <Badge tone="indigo">{res.category}</Badge>
                  </td>
                  <td className="px-4 py-3.5 text-slate-500 dark:text-slate-400">
                    {formatDate(res.uploadDate)}
                  </td>
                  <td className="px-4 py-3.5 font-semibold text-slate-700 dark:text-slate-200">
                    {res.downloads}
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <Link
                        to={`/resources/${res.id}`}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-indigo-600 dark:hover:bg-slate-800"
                        title="Preview"
                      >
                        <Eye className="h-4 w-4" />
                      </Link>
                      <button
                        type="button"
                        onClick={() => setEditTarget({ ...res })}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-indigo-50 hover:text-indigo-600 dark:hover:bg-indigo-500/15"
                        title="Edit"
                      >
                        <Edit3 className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(res)}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/15"
                        title="Delete"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Edit Modal */}
      <Modal
        open={Boolean(editTarget)}
        onClose={() => setEditTarget(null)}
        title="Edit Resource Details"
      >
        {editTarget && (
          <form onSubmit={handleSaveEdit} className="space-y-3.5">
            <div>
              <label className="block text-xs font-semibold mb-1">Title</label>
              <input
                type="text"
                value={editTarget.title}
                onChange={(e) => setEditTarget((p) => ({ ...p, title: e.target.value }))}
                className="input-field"
                required
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">Subject</label>
                <select
                  value={editTarget.subject}
                  onChange={(e) => setEditTarget((p) => ({ ...p, subject: e.target.value }))}
                  className="input-field"
                >
                  {subjects.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Semester</label>
                <select
                  value={editTarget.semester}
                  onChange={(e) => setEditTarget((p) => ({ ...p, semester: e.target.value }))}
                  className="input-field"
                >
                  {SEMESTERS.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Category</label>
              <select
                value={editTarget.category}
                onChange={(e) => setEditTarget((p) => ({ ...p, category: e.target.value }))}
                className="input-field"
              >
                {categories.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Description</label>
              <textarea
                rows={3}
                value={editTarget.description}
                onChange={(e) => setEditTarget((p) => ({ ...p, description: e.target.value }))}
                className="input-field"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" onClick={() => setEditTarget(null)}>Cancel</Button>
              <Button type="submit">Save Changes</Button>
            </div>
          </form>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          deleteResource(deleteTarget.id)
          showToast({ type: 'info', title: 'Resource Deleted', message: deleteTarget.title })
        }}
        title="Delete Resource"
        message={`Permanently delete "${deleteTarget?.title}" from the EduSphere library?`}
        confirmText="Delete Resource"
      />
    </div>
  )
}
