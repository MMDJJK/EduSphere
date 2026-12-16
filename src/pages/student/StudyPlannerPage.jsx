import { useMemo, useState } from 'react'
import {
  CalendarDays,
  CheckCircle2,
  Circle,
  Plus,
  Trash2,
  Clock,
  GraduationCap,
  BarChart3,
  Target,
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
import { useToast } from '../../context/ToastContext'
import { WEEKLY_ACTIVITY_DATA } from '../../data/mockData'
import { formatDate } from '../../utils/formatters'
import { Badge } from '../../components/common/Badge'
import { Button } from '../../components/common/Button'
import { ProgressBar } from '../../components/common/ProgressBar'
import { Modal } from '../../components/common/Modal'

const WEEK_DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

export function StudyPlannerPage() {
  const {
    plannerTasks,
    exams,
    subjects,
    dailyGoalMinutes,
    completedMinutesToday,
    bookmarks,
    resources,
    addPlannerTask,
    toggleTaskComplete,
    deletePlannerTask,
    addExam,
    deleteExam,
  } = useAppData()
  const { showToast } = useToast()

  const [selectedDay, setSelectedDay] = useState('All')
  const [taskModalOpen, setTaskModalOpen] = useState(false)
  const [examModalOpen, setExamModalOpen] = useState(false)

  const [taskForm, setTaskForm] = useState({
    title: '',
    subject: subjects[0],
    day: 'Thu',
    deadline: '2026-12-20',
    durationMin: 45,
    priority: 'High',
  })

  const [examForm, setExamForm] = useState({
    subject: subjects[0],
    title: '',
    date: '2026-12-29',
  })

  const completedCount = plannerTasks.filter((t) => t.completed).length
  const completionPct = Math.round((completedCount / (plannerTasks.length || 1)) * 100)

  const visibleTasks = useMemo(() => {
    if (selectedDay === 'All') return plannerTasks
    return plannerTasks.filter((t) => t.day === selectedDay)
  }, [plannerTasks, selectedDay])

  const handleCreateTask = (e) => {
    e.preventDefault()
    if (!taskForm.title.trim()) return
    addPlannerTask(taskForm)
    setTaskForm((p) => ({ ...p, title: '' }))
    setTaskModalOpen(false)
    showToast({ type: 'success', title: 'Study Task Added', message: taskForm.title })
  }

  const handleCreateExam = (e) => {
    e.preventDefault()
    if (!examForm.title.trim()) return
    addExam(examForm)
    setExamForm((p) => ({ ...p, title: '' }))
    setExamModalOpen(false)
    showToast({ type: 'success', title: 'Exam Added to Calendar', message: examForm.title })
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Smart Study Planner & Progress Tracker
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Schedule daily study blocks, track upcoming exams, and monitor weekly learning consistency.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Button variant="outline" onClick={() => setExamModalOpen(true)}>
            <GraduationCap className="h-4 w-4" />
            Add Exam
          </Button>
          <Button onClick={() => setTaskModalOpen(true)}>
            <Plus className="h-4 w-4" />
            New Study Task
          </Button>
        </div>
      </div>

      {/* Progress Overview Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="surface-card p-5">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400">
            <span>Tasks Completed</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-500" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-slate-900 dark:text-white">
            {completedCount} / {plannerTasks.length}
          </p>
          <div className="mt-2.5">
            <ProgressBar value={completionPct} color="emerald" height="h-1.5" />
          </div>
        </div>

        <div className="surface-card p-5">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400">
            <span>Today’s Study Goal</span>
            <Target className="h-4 w-4 text-indigo-500" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-slate-900 dark:text-white">
            {completedMinutesToday}m / {dailyGoalMinutes}m
          </p>
          <div className="mt-2.5">
            <ProgressBar value={completedMinutesToday} max={dailyGoalMinutes} color="indigo" height="h-1.5" />
          </div>
        </div>

        <div className="surface-card p-5">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400">
            <span>Upcoming Exams</span>
            <CalendarDays className="h-4 w-4 text-violet-500" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-slate-900 dark:text-white">
            {exams.length}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Next: {exams[0]?.subject || 'None scheduled'}
          </p>
        </div>

        <div className="surface-card p-5">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400">
            <span>Resource Usage</span>
            <BarChart3 className="h-4 w-4 text-blue-500" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-slate-900 dark:text-white">
            {bookmarks.length} saved
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Out of {resources.length} library items
          </p>
        </div>
      </div>

      {/* Weekly Calendar Strip */}
      <section className="surface-card p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Weekly Study Calendar
          </h2>
          <button
            type="button"
            onClick={() => setSelectedDay('All')}
            className={`text-xs font-semibold px-3 py-1 rounded-lg ${
              selectedDay === 'All'
                ? 'bg-indigo-600 text-white'
                : 'text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-500/10'
            }`}
          >
            Show Entire Week
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
          {WEEK_DAYS.map((day) => {
            const dayTasks = plannerTasks.filter((t) => t.day === day)
            const done = dayTasks.filter((t) => t.completed).length
            const active = selectedDay === day
            return (
              <button
                key={day}
                type="button"
                onClick={() => setSelectedDay(active ? 'All' : day)}
                className={`rounded-2xl border p-3.5 text-left transition-all ${
                  active
                    ? 'border-indigo-600 bg-indigo-50/80 dark:bg-indigo-500/15'
                    : 'border-slate-200/80 dark:border-slate-800 hover:border-indigo-300'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-900 dark:text-white">{day}</span>
                  <span className="rounded-full bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-[10px] font-bold text-slate-600 dark:text-slate-300">
                    {dayTasks.length}
                  </span>
                </div>
                <p className="mt-2 text-[11px] text-slate-500 dark:text-slate-400">
                  {dayTasks.length === 0 ? 'No tasks' : `${done}/${dayTasks.length} done`}
                </p>
              </button>
            )
          })}
        </div>
      </section>

      {/* Tasks + Upcoming Exams */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-7 surface-card p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              {selectedDay === 'All' ? 'All Study Tasks' : `${selectedDay} Study Tasks`}
            </h2>
            <Badge tone="indigo">{visibleTasks.length} tasks</Badge>
          </div>

          <div className="space-y-2.5">
            {visibleTasks.map((task) => (
              <div
                key={task.id}
                className={`flex items-start justify-between gap-3 rounded-2xl border p-3.5 transition-all ${
                  task.completed
                    ? 'border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/40 opacity-75'
                    : 'border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900'
                }`}
              >
                <button
                  type="button"
                  onClick={() => toggleTaskComplete(task.id)}
                  className="flex items-start gap-3 text-left flex-1 min-w-0"
                >
                  {task.completed ? (
                    <CheckCircle2 className="h-5 w-5 text-emerald-500 shrink-0 mt-0.5" />
                  ) : (
                    <Circle className="h-5 w-5 text-slate-300 dark:text-slate-600 shrink-0 mt-0.5" />
                  )}
                  <div className="min-w-0">
                    <p
                      className={`text-sm font-semibold ${
                        task.completed
                          ? 'line-through text-slate-400'
                          : 'text-slate-900 dark:text-white'
                      }`}
                    >
                      {task.title}
                    </p>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <span>{task.subject}</span>
                      <span>•</span>
                      <span>{task.day}</span>
                      <span>•</span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3 w-3" /> {task.durationMin}m
                      </span>
                      <span>•</span>
                      <span>Due {formatDate(task.deadline)}</span>
                    </div>
                  </div>
                </button>

                <div className="flex items-center gap-2 shrink-0">
                  <Badge tone={task.priority === 'High' ? 'rose' : 'blue'}>{task.priority}</Badge>
                  <button
                    type="button"
                    onClick={() => deletePlannerTask(task.id)}
                    aria-label="Delete task"
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="lg:col-span-5 space-y-6">
          <div className="surface-card p-6">
            <h2 className="text-base font-bold text-slate-900 dark:text-white mb-4">
              Upcoming Exams
            </h2>
            <div className="space-y-3">
              {exams.map((exam) => {
                const daysLeft = Math.max(
                  0,
                  Math.ceil((new Date(exam.date) - new Date('2026-12-16')) / (1000 * 60 * 60 * 24))
                )
                return (
                  <div
                    key={exam.id}
                    className="rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-bold text-slate-900 dark:text-white">
                          {exam.subject}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">{exam.title}</p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Badge tone={daysLeft <= 7 ? 'rose' : 'violet'}>{daysLeft}d left</Badge>
                        <button
                          type="button"
                          onClick={() => deleteExam(exam.id)}
                          className="p-1 text-slate-400 hover:text-rose-500"
                          aria-label="Remove exam"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-slate-500">
                      <span>Exam Date: {formatDate(exam.date)}</span>
                      <span>Syllabus: {exam.syllabusProgress}%</span>
                    </div>
                    <ProgressBar value={exam.syllabusProgress} color="violet" height="h-1.5" />
                  </div>
                )
              })}
            </div>
          </div>

          <div className="surface-card p-6">
            <h2 className="text-base font-bold text-slate-900 dark:text-white mb-1">
              Weekly Progress Chart
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
              Tasks completed vs. study hours per day
            </p>
            <div className="h-52 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={WEEKLY_ACTIVITY_DATA} margin={{ top: 5, right: 5, left: -24, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                  <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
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
                  <Bar dataKey="tasks" name="Tasks Done" fill="#4F46E5" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="hours" name="Study Hours" fill="#8B5CF6" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </section>
      </div>

      {/* New Task Modal */}
      <Modal open={taskModalOpen} onClose={() => setTaskModalOpen(false)} title="Create Study Task">
        <form onSubmit={handleCreateTask} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold mb-1">Task Description</label>
            <input
              type="text"
              value={taskForm.title}
              onChange={(e) => setTaskForm((p) => ({ ...p, title: e.target.value }))}
              placeholder="e.g., Solve 15 Dijkstra shortest path problems"
              className="input-field"
              required
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Subject</label>
              <select
                value={taskForm.subject}
                onChange={(e) => setTaskForm((p) => ({ ...p, subject: e.target.value }))}
                className="input-field"
              >
                {subjects.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Day of Week</label>
              <select
                value={taskForm.day}
                onChange={(e) => setTaskForm((p) => ({ ...p, day: e.target.value }))}
                className="input-field"
              >
                {WEEK_DAYS.map((d) => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Deadline</label>
              <input
                type="date"
                value={taskForm.deadline}
                onChange={(e) => setTaskForm((p) => ({ ...p, deadline: e.target.value }))}
                className="input-field"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Duration (mins)</label>
              <input
                type="number"
                min={10}
                max={240}
                value={taskForm.durationMin}
                onChange={(e) => setTaskForm((p) => ({ ...p, durationMin: Number(e.target.value) }))}
                className="input-field"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Priority</label>
              <select
                value={taskForm.priority}
                onChange={(e) => setTaskForm((p) => ({ ...p, priority: e.target.value }))}
                className="input-field"
              >
                <option value="High">High</option>
                <option value="Medium">Medium</option>
                <option value="Low">Low</option>
              </select>
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setTaskModalOpen(false)}>Cancel</Button>
            <Button type="submit">Add Task</Button>
          </div>
        </form>
      </Modal>

      {/* Add Exam Modal */}
      <Modal open={examModalOpen} onClose={() => setExamModalOpen(false)} title="Add Upcoming Exam">
        <form onSubmit={handleCreateExam} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold mb-1">Subject</label>
            <select
              value={examForm.subject}
              onChange={(e) => setExamForm((p) => ({ ...p, subject: e.target.value }))}
              className="input-field"
            >
              {subjects.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Exam Title</label>
            <input
              type="text"
              value={examForm.title}
              onChange={(e) => setExamForm((p) => ({ ...p, title: e.target.value }))}
              placeholder="e.g., End-Semester Theory Examination"
              className="input-field"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Exam Date</label>
            <input
              type="date"
              value={examForm.date}
              onChange={(e) => setExamForm((p) => ({ ...p, date: e.target.value }))}
              className="input-field"
              required
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setExamModalOpen(false)}>Cancel</Button>
            <Button type="submit">Save Exam</Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
