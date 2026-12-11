import { useState } from 'react'
import { getApiErrorMessage } from '../../api/axios'
import { createQuiz } from '../../api/instructor'

const inputClass =
  'w-full rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none transition-colors focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100'
const optionLetters = ['A', 'B', 'C', 'D']

function createId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`
}

function createQuestion() {
  return {
    id: createId(),
    text: '',
    options: ['', '', '', ''],
    correctIndex: 0,
  }
}

export default function QuizBuilder({ courses, onCreated }) {
  const [courseId, setCourseId] = useState('')
  const [title, setTitle] = useState('')
  const [questions, setQuestions] = useState([createQuestion()])
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const selectedCourse = courses.find((course) => course.id === courseId)

  const updateQuestion = (questionId, field, value) => {
    setQuestions((previousQuestions) =>
      previousQuestions.map((question) =>
        question.id === questionId ? { ...question, [field]: value } : question,
      ),
    )
  }

  const updateOption = (questionId, optionIndex, value) => {
    setQuestions((previousQuestions) =>
      previousQuestions.map((question) =>
        question.id === questionId
          ? {
              ...question,
              options: question.options.map((option, index) =>
                index === optionIndex ? value : option,
              ),
            }
          : question,
      ),
    )
  }

  const addQuestion = () => {
    setQuestions((previousQuestions) => [...previousQuestions, createQuestion()])
  }

  const removeQuestion = (questionId) => {
    setQuestions((previousQuestions) =>
      previousQuestions.length > 1
        ? previousQuestions.filter((question) => question.id !== questionId)
        : previousQuestions,
    )
  }

  const validate = () => {
    if (!courseId) return 'Select a course for this quiz.'
    if (!questions.length) return 'Add at least one question.'

    for (let index = 0; index < questions.length; index += 1) {
      const question = questions[index]
      if (!question.text.trim()) return `Question ${index + 1} needs text.`
      if (question.options.some((option) => !option.trim())) {
        return `Question ${index + 1} needs all 4 options.`
      }
      if (!Number.isInteger(question.correctIndex) || question.correctIndex < 0 || question.correctIndex > 3) {
        return `Question ${index + 1} needs a valid correct answer.`
      }
    }

    return ''
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')
    setSuccess('')

    const validationError = validate()
    if (validationError) {
      setError(validationError)
      return
    }

    setSubmitting(true)
    try {
      await createQuiz({
        courseId,
        title: title.trim() || `Quiz for ${selectedCourse?.title || 'course'}`,
        questions: questions.map((question) => ({
          text: question.text.trim(),
          options: question.options.map((option) => option.trim()),
          correctIndex: question.correctIndex,
        })),
      })

      setSuccess('Quiz created successfully.')
      setTitle('')
      setQuestions([createQuestion()])
      onCreated?.()
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Unable to create quiz. Please try again.'))
    } finally {
      setSubmitting(false)
    }
  }

  if (!courses.length) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
        <h2 className="text-xl font-semibold text-slate-900">No courses available</h2>
        <p className="mt-2 text-sm text-slate-600">Create a course before building a quiz.</p>
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <h2 className="text-lg font-semibold text-slate-900">Quiz details</h2>
        <div className="mt-4 grid gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor="quiz-course" className="mb-2 block text-sm font-medium text-slate-700">
              Course
            </label>
            <select
              id="quiz-course"
              value={courseId}
              onChange={(event) => setCourseId(event.target.value)}
              className={inputClass}
            >
              <option value="">Select a course</option>
              {courses.map((course) => (
                <option key={course.id} value={course.id}>
                  {course.title}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="quiz-title" className="mb-2 block text-sm font-medium text-slate-700">
              Quiz title
            </label>
            <input
              id="quiz-title"
              type="text"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              className={inputClass}
              placeholder={selectedCourse ? `Quiz for ${selectedCourse.title}` : 'Quiz title'}
            />
          </div>
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800" role="alert">
          {error}
        </div>
      )}
      {success && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800" role="status">
          {success}
        </div>
      )}

      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold text-slate-900">Questions</h3>
          <button
            type="button"
            onClick={addQuestion}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100"
          >
            Add question
          </button>
        </div>

        {questions.map((question, questionIndex) => (
          <div key={question.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <div className="mb-4 flex items-center justify-between gap-3">
              <h4 className="font-semibold text-slate-900">Question {questionIndex + 1}</h4>
              {questions.length > 1 && (
                <button
                  type="button"
                  onClick={() => removeQuestion(question.id)}
                  className="text-sm font-medium text-red-600 transition-colors hover:text-red-700"
                >
                  Remove
                </button>
              )}
            </div>

            <input
              type="text"
              value={question.text}
              onChange={(event) => updateQuestion(question.id, 'text', event.target.value)}
              className={`${inputClass} mb-4`}
              placeholder="Question text"
              aria-label={`Question ${questionIndex + 1} text`}
            />

            <div className="grid gap-3">
              {question.options.map((option, optionIndex) => (
                <div key={optionIndex} className="flex items-center gap-3">
                  <input
                    type="radio"
                    name={`correct-${question.id}`}
                    checked={question.correctIndex === optionIndex}
                    onChange={() => updateQuestion(question.id, 'correctIndex', optionIndex)}
                    className="h-4 w-4 border-slate-300 text-indigo-600 focus:ring-indigo-500"
                    aria-label={`Mark option ${optionLetters[optionIndex]} as correct for question ${questionIndex + 1}`}
                  />
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-slate-100 text-xs font-semibold text-slate-600">
                    {optionLetters[optionIndex]}
                  </span>
                  <input
                    type="text"
                    value={option}
                    onChange={(event) => updateOption(question.id, optionIndex, event.target.value)}
                    className={inputClass}
                    placeholder={`Option ${optionLetters[optionIndex]}`}
                    aria-label={`Question ${questionIndex + 1} option ${optionLetters[optionIndex]}`}
                  />
                </div>
              ))}
            </div>
            <p className="mt-2 text-xs text-slate-500">Select the radio button next to the correct answer.</p>
          </div>
        ))}
      </div>

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={submitting}
          className="rounded-lg bg-indigo-600 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-indigo-400"
        >
          {submitting ? 'Creating quiz...' : 'Create quiz'}
        </button>
      </div>
    </form>
  )
}
