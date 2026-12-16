import test from 'node:test'
import assert from 'node:assert/strict'
import request from 'supertest'
import mongoose from 'mongoose'
import { MongoMemoryServer } from 'mongodb-memory-server'

process.env.NODE_ENV = 'test'
process.env.JWT_ACCESS_SECRET = 'integration_test_access_secret_key_1234567890'
process.env.JWT_REFRESH_SECRET = 'integration_test_refresh_secret_key_1234567890'

const { default: app } = await import('../server.js')
const { connectDatabase, ensureDatabaseIndexes } = await import('../config/database.js')
const { User } = await import('../models/User.js')
const { Subject } = await import('../models/Subject.js')
const { Resource } = await import('../models/Resource.js')
const { Quiz } = await import('../models/Quiz.js')
const { RefreshSession } = await import('../models/RefreshSession.js')
const { Announcement } = await import('../models/Announcement.js')
const { ChatConversation } = await import('../models/ChatConversation.js')
const { OTP } = await import('../models/OTP.js')

let mongoServer
let adminUser
let studentUser
let adminToken
let studentToken
let dsaSubject
let approvedResource
let pendingResource
let publishedQuiz

test.before(async () => {
  mongoServer = await MongoMemoryServer.create()
  await connectDatabase(mongoServer.getUri())
  await ensureDatabaseIndexes()

  adminUser = await User.create({
    fullName: 'Dr. Vikram Kulkarni',
    email: 'admin@edusphere.edu',
    password: 'AdminPassword123',
    collegeName: 'EduSphere Central',
    course: 'Administration',
    branch: 'Computer Science',
    academicYear: 'Faculty',
    semester: 1,
    role: 'admin',
    isEmailVerified: true,
    isActive: true,
  })

  studentUser = await User.create({
    fullName: 'Minal Diwate',
    email: 'minal@edusphere.edu',
    password: 'StudentPassword123',
    collegeName: 'PCCOER Pune',
    course: 'B.Tech',
    branch: 'Computer Science',
    academicYear: '2nd Year',
    semester: 4,
    role: 'student',
    isEmailVerified: true,
    isActive: true,
  })

  const adminLogin = await request(app)
    .post('/api/auth/login')
    .send({ email: 'admin@edusphere.edu', password: 'AdminPassword123' })
  adminToken = adminLogin.body.data.accessToken

  const studentLogin = await request(app)
    .post('/api/auth/login')
    .send({ email: 'minal@edusphere.edu', password: 'StudentPassword123' })
  studentToken = studentLogin.body.data.accessToken

  dsaSubject = await Subject.create({
    subjectName: 'Data Structures & Algorithms',
    subjectCode: 'CS201',
    branch: 'Computer Science',
    semester: 4,
    academicYear: '2nd Year',
    description: 'Trees, graphs, and dynamic programming.',
  })

  approvedResource = await Resource.create({
    title: 'AVL Trees & Graph Algorithms Lecture Notes',
    description: 'Complete lecture notes covering AVL rotations, BFS, DFS, and Dijkstra.',
    subject: dsaSubject._id,
    course: 'B.Tech',
    branch: 'Computer Science',
    semester: 4,
    academicYear: '2nd Year',
    category: 'Lecture Notes',
    keywords: ['AVL', 'Dijkstra', 'Graphs'],
    fileUrl: 'https://res.cloudinary.com/demo/raw/upload/dsa.pdf',
    publicId: 'test/dsa-notes',
    fileType: 'PDF',
    fileSize: 120400,
    uploadedBy: adminUser._id,
    status: 'approved',
  })

  pendingResource = await Resource.create({
    title: 'Student Submitted OS Deadlock Notes',
    description: 'Peer-shared deadlock avoidance and Banker algorithm notes.',
    subject: dsaSubject._id,
    course: 'B.Tech',
    branch: 'Computer Science',
    semester: 4,
    academicYear: '2nd Year',
    category: 'Study Materials',
    keywords: ['OS', 'Deadlock'],
    fileUrl: 'https://res.cloudinary.com/demo/raw/upload/os.pdf',
    publicId: 'test/os-notes',
    fileType: 'PDF',
    fileSize: 84000,
    uploadedBy: studentUser._id,
    status: 'pending',
  })

  publishedQuiz = await Quiz.create({
    title: 'DSA Past Paper Mock Quiz',
    subject: dsaSubject._id,
    topic: 'Trees & Graphs',
    description: 'Sample quiz for integration testing.',
    createdBy: adminUser._id,
    isPublished: true,
    questions: [
      {
        questionText: 'Worst-case search complexity in an AVL tree?',
        options: ['O(n)', 'O(log n)', 'O(n log n)', 'O(1)'],
        correctAnswer: 1,
        explanation: 'Balanced height is O(log n).',
        difficulty: 'easy',
      },
      {
        questionText: 'Traversal of BST yielding sorted order?',
        options: ['Pre-order', 'Post-order', 'In-order', 'Level-order'],
        correctAnswer: 2,
        explanation: 'In-order visits Left, Root, Right.',
        difficulty: 'easy',
      },
    ],
  })
})

test.after(async () => {
  await mongoose.disconnect()
  if (mongoServer) await mongoServer.stop()
})

test('1. All 15 Mongoose models are registered with expected collection names', () => {
  const collectionNames = Object.values(mongoose.models).map((m) => m.collection.name)
  const expected = [
    'users',
    'resources',
    'subjects',
    'bookmarks',
    'collections',
    'studytasks',
    'quizzes',
    'quizattempts',
    'notifications',
    'reviews',
    'otps',
    'refreshsessions',
    'resourceviews',
    'announcements',
    'chatconversations',
  ]
  for (const name of expected) {
    assert.ok(collectionNames.includes(name), `Missing collection ${name}`)
  }
  assert.ok(OTP && RefreshSession && Announcement && ChatConversation)
})

test('2. Login creates RefreshSession and rejects student access to admin routes', async () => {
  const sessionsCount = await RefreshSession.countDocuments({ userId: studentUser._id, revokedAt: null })
  assert.ok(sessionsCount >= 1)

  const forbidden = await request(app)
    .get('/api/admin/dashboard')
    .set('Authorization', `Bearer ${studentToken}`)
  assert.equal(forbidden.statusCode, 403)
  assert.equal(forbidden.body.success, false)
})

test('3. Student cannot escalate role via profile update', async () => {
  const res = await request(app)
    .put('/api/user/profile')
    .set('Authorization', `Bearer ${studentToken}`)
    .send({ fullName: 'Minal D.', role: 'admin', isEmailVerified: true })

  assert.equal(res.statusCode, 200)
  const fresh = await User.findById(studentUser._id)
  assert.equal(fresh.role, 'student')
  assert.equal(fresh.fullName, 'Minal D.')
})

test('4. Resource search, filtering, view tracking, and download work on approved resources only', async () => {
  const listRes = await request(app)
    .get('/api/resources?branch=Computer%20Science&semester=4')
    .set('Authorization', `Bearer ${studentToken}`)

  assert.equal(listRes.statusCode, 200)
  assert.equal(listRes.body.data.resources.length, 1)
  assert.equal(listRes.body.data.resources[0]._id, approvedResource._id.toString())

  const searchRes = await request(app)
    .get('/api/resources/search?q=Dijkstra')
    .set('Authorization', `Bearer ${studentToken}`)
  assert.equal(searchRes.statusCode, 200)
  assert.equal(searchRes.body.data.total, 1)

  const detailRes = await request(app)
    .get(`/api/resources/${approvedResource._id}`)
    .set('Authorization', `Bearer ${studentToken}`)
  assert.equal(detailRes.statusCode, 200)
  assert.equal(detailRes.body.data.resource.viewCount, 1)

  const dlRes = await request(app)
    .post(`/api/resources/${approvedResource._id}/download`)
    .set('Authorization', `Bearer ${studentToken}`)
  assert.equal(dlRes.statusCode, 200)
  assert.equal(dlRes.body.data.downloadCount, 1)
})

test('5. Bookmarks & collections enforce uniqueness and safe deletion', async () => {
  const colRes = await request(app)
    .post('/api/bookmarks/collections')
    .set('Authorization', `Bearer ${studentToken}`)
    .send({ collectionName: 'Exam Preparation' })
  assert.equal(colRes.statusCode, 201)
  const collectionId = colRes.body.data.collection._id

  const bmRes = await request(app)
    .post(`/api/bookmarks/${approvedResource._id}`)
    .set('Authorization', `Bearer ${studentToken}`)
    .send({ collectionId })
  assert.equal(bmRes.statusCode, 201)

  // Duplicate bookmark returns existing gracefully without creating duplicate
  const dupRes = await request(app)
    .post(`/api/bookmarks/${approvedResource._id}`)
    .set('Authorization', `Bearer ${studentToken}`)
  assert.equal(dupRes.statusCode, 200)

  const delCol = await request(app)
    .delete(`/api/bookmarks/collections/${collectionId}`)
    .set('Authorization', `Bearer ${studentToken}`)
  assert.equal(delCol.statusCode, 200)

  const bmList = await request(app)
    .get('/api/bookmarks')
    .set('Authorization', `Bearer ${studentToken}`)
  assert.equal(bmList.body.data.bookmarks.length, 1)
  assert.equal(bmList.body.data.bookmarks[0].collectionId, null)
})

test('6. Reviews enforce 1-per-user-per-resource and recalculate resource averageRating', async () => {
  const revRes = await request(app)
    .post(`/api/resources/${approvedResource._id}/reviews`)
    .set('Authorization', `Bearer ${studentToken}`)
    .send({ rating: 5, comment: 'Crystal clear AVL rotation diagrams!' })
  assert.equal(revRes.statusCode, 201)

  const dupRev = await request(app)
    .post(`/api/resources/${approvedResource._id}/reviews`)
    .set('Authorization', `Bearer ${studentToken}`)
    .send({ rating: 4, comment: 'Duplicate attempt' })
  assert.equal(dupRev.statusCode, 409)

  const updatedResource = await Resource.findById(approvedResource._id)
  assert.equal(updatedResource.averageRating, 5)
  assert.equal(updatedResource.totalRatings, 1)
})

test('7. Quizzes strip answers before submission and grade accurately on server', async () => {
  const quizRes = await request(app)
    .get(`/api/quizzes/${publishedQuiz._id}`)
    .set('Authorization', `Bearer ${studentToken}`)
  assert.equal(quizRes.statusCode, 200)
  assert.equal(quizRes.body.data.quiz.questions[0].correctAnswer, undefined)
  assert.equal(quizRes.body.data.quiz.questions[0].explanation, undefined)

  const submitRes = await request(app)
    .post(`/api/quizzes/${publishedQuiz._id}/submit`)
    .set('Authorization', `Bearer ${studentToken}`)
    .send({ answers: [1, 2] })
  assert.equal(submitRes.statusCode, 201)
  assert.equal(submitRes.body.data.score, 2)
  assert.equal(submitRes.body.data.totalQuestions, 2)
  assert.equal(submitRes.body.data.percentage, 100)
})

test('8. Study planner tasks, admin approval + notifications, announcements, and dashboard aggregations work', async () => {
  const taskRes = await request(app)
    .post('/api/study-planner/tasks')
    .set('Authorization', `Bearer ${studentToken}`)
    .send({
      title: 'Revise Graph Shortest Paths',
      subject: dsaSubject._id.toString(),
      dueDate: new Date().toISOString(),
      priority: 'high',
      durationMin: 60,
    })
  assert.equal(taskRes.statusCode, 201)

  const completeRes = await request(app)
    .patch(`/api/study-planner/tasks/${taskRes.body.data.task._id}/complete`)
    .set('Authorization', `Bearer ${studentToken}`)
  assert.equal(completeRes.statusCode, 200)
  assert.equal(completeRes.body.data.task.status, 'completed')

  // Admin approves pending resource -> creates notification for student
  const approveRes = await request(app)
    .patch(`/api/admin/resources/${pendingResource._id}/approve`)
    .set('Authorization', `Bearer ${adminToken}`)
  assert.equal(approveRes.statusCode, 200)
  assert.equal(approveRes.body.data.resource.status, 'approved')

  // Admin broadcasts announcement -> creates notification
  const annRes = await request(app)
    .post('/api/admin/announcements')
    .set('Authorization', `Bearer ${adminToken}`)
    .send({
      title: 'Winter Exam Schedule Published',
      message: 'Check the PYQ Practice Zone for updated papers.',
      targetAudience: 'all',
    })
  assert.equal(annRes.statusCode, 201)

  // Subject deletion blocked when referenced by resources
  const delSubRes = await request(app)
    .delete(`/api/admin/subjects/${dsaSubject._id}`)
    .set('Authorization', `Bearer ${adminToken}`)
  assert.equal(delSubRes.statusCode, 409)

  // Student dashboard aggregation
  const dashRes = await request(app)
    .get('/api/dashboard')
    .set('Authorization', `Bearer ${studentToken}`)
  assert.equal(dashRes.statusCode, 200)
  assert.equal(dashRes.body.data.stats.totalApprovedResources, 2)
  assert.equal(dashRes.body.data.stats.completedTasksCount, 1)
  assert.equal(dashRes.body.data.stats.averageQuizAccuracy, 100)
  assert.ok(dashRes.body.data.recentNotifications.length >= 2)

  // Admin dashboard aggregation
  const adminDash = await request(app)
    .get('/api/admin/dashboard')
    .set('Authorization', `Bearer ${adminToken}`)
  assert.equal(adminDash.statusCode, 200)
  assert.equal(adminDash.body.data.stats.totalStudents, 1)
  assert.equal(adminDash.body.data.stats.approvedResources, 2)
  assert.equal(adminDash.body.data.stats.totalQuizAttempts, 1)
})
