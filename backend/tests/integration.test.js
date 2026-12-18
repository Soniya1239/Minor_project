const { test, before, after } = require('node:test')
const assert = require('node:assert/strict')
const mongoose = require('mongoose')
const request = require('supertest')
const bcrypt = require('bcryptjs')
process.env.JWT_SECRET = 'integration-test-secret-at-least-32-characters'
const app = require('../app')
const { User, Course, Enrollment } = require('../models')
const uri = process.env.TEST_MONGODB_URI
before(async () => {
  if (!uri || !/lt_[a-f0-9]{32}(?:\?|$)/.test(uri))
    throw new Error(
      'Set TEST_MONGODB_URI to a dedicated database named lt_<32 hex characters>',
    )
  await mongoose.connect(uri)
  await mongoose.connection.dropDatabase()
  await Promise.all([User.createIndexes(), Enrollment.createIndexes()])
  // Some existing databases have a legacy unique slug index.
  await Course.collection.createIndex({ slug: 1 }, { unique: true })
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
test('authentication, authorization, course, enrollment and quiz flow', async () => {
  const register = async (name, role) => {
    const r = await request(app)
      .post('/api/auth/register')
      .send({
        name,
        email: `${name}@test.local`,
        password: 'password123',
        role,
      })
    assert.equal(r.status, 201)
    return r.body.token
  }
  assert.equal(
    (
      await request(app)
        .post('/api/auth/register')
        .send({
          name: 'admin',
          email: 'admin@test.local',
          password: 'password123',
          role: 'admin',
        })
    ).status,
    400,
  )
  const teacher = await register('teacher', 'instructor'),
    other = await register('other', 'instructor'),
    student = await register('student', 'student')
  assert.equal(
    (
      await request(app)
        .post('/api/auth/login')
        .send({ email: 'student@test.local', password: 'wrong' })
    ).status,
    401,
  )
  const created = await request(app)
    .post('/api/courses')
    .set('Authorization', `Bearer ${teacher}`)
    .send({
      title: 'Test course',
      isPublished: true,
      sections: [
        {
          sectionTitle: 'Basics',
          lessons: [{ title: 'One', content: 'Secret' }, { title: 'Two' }],
        },
      ],
    })
  assert.equal(created.status, 201)
  const secondCourse = await request(app)
    .post('/api/courses')
    .set('Authorization', `Bearer ${teacher}`)
    .send({ title: 'Another test course', isPublished: true })
  assert.equal(secondCourse.status, 201)
  const id = created.body.course._id,
    lesson = created.body.course.sections[0].lessons[0]._id
  assert.equal(
    (
      await request(app)
        .patch(`/api/courses/${id}`)
        .set('Authorization', `Bearer ${other}`)
        .send({ title: 'Hijack' })
    ).status,
    403,
  )
  assert.equal(
    (await request(app).get(`/api/courses/${id}`)).body.course.sections[0]
      .lessons[0].content,
    undefined,
  )
  const quiz = await request(app)
    .post('/api/quizzes')
    .set('Authorization', `Bearer ${teacher}`)
    .send({
      courseId: id,
      title: 'Quiz',
      questions: [
        { text: 'Question?', options: ['Yes', 'No'], correctIndex: 1 },
      ],
    })
  assert.equal(quiz.status, 201)
  const qid = quiz.body.quiz._id
  assert.equal(
    (
      await request(app)
        .get(`/api/quizzes/${qid}`)
        .set('Authorization', `Bearer ${student}`)
    ).status,
    403,
  )
  const e = await request(app)
    .post(`/api/courses/${id}/enroll`)
    .set('Authorization', `Bearer ${student}`)
  assert.equal(e.status, 201)
  assert.equal(
    (
      await request(app)
        .post(`/api/courses/${id}/enroll`)
        .set('Authorization', `Bearer ${student}`)
    ).status,
    409,
  )
  assert.equal(
    (
      await request(app)
        .get(`/api/courses/${id}`)
        .set('Authorization', `Bearer ${student}`)
    ).body.course.sections[0].lessons[0].content,
    'Secret',
  )
  const completed = await request(app)
    .put(`/api/enrollments/${e.body.enrollment._id}/complete-lesson`)
    .set('Authorization', `Bearer ${student}`)
    .send({ lessonId: lesson })
  assert.equal(completed.body.enrollment.progressPercent, 50)
  assert.equal(
    (
      await request(app)
        .get('/api/enrollments')
        .set('Authorization', `Bearer ${student}`)
    ).body.enrollments[0].progressPercent,
    50,
  )
  assert.equal(
    (
      await request(app)
        .get(`/api/quizzes/${qid}`)
        .set('Authorization', `Bearer ${student}`)
    ).body.quiz.questions[0].correctIndex,
    undefined,
  )
  const result = await request(app)
    .post(`/api/quizzes/${qid}/attempt`)
    .set('Authorization', `Bearer ${student}`)
    .send({ answers: [1] })
  assert.equal(result.body.percentage, 100)
  assert.equal(result.body.results[0].correctIndex, 1)
  assert.equal(
    (
      await request(app)
        .get(`/api/quizzes/${qid}/attempts`)
        .set('Authorization', `Bearer ${student}`)
    ).body.attempts.length,
    1,
  )
  assert.equal(
    (
      await request(app)
        .get(`/api/instructor/courses/${id}/students`)
        .set('Authorization', `Bearer ${teacher}`)
    ).body.students[0].bestScore.percentage,
    100,
  )
})

test('student, instructor and admin management flows', async () => {
  const adminPassword = 'Admin-password-123'
  await User.create({
    name: 'Test admin', email: 'admin@test.local', role: 'admin',
    password: await bcrypt.hash(adminPassword, 4),
  })
  const register = async (name, role) => {
    const response = await request(app).post('/api/auth/register').send({
      name, email: `${name}@roles.test`, role, password: 'password123',
    })
    assert.equal(response.status, 201)
    return response.body.token
  }
  const instructor = await register('owner', 'instructor')
  const other = await register('other-owner', 'instructor')
  const student = await register('learner', 'student')
  const adminLogin = await request(app).post('/api/auth/login').send({
    email: 'admin@test.local', password: adminPassword,
  })
  assert.equal(adminLogin.status, 200)
  const admin = adminLogin.body.token
  const call = (method, path, token) => request(app)[method](path).set('Authorization', `Bearer ${token}`)
  assert.equal((await request(app).post('/api/auth/register').send({
    name: 'Duplicate', email: 'learner@roles.test', role: 'student', password: 'password123',
  })).status, 409)

  for (const token of [student, instructor, admin])
    assert.equal((await call('get', '/api/auth/me', token)).status, 200)
  assert.equal((await request(app).get('/api/auth/me')).status, 401)
  assert.equal((await call('post', '/api/courses', student).send({ title: 'Denied' })).status, 403)

  const draft = await call('post', '/api/courses', instructor).send({
    title: 'Roles course', category: 'Testing', level: 'Beginner', isPublished: false,
    sections: [{ sectionTitle: 'Basics', lessons: [
      { title: 'First', content: 'Private lesson', videoUrl: 'https://www.youtube.com/watch?v=u6gSSpfsoOQ' },
      { title: 'Second', content: 'More content' },
    ] }],
  })
  assert.equal(draft.status, 201)
  const id = draft.body.course._id
  const lessons = draft.body.course.sections[0].lessons
  assert.equal((await request(app).get(`/api/courses/${id}`)).status, 404)
  assert.equal((await call('get', `/api/instructor/courses/${id}`, instructor)).status, 200)
  assert.equal((await call('get', `/api/instructor/courses/${id}`, other)).status, 403)
  assert.equal((await call('post', `/api/courses/${id}/enroll`, student)).status, 404)
  assert.equal((await call('get', '/api/instructor/courses', student)).status, 403)
  const adminCourse = await call('post', '/api/courses', admin).send({ title: 'Admin course' })
  assert.equal(adminCourse.status, 201)
  assert.ok((await call('get', '/api/instructor/courses', admin)).body.courses.some(c => c._id === id))
  assert.equal((await call('get', `/api/instructor/courses/${id}/students`, other)).status, 403)

  const edited = await call('put', `/api/courses/${id}`, instructor).send({
    description: 'Updated description', isPublished: true,
  })
  assert.equal(edited.status, 200)
  assert.equal(edited.body.course.description, 'Updated description')
  const filtered = await request(app).get('/api/courses').query({ q: 'Roles', category: 'Testing', level: 'Beginner' })
  assert.ok(filtered.body.courses.some(c => c._id === id))
  const preview = await request(app).get(`/api/courses/${id}`)
  assert.equal(preview.body.course.sections[0].lessons[0].videoUrl, undefined)
  const enrolled = await call('post', `/api/courses/${id}/enroll`, student)
  assert.equal(enrolled.status, 201)
  const enrollmentId = enrolled.body.enrollment._id
  const details = await call('get', `/api/courses/${id}`, student)
  assert.equal(details.body.course.sections[0].lessons[0].content, 'Private lesson')
  assert.ok(details.body.course.sections[0].lessons[0].videoUrl)
  assert.equal((await call('put', `/api/enrollments/${enrollmentId}/complete-lesson`, student).send({ lessonId: 'invalid' })).status, 400)
  for (const lesson of lessons)
    assert.equal((await call('put', `/api/enrollments/${enrollmentId}/complete-lesson`, student).send({ lessonId: lesson._id })).status, 200)
  const enrollments = await call('get', '/api/enrollments', student)
  assert.equal(enrollments.body.enrollments.find(e => e._id === enrollmentId).progressPercent, 100)

  const quiz = await call('post', '/api/quizzes', instructor).send({
    courseId: id, title: 'Roles quiz', questions: [{ text: 'Select yes', options: ['Yes', 'No'], correctIndex: 0 }],
  })
  assert.equal(quiz.status, 201)
  const quizId = quiz.body.quiz._id
  assert.equal((await call('post', `/api/quizzes/${quizId}/attempt`, student).send({ answers: [] })).status, 400)
  const attempt = await call('post', `/api/quizzes/${quizId}/attempt`, student).send({ answers: [0] })
  assert.equal(attempt.status, 201)
  assert.equal(attempt.body.percentage, 100)
  assert.equal((await call('get', `/api/quizzes/${quizId}/attempts`, student)).body.attempts.length, 1)
  const roster = await call('get', `/api/instructor/courses/${id}/students`, instructor)
  assert.equal(roster.body.students[0].progressPercent, 100)
  assert.equal(roster.body.students[0].bestScore.percentage, 100)
  assert.equal((await call('get', `/api/instructor/courses/${id}/students`, admin)).status, 200)
  assert.equal((await call('post', '/api/quizzes', admin).send({
    courseId: id, title: 'Admin quiz', questions: [{ text: 'Choose', options: ['Yes', 'No'], correctIndex: 0 }],
  })).status, 201)
  assert.equal((await call('patch', `/api/courses/${id}`, admin).send({ isPublished: false })).status, 200)
  assert.equal((await request(app).get(`/api/courses/${id}`)).status, 404)
  assert.equal((await call('patch', `/api/courses/${id}`, admin).send({ isPublished: true })).status, 200)
})
