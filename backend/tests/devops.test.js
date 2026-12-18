const { test, before, after } = require('node:test')
const assert = require('node:assert/strict')
const crypto = require('node:crypto')
const mongoose = require('mongoose')
const request = require('supertest')
process.env.JWT_SECRET = 'devops-test-secret-at-least-32-characters'
const app = require('../app')
const { User, Enrollment } = require('../models')

// This file uses its own database so it cannot clash with integration.test.js
const baseUri = process.env.TEST_MONGODB_URI
const ownDb = 'lt_' + crypto.randomBytes(16).toString('hex')

before(async () => {
  if (!baseUri || !/lt_[a-f0-9]{32}(?:\?|$)/.test(baseUri))
    throw new Error(
      'Set TEST_MONGODB_URI to a dedicated database named lt_<32 hex characters>',
    )
  await mongoose.connect(baseUri.replace(/lt_[a-f0-9]{32}/, ownDb))
  await mongoose.connection.dropDatabase()
  await Promise.all([User.createIndexes(), Enrollment.createIndexes()])
})

after(async () => {
  if (mongoose.connection.readyState) {
    try {
      await mongoose.connection.dropDatabase()
    } finally {
      await mongoose.disconnect()
    }
  }
})

const register = (name, role) =>
  request(app)
    .post('/api/auth/register')
    .send({
      name,
      email: `${name}@devops.local`,
      password: 'password123',
      role,
    })

const createCourse = (token, title, isPublished) =>
  request(app)
    .post('/api/courses')
    .set('Authorization', `Bearer ${token}`)
    .send({
      title,
      isPublished,
      sections: [
        { sectionTitle: 'Basics', lessons: [{ title: 'One', content: 'Text' }] },
      ],
    })

test('registers a student and returns a token', async () => {
  const res = await register('newstudent', 'student')
  assert.equal(res.status, 201)
  assert.equal(typeof res.body.token, 'string')
})

test('rejects registration with the admin role', async () => {
  const res = await register('wannabeadmin', 'admin')
  assert.equal(res.status, 400)
})

test('rejects login with a wrong password', async () => {
  await register('loginuser', 'student')
  const res = await request(app)
    .post('/api/auth/login')
    .send({ email: 'loginuser@devops.local', password: 'wrong' })
  assert.equal(res.status, 401)
})

test('public course list shows published courses only', async () => {
  const teacher = (await register('listteacher', 'instructor')).body.token
  assert.equal((await createCourse(teacher, 'Published course', true)).status, 201)
  assert.equal((await createCourse(teacher, 'Draft course', false)).status, 201)
  const res = await request(app).get('/api/courses')
  assert.equal(res.status, 200)
  const titles = res.body.courses.map((c) => c.title)
  assert.ok(titles.includes('Published course'))
  assert.ok(!titles.includes('Draft course'))
})

test('enrolling twice in the same course returns 409', async () => {
  const teacher = (await register('enrollteacher', 'instructor')).body.token
  const student = (await register('enrollstudent', 'student')).body.token
  const course = await createCourse(teacher, 'Enroll course', true)
  const id = course.body.course._id
  const first = await request(app)
    .post(`/api/courses/${id}/enroll`)
    .set('Authorization', `Bearer ${student}`)
  assert.equal(first.status, 201)
  const second = await request(app)
    .post(`/api/courses/${id}/enroll`)
    .set('Authorization', `Bearer ${student}`)
  assert.equal(second.status, 409)
})