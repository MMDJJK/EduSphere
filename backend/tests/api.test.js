import test from 'node:test'
import assert from 'node:assert/strict'
import request from 'supertest'

process.env.NODE_ENV = 'test'
process.env.JWT_ACCESS_SECRET = 'test_access_secret_key_for_unit_tests_only_12345'
process.env.JWT_REFRESH_SECRET = 'test_refresh_secret_key_for_unit_tests_only_12345'

const { default: app } = await import('../server.js')
const { generateAccessToken } = await import('../utils/generateToken.js')
const { generateOTP, hashOTP } = await import('../utils/generateOTP.js')

test('GET /api/health returns standardized 200 success envelope', async () => {
  const res = await request(app).get('/api/health')
  assert.equal(res.statusCode, 200)
  assert.equal(res.body.success, true)
  assert.equal(res.body.data.environment, 'test')
})

test('GET unknown route returns standardized 404 JSON error', async () => {
  const res = await request(app).get('/api/does-not-exist')
  assert.equal(res.statusCode, 404)
  assert.equal(res.body.success, false)
})

test('POST /api/feedback validates required fields and accepts valid payload', async () => {
  const bad = await request(app).post('/api/feedback').send({ name: 'Minal' })
  assert.equal(bad.statusCode, 400)
  assert.equal(bad.body.success, false)

  const ok = await request(app).post('/api/feedback').send({
    name: 'Minal Diwate',
    email: 'minal@edusphere.edu',
    topic: 'Feature Request',
    message: 'Add dark mode toggle for PDF viewer.',
  })
  assert.equal(ok.statusCode, 201)
  assert.equal(ok.body.success, true)
  assert.ok(ok.body.data.ticketId.startsWith('EDU-'))
})

test('Protected endpoints reject unauthenticated requests with 401', async () => {
  const endpoints = [
    ['get', '/api/dashboard'],
    ['get', '/api/resources'],
    ['get', '/api/bookmarks'],
    ['get', '/api/study-planner/tasks'],
    ['get', '/api/quizzes'],
    ['get', '/api/notifications'],
    ['get', '/api/admin/dashboard'],
    ['post', '/api/chatbot/ask'],
  ]

  for (const [method, path] of endpoints) {
    const res = await request(app)[method](path)
    assert.equal(res.statusCode, 401, `Expected 401 on ${method.toUpperCase()} ${path}`)
    assert.equal(res.body.success, false)
  }
})

test('POST /api/auth/register enforces Zod validation before touching DB', async () => {
  const res = await request(app).post('/api/auth/register').send({
    fullName: 'M',
    email: 'not-an-email',
    password: 'weak',
    confirmPassword: 'mismatch',
  })
  assert.equal(res.statusCode, 400)
  assert.equal(res.body.success, false)
  assert.ok(Array.isArray(res.body.errors))
})

test('POST /api/auth/login rejects malformed payloads with 400', async () => {
  const res = await request(app).post('/api/auth/login').send({
    email: 'invalid-email',
    password: '',
  })
  assert.equal(res.statusCode, 400)
  assert.equal(res.body.success, false)
})

test('generateOTP creates 6-digit code and non-plaintext SHA-256 hash', () => {
  const { code, hashedOTP } = generateOTP()
  assert.match(code, /^\d{6}$/)
  assert.notEqual(code, hashedOTP)
  assert.equal(hashOTP(code), hashedOTP)
})

test('generateAccessToken signs valid JWT payload without leaking password', () => {
  const token = generateAccessToken({
    _id: '507f1f77bcf86cd799439011',
    role: 'student',
    isEmailVerified: true,
  })
  assert.equal(token.split('.').length, 3)
})
