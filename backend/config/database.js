import mongoose from 'mongoose'

export async function connectDatabase(uri = process.env.MONGODB_URI) {
  if (!uri) {
    throw new Error(
      'MONGODB_URI environment variable is required. Configure your MongoDB Atlas connection string in backend/.env.'
    )
  }

  mongoose.set('strictQuery', true)

  const conn = await mongoose.connect(uri, {
    dbName: process.env.MONGODB_DB_NAME || 'edusphere',
    autoIndex: process.env.NODE_ENV !== 'production',
    maxPoolSize: 15,
    serverSelectionTimeoutMS: 10000,
    socketTimeoutMS: 45000,
  })

  return conn
}

export async function ensureDatabaseIndexes() {
  const models = Object.values(mongoose.models)
  await Promise.all(models.map((model) => model.syncIndexes()))
}
