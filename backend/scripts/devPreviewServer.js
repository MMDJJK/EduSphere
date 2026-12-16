import dotenv from 'dotenv'
import path from 'path'
import { fileURLToPath } from 'url'
import { MongoMemoryServer } from 'mongodb-memory-server'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
dotenv.config({ path: path.resolve(__dirname, '../.env') })

import { connectDatabase, ensureDatabaseIndexes } from '../config/database.js'
import { User } from '../models/User.js'
import { Subject } from '../models/Subject.js'
import { Resource } from '../models/Resource.js'
import { Quiz } from '../models/Quiz.js'
import { Announcement } from '../models/Announcement.js'
import app from '../server.js'

async function startLocalFullStack() {
  let uri = process.env.MONGODB_URI
  let memServer = null

  const useMemory = !uri || uri.includes('127.0.0.1') || uri.includes('<db_user>')
  if (useMemory) {
    memServer = await MongoMemoryServer.create({
      instance: { dbName: 'edusphere' },
    })
    uri = memServer.getUri()
    console.log('Started local MongoDB instance for EduSphere:', uri)
  }

  await connectDatabase(uri)
  await ensureDatabaseIndexes()

  // Ensure sample subjects, resources, quiz, and announcement exist for immediate testing
  let admin = await User.findOne({ role: 'admin' })
  if (!admin && process.env.ADMIN_EMAIL && process.env.ADMIN_PASSWORD) {
    admin = await User.create({
      fullName: 'EduSphere Administrator',
      email: process.env.ADMIN_EMAIL,
      password: process.env.ADMIN_PASSWORD,
      collegeName: 'EduSphere Central',
      course: 'Administration',
      branch: 'Computer Science',
      academicYear: 'Faculty',
      semester: 1,
      role: 'admin',
      isEmailVerified: true,
      isActive: true,
    })
  }

  if (admin) {
    const sub = await Subject.findOneAndUpdate(
      { subjectCode: 'CS201', branch: 'Computer Science' },
      {
        $setOnInsert: {
          subjectName: 'Data Structures & Algorithms',
          subjectCode: 'CS201',
          branch: 'Computer Science',
          semester: 4,
          academicYear: '2nd Year',
          description: '[Sample] Trees, graphs, and dynamic programming.',
        },
      },
      { upsert: true, new: true }
    )

    await Resource.updateOne(
      { publicId: 'seed/edusphere-dsa-notes' },
      {
        $setOnInsert: {
          title: '[Sample] Trees, Graphs & Shortest Path Algorithms',
          description: 'Sample lecture notes on AVL rotations, BFS/DFS, and Dijkstra.',
          subject: sub._id,
          course: 'B.Tech',
          branch: 'Computer Science',
          semester: 4,
          academicYear: '2nd Year',
          category: 'Lecture Notes',
          keywords: ['AVL', 'Dijkstra', 'Graphs'],
          fileUrl: 'https://res.cloudinary.com/demo/raw/upload/edusphere-dsa-notes.pdf',
          publicId: 'seed/edusphere-dsa-notes',
          fileType: 'PDF',
          fileSize: 3420000,
          uploadedBy: admin._id,
          status: 'approved',
        },
      },
      { upsert: true }
    )

    const quizExists = await Quiz.findOne({ title: '[Sample] DSA Past Paper Mock Quiz' })
    if (!quizExists) {
      await Quiz.create({
        title: '[Sample] DSA Past Paper Mock Quiz',
        subject: sub._id,
        topic: 'AVL Trees & Graphs',
        description: 'Sample timed revision quiz.',
        createdBy: admin._id,
        isPublished: true,
        questions: [
          {
            questionText: 'What is the worst-case search complexity in a balanced AVL tree?',
            options: ['O(n)', 'O(log n)', 'O(n log n)', 'O(1)'],
            correctAnswer: 1,
            explanation: 'AVL height is O(log n).',
            difficulty: 'easy',
          },
        ],
      })
    }

    const annExists = await Announcement.findOne({ title: '[Sample] Welcome to EduSphere' })
    if (!annExists) {
      await Announcement.create({
        title: '[Sample] Welcome to EduSphere',
        message: 'Explore structured notes, PYQs, and study planning tools.',
        createdBy: admin._id,
        targetAudience: 'all',
        isPublished: true,
        publishedAt: new Date(),
      })
    }
  }

  const port = Number(process.env.PORT || 5000)
  const server = app.listen(port, () => {
    console.log(`EduSphere Backend listening on http://localhost:${port}`)
  })

  const shutdown = async () => {
    server.close()
    if (memServer) await memServer.stop()
    process.exit(0)
  }
  process.on('SIGINT', shutdown)
  process.on('SIGTERM', shutdown)
}

startLocalFullStack().catch((err) => {
  console.error('Failed to start EduSphere full-stack backend:', err)
  process.exit(1)
})
