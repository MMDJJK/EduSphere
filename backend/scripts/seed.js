import 'dotenv/config'
import mongoose from 'mongoose'
import { connectDatabase, ensureDatabaseIndexes } from '../config/database.js'
import { User } from '../models/User.js'
import { Subject } from '../models/Subject.js'
import { Resource } from '../models/Resource.js'
import { Quiz } from '../models/Quiz.js'
import { Announcement } from '../models/Announcement.js'

async function seedDatabase() {
  await connectDatabase()
  await ensureDatabaseIndexes()

  const admin = await User.findOne({ role: 'admin' })
  if (!admin) {
    console.error(
      'No administrator account found. Run `npm run create-admin` with ADMIN_EMAIL and ADMIN_PASSWORD first.'
    )
    await mongoose.disconnect()
    process.exit(1)
  }

  const sampleSubjects = [
    {
      subjectName: 'Data Structures & Algorithms',
      subjectCode: 'CS201',
      branch: 'Computer Science',
      semester: 4,
      academicYear: '2nd Year',
      description: '[Sample] Trees, graphs, dynamic programming, and asymptotic algorithm analysis.',
    },
    {
      subjectName: 'Operating Systems',
      subjectCode: 'CS204',
      branch: 'Computer Science',
      semester: 4,
      academicYear: '2nd Year',
      description: '[Sample] Process scheduling, synchronization, deadlocks, and virtual memory.',
    },
    {
      subjectName: 'Database Management Systems',
      subjectCode: 'IT202',
      branch: 'Information Technology',
      semester: 4,
      academicYear: '2nd Year',
      description: '[Sample] Relational algebra, normalization, ACID transactions, and B+ tree indexing.',
    },
    {
      subjectName: 'Computer Networks',
      subjectCode: 'CS301',
      branch: 'Computer Science',
      semester: 5,
      academicYear: '3rd Year',
      description: '[Sample] OSI/TCP-IP layers, CIDR subnetting, routing protocols, and congestion control.',
    },
  ]

  const subjectMap = new Map()
  for (const sub of sampleSubjects) {
    const doc = await Subject.findOneAndUpdate(
      { subjectCode: sub.subjectCode, branch: sub.branch },
      { $setOnInsert: sub },
      { upsert: true, new: true }
    )
    subjectMap.set(sub.subjectCode, doc._id)
  }

  const sampleResources = [
    {
      title: '[Sample] Trees, Graphs & Shortest Path Algorithms — Unit Notes',
      description:
        'Sample lecture notes covering AVL rotations, BFS/DFS, Dijkstra, Bellman-Ford, and Minimum Spanning Trees.',
      subject: subjectMap.get('CS201'),
      course: 'B.Tech',
      branch: 'Computer Science',
      semester: 4,
      academicYear: '2nd Year',
      category: 'Lecture Notes',
      keywords: ['AVL Trees', 'Dijkstra', 'Graphs', 'DSA'],
      fileUrl: 'https://res.cloudinary.com/demo/raw/upload/edusphere-dsa-notes.pdf',
      publicId: 'seed/edusphere-dsa-notes',
      fileType: 'PDF',
      fileSize: 3420000,
      uploadedBy: admin._id,
      status: 'approved',
    },
    {
      title: '[Sample] Operating Systems: Process Scheduling & Virtual Memory Guide',
      description:
        'Sample study material covering FCFS, SJF, Round Robin, Banker’s deadlock avoidance, and demand paging.',
      subject: subjectMap.get('CS204'),
      course: 'B.Tech',
      branch: 'Computer Science',
      semester: 4,
      academicYear: '2nd Year',
      category: 'Study Materials',
      keywords: ['Scheduling', 'Deadlock', 'Paging', 'OS'],
      fileUrl: 'https://res.cloudinary.com/demo/raw/upload/edusphere-os-guide.pdf',
      publicId: 'seed/edusphere-os-guide',
      fileType: 'PDF',
      fileSize: 4100000,
      uploadedBy: admin._id,
      status: 'approved',
    },
    {
      title: '[Sample] Computer Networks End-Semester PYQ Bundle (2021–2025)',
      description:
        'Sample solved previous year question papers with marking keys for subnetting and TCP congestion control.',
      subject: subjectMap.get('CS301'),
      course: 'B.Tech',
      branch: 'Computer Science',
      semester: 5,
      academicYear: '3rd Year',
      category: 'Previous Year Question Papers',
      keywords: ['TCP/IP', 'Subnetting', 'PYQ'],
      fileUrl: 'https://res.cloudinary.com/demo/raw/upload/edusphere-cn-pyq.pdf',
      publicId: 'seed/edusphere-cn-pyq',
      fileType: 'PDF',
      fileSize: 5200000,
      uploadedBy: admin._id,
      status: 'approved',
    },
  ]

  for (const resItem of sampleResources) {
    await Resource.updateOne(
      { publicId: resItem.publicId },
      { $setOnInsert: resItem },
      { upsert: true }
    )
  }

  const existingQuiz = await Quiz.findOne({ title: '[Sample] DSA Past Paper Mock Quiz' })
  if (!existingQuiz) {
    await Quiz.create({
      title: '[Sample] DSA Past Paper Mock Quiz',
      subject: subjectMap.get('CS201'),
      topic: 'AVL Trees & Shortest Paths',
      description: 'Sample timed revision quiz curated from previous year university exam questions.',
      createdBy: admin._id,
      isPublished: true,
      questions: [
        {
          questionText:
            'What is the worst-case time complexity of searching for an element in a balanced AVL tree with n nodes?',
          options: ['O(n)', 'O(log n)', 'O(n log n)', 'O(1)'],
          correctAnswer: 1,
          explanation: 'AVL trees maintain height O(log n), ensuring logarithmic search time.',
          difficulty: 'easy',
        },
        {
          questionText:
            'Which graph algorithm fails to guarantee shortest paths when negative-weight edges are present?',
          options: ['Bellman-Ford', 'Dijkstra', 'Floyd-Warshall', 'Johnson'],
          correctAnswer: 1,
          explanation: 'Dijkstra greedily locks shortest distances assuming non-negative weights.',
          difficulty: 'medium',
        },
        {
          questionText: 'Which traversal of a BST yields keys in sorted ascending order?',
          options: ['Pre-order', 'Post-order', 'In-order', 'Level-order'],
          correctAnswer: 2,
          explanation: 'In-order traversal visits Left -> Root -> Right, yielding sorted keys.',
          difficulty: 'easy',
        },
      ],
    })
  }

  const existingAnnouncement = await Announcement.findOne({
    title: '[Sample] Welcome to EduSphere — Learn Without Limits',
  })
  if (!existingAnnouncement) {
    await Announcement.create({
      title: '[Sample] Welcome to EduSphere — Learn Without Limits',
      message:
        'Sample announcement: Explore semester-wise lecture notes, PYQ practice quizzes, and the Smart Study Planner.',
      createdBy: admin._id,
      targetAudience: 'all',
      isPublished: true,
      publishedAt: new Date(),
    })
  }

  console.log('Seed completed: sample subjects, approved resources, quiz, and announcement ready.')
  await mongoose.disconnect()
}

seedDatabase().catch(async (err) => {
  console.error('Seed failed:', err.message)
  await mongoose.disconnect().catch(() => {})
  process.exit(1)
})
