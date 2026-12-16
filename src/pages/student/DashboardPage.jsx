import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  BookOpen,
  Bookmark,
  Clock,
  Flame,
  Search,
  Sparkles,
  ArrowRight,
  CalendarCheck2,
  FileCheck2,
  Bot,
  Users,
  CheckCircle2,
  XCircle,
  Target,
  PlayCircle,
} from 'lucide-react'
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts'
import { useAuth } from '../../context/AuthContext'
import { useAppData } from '../../context/AppDataContext'
import { useToast } from '../../context/ToastContext'
import { WEEKLY_ACTIVITY_DATA } from '../../data/mockData'
import { getInitials, formatDate } from '../../utils/formatters'
import { ProgressBar } from '../../components/common/ProgressBar'
import { ResourceCard } from '../../components/common/ResourceCard'
import { Badge } from '../../components/common/Badge'
import { Button } from '../../components/common/Button'

export function DashboardPage() {
  const { user } = useAuth()
  const {
    resources,
    bookmarks,
    recentlyViewedIds,
    dailyGoalMinutes,
    setDailyGoalMinutes,
    completedMinutesToday,
    streakDays,
    dailyChallenge,
    dailyChallengeAnswer,
    dailyChallengeSubmitted,
    submitDailyChallenge,
    setSearchModalOpen,
  } = useAppData()
  const { showToast } = useToast()
  const [selectedOption, setSelectedOption] = useState(dailyChallengeAnswer)

  const recentlyViewed = useMemo(
    () => recentlyViewedIds.map((id) => resources.find((r) => r.id === id)).filter(Boolean),
    [recentlyViewedIds, resources]
  )

  const recentlyUploaded = useMemo(
    () =>
      [...resources]
        .sort((a, b) => new Date(b.uploadDate) - new Date(a.uploadDate))
        .slice(0, 3),
    [resources]
  )

  const recommended = useMemo(() => {
    const branchMatch = resources.filter(
      (r) => r.branch === user?.branch || r.academicYear === user?.academicYear
    )
    return (branchMatch.length >= 3 ? branchMatch : resources).slice(0, 3)
  }, [resources, user])

  const continueLearning = useMemo(
    () => resources.filter((r) => r.progress > 0 && r.progress < 100).slice(0, 3),
    [resources]
  )

  const goalPct = Math.min(100, Math.round((completedMinutesToday / (dailyGoalMinutes || 1)) * 100))

  const handleDailySubmit = () => {
    if (selectedOption === null || selectedOption === undefined) {
      showToast({ type: 'warning', title: 'Select an option', message: 'Pick an answer before submitting.' })
      return
    }
    submitDailyChallenge(selectedOption)
    const isCorrect = selectedOption === dailyChallenge.correctIndex
    showToast({
      type: isCorrect ? 'success' : 'info',
      title: isCorrect ? 'Correct! Streak Extended' : 'Answer Recorded',
      message: isCorrect ? `You are on a ${streakDays + 1}-day learning streak!` : 'Review the explanation below.',
    })
  }

  return (
    <div className="space-y-6">
      {/* Welcome Hero */}
      <section className="surface-card p-6 sm:p-7 relative overflow-hidden">
        <div className="absolute right-0 top-0 h-full w-1/3 bg-gradient-to-l from-indigo-50/70 to-transparent dark:from-indigo-500/5 pointer-events-none" />
        <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-600 to-violet-600 text-lg font-extrabold text-white shadow-md shadow-indigo-500/20">
              {getInitials(user?.fullName)}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                  Welcome back, {user?.fullName?.split(' ')[0] || 'Learner'}
                </h1>
                <Badge tone="indigo">{user?.semester || 'Semester 4'}</Badge>
              </div>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                {user?.course} • {user?.branch} • {user?.academicYear} ({user?.college})
              </p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 lg:w-auto">
            <button
              type="button"
              onClick={() => setSearchModalOpen(true)}
              className="flex items-center gap-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 px-4 py-2.5 text-sm text-slate-500 dark:text-slate-300 hover:border-indigo-300 transition-colors min-w-[240px]"
            >
              <Search className="h-4 w-4 text-indigo-500" />
              <span>Find notes, topics, PYQs...</span>
            </button>
            <Link to="/library">
              <Button className="w-full sm:w-auto">
                Explore Library <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>
        </div>

        {/* Quick Access Row */}
        <div className="relative mt-6 pt-5 border-t border-slate-100 dark:border-slate-800 grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {[
            { to: '/planner', icon: CalendarCheck2, label: 'Study Planner', tone: 'text-indigo-600 bg-indigo-50 dark:bg-indigo-500/15 dark:text-indigo-300' },
            { to: '/pyq', icon: FileCheck2, label: 'PYQ Practice', tone: 'text-violet-600 bg-violet-50 dark:bg-violet-500/15 dark:text-violet-300' },
            { to: '/ai-assistant', icon: Bot, label: 'AI Assistant', tone: 'text-blue-600 bg-blue-50 dark:bg-blue-500/15 dark:text-blue-300' },
            { to: '/peer-sharing', icon: Users, label: 'Peer Notes', tone: 'text-emerald-600 bg-emerald-50 dark:bg-emerald-500/15 dark:text-emerald-300' },
          ].map((item) => {
            const Icon = item.icon
            return (
              <Link
                key={item.to}
                to={item.to}
                className="flex items-center gap-2.5 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/70 px-3.5 py-2.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-indigo-300 dark:hover:border-indigo-500/40 hover:-translate-y-0.5 transition-all"
              >
                <span className={`flex h-7 w-7 items-center justify-center rounded-lg ${item.tone}`}>
                  <Icon className="h-4 w-4" />
                </span>
                {item.label}
              </Link>
            )
          })}
        </div>
      </section>

      {/* Metrics Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <Link to="/library" className="surface-card-interactive p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Available Resources
            </span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 dark:bg-indigo-500/15 text-indigo-600 dark:text-indigo-400">
              <BookOpen className="h-4.5 w-4.5" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-extrabold text-slate-900 dark:text-white">
            {resources.length}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Across 8 academic formats
          </p>
        </Link>

        <Link to="/bookmarks" className="surface-card-interactive p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Bookmarked Materials
            </span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-50 dark:bg-violet-500/15 text-violet-600 dark:text-violet-400">
              <Bookmark className="h-4.5 w-4.5" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-extrabold text-slate-900 dark:text-white">
            {bookmarks.length}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Organized in study collections
          </p>
        </Link>

        <Link to="/planner" className="surface-card-interactive p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Daily Study Goal
            </span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 dark:bg-blue-500/15 text-blue-600 dark:text-blue-400">
              <Target className="h-4.5 w-4.5" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-extrabold text-slate-900 dark:text-white">
            {completedMinutesToday} / {dailyGoalMinutes}m
          </p>
          <div className="mt-2">
            <ProgressBar value={goalPct} color="blue" height="h-1.5" />
          </div>
        </Link>

        <a href="#daily-challenge" className="surface-card-interactive p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Learning Streak
            </span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 dark:bg-amber-500/15 text-amber-600 dark:text-amber-400">
              <Flame className="h-4.5 w-4.5" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-extrabold text-slate-900 dark:text-white">
            {streakDays} Days
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {dailyChallengeSubmitted ? 'Today’s challenge completed' : 'Daily challenge waiting'}
          </p>
        </a>
      </section>

      {/* Chart + Daily Goal + Continue Learning */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 surface-card p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Weekly Learning Activity
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Study hours logged across your planner and resource sessions
              </p>
            </div>
            <Badge tone="indigo">22.7 hrs this week</Badge>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={WEEKLY_ACTIVITY_DATA} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="studyHoursGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#4F46E5" stopOpacity={0.32} />
                    <stop offset="95%" stopColor="#4F46E5" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                <XAxis dataKey="day" tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    borderRadius: '12px',
                    border: '1px solid rgba(148,163,184,0.2)',
                    backgroundColor: '#0F172A',
                    color: '#F8FAFC',
                    fontSize: '12px',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="hours"
                  name="Study Hours"
                  stroke="#4F46E5"
                  strokeWidth={2.5}
                  fill="url(#studyHoursGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Continue Learning + Daily Goal Tracker */}
        <div className="lg:col-span-5 space-y-6">
          <div className="surface-card p-6">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Daily Learning Goal
              </h2>
              <span className="text-xs font-bold text-indigo-600 dark:text-indigo-400">
                {goalPct}% achieved
              </span>
            </div>
            <ProgressBar value={completedMinutesToday} max={dailyGoalMinutes} color="indigo" height="h-2.5" />
            <div className="mt-3 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
              <span>{completedMinutesToday} mins completed today</span>
              <div className="flex items-center gap-1.5">
                <span>Target:</span>
                <select
                  value={dailyGoalMinutes}
                  onChange={(e) => setDailyGoalMinutes(Number(e.target.value))}
                  className="rounded-lg border border-slate-200 dark:border-slate-700 bg-transparent px-2 py-0.5 text-xs font-semibold text-slate-700 dark:text-slate-200"
                >
                  <option value={120}>2 hrs</option>
                  <option value={180}>3 hrs</option>
                  <option value={240}>4 hrs</option>
                </select>
              </div>
            </div>
          </div>

          <div className="surface-card p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Continue Learning
              </h2>
              <Link to="/library" className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline">
                View all
              </Link>
            </div>
            <div className="space-y-3.5">
              {continueLearning.map((item) => (
                <Link
                  key={item.id}
                  to={`/resources/${item.id}`}
                  className="block rounded-xl border border-slate-100 dark:border-slate-800 p-3 hover:border-indigo-200 dark:hover:border-indigo-500/40 hover:bg-slate-50/70 dark:hover:bg-slate-800/50 transition-all"
                >
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                        {item.title}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                        {item.subject}
                      </p>
                    </div>
                    <PlayCircle className="h-4.5 w-4.5 text-indigo-500 shrink-0" />
                  </div>
                  <ProgressBar value={item.progress} color="violet" height="h-1.5" />
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Daily Learning Challenge + Recently Viewed */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div id="daily-challenge" className="lg:col-span-6 surface-card p-6">
          <div className="flex items-center justify-between gap-2 mb-3">
            <div className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-50 dark:bg-amber-500/15 text-amber-600 dark:text-amber-400">
                <Sparkles className="h-4 w-4" />
              </span>
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  Daily Learning Challenge
                </h2>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {dailyChallenge.subject} • {dailyChallenge.difficulty}
                </p>
              </div>
            </div>
            <Badge tone="amber">{streakDays}-Day Streak</Badge>
          </div>

          <p className="text-sm font-medium text-slate-800 dark:text-slate-200 leading-relaxed mb-4">
            {dailyChallenge.question}
          </p>

          <div className="space-y-2">
            {dailyChallenge.options.map((opt, idx) => {
              const isSelected = (dailyChallengeSubmitted ? dailyChallengeAnswer : selectedOption) === idx
              const isCorrect = idx === dailyChallenge.correctIndex
              let style =
                'border-slate-200 dark:border-slate-700 hover:border-indigo-300 dark:hover:border-indigo-500/50'
              if (dailyChallengeSubmitted) {
                if (isCorrect) {
                  style = 'border-emerald-500 bg-emerald-50/70 dark:bg-emerald-500/15 text-emerald-900 dark:text-emerald-200'
                } else if (isSelected && !isCorrect) {
                  style = 'border-rose-400 bg-rose-50/70 dark:bg-rose-500/15 text-rose-900 dark:text-rose-200'
                }
              } else if (isSelected) {
                style = 'border-indigo-600 bg-indigo-50/70 dark:bg-indigo-500/15 text-indigo-900 dark:text-indigo-200'
              }

              return (
                <button
                  key={opt}
                  type="button"
                  disabled={dailyChallengeSubmitted}
                  onClick={() => setSelectedOption(idx)}
                  className={`w-full flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-left text-xs font-medium transition-all ${style}`}
                >
                  <span>{opt}</span>
                  {dailyChallengeSubmitted && isCorrect && (
                    <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                  )}
                  {dailyChallengeSubmitted && isSelected && !isCorrect && (
                    <XCircle className="h-4 w-4 text-rose-500 shrink-0" />
                  )}
                </button>
              )
            })}
          </div>

          {dailyChallengeSubmitted ? (
            <div className="mt-4 rounded-xl bg-slate-50 dark:bg-slate-800/80 p-3.5 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              <span className="font-bold text-slate-900 dark:text-white">Explanation: </span>
              {dailyChallenge.explanation}
            </div>
          ) : (
            <Button onClick={handleDailySubmit} className="mt-4 w-full" size="md">
              Submit Answer
            </Button>
          )}
        </div>

        {/* Recently Viewed + Recently Uploaded */}
        <div className="lg:col-span-6 surface-card p-6 space-y-5">
          <div>
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Clock className="h-4 w-4 text-indigo-500" /> Recently Viewed Materials
              </h2>
              <Link to="/library" className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline">
                Browse Library
              </Link>
            </div>
            <div className="grid sm:grid-cols-2 gap-2.5">
              {recentlyViewed.slice(0, 4).map((item) => (
                <Link
                  key={item.id}
                  to={`/resources/${item.id}`}
                  className="rounded-xl border border-slate-100 dark:border-slate-800 p-3 hover:border-indigo-200 dark:hover:border-indigo-500/40 hover:bg-slate-50/70 dark:hover:bg-slate-800/50 transition-all"
                >
                  <p className="text-xs font-bold text-slate-900 dark:text-white line-clamp-1">
                    {item.title}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                    {item.subject} • {item.format}
                  </p>
                </Link>
              ))}
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-2.5">
              Recently Uploaded Notes
            </h3>
            <div className="space-y-2">
              {recentlyUploaded.map((item) => (
                <Link
                  key={item.id}
                  to={`/resources/${item.id}`}
                  className="flex items-center justify-between gap-3 rounded-xl px-3 py-2 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-slate-800 dark:text-slate-200 truncate">
                      {item.title}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      {item.uploadedBy} • {formatDate(item.uploadDate)}
                    </p>
                  </div>
                  <Badge tone="slate">{item.semester}</Badge>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Recommended for Branch & Year */}
      <section>
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
              Recommended for {user?.branch} ({user?.academicYear})
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Curated study materials aligned with your current academic curriculum
            </p>
          </div>
          <Link to="/library">
            <Button variant="outline" size="sm">
              View All Resources
            </Button>
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {recommended.map((resource) => (
            <ResourceCard key={resource.id} resource={resource} />
          ))}
        </div>
      </section>
    </div>
  )
}
