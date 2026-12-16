import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { UploadCloud, FileText, AlertCircle, CheckCircle2 } from 'lucide-react'
import { useAppData } from '../../context/AppDataContext'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import { ACADEMIC_YEARS, BRANCHES, COURSES, SEMESTERS } from '../../data/mockData'
import { Button } from '../../components/common/Button'
import { ProgressBar } from '../../components/common/ProgressBar'

export function AdminUploadPage() {
  const { user } = useAuth()
  const { subjects, categories, addResource } = useAppData()
  const { showToast } = useToast()
  const navigate = useNavigate()

  const [form, setForm] = useState({
    title: '',
    description: '',
    subject: subjects[0],
    course: COURSES[0],
    branch: BRANCHES[0],
    semester: SEMESTERS[3],
    academicYear: ACADEMIC_YEARS[1],
    category: categories[0],
    format: 'PDF',
  })
  const [selectedFile, setSelectedFile] = useState(null)
  const [error, setError] = useState('')
  const [uploading, setUploading] = useState(false)
  const [progress, setProgress] = useState(0)

  const handleSubmit = (e) => {
    e.preventDefault()
    setError('')

    if (form.title.trim().length < 5) {
      setError('Resource title must be at least 5 characters.')
      return
    }
    if (form.description.trim().length < 15) {
      setError('Please provide a clear description (minimum 15 characters).')
      return
    }
    if (!selectedFile) {
      setError('Please attach a PDF or study document file before submitting.')
      return
    }

    setUploading(true)
    setProgress(15)

    const interval = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) {
          clearInterval(interval)
          return 100
        }
        return prev + 25
      })
    }, 180)

    setTimeout(() => {
      clearInterval(interval)
      setProgress(100)
      const created = addResource(
        {
          ...form,
          uploadedBy: user?.fullName || 'EduSphere Admin',
          uploaderRole: 'Administrator',
          fileSize: `${Math.max(0.4, selectedFile.size / (1024 * 1024)).toFixed(1)} MB`,
          pages: 24,
          tags: [form.subject.split(' ')[0], form.semester, form.category.split(' ')[0]],
        },
        user?.fullName || 'Administrator'
      )
      setUploading(false)
      showToast({
        type: 'success',
        title: 'Resource Published',
        message: `"${created.title}" is now live in the student library.`,
      })
      navigate('/admin/resources')
    }, 900)
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
          Upload Study Resource
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Publish verified lecture notes, PYQ papers, lab manuals, and study materials to the library.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="surface-card p-6 sm:p-8 space-y-5" noValidate>
        {error && (
          <div className="flex items-start gap-2.5 rounded-xl border border-rose-200 dark:border-rose-800/60 bg-rose-50 dark:bg-rose-500/10 px-4 py-3 text-xs text-rose-700 dark:text-rose-300">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
            Resource Title *
          </label>
          <input
            type="text"
            value={form.title}
            onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
            placeholder="e.g., Operating Systems Unit 4 — Deadlocks & Memory Management Notes"
            className="input-field"
            required
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
            Description *
          </label>
          <textarea
            rows={3}
            value={form.description}
            onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
            placeholder="Summarize key topics, solved examples, and exam relevance..."
            className="input-field"
            required
          />
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Subject
            </label>
            <select
              value={form.subject}
              onChange={(e) => setForm((p) => ({ ...p, subject: e.target.value }))}
              className="input-field"
            >
              {subjects.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Resource Category
            </label>
            <select
              value={form.category}
              onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}
              className="input-field"
            >
              {categories.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Branch
            </label>
            <select
              value={form.branch}
              onChange={(e) => setForm((p) => ({ ...p, branch: e.target.value }))}
              className="input-field"
            >
              {BRANCHES.map((b) => (
                <option key={b} value={b}>{b}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Academic Year
            </label>
            <select
              value={form.academicYear}
              onChange={(e) => setForm((p) => ({ ...p, academicYear: e.target.value }))}
              className="input-field"
            >
              {ACADEMIC_YEARS.map((y) => (
                <option key={y} value={y}>{y}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Semester
            </label>
            <select
              value={form.semester}
              onChange={(e) => setForm((p) => ({ ...p, semester: e.target.value }))}
              className="input-field"
            >
              {SEMESTERS.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              File Format
            </label>
            <select
              value={form.format}
              onChange={(e) => setForm((p) => ({ ...p, format: e.target.value }))}
              className="input-field"
            >
              <option value="PDF">PDF</option>
              <option value="ZIP / MD">ZIP / MD</option>
              <option value="MP4 / Notes">MP4 / Notes</option>
              <option value="DOCX">DOCX</option>
            </select>
          </div>
        </div>

        {/* File Dropzone */}
        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
            Upload PDF / Document *
          </label>
          <label className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/40 p-6 cursor-pointer hover:border-indigo-400 transition-colors">
            <UploadCloud className="h-8 w-8 text-indigo-500 mb-2" />
            {selectedFile ? (
              <div className="flex items-center gap-2 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                <CheckCircle2 className="h-4 w-4" />
                <span>{selectedFile.name}</span>
              </div>
            ) : (
              <>
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                  Click to choose a PDF, DOCX, or ZIP document
                </span>
                <span className="text-[11px] text-slate-400 mt-1">
                  Recommended size under 25 MB
                </span>
              </>
            )}
            <input
              type="file"
              accept=".pdf,.doc,.docx,.zip,.md"
              className="hidden"
              onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
            />
          </label>
        </div>

        {uploading && (
          <div className="space-y-1.5">
            <div className="flex justify-between text-xs font-semibold text-indigo-600 dark:text-indigo-400">
              <span className="flex items-center gap-1.5">
                <FileText className="h-3.5 w-3.5" /> Uploading & indexing resource...
              </span>
              <span>{progress}%</span>
            </div>
            <ProgressBar value={progress} color="indigo" height="h-2" />
          </div>
        )}

        <div className="flex justify-end gap-3 pt-2">
          <Button variant="outline" onClick={() => navigate('/admin/resources')}>
            Cancel
          </Button>
          <Button type="submit" loading={uploading} size="lg">
            Publish Resource
          </Button>
        </div>
      </form>
    </div>
  )
}
