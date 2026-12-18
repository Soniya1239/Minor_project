const test = require('node:test')
const assert = require('node:assert/strict')
const bcrypt = require('bcryptjs')
const request = require('supertest')
const { User } = require('../models')

process.env.JWT_SECRET = 'test-secret-with-at-least-32-characters'
const app = require('../app')

test('login supports legacy hashes and rejects missing or incorrect passwords', async (t) => {
  const original = User.findOne
  t.after(() => { User.findOne = original })
  const hash = await bcrypt.hash('correct-password', 4)
  let user = { _id: '507f1f77bcf86cd799439011', name: 'Test', email: 'test@example.com', role: 'student', passwordHash: hash }
  User.findOne = () => ({ select: async () => user })
  const login = password => request(app).post('/api/auth/login').send({ email: 'test@example.com', password })
  assert.equal((await login('correct-password')).status, 200)
  assert.equal((await login('wrong-password')).status, 401)
  user = { ...user, passwordHash: undefined }
  assert.equal((await login('wrong-password')).status, 401)
  user = { ...user, password: hash }
  assert.equal((await login('correct-password')).status, 200)
})
