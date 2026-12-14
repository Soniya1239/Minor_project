const jwt = require('jsonwebtoken')
const { Enrollment } = require('../models')
const fail = (status, message) => Object.assign(new Error(message), { status })
const tokenFor = (user) =>
  jwt.sign({ sub: String(user._id) }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  })
const owned = (course, user) =>
  user.role === 'admin' ||
  String(course.instructor?._id || course.instructor) === String(user._id)
const progress = (enrollment, course) => {
  const ids = new Set(
    course.sections.flatMap((s) => s.lessons.map((l) => String(l._id))),
  )
  return ids.size
    ? Math.round(
        (enrollment.completedLessons.filter((id) => ids.has(String(id)))
          .length /
          ids.size) *
          100,
      )
    : 0
}
const enrollmentView = (e) => ({
  ...e.toObject(),
  progressPercent: e.course ? progress(e, e.course) : 0,
})
const enrolled = (student, course) => Enrollment.exists({ student, course })
module.exports = { fail, tokenFor, owned, progress, enrollmentView, enrolled }
