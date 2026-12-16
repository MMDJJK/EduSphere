import { useState } from 'react'
import { User, Mail, Building2, BookOpen, ShieldCheck, KeyRound, Save } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useAppData } from '../../context/AppDataContext'
import { useToast } from '../../context/ToastContext'
import { ACADEMIC_YEARS, BRANCHES, COURSES, SEMESTERS } from '../../data/mockData'
import { getInitials } from '../../utils/formatters'
import { Button } from '../../components/common/Button'
import { Badge } from '../../components/common/Badge'

export function ProfilePage() {
  const { user, updateProfile, changePassword } = useAuth()
  const { bookmarks, plannerTasks, streakDays } = useAppData()
  const { showToast } = useToast()

  const [profileForm, setProfileForm] = useState({
    fullName: user?.fullName || '',
    college: user?.college || '',
    course: user?.course || COURSES[0],
    branch: user?.branch || BRANCHES[0],
    academicYear: user?.academicYear || ACADEMIC_YEARS[1],
    semester: user?.semester || SEMESTERS[3],
  })
  const [savingProfile, setSavingProfile] = useState(false)

  const [pwdForm, setPwdForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  })
  const [savingPwd, setSavingPwd] = useState(false)

  const handleSaveProfile = async (e) => {
    e.preventDefault()
    setSavingProfile(true)
    try {
      await updateProfile(profileForm)
      showToast({ type: 'success', title: 'Profile Updated', message: 'Your academic details have been saved.' })
    } catch (err) {
      showToast({ type: 'error', title: 'Update Failed', message: err.message })
    } finally {
      setSavingProfile(false)
    }
  }

  const handleChangePassword = async (e) => {
    e.preventDefault()
    if (pwdForm.newPassword.length < 8) {
      showToast({ type: 'error', title: 'Weak Password', message: 'New password must be at least 8 characters.' })
      return
    }
    if (pwdForm.newPassword !== pwdForm.confirmPassword) {
      showToast({ type: 'error', title: 'Mismatch', message: 'New password and confirmation do not match.' })
      return
    }
    setSavingPwd(true)
    try {
      const res = await changePassword(pwdForm)
      setPwdForm({ currentPassword: '', newPassword: '', confirmPassword: '' })
      showToast({ type: 'success', title: 'Password Updated', message: res.message })
    } catch (err) {
      showToast({ type: 'error', title: 'Error', message: err.message })
    } finally {
      setSavingPwd(false)
    }
  }

  const completedTasks = plannerTasks.filter((t) => t.completed).length

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
          Student Profile & Settings
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Manage your academic identity, curriculum branch, and account security.
        </p>
      </div>

      {/* Profile Header Card */}
      <section className="surface-card p-6 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-600 to-violet-600 text-xl font-extrabold text-white shadow-md">
            {getInitials(user?.fullName)}
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">
                {user?.fullName}
              </h2>
              <Badge tone="emerald">
                <ShieldCheck className="h-3 w-3" /> Verified {user?.role}
              </Badge>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 flex items-center gap-1.5">
              <Mail className="h-3.5 w-3.5" /> {user?.email}
            </p>
            <p className="text-xs text-indigo-600 dark:text-indigo-400 mt-1 flex items-center gap-1.5 font-medium">
              <Building2 className="h-3.5 w-3.5" /> {user?.college} • {user?.course} ({user?.branch})
            </p>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-4 border-t md:border-t-0 md:border-l border-slate-100 dark:border-slate-800 pt-4 md:pt-0 md:pl-6 text-center">
          <div>
            <p className="text-lg font-extrabold text-slate-900 dark:text-white">{bookmarks.length}</p>
            <p className="text-[11px] text-slate-500">Saved Notes</p>
          </div>
          <div>
            <p className="text-lg font-extrabold text-slate-900 dark:text-white">{completedTasks}</p>
            <p className="text-[11px] text-slate-500">Tasks Done</p>
          </div>
          <div>
            <p className="text-lg font-extrabold text-slate-900 dark:text-white">{streakDays}d</p>
            <p className="text-[11px] text-slate-500">Streak</p>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Edit Profile */}
        <form onSubmit={handleSaveProfile} className="lg:col-span-7 surface-card p-6 space-y-4">
          <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <User className="h-4.5 w-4.5 text-indigo-500" /> Edit Academic Details
          </h3>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold mb-1">Full Name</label>
              <input
                type="text"
                value={profileForm.fullName}
                onChange={(e) => setProfileForm((p) => ({ ...p, fullName: e.target.value }))}
                className="input-field"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">College / University</label>
              <input
                type="text"
                value={profileForm.college}
                onChange={(e) => setProfileForm((p) => ({ ...p, college: e.target.value }))}
                className="input-field"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Course / Degree</label>
              <select
                value={profileForm.course}
                onChange={(e) => setProfileForm((p) => ({ ...p, course: e.target.value }))}
                className="input-field"
              >
                {COURSES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Branch / Department</label>
              <select
                value={profileForm.branch}
                onChange={(e) => setProfileForm((p) => ({ ...p, branch: e.target.value }))}
                className="input-field"
              >
                {BRANCHES.map((b) => (
                  <option key={b} value={b}>{b}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Academic Year</label>
              <select
                value={profileForm.academicYear}
                onChange={(e) => setProfileForm((p) => ({ ...p, academicYear: e.target.value }))}
                className="input-field"
              >
                {ACADEMIC_YEARS.map((y) => (
                  <option key={y} value={y}>{y}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Current Semester</label>
              <select
                value={profileForm.semester}
                onChange={(e) => setProfileForm((p) => ({ ...p, semester: e.target.value }))}
                className="input-field"
              >
                {SEMESTERS.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="pt-2 flex justify-end">
            <Button type="submit" loading={savingProfile}>
              <Save className="h-4 w-4" /> Save Changes
            </Button>
          </div>
        </form>

        {/* Change Password */}
        <form onSubmit={handleChangePassword} className="lg:col-span-5 surface-card p-6 space-y-4">
          <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <KeyRound className="h-4.5 w-4.5 text-violet-500" /> Change Password
          </h3>

          <div>
            <label className="block text-xs font-semibold mb-1">Current Password</label>
            <input
              type="password"
              value={pwdForm.currentPassword}
              onChange={(e) => setPwdForm((p) => ({ ...p, currentPassword: e.target.value }))}
              className="input-field"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">New Password (min 8 chars)</label>
            <input
              type="password"
              value={pwdForm.newPassword}
              onChange={(e) => setPwdForm((p) => ({ ...p, newPassword: e.target.value }))}
              className="input-field"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Confirm New Password</label>
            <input
              type="password"
              value={pwdForm.confirmPassword}
              onChange={(e) => setPwdForm((p) => ({ ...p, confirmPassword: e.target.value }))}
              className="input-field"
              required
            />
          </div>

          <div className="pt-2">
            <Button type="submit" variant="secondary" loading={savingPwd} className="w-full">
              <BookOpen className="h-4 w-4" /> Update Password
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}
