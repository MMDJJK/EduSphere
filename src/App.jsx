import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { ThemeProvider } from './context/ThemeContext'
import { ToastProvider } from './context/ToastContext'
import { AuthProvider, useAuth } from './context/AuthContext'
import { AppDataProvider } from './context/AppDataContext'

import { ProtectedRoute } from './components/routes/ProtectedRoute'
import { PublicOnlyRoute } from './components/routes/PublicOnlyRoute'
import { DashboardLayout } from './components/layout/DashboardLayout'

import { LoginPage } from './pages/auth/LoginPage'
import { RegisterPage } from './pages/auth/RegisterPage'
import { VerifyEmailPage } from './pages/auth/VerifyEmailPage'
import { ForgotPasswordPage } from './pages/auth/ForgotPasswordPage'

import { DashboardPage } from './pages/student/DashboardPage'
import { LibraryPage } from './pages/student/LibraryPage'
import { ResourceViewerPage } from './pages/student/ResourceViewerPage'
import { BookmarksPage } from './pages/student/BookmarksPage'
import { StudyPlannerPage } from './pages/student/StudyPlannerPage'
import { PyqPracticePage } from './pages/student/PyqPracticePage'
import { AiAssistantPage } from './pages/student/AiAssistantPage'
import { PeerSharingPage } from './pages/student/PeerSharingPage'
import { ProfilePage } from './pages/student/ProfilePage'
import { NotificationsPage } from './pages/student/NotificationsPage'

import { AdminDashboardPage } from './pages/admin/AdminDashboardPage'
import { AdminResourcesPage } from './pages/admin/AdminResourcesPage'
import { AdminUploadPage } from './pages/admin/AdminUploadPage'

import { AboutPage } from './pages/public/AboutPage'
import { ContactPage } from './pages/public/ContactPage'
import { NotFoundPage } from './pages/public/NotFoundPage'

function RootRedirect() {
  const { isAuthenticated, isAdmin, loading } = useAuth()
  if (loading) return null
  if (!isAuthenticated) return <Navigate to="/login" replace />
  return <Navigate to={isAdmin ? '/admin' : '/dashboard'} replace />
}

function PublicOrAuthenticatedPage({ page: PageComponent }) {
  const { isAuthenticated } = useAuth()
  if (isAuthenticated) {
    return (
      <Routes>
        <Route element={<DashboardLayout />}>
          <Route index element={<PageComponent />} />
        </Route>
      </Routes>
    )
  }
  return <PageComponent />
}

export default function App() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <AuthProvider>
          <AppDataProvider>
            <BrowserRouter>
              <Routes>
                <Route path="/" element={<RootRedirect />} />

                {/* Public Auth Routes */}
                <Route element={<PublicOnlyRoute />}>
                  <Route path="/login" element={<LoginPage />} />
                  <Route path="/register" element={<RegisterPage />} />
                  <Route path="/verify-email" element={<VerifyEmailPage />} />
                  <Route path="/forgot-password" element={<ForgotPasswordPage />} />
                </Route>

                {/* Shared Public / Authenticated Info Pages */}
                <Route path="/about/*" element={<PublicOrAuthenticatedPage page={AboutPage} />} />
                <Route path="/contact/*" element={<PublicOrAuthenticatedPage page={ContactPage} />} />

                {/* Protected Student + Admin Workspace */}
                <Route element={<ProtectedRoute allowedRoles={['student', 'admin']} />}>
                  <Route element={<DashboardLayout />}>
                    <Route path="/dashboard" element={<DashboardPage />} />
                    <Route path="/library" element={<LibraryPage />} />
                    <Route path="/resources/:id" element={<ResourceViewerPage />} />
                    <Route path="/bookmarks" element={<BookmarksPage />} />
                    <Route path="/planner" element={<StudyPlannerPage />} />
                    <Route path="/pyq" element={<PyqPracticePage />} />
                    <Route path="/ai-assistant" element={<AiAssistantPage />} />
                    <Route path="/peer-sharing" element={<PeerSharingPage />} />
                    <Route path="/profile" element={<ProfilePage />} />
                    <Route path="/notifications" element={<NotificationsPage />} />
                  </Route>
                </Route>

                {/* Strictly Admin-Protected Routes */}
                <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
                  <Route element={<DashboardLayout />}>
                    <Route path="/admin" element={<AdminDashboardPage />} />
                    <Route path="/admin/resources" element={<AdminResourcesPage />} />
                    <Route path="/admin/upload" element={<AdminUploadPage />} />
                  </Route>
                </Route>

                {/* 404 */}
                <Route path="*" element={<NotFoundPage />} />
              </Routes>
            </BrowserRouter>
          </AppDataProvider>
        </AuthProvider>
      </ToastProvider>
    </ThemeProvider>
  )
}
