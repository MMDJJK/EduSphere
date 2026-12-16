# EduSphere MongoDB Database Documentation

Database Name: `edusphere` (configured via `MONGODB_URI` & `MONGODB_DB_NAME=edusphere`)

## 1. MongoDB Atlas Setup Instructions
1. Create a free or dedicated cluster in **MongoDB Atlas** (`https://cloud.mongodb.com`).
2. Create a least-privilege database user with `readWrite` permission scoped to the `edusphere` database (never use root/admin credentials in production).
3. Configure **Network Access** in Atlas to allow only your backend server IP addresses (or VPC peering).
4. Copy the SRV connection string into `backend/.env`:
   ```env
   MONGODB_URI=mongodb+srv://<db_user>:<db_password>@<cluster-host>/edusphere?retryWrites=true&w=majority
   MONGODB_DB_NAME=edusphere
   ```
5. Provision the initial administrator via CLI (never via public registration):
   ```bash
   cd backend
   ADMIN_EMAIL=admin@yourdomain.edu ADMIN_PASSWORD=StrongPassword123 npm run create-admin
   npm run seed
   ```

---

## 2. Collections & Schemas (15 Collections)

| Collection | Model | Key Fields & Relationships | Indexes |
| --- | --- | --- | --- |
| `users` | `User` | `fullName`, `email`, `password` (bcrypt), `semester` (Number), `role` (`student`\|`admin`), `isEmailVerified`, `isActive` | `email` (unique), `role`, `isActive` |
| `subjects` | `Subject` | `subjectName`, `subjectCode`, `branch`, `semester` (Number), `academicYear` | `{ subjectCode: 1, branch: 1 }` (unique), `{ branch: 1, semester: 1 }` |
| `resources` | `Resource` | `title`, `description`, `subject` -> `Subject`, `uploadedBy` -> `User`, `semester` (Number), `category`, `keywords`, `fileUrl`, `publicId`, `status` | Text(`title`, `description`, `keywords`), `{ branch: 1, semester: 1, subject: 1 }`, `{ status: 1, createdAt: -1 }` |
| `bookmarks` | `Bookmark` | `userId` -> `User`, `resourceId` -> `Resource`, `collectionId` -> `Collection` | `{ userId: 1, resourceId: 1 }` (unique), `{ userId: 1, collectionId: 1 }` |
| `collections` | `Collection` | `userId` -> `User`, `collectionName`, `description` | `{ userId: 1, collectionName: 1 }` (unique) |
| `studytasks` | `StudyTask` | `userId` -> `User`, `subject` -> `Subject`, `dueDate`, `priority` (`low`\|`medium`\|`high`), `status` (`pending`\|`completed`) | `{ userId: 1, dueDate: 1 }`, `{ userId: 1, status: 1 }` |
| `quizzes` | `Quiz` | `title`, `subject` -> `Subject`, `questions[]` (`questionText`, `options`, `correctAnswer`, `explanation`, `difficulty`), `createdBy` -> `User`, `isPublished` | `{ subject: 1, isPublished: 1 }` |
| `quizattempts` | `QuizAttempt` | `userId` -> `User`, `quizId` -> `Quiz`, `answers: [Number]`, `score`, `totalQuestions`, `attemptedAt` | `{ userId: 1, attemptedAt: -1 }`, `{ quizId: 1 }` |
| `notifications` | `Notification` | `userId` -> `User`, `title`, `message`, `type`, `isRead`, `createdAt` | `{ userId: 1, createdAt: -1 }`, `{ userId: 1, isRead: 1 }` |
| `reviews` | `Review` | `userId` -> `User`, `resourceId` -> `Resource`, `rating` (1..5), `comment` | `{ userId: 1, resourceId: 1 }` (unique), `{ resourceId: 1, createdAt: -1 }` |
| `otps` | `OTP` | `email`, `hashedOTP` (SHA-256), `purpose`, `expiresAt`, `attempts` | TTL on `expiresAt` (`expireAfterSeconds: 0`), `{ email: 1, purpose: 1 }` |
| `refreshsessions` | `RefreshSession` | `userId` -> `User`, `tokenHash`, `expiresAt`, `revokedAt`, `lastUsedAt` | `tokenHash` (unique), TTL on `expiresAt`, `{ userId: 1, revokedAt: 1 }` |
| `resourceviews` | `ResourceView` | `userId` -> `User`, `resourceId` -> `Resource`, `viewedAt` | `{ userId: 1, viewedAt: -1 }`, `{ userId: 1, resourceId: 1 }` |
| `announcements` | `Announcement` | `title`, `message`, `createdBy` -> `User`, `targetAudience`, `branch`, `isPublished`, `publishedAt` | `{ isPublished: 1, publishedAt: -1 }` |
| `chatconversations` | `ChatConversation` | `userId` -> `User`, `title`, `messages[]` (`role`, `content`, `timestamp`, max 100) | `{ userId: 1, updatedAt: -1 }` |

---

## 3. Transactions & Aggregations
- **Transactions (`backend/utils/runTransaction.js`)**: Multi-document writes—registration + OTP creation, email OTP verification + `RefreshSession` creation, refresh token rotation, password reset + session revocation, resource approval/rejection + notification creation, review mutations + rating recalculation, collection deletion + bookmark unlinking, and announcement broadcasting—execute inside MongoDB ACID transactions on Atlas replica sets (with automatic fallback for standalone dev instances).
- **Student Dashboard Aggregation (`GET /api/dashboard`)**: Uses `StudyTask.aggregate` (7-day completed tasks & minutes) and `QuizAttempt.aggregate` (weekly quiz activity + overall quiz accuracy).
- **Admin Dashboard Aggregation (`GET /api/admin/dashboard`)**: Uses `User.aggregate` and `Resource.aggregate` (`$cond` conditional sums for pending/approved/rejected counts and total downloads).
