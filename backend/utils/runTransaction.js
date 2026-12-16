import mongoose from 'mongoose'

/**
 * Executes multi-document database mutations inside a MongoDB ACID transaction
 * when running against a replica set / MongoDB Atlas cluster, and gracefully falls
 * back to sequential execution on standalone MongoDB instances without replica sets.
 */
export async function runInTransaction(work) {
  const session = await mongoose.startSession()
  try {
    let result
    await session.withTransaction(async () => {
      result = await work(session)
    })
    return result
  } catch (err) {
    const msg = String(err?.message || '')
    const isStandaloneUnsupported =
      err?.code === 20 ||
      err?.codeName === 'IllegalOperation' ||
      msg.includes('Transaction numbers are only allowed on a replica set member')

    if (isStandaloneUnsupported) {
      return work(null)
    }
    throw err
  } finally {
    await session.endSession()
  }
}
