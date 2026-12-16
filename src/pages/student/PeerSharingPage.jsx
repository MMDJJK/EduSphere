import { useState } from 'react'
import { Users, UploadCloud, Star, Flag, CheckCircle2, Clock, MessageSquare } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useAppData } from '../../context/AppDataContext'
import { useToast } from '../../context/ToastContext'
import { BRANCHES, SEMESTERS } from '../../data/mockData'
import { Badge } from '../../components/common/Badge'
import { Button } from '../../components/common/Button'
import { Modal, ConfirmDialog } from '../../components/common/Modal'
import { triggerResourceDownload } from '../../utils/pdfGenerator'

export function PeerSharingPage() {
  const { user } = useAuth()
  const { peerSubmissions, subjects, submitPeerResource, ratePeerResource, reportPeerResource } =
    useAppData()
  const { showToast } = useToast()

  const [submitModalOpen, setSubmitModalOpen] = useState(false)
  const [rateTarget, setRateTarget] = useState(null)
  const [reportTarget, setReportTarget] = useState(null)
  const [ratingVal, setRatingVal] = useState(5)
  const [reviewText, setReviewText] = useState('')
  const [filterStatus, setFilterStatus] = useState('approved')

  const [form, setForm] = useState({
    title: '',
    subject: subjects[0],
    branch: user?.branch || BRANCHES[0],
    semester: user?.semester || SEMESTERS[3],
    format: 'PDF',
    description: '',
    fileName: '',
  })

  const visibleItems = peerSubmissions.filter((p) => {
    if (filterStatus === 'mine') return p.author === user?.fullName
    return p.status === filterStatus
  })

  const handleSubmitNotes = (e) => {
    e.preventDefault()
    if (!form.title.trim() || !form.description.trim()) return
    submitPeerResource(
      { ...form, authorCollege: user?.college || 'EduSphere Student' },
      user?.fullName
    )
    setSubmitModalOpen(false)
    setFilterStatus('mine')
    setForm((f) => ({ ...f, title: '', description: '', fileName: '' }))
    showToast({
      type: 'success',
      title: 'Submitted for Review',
      message: 'Your notes will become public once approved by an administrator.',
    })
  }

  const handleRateSubmit = (e) => {
    e.preventDefault()
    if (!rateTarget) return
    ratePeerResource(rateTarget.id, ratingVal, reviewText, user?.fullName)
    setRateTarget(null)
    setReviewText('')
    showToast({ type: 'success', title: 'Feedback Saved', message: 'Thank you for rating this peer resource.' })
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Peer Resource Sharing
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Share your handwritten notes and cheat sheets with peers. All uploads undergo moderator review before publishing.
          </p>
        </div>

        <Button onClick={() => setSubmitModalOpen(true)}>
          <UploadCloud className="h-4 w-4" />
          Submit Study Notes
        </Button>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        {[
          { id: 'approved', label: 'Approved Peer Resources' },
          { id: 'mine', label: 'My Submissions' },
          { id: 'pending', label: 'Awaiting Review' },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFilterStatus(tab.id)}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-all ${
              filterStatus === tab.id
                ? 'bg-indigo-600 text-white'
                : 'border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Peer Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {visibleItems.map((item) => (
          <article key={item.id} className="surface-card p-5 flex flex-col justify-between space-y-4">
            <div>
              <div className="flex items-start justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <Badge tone="indigo">{item.subject}</Badge>
                  <Badge tone={item.status === 'approved' ? 'emerald' : item.status === 'rejected' ? 'rose' : 'amber'}>
                    {item.status === 'approved' ? (
                      <>
                        <CheckCircle2 className="h-3 w-3" /> Approved
                      </>
                    ) : (
                      <>
                        <Clock className="h-3 w-3" /> {item.status}
                      </>
                    )}
                  </Badge>
                </div>

                {item.ratingCount > 0 && (
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-600 dark:text-amber-400">
                    <Star className="h-3.5 w-3.5 fill-current" />
                    {item.rating} ({item.ratingCount})
                  </span>
                )}
              </div>

              <h3 className="mt-3 text-base font-bold text-slate-900 dark:text-white">
                {item.title}
              </h3>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Shared by <span className="font-semibold text-slate-700 dark:text-slate-200">{item.author}</span> • {item.semester} • {item.branch}
              </p>
              <p className="mt-2.5 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                {item.description}
              </p>

              {item.reviews?.length > 0 && (
                <div className="mt-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 p-3 space-y-1.5">
                  <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1">
                    <MessageSquare className="h-3 w-3" /> Student Feedback
                  </p>
                  {item.reviews.slice(0, 2).map((rev) => (
                    <p key={rev.id} className="text-xs text-slate-600 dark:text-slate-300">
                      <span className="font-semibold">{rev.user}:</span> “{rev.comment}”
                    </p>
                  ))}
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => triggerResourceDownload(item)}
                >
                  Download PDF
                </Button>
                {item.status === 'approved' && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setRateTarget(item)
                      setRatingVal(5)
                    }}
                  >
                    <Star className="h-3.5 w-3.5 text-amber-500" /> Rate
                  </Button>
                )}
              </div>

              <button
                type="button"
                onClick={() => setReportTarget(item)}
                className="inline-flex items-center gap-1 text-xs font-medium text-slate-400 hover:text-rose-500"
              >
                <Flag className="h-3.5 w-3.5" /> Report
              </button>
            </div>
          </article>
        ))}

        {visibleItems.length === 0 && (
          <div className="md:col-span-2 surface-card p-10 text-center">
            <Users className="h-9 w-9 text-slate-400 mx-auto mb-2" />
            <p className="text-sm font-bold text-slate-800 dark:text-slate-200">
              No submissions in this tab yet
            </p>
            <p className="text-xs text-slate-500 mt-1">
              Share your own notes or switch back to Approved Peer Resources.
            </p>
          </div>
        )}
      </div>

      {/* Submit Peer Resource Modal */}
      <Modal
        open={submitModalOpen}
        onClose={() => setSubmitModalOpen(false)}
        title="Submit Peer Study Notes"
        subtitle="Submissions are checked by administrators before appearing publicly."
      >
        <form onSubmit={handleSubmitNotes} className="space-y-3.5">
          <div>
            <label className="block text-xs font-semibold mb-1">Resource Title</label>
            <input
              type="text"
              value={form.title}
              onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
              placeholder="e.g., Unit 3 Dynamic Programming Handwritten Notes"
              className="input-field"
              required
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Subject</label>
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
              <label className="block text-xs font-semibold mb-1">Semester</label>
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
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Short Description</label>
            <textarea
              rows={3}
              value={form.description}
              onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
              placeholder="Explain what topics, diagrams, or solved examples are covered..."
              className="input-field"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Attach PDF / Document</label>
            <input
              type="file"
              accept=".pdf,.doc,.docx,.md"
              onChange={(e) =>
                setForm((p) => ({ ...p, fileName: e.target.files?.[0]?.name || '' }))
              }
              className="block w-full text-xs text-slate-500 file:mr-3 file:rounded-xl file:border-0 file:bg-indigo-50 file:px-3 file:py-2 file:text-xs file:font-semibold file:text-indigo-700 hover:file:bg-indigo-100"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setSubmitModalOpen(false)}>Cancel</Button>
            <Button type="submit">Submit for Review</Button>
          </div>
        </form>
      </Modal>

      {/* Rating Modal */}
      <Modal
        open={Boolean(rateTarget)}
        onClose={() => setRateTarget(null)}
        title="Rate & Review Notes"
        subtitle={rateTarget?.title}
      >
        <form onSubmit={handleRateSubmit} className="space-y-4">
          <div className="flex items-center gap-2">
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                type="button"
                onClick={() => setRatingVal(star)}
                className={`p-1.5 rounded-lg ${
                  star <= ratingVal ? 'text-amber-500' : 'text-slate-300 dark:text-slate-600'
                }`}
              >
                <Star className="h-6 w-6 fill-current" />
              </button>
            ))}
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Feedback Comment (Optional)</label>
            <textarea
              rows={3}
              value={reviewText}
              onChange={(e) => setReviewText(e.target.value)}
              placeholder="Share how helpful these notes were for your exam prep..."
              className="input-field"
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setRateTarget(null)}>Cancel</Button>
            <Button type="submit">Submit Review</Button>
          </div>
        </form>
      </Modal>

      {/* Report Confirmation */}
      <ConfirmDialog
        open={Boolean(reportTarget)}
        onClose={() => setReportTarget(null)}
        onConfirm={() => {
          reportPeerResource(reportTarget.id)
          showToast({
            type: 'warning',
            title: 'Resource Reported',
            message: 'Moderators have been notified to inspect this material.',
          })
        }}
        title="Report Study Material"
        message={`Flag "${reportTarget?.title}" for inaccurate solutions, broken formatting, or inappropriate content?`}
        confirmText="Report Resource"
      />
    </div>
  )
}
