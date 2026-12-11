import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, Award } from 'lucide-react'
import { getApiErrorMessage } from '../api/axios'
import { getQuiz, getQuizAttempts } from '../api/quizzes'
import QuizPlayer from '../components/QuizPlayer'
import { Skeleton } from '../components/Skeletons'
import { extractQuiz, normalizeQuestions, normalizeQuizAttempts } from '../utils/quiz'
import { getEntityId } from '../utils/course'

function formatScore(attempt) {
  if (attempt.score != null && attempt.total != null) {
    return `${attempt.score}/${attempt.total}`
  }
  if (attempt.percentage != null) return `${attempt.percentage}%`
  if (attempt.score != null) return String(attempt.score)
  return '—'
}

export default function QuizPage() {
  const { id } = useParams()

  const [quiz, setQuiz] = useState(null)
  const [attempts, setAttempts] = useState([])
  const [loading, setLoading] = useState(true)
  const [attemptsLoading, setAttemptsLoading] = useState(true)
  const [error, setError] = useState('')
  const [attemptsError, setAttemptsError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)
  const [attemptsRefresh, setAttemptsRefresh] = useState(0)

  useEffect(() => {
    let cancelled = false

    const timeout = setTimeout(async () => {
      if (cancelled) return
      setLoading(true)
      setError('')

      try {
        const data = await getQuiz(id)
        if (!cancelled) {
          setQuiz(extractQuiz(data))
        }
      } catch (requestError) {
        if (!cancelled) {
          setQuiz(null)
          setError(getApiErrorMessage(requestError, 'Unable to load this quiz.'))
        }
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }, 0)

    return () => {
      cancelled = true
      clearTimeout(timeout)
    }
  }, [id, reloadKey])

  useEffect(() => {
    let cancelled = false

    const timeout = setTimeout(async () => {
      if (cancelled) return
      setAttemptsLoading(true)
      setAttemptsError('')

      try {
        const data = await getQuizAttempts(id)
        if (!cancelled) {
          setAttempts(normalizeQuizAttempts(data))
        }
      } catch (requestError) {
        if (!cancelled) {
          setAttempts([])
          setAttemptsError(getApiErrorMessage(requestError, 'Unable to load attempt history.'))
        }
      } finally {
        if (!cancelled) {
          setAttemptsLoading(false)
        }
      }
    }, 0)

    return () => {
      cancelled = true
      clearTimeout(timeout)
    }
  }, [id, attemptsRefresh])

  const handleAttemptSubmitted = () => {
    setAttemptsRefresh((value) => value + 1)
  }

  if (loading) {
    return (
      <section className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
        <Skeleton className="mb-6 h-5 w-32" />
        <Skeleton className="mb-4 h-10 w-2/3" />
        <Skeleton className="mb-2 h-4 w-full" />
        <Skeleton className="mb-8 h-4 w-1/2" />
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, index) => (
            <Skeleton key={index} className="h-40 w-full" />
          ))}
        </div>
      </section>
    )
  }

  if (error) {
    return (
      <section className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
        <Link to="/my-courses" className="inline-flex items-center gap-2 text-sm font-medium text-stone-600 hover:text-slate-900 transition-colors">
          <ArrowLeft className="h-4 w-4" />
          Back to my courses
        </Link>
        <div className="mt-6 rounded-2xl border border-red-200 bg-red-50 p-8 text-center" role="alert">
          <h1 className="text-xl font-bold font-heading text-red-900">Unable to load quiz</h1>
          <p className="mt-2 text-sm text-red-700">{error}</p>
          <button
            type="button"
            onClick={() => setReloadKey((value) => value + 1)}
            className="mt-5 rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-red-700"
          >
            Try again
          </button>
        </div>
      </section>
    )
  }

  if (!quiz) {
    return (
      <section className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
        <Link to="/my-courses" className="inline-flex items-center gap-2 text-sm font-medium text-stone-600 hover:text-slate-900 transition-colors">
          <ArrowLeft className="h-4 w-4" />
          Back to my courses
        </Link>
        <div className="mt-6 rounded-2xl border border-dashed border-stone-300 bg-white p-10 text-center">
          <h1 className="text-xl font-bold font-heading text-slate-900">Quiz not found</h1>
          <p className="mt-2 text-sm text-stone-600">This quiz may have been removed or is unavailable.</p>
        </div>
      </section>
    )
  }

  const quizId = quiz?._id || quiz?.id || id
  const questionCount = normalizeQuestions(quiz).length
  const description =
    [quiz.description, quiz.summary].find(
      (value) => typeof value === 'string' && value.trim(),
    ) || ''
  const courseId =
    getEntityId(quiz?.courseId) ||
    getEntityId(quiz?.course) ||
    getEntityId(quiz?.course?._id) ||
    null
  const backTo = courseId ? `/courses/${courseId}` : '/my-courses'
  const backLabel = courseId ? 'Back to course' : 'Back to my courses'

  return (
    <section className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
      <Link to={backTo} className="inline-flex items-center gap-2 text-sm font-medium text-stone-600 hover:text-slate-900 transition-colors">
        <ArrowLeft className="h-4 w-4" />
        {backLabel}
      </Link>

      <div className="mt-6 mb-8 rounded-2xl border border-stone-200/90 bg-white p-6 shadow-[0_2px_10px_-3px_rgba(0,0,0,0.06)]">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wide text-stone-500">Assessment</p>
            <h1 className="mt-2 text-2xl font-bold font-heading text-slate-900">{quiz.title || 'Quiz'}</h1>
            {description && <p className="mt-2 text-stone-600">{description}</p>}
          </div>
          <div className="flex items-center gap-2 text-sm text-stone-500">
            <Award className="h-4 w-4" />
            <span>{questionCount} {questionCount === 1 ? 'question' : 'questions'}</span>
          </div>
        </div>
      </div>

      <QuizPlayer key={quizId} quiz={quiz} onSubmitted={handleAttemptSubmitted} />

      <div className="mt-12">
        <h2 className="text-xl font-bold font-heading text-slate-900">Previous attempts</h2>

        {attemptsLoading ? (
          <div className="mt-4 space-y-3">
            {Array.from({ length: 2 }).map((_, index) => (
              <Skeleton key={index} className="h-16 w-full" />
            ))}
          </div>
        ) : attemptsError ? (
          <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800" role="alert">
            {attemptsError}
          </div>
        ) : attempts.length === 0 ? (
          <div className="mt-4 rounded-2xl border border-dashed border-stone-300 bg-white p-8 text-center">
            <p className="text-sm text-stone-600">No previous attempts yet.</p>
          </div>
        ) : (
          <div className="mt-4 overflow-x-auto rounded-2xl border border-stone-200/90 bg-white shadow-[0_2px_10px_-3px_rgba(0,0,0,0.06)]">
            <table className="min-w-full divide-y divide-stone-200 text-sm">
              <thead className="bg-stone-50">
                <tr>
                  <th className="px-4 py-3 text-left font-medium text-stone-600">Attempt</th>
                  <th className="px-4 py-3 text-left font-medium text-stone-600">Score</th>
                  <th className="px-4 py-3 text-left font-medium text-stone-600">Percentage</th>
                  <th className="px-4 py-3 text-left font-medium text-stone-600">Attempted</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {attempts.map((attempt, index) => (
                  <tr key={attempt.id || index} className="hover:bg-stone-50">
                    <td className="px-4 py-3 font-medium text-slate-900">
                      {attempts.length - index}
                    </td>
                    <td className="px-4 py-3 text-stone-700">{formatScore(attempt)}</td>
                    <td className="px-4 py-3 text-stone-700">
                      {attempt.percentage != null ? `${attempt.percentage}%` : '—'}
                    </td>
                    <td className="px-4 py-3 text-stone-500">{attempt.displayDate || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  )
}
