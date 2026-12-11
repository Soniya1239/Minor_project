import { useEffect, useState } from 'react'
import { getApiErrorMessage } from '../../api/axios'
import { getCourseStudents } from '../../api/instructor'
import { Skeleton } from '../Skeletons'
import { extractStudents } from '../../utils/instructor'

const selectClass =
  'w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-sm outline-none transition-colors focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 sm:w-80'

export default function StudentAnalytics({ courses }) {
  const [courseId, setCourseId] = useState('')
  const [students, setStudents] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let cancelled = false

    const timeout = setTimeout(async () => {
      if (cancelled) return

      if (!courseId) {
        setStudents([])
        setLoading(false)
        setError('')
        return
      }

      setLoading(true)
      setError('')

      try {
        const data = await getCourseStudents(courseId)
        if (!cancelled) {
          setStudents(extractStudents(data))
        }
      } catch (requestError) {
        if (!cancelled) {
          setStudents([])
          setError(getApiErrorMessage(requestError, 'Unable to load student analytics.'))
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
  }, [courseId, reloadKey])

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <h2 className="text-lg font-semibold text-slate-900">Student analytics</h2>
        <p className="mt-1 text-sm text-slate-500">
          Select a course to view enrolled students, progress, and quiz scores.
        </p>
        <div className="mt-4">
          <label htmlFor="analytics-course" className="sr-only">
            Select course
          </label>
          <select
            id="analytics-course"
            value={courseId}
            onChange={(event) => setCourseId(event.target.value)}
            className={selectClass}
          >
            <option value="">Select a course</option>
            {courses.map((course) => (
              <option key={course.id} value={course.id}>
                {course.title}
              </option>
            ))}
          </select>
        </div>
      </div>

      {!courseId ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <h3 className="text-lg font-semibold text-slate-900">Choose a course</h3>
          <p className="mt-2 text-sm text-slate-600">Student analytics will appear here.</p>
        </div>
      ) : loading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, index) => (
            <Skeleton key={index} className="h-14 w-full" />
          ))}
        </div>
      ) : error ? (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-8 text-center" role="alert">
          <h3 className="text-lg font-semibold text-red-900">Unable to load analytics</h3>
          <p className="mt-2 text-sm text-red-700">{error}</p>
          <button
            type="button"
            onClick={() => setReloadKey((value) => value + 1)}
            className="mt-5 rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-red-700"
          >
            Try again
          </button>
        </div>
      ) : students.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <h3 className="text-lg font-semibold text-slate-900">No students found</h3>
          <p className="mt-2 text-sm text-slate-600">This course does not have enrolled students yet.</p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead className="bg-slate-50">
              <tr>
                <th className="px-4 py-3 text-left font-medium text-slate-600">Student</th>
                <th className="px-4 py-3 text-left font-medium text-slate-600">Email</th>
                <th className="px-4 py-3 text-left font-medium text-slate-600">Progress</th>
                <th className="px-4 py-3 text-left font-medium text-slate-600">Quiz score</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {students.map((student, index) => (
                <tr key={student.id || index} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-medium text-slate-900">{student.name}</td>
                  <td className="px-4 py-3 text-slate-600">{student.email || '—'}</td>
                  <td className="px-4 py-3 text-slate-700">{student.progressPercent}%</td>
                  <td className="px-4 py-3 text-slate-700">{student.quizScore?.label || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
