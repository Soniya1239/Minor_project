const express = require('express')
const bcrypt = require('bcryptjs')
const jwt = require('jsonwebtoken')
const { User, Course, Enrollment, Quiz, QuizAttempt } = require('../models')
const { auth, roles } = require('../middleware/auth')
const {
  fail,
  tokenFor,
  owned,
  enrollmentView,
  enrolled,
} = require('../utils/helpers')
const router = express.Router()
const wrap = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next)
const getCourse = async (id) => {
  const c = await Course.findById(id)
  if (!c) throw fail(404, 'Course not found')
  return c
}
const manager = async (id, user) => {
  const c = await getCourse(id)
  if (!owned(c, user)) throw fail(403, 'Forbidden')
  return c
}
const fields = (body) =>
  Object.fromEntries(
    [
      'title',
      'description',
      'category',
      'level',
      'thumbnail',
      'sections',
      'isPublished',
    ]
      .filter((k) => Object.hasOwn(body, k))
      .map((k) => [k, body[k]]),
  )
router.post(
  '/auth/register',
  wrap(async (req, res) => {
    const { name, email, password, role = 'student' } = req.body
    if (!['student', 'instructor'].includes(role))
      throw fail(400, 'Invalid registration role')
    if (
      typeof password !== 'string' ||
      password.length < 8 ||
      Buffer.byteLength(password) > 72
    )
      throw fail(400, 'Password must be 8 to 72 bytes')
    const user = await User.create({
      name,
      email,
      password: await bcrypt.hash(password, 12),
      role,
    })
    res
      .status(201)
      .json({
        token: tokenFor(user),
        user: {
          _id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
        },
      })
  }),
)
router.post(
  '/auth/login',
  wrap(async (req, res) => {
    const { email, password } = req.body
    if (typeof email !== 'string' || typeof password !== 'string')
      throw fail(400, 'Email and password are required')
    const user = await User.findOne({
      email: email.toLowerCase().trim(),
    }).select('+password +passwordHash')
    const passwordHash = user?.password || user?.passwordHash
    if (!passwordHash || !(await bcrypt.compare(password, passwordHash)))
      throw fail(401, 'Invalid email or password')
    res.json({
      token: tokenFor(user),
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    })
  }),
)
router.get('/auth/me', auth, (req, res) => res.json({ user: req.user }))
router.get(
  '/courses',
  wrap(async (req, res) => {
    const query = { isPublished: true }
    for (const k of ['category', 'level'])
      if (typeof req.query[k] === 'string' && req.query[k])
        query[k] = req.query[k]
    if (typeof req.query.q === 'string' && req.query.q.trim())
      query.title = {
        $regex: req.query.q.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'),
        $options: 'i',
      }
    const courses = await Course.find(query)
      .select('-sections')
      .populate('instructor', 'name')
      .sort({ createdAt: -1 })
    res.json({ courses })
  }),
)
router.get(
  '/courses/:id',
  wrap(async (req, res) => {
    const c = await Course.findById(req.params.id).populate(
      'instructor',
      'name',
    )
    if (!c || !c.isPublished) throw fail(404, 'Course not found')
    const data = c.toObject()
    let canView = false
    const token = req.headers.authorization?.match(/^Bearer (.+)$/i)?.[1]
    if (token) {
      try {
        const payload = jwt.verify(token, process.env.JWT_SECRET)
        const user = await User.findById(payload.sub)
        if (user)
          canView =
            owned(c, user) ||
            (user.role === 'student' &&
              Boolean(await enrolled(user._id, c._id)))
      } catch {
        /* Public preview remains available. */
      }
    }
    if (!canView)
      data.sections = data.sections.map((s) => ({
        ...s,
        lessons: s.lessons.map(({ content: _content, videoUrl: _videoUrl, ...l }) => l),
      }))
    res.json({ course: data })
  }),
)
router.post(
  '/courses',
  auth,
  roles('instructor', 'admin'),
  wrap(async (req, res) => {
    const c = await Course.create({
      ...fields(req.body),
      instructor: req.user._id,
    })
    res.status(201).json({ course: c })
  }),
)
const update = wrap(async (req, res) => {
  const c = await manager(req.params.id, req.user)
  c.set(fields(req.body))
  await c.save()
  res.json({ course: c })
})
router.put('/courses/:id', auth, roles('instructor', 'admin'), update)
router.patch('/courses/:id', auth, roles('instructor', 'admin'), update)
router.post(
  '/courses/:id/enroll',
  auth,
  roles('student'),
  wrap(async (req, res) => {
    const c = await getCourse(req.params.id)
    if (!c.isPublished) throw fail(404, 'Course not found')
    const e = await Enrollment.create({ student: req.user._id, course: c._id })
    await e.populate('course')
    res.status(201).json({ enrollment: enrollmentView(e) })
  }),
)
router.get(
  '/enrollments',
  auth,
  roles('student'),
  wrap(async (req, res) => {
    const list = await Enrollment.find({ student: req.user._id }).populate({
      path: 'course',
      populate: { path: 'instructor', select: 'name' },
    })
    res.json({ enrollments: list.filter((e) => e.course).map(enrollmentView) })
  }),
)
router.put(
  '/enrollments/:id/complete-lesson',
  auth,
  roles('student'),
  wrap(async (req, res) => {
    const e = await Enrollment.findOne({
      _id: req.params.id,
      student: req.user._id,
    }).populate('course')
    if (!e || !e.course) throw fail(404, 'Enrollment not found')
    const lessonId = req.body.lessonId
    if (
      !e.course.sections.some((s) =>
        s.lessons.some((l) => String(l._id) === String(lessonId)),
      )
    )
      throw fail(400, 'Lesson does not belong to course')
    if (!e.completedLessons.some((id) => String(id) === String(lessonId)))
      e.completedLessons.push(lessonId)
    e.lastLessonId = lessonId
    await e.save()
    res.json({ enrollment: enrollmentView(e) })
  }),
)
router.get(
  '/instructor/courses',
  auth,
  roles('instructor', 'admin'),
  wrap(async (req, res) =>
    res.json({
      courses: await Course.find(
        req.user.role === 'admin' ? {} : { instructor: req.user._id },
      )
        .populate('instructor', 'name')
        .sort({ createdAt: -1 }),
    }),
  ),
)
router.get(
  '/instructor/courses/:id',
  auth,
  roles('instructor', 'admin'),
  wrap(async (req, res) =>
    res.json({ course: await manager(req.params.id, req.user) }),
  ),
)
router.get(
  '/instructor/courses/:id/students',
  auth,
  roles('instructor', 'admin'),
  wrap(async (req, res) => {
    const c = await manager(req.params.id, req.user)
    const list = await Enrollment.find({ course: c._id })
      .populate('student', 'name email')
      .populate('course')
    const attempts = await QuizAttempt.find({ course: c._id }).sort({
      percentage: -1,
    })
    res.json({
      students: list
        .filter((e) => e.student)
        .map((e) => ({
          student: e.student,
          progressPercent: enrollmentView(e).progressPercent,
          bestScore:
            attempts.find((a) => String(a.student) === String(e.student._id)) ||
            null,
        })),
    })
  }),
)
router.post(
  '/quizzes',
  auth,
  roles('instructor', 'admin'),
  wrap(async (req, res) => {
    const c = await manager(req.body.courseId, req.user)
    const q = await Quiz.create({
      course: c._id,
      title: req.body.title,
      questions: req.body.questions,
    })
    c.quiz = q._id
    await c.save()
    res
      .status(201)
      .json({ quiz: { _id: q._id, title: q.title, course: q.course } })
  }),
)
const quizAccess = async (id, user) => {
  const q = await Quiz.findById(id)
  if (!q) throw fail(404, 'Quiz not found')
  const c = await getCourse(q.course)
  if (
    user.role === 'student'
      ? !(await enrolled(user._id, c._id))
      : !owned(c, user)
  )
    throw fail(403, 'Forbidden')
  return q
}
router.get(
  '/quizzes/:id',
  auth,
  wrap(async (req, res) => {
    const q = await quizAccess(req.params.id, req.user)
    const result = q.toObject()
    result.questions = result.questions.map(
      ({ correctIndex: _correctIndex, ...question }) => question,
    )
    res.json({ quiz: result })
  }),
)
router.get(
  '/quizzes/:id/attempts',
  auth,
  roles('student'),
  wrap(async (req, res) => {
    await quizAccess(req.params.id, req.user)
    res.json({
      attempts: await QuizAttempt.find({
        quiz: req.params.id,
        student: req.user._id,
      }).sort({ createdAt: -1 }),
    })
  }),
)
router.post(
  '/quizzes/:id/attempt',
  auth,
  roles('student'),
  wrap(async (req, res) => {
    const q = await quizAccess(req.params.id, req.user)
    const { answers } = req.body
    if (
      !Array.isArray(answers) ||
      answers.length !== q.questions.length ||
      answers.some(
        (a, i) =>
          !Number.isInteger(a) || a < 0 || a >= q.questions[i].options.length,
      )
    )
      throw fail(400, 'Provide a valid answer for every question')
    const results = q.questions.map((question, i) => ({
      questionIndex: i,
      selectedIndex: answers[i],
      correctIndex: question.correctIndex,
      isCorrect: answers[i] === question.correctIndex,
    }))
    const score = results.filter((r) => r.isCorrect).length
    const total = results.length
    const percentage = Math.round((score / total) * 100)
    const attempt = await QuizAttempt.create({
      quiz: q._id,
      course: q.course,
      student: req.user._id,
      answers,
      score,
      total,
      percentage,
      results,
    })
    res
      .status(201)
      .json({ _id: attempt._id, score, total, percentage, results })
  }),
)
module.exports = router
