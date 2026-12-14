require('dotenv').config()
const mongoose = require('mongoose')
const bcrypt = require('bcryptjs')
const { User, Course, Quiz, Enrollment } = require('../models')
async function main() {
  if (
    process.env.NODE_ENV !== 'development' ||
    !process.env.MONGODB_URI ||
    !process.env.SEED_PASSWORD ||
    process.env.SEED_PASSWORD.length < 8 ||
    Buffer.byteLength(process.env.SEED_PASSWORD) > 72
  )
    throw new Error(
      'Set NODE_ENV=development, MONGODB_URI and SEED_PASSWORD (8?72 bytes).',
    )
  await mongoose.connect(process.env.MONGODB_URI)
  const hash = await bcrypt.hash(process.env.SEED_PASSWORD, 12)
  const accounts = [
    { name: 'Demo Admin', email: 'admin@learnhub.local', role: 'admin' },
    ...Array.from({ length: 2 }, (_, i) => ({
      name: `Demo Instructor ${i + 1}`,
      email: `instructor${i + 1}@learnhub.local`,
      role: 'instructor',
    })),
    ...Array.from({ length: 5 }, (_, i) => ({
      name: `Demo Student ${i + 1}`,
      email: `student${i + 1}@learnhub.local`,
      role: 'student',
    })),
  ]
  const users = []
  for (const account of accounts) {
    let u = await User.findOne({ email: account.email })
    if (!u) u = await User.create({ ...account, password: hash })
    users.push(u)
  }
  for (let i = 1; i <= 5; i++) {
    const title = `LearnHub Demo Course ${i}`
    const instructor = users[1 + ((i - 1) % 2)]
    let c = await Course.findOne({ title, instructor: instructor._id })
    if (!c)
      c = await Course.create({
        title,
        description: 'Explore the fundamentals with practical lessons.',
        category: 'Development',
        level: 'Beginner',
        isPublished: true,
        instructor: instructor._id,
        sections: [
          {
            sectionTitle: 'Getting started',
            order: 0,
            lessons: [
              {
                title: 'Introduction',
                content: 'Welcome to this course.',
                order: 0,
              },
              {
                title: 'Core concepts',
                content: 'Practice the concepts in this lesson.',
                order: 1,
              },
            ],
          },
        ],
      })
    if (!c.quiz) {
      const q = await Quiz.create({
        course: c._id,
        title: `${title} Quiz`,
        questions: [
          {
            text: 'What is the first step in learning?',
            options: ['Practice', 'Give up', 'Skip lessons', 'Ignore feedback'],
            correctIndex: 0,
          },
        ],
      })
      c.quiz = q._id
      await c.save()
    }
    await Enrollment.updateOne(
      { student: users[2 + i]._id, course: c._id },
      { $setOnInsert: { student: users[2 + i]._id, course: c._id } },
      { upsert: true },
    )
  }
  console.log(
    'Demo data ready. Demo accounts use SEED_PASSWORD supplied on their first creation.',
  )
}
main()
  .catch((e) => {
    console.error(e.message)
    process.exitCode = 1
  })
  .finally(() => mongoose.disconnect())
