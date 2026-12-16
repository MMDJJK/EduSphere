# EduSphere Backend API Documentation

Base URL: `http://localhost:5000/api`

All responses follow a consistent JSON envelope:

**Success**
```json
{
  "success": true,
  "message": "Operation completed successfully",
  "data": {}
}
```

**Error**
```json
{
  "success": false,
  "message": "Error summary",
  "errors": []
}
```

Authentication uses short-lived JWT access tokens (`Authorization: Bearer <token>`) paired with an `httpOnly` `refreshToken` cookie at `/api/auth`.

---

## 1. Authentication (`/api/auth`)

| Method | Endpoint | Auth | Request Body | Notes |
| --- | --- | --- | --- | --- |
| `POST` | `/api/auth/register` | Public | `{ fullName, email, password, confirmPassword, collegeName, course, branch, academicYear, semester }` | Creates unverified `student`, hashes password, emails 6-digit OTP (5m TTL) |
| `POST` | `/api/auth/verify-email` | Public | `{ email, otp }` | Verifies hashed OTP, activates email, returns `accessToken` + sets refresh cookie |
| `POST` | `/api/auth/resend-otp` | Public | `{ email, purpose? }` | Invalidates old OTP, enforces 60s cooldown, sends new OTP |
| `POST` | `/api/auth/login` | Public | `{ email, password }` | Verifies bcrypt password, verified email, active status; issues `accessToken` + refresh cookie |
| `POST` | `/api/auth/refresh-token` | Cookie | — | Rotates `refreshToken` cookie and returns fresh `accessToken` |
| `POST` | `/api/auth/logout` | Cookie | — | Revokes refresh token and clears cookie |
| `GET` | `/api/auth/session` | Bearer | — | Returns authenticated user profile |
| `POST` | `/api/auth/forgot-password` | Public | `{ email }` | Emails 6-digit password reset OTP |
| `POST` | `/api/auth/reset-password` | Public | `{ email, otp, newPassword, confirmPassword }` | Verifies OTP, hashes new password, revokes existing sessions |

---

## 2. User Profile & Student Dashboard (`/api/user`, `/api/dashboard`)

| Method | Endpoint | Auth | Request Body |
| --- | --- | --- | --- |
| `GET` | `/api/user/profile` | Bearer | — |
| `PUT` | `/api/user/profile` | Bearer | `{ fullName?, collegeName?, course?, branch?, academicYear?, semester?, profilePicture? }` |
| `PUT` | `/api/user/change-password` | Bearer | `{ currentPassword, newPassword }` |
| `GET` | `/api/dashboard` | Bearer | — (Returns profile, stats, recentlyViewed, recentlyUploaded, recommended, tasks, weeklyActivity, notifications) |

---

## 3. Resource Library & Uploads (`/api/resources`)

| Method | Endpoint | Auth | Request / Query | Notes |
| --- | --- | --- | --- | --- |
| `GET` | `/api/resources` | Bearer | `?page=1&limit=20&q=&course=&branch=&semester=&academicYear=&subject=&category=&sort=recent\|downloads\|popular\|alpha` | Approved resources |
| `GET` | `/api/resources/search?q=` | Bearer | `?q=keyword` | Full-text/keyword search |
| `GET` | `/api/resources/category/:category` | Bearer | — | Filter by category |
| `GET` | `/api/resources/subject/:subjectId` | Bearer | — | Filter by Subject ID or name |
| `GET` | `/api/resources/:id` | Bearer | — | Increments `viewCount` and logs `recentlyViewed` |
| `POST` | `/api/resources` | Bearer | `multipart/form-data` (`file`, `title`, `description`, `subject`, `branch`, `semester`, `academicYear`, `category`, `tags?`) | PDF/DOC/DOCX validated & saved to Cloudinary; `pending` for students, `approved` for admins |
| `PUT` | `/api/resources/:id` | Bearer | JSON metadata fields | Owner (while pending) or Admin |
| `DELETE` | `/api/resources/:id` | Bearer | — | Removes DB doc + Cloudinary asset |
| `POST` | `/api/resources/:id/download` | Bearer | — | Approved resources only; increments `downloadCount` |

---

## 4. Bookmarks & Collections (`/api/bookmarks`)

| Method | Endpoint | Auth | Request Body |
| --- | --- | --- | --- |
| `GET` | `/api/bookmarks` | Bearer | — |
| `POST` | `/api/bookmarks/:resourceId` | Bearer | `{ collectionId? }` |
| `DELETE` | `/api/bookmarks/:resourceId` | Bearer | — |
| `POST` | `/api/bookmarks/collections` | Bearer | `{ collectionName, description? }` |
| `GET` | `/api/bookmarks/collections` | Bearer | — |
| `PUT` | `/api/bookmarks/:resourceId/collection` | Bearer | `{ collectionId }` |
| `GET` | `/api/bookmarks/collections/:collectionId` | Bearer | — |

---

## 5. Study Planner (`/api/study-planner`)

| Method | Endpoint | Auth | Request Body |
| --- | --- | --- | --- |
| `GET` | `/api/study-planner/tasks` | Bearer | — |
| `POST` | `/api/study-planner/tasks` | Bearer | `{ title, description?, subject, dueDate, priority?, durationMin? }` |
| `PUT` | `/api/study-planner/tasks/:id` | Bearer | Partial task fields |
| `PATCH` | `/api/study-planner/tasks/:id/complete` | Bearer | `{ completed? }` |
| `DELETE` | `/api/study-planner/tasks/:id` | Bearer | — |
| `GET` | `/api/study-planner/weekly` | Bearer | — |

---

## 6. PYQ Practice & Quizzes (`/api/quizzes`)

| Method | Endpoint | Auth | Notes |
| --- | --- | --- | --- |
| `GET` | `/api/quizzes` | Bearer | Published quizzes (answers stripped) |
| `GET` | `/api/quizzes/:id` | Bearer | Questions without `correctAnswer` or `explanation` |
| `POST` | `/api/quizzes/:id/submit` | Bearer | `{ answers: { [questionId]: optionIndex } }`; graded server-side |
| `GET` | `/api/quizzes/history` | Bearer | Student's past attempts |
| `GET` | `/api/quizzes/leaderboard` | Bearer | Top performers (first name + last initial only) |
| `POST/PUT/DELETE` | `/api/quizzes` / `/:id` | Admin | Create, update, delete quizzes |
| `PATCH` | `/api/quizzes/:id/publish` | Admin | Publish/unpublish quiz |

---

## 7. Reviews (`/api/resources/:id/reviews`, `/api/reviews`)

- `POST /api/resources/:id/reviews` — `{ rating: 1..5, comment? }` (1 review per student per resource)
- `GET /api/resources/:id/reviews`
- `PUT /api/reviews/:id` (owner only)
- `DELETE /api/reviews/:id` (owner or admin)

---

## 8. Notifications (`/api/notifications`)

- `GET /api/notifications`
- `PATCH /api/notifications/:id/read`
- `PATCH /api/notifications/read-all`
- `DELETE /api/notifications/:id`

---

## 9. Admin Management (`/api/admin`) — Admin Role Required

- `GET /api/admin/dashboard`
- `GET /api/admin/users`
- `PATCH /api/admin/users/:id/status`
- `GET /api/admin/resources/pending`
- `PATCH /api/admin/resources/:id/approve`
- `PATCH /api/admin/resources/:id/reject` (`{ reason }`)
- `POST /api/admin/resources` (multipart upload, immediately approved)
- `DELETE /api/admin/resources/:id`
- `GET / POST /api/admin/subjects` & `PUT / DELETE /api/admin/subjects/:id`
- `POST /api/admin/announcements` (`{ title, message }`)

---

## 10. AI Study Assistant (`/api/chatbot/ask`)

- `POST /api/chatbot/ask` (Bearer + rate limited)
- Body: `{ prompt, subject?, mode?, resourceId?, history? }`
- Calls Google Gemini API server-side using `GEMINI_API_KEY`; returns `503` if unconfigured.
