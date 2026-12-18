require('dotenv').config()
const mongoose = require('mongoose')
const { Course, Quiz, User } = require('../models')
const courses = require('./course-content')

async function main() {
  if (process.env.NODE_ENV !== 'development' || !process.env.MONGODB_URI)
    throw new Error('Set NODE_ENV=development and MONGODB_URI.')
  await mongoose.connect(process.env.MONGODB_URI)
  const instructor = await User.findOne({
    email: 'instructor1@learnhub.local',
    role: 'instructor',
  })
  if (!instructor)
    throw new Error('Demo instructor 1 is required before adding courses.')

  for (const data of courses) {
    let course = await Course.findOne({ title: data.title })
    if (!course) {
      course = new Course({
        title: data.title,
        description: data.description,
        category: data.category,
        level: data.level,
        thumbnail: data.thumbnail,
        instructor: instructor._id,
        isPublished: true,
        sections: [],
      })
      await course.validate()
      const now = new Date()
      const slug = data.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
      // The connected database may have a legacy unique slug index.
      await Course.collection.insertOne({
        ...course.toObject(),
        slug,
        createdAt: now,
        updatedAt: now,
      })
      course.isNew = false
    }
    for (const [sectionTitle, ...lessons] of data.sections) {
      if (course.sections.some((section) => section.sectionTitle === sectionTitle))
        continue
      course.sections.push({
        sectionTitle,
        order: course.sections.length,
        lessons: lessons.map(([title, content], order) => ({ title, content, order })),
      })
    }
    for (const section of course.sections)
      for (const lesson of section.lessons)
        if (!lesson.videoUrl) lesson.videoUrl = data.videoUrl
    if (!course.quiz) {
      const quiz = await Quiz.create({
        course: course._id,
        title: `${data.title} Quiz`,
        questions: data.questions.map(([text, options, correctIndex]) => ({
          text, options, correctIndex,
        })),
      })
      course.quiz = quiz._id
    }
    await course.save()
    console.log(`${course.title}: ${course.sections.length} sections, quiz ready`)
  }
}
main()
  .catch((error) => {
    console.error(error.message)
    process.exitCode = 1
  })
  .finally(() => mongoose.disconnect())
