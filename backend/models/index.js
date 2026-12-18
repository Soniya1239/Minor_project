const mongoose = require('mongoose')
const { randomUUID } = require('node:crypto')
const { Schema } = mongoose
const user = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      match: /^\S+@\S+\.\S+$/,
    },
    password: { type: String, required: true, select: false },
    passwordHash: { type: String, select: false },
    role: {
      type: String,
      enum: ['student', 'instructor', 'admin'],
      default: 'student',
    },
  },
  { timestamps: true },
)
const lesson = new Schema({
  title: { type: String, required: true, trim: true },
  videoUrl: { type: String, default: '' },
  content: { type: String, default: '' },
  order: Number,
})
const section = new Schema({
  sectionTitle: { type: String, required: true },
  order: Number,
  lessons: [lesson],
})
const course = new Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 200 },
    slug: { type: String, default: () => randomUUID() },
    description: { type: String, default: '' },
    category: { type: String, default: '' },
    level: {
      type: String,
      enum: ['Beginner', 'Intermediate', 'Advanced'],
      default: 'Beginner',
    },
    thumbnail: { type: String, default: 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=800&q=80' },
    instructor: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    isPublished: { type: Boolean, default: false },
    sections: [section],
    quiz: { type: Schema.Types.ObjectId, ref: 'Quiz' },
  },
  { timestamps: true },
)
course.index({ isPublished: 1, category: 1, level: 1 })
const enrollment = new Schema(
  {
    student: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    course: { type: Schema.Types.ObjectId, ref: 'Course', required: true },
    completedLessons: [{ type: Schema.Types.ObjectId }],
    lastLessonId: Schema.Types.ObjectId,
  },
  { timestamps: true },
)
enrollment.index({ student: 1, course: 1 }, { unique: true })
const question = new Schema({
  text: { type: String, required: true, trim: true },
  options: {
    type: [String],
    validate: (v) =>
      v.length >= 2 &&
      v.length <= 6 &&
      v.every((x) => typeof x === 'string' && x.trim()),
  },
  correctIndex: {
    type: Number,
    required: true,
    validate: { validator: Number.isInteger },
  },
})
question.pre('validate', function () {
  if (this.correctIndex < 0 || this.correctIndex >= this.options.length)
    this.invalidate('correctIndex', 'Invalid correct option')
})
const quiz = new Schema(
  {
    course: { type: Schema.Types.ObjectId, ref: 'Course', required: true },
    title: { type: String, required: true },
    questions: {
      type: [question],
      validate: (v) => v.length > 0 && v.length <= 100,
    },
  },
  { timestamps: true },
)
const attempt = new Schema(
  {
    quiz: { type: Schema.Types.ObjectId, ref: 'Quiz', required: true },
    course: { type: Schema.Types.ObjectId, ref: 'Course', required: true },
    student: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    answers: [Number],
    score: Number,
    total: Number,
    percentage: Number,
    results: [Schema.Types.Mixed],
  },
  { timestamps: true },
)
attempt.index({ student: 1, quiz: 1, createdAt: -1 })
module.exports = {
  User: mongoose.model('User', user),
  Course: mongoose.model('Course', course),
  Enrollment: mongoose.model('Enrollment', enrollment),
  Quiz: mongoose.model('Quiz', quiz),
  QuizAttempt: mongoose.model('QuizAttempt', attempt),
}
