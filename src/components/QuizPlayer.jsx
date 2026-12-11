import { useMemo, useState } from 'react'
import { submitQuizAttempt } from '../api/quizzes'
import { getApiErrorMessage } from '../api/axios'
import { getEntityId } from '../utils/course'
import { normalizeQuestions, normalizeQuizResult } from '../utils/quiz'

const optionLetters = ['A', 'B', 'C', 'D', 'E', 'F']

export default function QuizPlayer({ quiz, onSubmitted }) {
  const questions = useMemo(() => normalizeQuestions(quiz), [quiz])
  const [answers, setAnswers] = useState(() => Array(questions.length).fill(null))
  const [result, setResult] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  const quizId = getEntityId(quiz) || quiz?.id || quiz?._id
  const allAnswered = questions.length > 0 && answers.every((answer) => answer !== null)

  const handleSelect = (questionIndex, optionIndex) => {
    if (result || submitting) return
    setAnswers((previousAnswers) => {
      const nextAnswers = [...previousAnswers]
      nextAnswers[questionIndex] = optionIndex
      return nextAnswers
    })
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (!allAnswered || !quizId || submitting) return

    setSubmitting(true)
    setError('')

    try {
      const data = await submitQuizAttempt(quizId, answers)
      setResult(normalizeQuizResult(data, questions, answers))
      onSubmitted?.(data)
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Unable to submit quiz. Please try again.'))
    } finally {
      setSubmitting(false)
    }
  }

  const handleRetake = () => {
    setAnswers(Array(questions.length).fill(null))
    setResult(null)
    setError('')
  }

  if (!questions.length) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
        <p className="text-sm text-slate-600">This quiz does not have any questions yet.</p>
      </div>
    )
  }

  const scoreLabel = result
    ? result.score != null && result.total != null
      ? `${result.score}/${result.total}`
      : result.percentage != null
        ? `${result.percentage}%`
        : '—'
    : null

  return (
    <div className="space-y-6">
      <form onSubmit={handleSubmit} className="space-y-6">
        {questions.map((question, questionIndex) => (
          <fieldset
            key={question.id}
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"
          >
            <legend className="sr-only">Question {questionIndex + 1}</legend>
            <div className="mb-4 flex items-start gap-3">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-indigo-50 text-sm font-semibold text-indigo-700">
                {questionIndex + 1}
              </span>
              <h3 className="pt-1 text-base font-semibold text-slate-900">{question.text}</h3>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              {question.options.map((option, optionIndex) => {
                const isSelected = answers[questionIndex] === optionIndex
                const resultItem = result?.results?.find(
                  (item) => item.questionIndex === questionIndex,
                )
                const isCorrectOption = resultItem?.correctIndex === optionIndex
                const showCorrect = Boolean(result && isCorrectOption)
                const showIncorrect = Boolean(result && resultItem && !resultItem.isCorrect && isSelected)

                return (
                  <button
                    key={`${question.id}-${optionIndex}`}
                    type="button"
                    onClick={() => handleSelect(questionIndex, optionIndex)}
                    disabled={Boolean(result) || submitting}
                    className={`flex items-center gap-3 rounded-xl border px-4 py-3 text-left text-sm transition-colors disabled:cursor-default ${
                      showCorrect
                        ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
                        : showIncorrect
                          ? 'border-red-300 bg-red-50 text-red-900'
                          : isSelected
                            ? 'border-indigo-500 bg-indigo-50 text-indigo-900'
                            : 'border-slate-200 bg-white text-slate-700 hover:border-indigo-300 hover:bg-slate-50'
                    }`}
                  >
                    <span
                      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${
                        showCorrect
                          ? 'bg-emerald-600 text-white'
                          : showIncorrect
                            ? 'bg-red-600 text-white'
                            : isSelected
                              ? 'bg-indigo-600 text-white'
                              : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {optionLetters[optionIndex] || optionIndex + 1}
                    </span>
                    <span>{option}</span>
                  </button>
                )
              })}
            </div>
          </fieldset>
        ))}

        {error && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800" role="alert">
            {error}
          </div>
        )}

        {!result && (
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-slate-500">
              {allAnswered
                ? 'All questions answered. Ready to submit.'
                : `${answers.filter((answer) => answer !== null).length}/${questions.length} questions answered`}
            </p>
            <button
              type="submit"
              disabled={!allAnswered || submitting || !quizId}
              className="rounded-lg bg-indigo-600 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-indigo-400"
            >
              {submitting ? 'Submitting...' : 'Submit answers'}
            </button>
          </div>
        )}
      </form>

      {result && (
        <div className="space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-sm font-medium text-slate-500">Your score</p>
                <p className="mt-1 text-3xl font-bold text-slate-900">{scoreLabel}</p>
                {result.percentage != null && result.score != null && result.total != null && (
                  <p className="mt-1 text-sm text-slate-500">{result.percentage}% correct</p>
                )}
              </div>
              {result.passed != null && (
                <span
                  className={`rounded-full px-3 py-1 text-sm font-medium ${
                    result.passed ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'
                  }`}
                >
                  {result.passed ? 'Passed' : 'Not passed'}
                </span>
              )}
              <button
                type="button"
                onClick={handleRetake}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100"
              >
                Retake quiz
              </button>
            </div>
          </div>

          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-slate-900">Answer breakdown</h3>
            {result.results.map((item) => (
              <div
                key={item.questionIndex}
                className={`rounded-2xl border p-5 ${
                  item.isCorrect ? 'border-emerald-200 bg-emerald-50/50' : 'border-red-200 bg-red-50/50'
                }`}
              >
                <div className="flex items-start gap-3">
                  <span
                    className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                      item.isCorrect ? 'bg-emerald-600 text-white' : 'bg-red-600 text-white'
                    }`}
                  >
                    {item.isCorrect ? '✓' : '✕'}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="font-medium text-slate-900">
                      Question {item.questionIndex + 1}: {item.questionText}
                    </p>
                    <div className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
                      <p className="text-slate-600">
                        <span className="font-medium text-slate-800">Your answer:</span>{' '}
                        {item.selectedText}
                      </p>
                      <p className="text-slate-600">
                        <span className="font-medium text-slate-800">Correct answer:</span>{' '}
                        {item.correctText}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
