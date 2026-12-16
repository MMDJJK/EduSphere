import { createContext, useContext, useState } from 'react'
import {
  INITIAL_RESOURCES,
  INITIAL_PLANNER_TASKS,
  INITIAL_EXAMS,
  INITIAL_PEER_SUBMISSIONS,
  INITIAL_NOTIFICATIONS,
  INITIAL_STUDENTS,
  ADMIN_ACTIVITY_LOG,
  SUBJECTS,
  RESOURCE_CATEGORIES,
  DAILY_CHALLENGES,
} from '../data/mockData'

const AppDataContext = createContext(null)

const INITIAL_COLLECTIONS = [
  { id: 'col-1', name: 'Important Notes', color: 'indigo', resourceIds: ['res-101', 'res-103'] },
  { id: 'col-2', name: 'Exam Preparation', color: 'violet', resourceIds: ['res-104', 'res-111'] },
  { id: 'col-3', name: 'Practical Files', color: 'blue', resourceIds: ['res-106'] },
]

export function AppDataProvider({ children }) {
  const [resources, setResources] = useState(INITIAL_RESOURCES)
  const [bookmarks, setBookmarks] = useState(['res-101', 'res-103', 'res-104', 'res-106', 'res-111'])
  const [collections, setCollections] = useState(INITIAL_COLLECTIONS)
  const [recentlyViewedIds, setRecentlyViewedIds] = useState(['res-101', 'res-102', 'res-104', 'res-109'])
  const [recentSearches, setRecentSearches] = useState([
    'AVL Trees',
    'Normalization BCNF',
    'Operating Systems PYQ',
    'Dynamic Programming',
  ])

  const [plannerTasks, setPlannerTasks] = useState(INITIAL_PLANNER_TASKS)
  const [exams, setExams] = useState(INITIAL_EXAMS)
  const [dailyGoalMinutes, setDailyGoalMinutes] = useState(180)
  const [completedMinutesToday, setCompletedMinutesToday] = useState(125)

  const [peerSubmissions, setPeerSubmissions] = useState(INITIAL_PEER_SUBMISSIONS)
  const [notifications, setNotifications] = useState(INITIAL_NOTIFICATIONS)
  const [students, setStudents] = useState(INITIAL_STUDENTS)
  const [subjects, setSubjects] = useState(SUBJECTS)
  const [categories, setCategories] = useState(RESOURCE_CATEGORIES)
  const [activityLog, setActivityLog] = useState(ADMIN_ACTIVITY_LOG)

  // Daily challenge & streak
  const [streakDays, setStreakDays] = useState(6)
  const [dailyChallengeAnswer, setDailyChallengeAnswer] = useState(null)
  const [dailyChallengeSubmitted, setDailyChallengeSubmitted] = useState(false)

  // Global Search Modal state
  const [searchModalOpen, setSearchModalOpen] = useState(false)

  const logActivity = (actor, action, target) => {
    setActivityLog((prev) => [
      { id: `act-${Date.now()}`, actor, action, target, time: 'Just now' },
      ...prev.slice(0, 14),
    ])
  }

  const toggleBookmark = (resourceId) => {
    const exists = bookmarks.includes(resourceId)
    setBookmarks((prev) =>
      exists ? prev.filter((id) => id !== resourceId) : [resourceId, ...prev]
    )
    if (exists) {
      setCollections((prev) =>
        prev.map((col) => ({
          ...col,
          resourceIds: col.resourceIds.filter((id) => id !== resourceId),
        }))
      )
    }
    return !exists
  }

  const assignToCollection = (collectionId, resourceId) => {
    if (!bookmarks.includes(resourceId)) {
      setBookmarks((prev) => [resourceId, ...prev])
    }
    setCollections((prev) =>
      prev.map((col) => {
        if (col.id !== collectionId) return col
        const has = col.resourceIds.includes(resourceId)
        return {
          ...col,
          resourceIds: has
            ? col.resourceIds.filter((id) => id !== resourceId)
            : [...col.resourceIds, resourceId],
        }
      })
    )
  }

  const createCollection = (name) => {
    const trimmed = name.trim()
    if (!trimmed) return null
    const newCol = {
      id: `col-${Date.now()}`,
      name: trimmed,
      color: 'indigo',
      resourceIds: [],
    }
    setCollections((prev) => [...prev, newCol])
    return newCol
  }

  const deleteCollection = (collectionId) => {
    setCollections((prev) => prev.filter((c) => c.id !== collectionId))
  }

  const recordResourceView = (resourceId) => {
    setRecentlyViewedIds((prev) => [resourceId, ...prev.filter((id) => id !== resourceId)].slice(0, 8))
    setResources((prev) =>
      prev.map((r) => (r.id === resourceId ? { ...r, views: (r.views || 0) + 1 } : r))
    )
  }

  const recordResourceDownload = (resourceId) => {
    setResources((prev) =>
      prev.map((r) => (r.id === resourceId ? { ...r, downloads: (r.downloads || 0) + 1 } : r))
    )
  }

  const addSearchHistory = (term) => {
    const clean = term.trim()
    if (!clean) return
    setRecentSearches((prev) => [clean, ...prev.filter((t) => t.toLowerCase() !== clean.toLowerCase())].slice(0, 6))
  }

  // Planner actions
  const addPlannerTask = (task) => {
    const newTask = {
      ...task,
      id: `task-${Date.now()}`,
      completed: false,
    }
    setPlannerTasks((prev) => [newTask, ...prev])
  }

  const toggleTaskComplete = (taskId) => {
    setPlannerTasks((prev) =>
      prev.map((t) => {
        if (t.id !== taskId) return t
        const nextCompleted = !t.completed
        setCompletedMinutesToday((m) =>
          Math.max(0, m + (nextCompleted ? Number(t.durationMin || 30) : -Number(t.durationMin || 30)))
        )
        return { ...t, completed: nextCompleted }
      })
    )
  }

  const deletePlannerTask = (taskId) => {
    setPlannerTasks((prev) => prev.filter((t) => t.id !== taskId))
  }

  const addExam = (exam) => {
    setExams((prev) => [...prev, { ...exam, id: `exam-${Date.now()}`, syllabusProgress: 25 }])
  }

  const deleteExam = (examId) => {
    setExams((prev) => prev.filter((e) => e.id !== examId))
  }

  // Peer sharing actions
  const submitPeerResource = (payload, authorName) => {
    const item = {
      ...payload,
      id: `peer-${Date.now()}`,
      author: authorName || 'Student Contributor',
      submittedAt: new Date().toISOString().slice(0, 10),
      status: 'pending',
      rating: 0,
      ratingCount: 0,
      reports: 0,
      reviews: [],
    }
    setPeerSubmissions((prev) => [item, ...prev])
    logActivity(item.author, 'submitted peer notes for review', item.title)
    return item
  }

  const ratePeerResource = (id, ratingValue, comment, userName) => {
    setPeerSubmissions((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item
        const totalScore = item.rating * item.ratingCount + ratingValue
        const nextCount = item.ratingCount + 1
        const nextAvg = Number((totalScore / nextCount).toFixed(1))
        const nextReviews = comment?.trim()
          ? [{ id: `rev-${Date.now()}`, user: userName || 'Student', rating: ratingValue, comment: comment.trim() }, ...item.reviews]
          : item.reviews
        return { ...item, rating: nextAvg, ratingCount: nextCount, reviews: nextReviews }
      })
    )
  }

  const reportPeerResource = (id) => {
    setPeerSubmissions((prev) =>
      prev.map((item) => (item.id === id ? { ...item, reports: (item.reports || 0) + 1 } : item))
    )
  }

  const reviewPeerSubmission = (id, decision, adminName = 'Admin') => {
    let targetTitle = ''
    setPeerSubmissions((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item
        targetTitle = item.title
        return { ...item, status: decision }
      })
    )
    if (targetTitle) {
      logActivity(adminName, `${decision} peer submission`, targetTitle)
      setNotifications((prev) => [
        {
          id: `notif-${Date.now()}`,
          type: 'approval',
          title: `Peer Resource ${decision === 'approved' ? 'Approved' : 'Rejected'}`,
          message: `"${targetTitle}" has been ${decision} by the academic review board.`,
          timestamp: 'Just now',
          read: false,
          link: '/peer-sharing',
        },
        ...prev,
      ])
    }
  }

  // Admin resource actions
  const addResource = (payload, actor = 'Administrator') => {
    const created = {
      ...payload,
      id: `res-${Date.now()}`,
      uploadDate: new Date().toISOString().slice(0, 10),
      downloads: 0,
      views: 1,
      rating: 5.0,
      ratingCount: 1,
      status: 'approved',
      progress: 0,
    }
    setResources((prev) => [created, ...prev])
    logActivity(actor, 'published new resource', created.title)
    setNotifications((prev) => [
      {
        id: `notif-${Date.now()}`,
        type: 'resource',
        title: `New Resource: ${created.title}`,
        message: `${created.subject} (${created.semester}) material is now live in the library.`,
        timestamp: 'Just now',
        read: false,
        link: `/resources/${created.id}`,
      },
      ...prev,
    ])
    return created
  }

  const updateResource = (id, updates) => {
    setResources((prev) => prev.map((r) => (r.id === id ? { ...r, ...updates } : r)))
  }

  const deleteResource = (id) => {
    setResources((prev) => prev.filter((r) => r.id !== id))
    setBookmarks((prev) => prev.filter((b) => b !== id))
  }

  const addSubject = (name) => {
    const clean = name.trim()
    if (clean && !subjects.includes(clean)) {
      setSubjects((prev) => [...prev, clean])
      return true
    }
    return false
  }

  const removeSubject = (name) => {
    setSubjects((prev) => prev.filter((s) => s !== name))
  }

  const addCategory = (name) => {
    const clean = name.trim()
    if (clean && !categories.includes(clean)) {
      setCategories((prev) => [...prev, clean])
      return true
    }
    return false
  }

  const toggleStudentStatus = (studentId) => {
    setStudents((prev) =>
      prev.map((s) =>
        s.id === studentId
          ? { ...s, status: s.status === 'active' ? 'suspended' : 'active', verified: true }
          : s
      )
    )
  }

  // Notifications
  const markNotificationRead = (id) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)))
  }

  const markAllNotificationsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })))
  }

  const clearNotifications = () => {
    setNotifications([])
  }

  // Daily challenge
  const submitDailyChallenge = (optionIndex) => {
    if (dailyChallengeSubmitted) return
    setDailyChallengeAnswer(optionIndex)
    setDailyChallengeSubmitted(true)
    const todayChallenge = DAILY_CHALLENGES[0]
    if (optionIndex === todayChallenge.correctIndex) {
      setStreakDays((s) => s + 1)
    }
  }

  const value = {
    resources,
    bookmarks,
    collections,
    recentlyViewedIds,
    recentSearches,
    plannerTasks,
    exams,
    dailyGoalMinutes,
    setDailyGoalMinutes,
    completedMinutesToday,
    peerSubmissions,
    notifications,
    unreadNotificationsCount: notifications.filter((n) => !n.read).length,
    students,
    subjects,
    categories,
    activityLog,
    streakDays,
    dailyChallenge: DAILY_CHALLENGES[0],
    dailyChallengeAnswer,
    dailyChallengeSubmitted,
    searchModalOpen,
    setSearchModalOpen,
    toggleBookmark,
    assignToCollection,
    createCollection,
    deleteCollection,
    recordResourceView,
    recordResourceDownload,
    addSearchHistory,
    addPlannerTask,
    toggleTaskComplete,
    deletePlannerTask,
    addExam,
    deleteExam,
    submitPeerResource,
    ratePeerResource,
    reportPeerResource,
    reviewPeerSubmission,
    addResource,
    updateResource,
    deleteResource,
    addSubject,
    removeSubject,
    addCategory,
    toggleStudentStatus,
    markNotificationRead,
    markAllNotificationsRead,
    clearNotifications,
    submitDailyChallenge,
  }

  return <AppDataContext.Provider value={value}>{children}</AppDataContext.Provider>
}

export function useAppData() {
  const ctx = useContext(AppDataContext)
  if (!ctx) throw new Error('useAppData must be used inside AppDataProvider')
  return ctx
}
