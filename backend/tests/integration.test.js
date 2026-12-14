const { test, before, after } = require('node:test')
const assert = require('node:assert/strict')
const mongoose = require('mongoose')
const request = require('supertest')
process.env.JWT_SECRET = 'integration-test-secret-at-least-32-characters'
const app = require('../app')
const { User, Enrollment } = require('../models')
const uri = process.env.TEST_MONGODB_URI
before(async () => {
  if (!uri || !/lt_[a-f0-9]{32}(?:\?|$)/.test(uri))
    throw new Error(
      'Set TEST_MONGODB_URI to a dedicated database named lt_<32 hex characters>',
    )
  await mongoose.connect(uri)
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
