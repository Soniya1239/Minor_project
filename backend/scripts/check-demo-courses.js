require('dotenv').config()
const assert = require('node:assert/strict')
const mongoose = require('mongoose')
const jwt = require('jsonwebtoken')
const expected = require('./course-content')

async function main() {
  await mongoose.connect(process.env.MONGODB_URI)
  const admin = await mongoose.connection.db.collection('users').findOne({
    email: 'admin@learnhub.local',
    role: 'admin',
  })
  assert.ok(admin, 'Admin not found')
  const token = jwt.sign({ sub: String(admin._id) }, process.env.JWT_SECRET, {
    expiresIn: '5m',
  })
  const get = async (path) => {
    const response = await fetch(`http://localhost:5000/api${path}`, {
      headers: { Authorization: `Bearer ${token}` },
    })
    assert.equal(response.status, 200, `${path}: HTTP ${response.status}`)
    return response.json()
  }
  const { courses } = await get('/courses')
  for (const item of expected) {
    const matches = courses.filter((course) => course.title === item.title)
    assert.equal(matches.length, 1, `${item.title}: expected one published course`)
    const { course } = await get(`/courses/${matches[0]._id}`)
    for (const [title, ...lessons] of item.sections) {
      const matching = course.sections.filter((section) => section.sectionTitle === title)
      assert.equal(matching.length, 1, `${item.title}: section ${title}`)
      for (const [lessonTitle] of lessons) {
        const lesson = matching[0].lessons.find((entry) => entry.title === lessonTitle)
        assert.ok(lesson?.content, `${item.title}: missing content for ${lessonTitle}`)
        assert.ok(lesson.videoUrl, `${item.title}: missing video for ${lessonTitle}`)
      }
    }
    assert.ok(course.quiz, `${item.title}: missing quiz`)
    const { quiz } = await get(`/quizzes/${course.quiz}`)
    assert.ok(quiz.questions.length >= 2, `${item.title}: missing quiz questions`)
    assert.ok(
      quiz.questions.every((question) => !Object.hasOwn(question, 'correctIndex')),
      'Quiz exposes answers',
    )
    console.log(`Verified: ${item.title} (${course.sections.length} sections, ${quiz.questions.length} questions)`)
  }
}
main()
  .catch((error) => {
    console.error(error.message)
    process.exitCode = 1
  })
  .finally(() => mongoose.disconnect())
