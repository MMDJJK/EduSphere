import 'dotenv/config'
import mongoose from 'mongoose'
import { connectDatabase, ensureDatabaseIndexes } from '../config/database.js'
import { User } from '../models/User.js'

async function provisionAdmin() {
  const email = (process.env.ADMIN_EMAIL || process.argv[2] || '').trim().toLowerCase()
  const password = process.env.ADMIN_PASSWORD || process.argv[3]
  const fullName = process.env.ADMIN_NAME || 'EduSphere Administrator'

  if (!email || !password || password.length < 8) {
    console.error(
      'Usage: ADMIN_EMAIL=admin@yourdomain.edu ADMIN_PASSWORD=StrongPassword123 npm run create-admin'
    )
    console.error('Or: node scripts/createAdmin.js <email> <password>')
    process.exit(1)
  }

  await connectDatabase()
  await ensureDatabaseIndexes()

  const existing = await User.findOne({ email })
  if (existing) {
    existing.role = 'admin'
    existing.isEmailVerified = true
    existing.isActive = true
    existing.password = password
    await existing.save()
    console.log(`Updated existing user "${email}" to verified admin role.`)
  } else {
    await User.create({
      fullName,
      email,
      password,
      collegeName: 'EduSphere Central Administration',
      course: 'Administration',
      branch: 'Computer Science',
      academicYear: 'Faculty',
      semester: 1,
      role: 'admin',
      isEmailVerified: true,
      isActive: true,
    })
    console.log(`Provisioned new verified administrator account: ${email}`)
  }

  await mongoose.disconnect()
}

provisionAdmin().catch(async (err) => {
  console.error('Failed to provision admin:', err.message)
  await mongoose.disconnect().catch(() => {})
  process.exit(1)
})
