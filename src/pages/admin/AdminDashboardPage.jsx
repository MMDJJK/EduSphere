import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Users,
  BookOpen,
  Download,
  Clock,
  CheckCircle2,
  XCircle,
  UploadCloud,
  FolderCog,
  Plus,
  Trash2,
  Activity,
} from 'lucide-react'
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts'
import { useAppData } from '../../context/AppDataContext'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import { formatNumber } from '../../utils/formatters'
import { Badge } from '../../components/common/Badge'
import { Button } from '../../components/common/Button'

export function AdminDashboardPage() {
  const { user } = useAuth()
  const {
    resources,
    students,
    peerSubmissions,
    subjects,
    categories,
    activityLog,
    reviewPeerSubmission,
    addSubject,
    removeSubject,
    addCategory,
    toggleStudentStatus,
  } = useAppData()
  const { showToast } = useToast()

  const [newSubject, setNewSubject] = useState('')
  const [newCategory, setNewCategory] = useState('')
  const [studentQuery, setStudentQuery] = useState('')

  const totalDownloads = useMemo(
    () => resources.reduce((sum, r) => sum + (r.downloads || 0), 0),
    [resources]
  )
  const pendingSubmissions = useMemo(
    () => peerSubmissions.filter((p) => p.status === 'pending'),
    [peerSubmissions]
  )

  const categoryChartData = useMemo(() => {
    const counts = {}
    for (const r of resources) {
      counts[r.category] = (counts[r.category] || 0) + (r.downloads || 0)
    }
    return Object.entries(counts)
      .map(([name, downloads]) => ({
        name: name.replace('Previous Year Question Papers', 'PYQs').replace('PDF Study Materials', 'PDF Guides'),
        downloads,
      }))
      .slice(0, 6)
  }, [resources])

  const filteredStudents = useMemo(() => {
    const q = studentQuery.trim().toLowerCase()
    if (!q) return students
    return students.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        s.email.toLowerCase().includes(q) ||
        s.branch.toLowerCase().includes(q)
    )
  }, [students, studentQuery])

  const handleReview = (id, decision) => {
    reviewPeerSubmission(id, decision, user?.fullName || 'Admin')
    showToast({
      type: decision === 'approved' ? 'success' : 'warning',
      title: `Submission ${decision === 'approved' ? 'Approved' : 'Rejected'}`,
      message: 'Peer repository and activity log updated.',
    })
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              Admin Overview
            </h1>
            <Badge tone="violet">Administrator</Badge>
          </div>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Monitor platform metrics, review peer uploads, manage subjects, and oversee student accounts.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link to="/admin/resources">
            <Button variant="outline">
              <FolderCog className="h-4 w-4" /> Manage Resources
            </Button>
          </Link>
          <Link to="/admin/upload">
            <Button>
              <UploadCloud className="h-4 w-4" /> Upload Resource
            </Button>
          </Link>
        </div>
      </div>

      {/* Admin KPI Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="surface-card p-5">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400">
            <span>Registered Students</span>
            <Users className="h-4.5 w-4.5 text-indigo-500" />
          </div>
          <p className="mt-2.5 text-2xl font-extrabold text-slate-900 dark:text-white">
            {students.length}
          </p>
          <p className="mt-1 text-xs text-emerald-600 dark:text-emerald-400">
            {students.filter((s) => s.verified).length} email-verified accounts
          </p>
        </div>

        <div className="surface-card p-5">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400">
            <span>Uploaded Resources</span>
            <BookOpen className="h-4.5 w-4.5 text-blue-500" />
          </div>
          <p className="mt-2.5 text-2xl font-extrabold text-slate-900 dark:text-white">
            {resources.length}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Across {subjects.length} subjects
          </p>
        </div>

        <div className="surface-card p-5">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400">
            <span>Total Downloads</span>
            <Download className="h-4.5 w-4.5 text-emerald-500" />
          </div>
          <p className="mt-2.5 text-2xl font-extrabold text-slate-900 dark:text-white">
            {formatNumber(totalDownloads)}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Cumulative student downloads
          </p>
        </div>

        <div className="surface-card p-5">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400">
            <span>Pending Approvals</span>
            <Clock className="h-4.5 w-4.5 text-amber-500" />
          </div>
          <p className="mt-2.5 text-2xl font-extrabold text-slate-900 dark:text-white">
            {pendingSubmissions.length}
          </p>
          <p className="mt-1 text-xs text-amber-600 dark:text-amber-400">
            Peer submissions awaiting review
          </p>
        </div>
      </section>

      {/* Pending Approvals + Downloads Analytics */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 surface-card p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Pending Peer Resource Approvals
            </h2>
            <Badge tone="amber">{pendingSubmissions.length} pending</Badge>
          </div>

          {pendingSubmissions.length > 0 ? (
            <div className="space-y-3">
              {pendingSubmissions.map((item) => (
                <div
                  key={item.id}
                  className="rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                        {item.title}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {item.subject} • {item.semester} • By {item.author}
                      </p>
                    </div>
                    <Badge tone="slate">{item.format}</Badge>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300">{item.description}</p>
                  <div className="flex items-center gap-2 pt-1">
                    <Button size="sm" onClick={() => handleReview(item.id, 'approved')}>
                      <CheckCircle2 className="h-3.5 w-3.5" /> Approve
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleReview(item.id, 'rejected')}
                    >
                      <XCircle className="h-3.5 w-3.5 text-rose-500" /> Reject
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-slate-200 dark:border-slate-700 p-8 text-center text-xs text-slate-500">
              All peer submissions have been reviewed.
            </div>
          )}
        </div>

        <div className="lg:col-span-6 surface-card p-6">
          <h2 className="text-base font-bold text-slate-900 dark:text-white mb-1">
            Downloads by Resource Category
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
            Student engagement across top library formats
          </p>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={categoryChartData} margin={{ top: 5, right: 10, left: -15, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    borderRadius: '12px',
                    border: 'none',
                    backgroundColor: '#0F172A',
                    color: '#F8FAFC',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="downloads" fill="#4F46E5" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>

      {/* Subjects & Categories + Recent Activity */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 surface-card p-6 space-y-5">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white mb-3">
              Manage Subjects & Categories
            </h2>

            <form
              onSubmit={(e) => {
                e.preventDefault()
                if (addSubject(newSubject)) {
                  showToast({ type: 'success', title: 'Subject Added', message: newSubject })
                  setNewSubject('')
                }
              }}
              className="flex gap-2 mb-3"
            >
              <input
                type="text"
                value={newSubject}
                onChange={(e) => setNewSubject(e.target.value)}
                placeholder="Add new subject (e.g., Cloud Computing)..."
                className="input-field flex-1"
              />
              <Button type="submit" size="sm">
                <Plus className="h-4 w-4" /> Add Subject
              </Button>
            </form>

            <div className="flex flex-wrap gap-1.5">
              {subjects.map((sub) => (
                <span
                  key={sub}
                  className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-1 text-xs font-medium text-slate-700 dark:text-slate-200"
                >
                  {sub}
                  <button
                    type="button"
                    onClick={() => removeSubject(sub)}
                    aria-label={`Remove ${sub}`}
                    className="text-slate-400 hover:text-rose-500"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </span>
              ))}
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
            <form
              onSubmit={(e) => {
                e.preventDefault()
                if (addCategory(newCategory)) {
                  showToast({ type: 'success', title: 'Category Added', message: newCategory })
                  setNewCategory('')
                }
              }}
              className="flex gap-2 mb-3"
            >
              <input
                type="text"
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value)}
                placeholder="Add new resource category..."
                className="input-field flex-1"
              />
              <Button type="submit" variant="secondary" size="sm">
                <Plus className="h-4 w-4" /> Add Category
              </Button>
            </form>
            <div className="flex flex-wrap gap-1.5">
              {categories.map((c) => (
                <Badge key={c} tone="indigo">{c}</Badge>
              ))}
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 surface-card p-6">
          <h2 className="text-base font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
            <Activity className="h-4.5 w-4.5 text-indigo-500" /> Recent Platform Activity
          </h2>
          <div className="space-y-3">
            {activityLog.slice(0, 6).map((act) => (
              <div
                key={act.id}
                className="flex items-start justify-between gap-3 text-xs border-b border-slate-100 dark:border-slate-800 pb-2.5 last:border-none"
              >
                <div>
                  <p className="text-slate-800 dark:text-slate-200">
                    <span className="font-bold">{act.actor}</span> {act.action}{' '}
                    <span className="font-semibold text-indigo-600 dark:text-indigo-400">
                      {act.target}
                    </span>
                  </p>
                </div>
                <span className="text-[11px] text-slate-400 shrink-0">{act.time}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Student Accounts Management */}
      <section className="surface-card p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Manage Student Accounts
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Review verification status and manage student access permissions
            </p>
          </div>
          <input
            type="text"
            value={studentQuery}
            onChange={(e) => setStudentQuery(e.target.value)}
            placeholder="Search students by name, email, or branch..."
            className="input-field sm:w-72 text-xs"
          />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                <th className="py-2.5 pr-4 font-semibold">Student</th>
                <th className="py-2.5 pr-4 font-semibold">College & Branch</th>
                <th className="py-2.5 pr-4 font-semibold">Academic Year</th>
                <th className="py-2.5 pr-4 font-semibold">Status</th>
                <th className="py-2.5 text-right font-semibold">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredStudents.map((stu) => (
                <tr key={stu.id}>
                  <td className="py-3 pr-4">
                    <p className="font-bold text-slate-900 dark:text-white">{stu.name}</p>
                    <p className="text-slate-500 dark:text-slate-400">{stu.email}</p>
                  </td>
                  <td className="py-3 pr-4 text-slate-600 dark:text-slate-300">
                    {stu.college} • {stu.branch}
                  </td>
                  <td className="py-3 pr-4 text-slate-600 dark:text-slate-300">
                    {stu.academicYear} ({stu.semester})
                  </td>
                  <td className="py-3 pr-4">
                    <Badge
                      tone={
                        stu.status === 'active'
                          ? 'emerald'
                          : stu.status === 'suspended'
                          ? 'rose'
                          : 'amber'
                      }
                    >
                      {stu.status.replace('_', ' ')}
                    </Badge>
                  </td>
                  <td className="py-3 text-right">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        toggleStudentStatus(stu.id)
                        showToast({
                          type: 'info',
                          title: 'Account Updated',
                          message: `${stu.name} status toggled.`,
                        })
                      }}
                    >
                      {stu.status === 'active' ? 'Suspend' : 'Activate'}
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}
