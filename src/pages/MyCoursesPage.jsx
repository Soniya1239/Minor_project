import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { BookOpen, Award, TrendingUp, LayoutDashboard } from 'lucide-react'
import { getApiErrorMessage } from '../api/axios'
import { getCourse, getEnrollments } from '../api/courses'
import CourseCard from '../components/CourseCard'
import { EnrollmentCardSkeleton } from '../components/Skeletons'
import { useAuth } from '../context/auth'
import {
  extractCourse,
  getEntityId,
  getInstructorName,
  getThumbnail,
  normalizeCourse,
  normalizeEnrollments,
} from '../utils/course'

const sidebarLinks = [
  { to: '/my-courses', label: 'My Courses', icon: BookOpen },
  { to: '/courses', label: 'Browse Catalog', icon: LayoutDashboard },
]

export default function MyCoursesPage() {
  const { user } = useAuth()
  const [enrollments, setEnrollments] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let cancelled = false

    const timeout = setTimeout(async () => {
      if (cancelled) return

      if (user?.role !== 'student') {
        setEnrollments([])
        setLoading(false)
        return
      }

      setLoading(true)
      setError('')

      try {
        const data = await getEnrollments()
        const normalizedEnrollments = normalizeEnrollments(data)

        const enrichedEnrollments = await Promise.all(
          normalizedEnrollments.map(async (enrollment) => {
            if (enrollment.course || !enrollment.courseId) return enrollment

            try {
              const courseData = await getCourse(enrollment.courseId)
              const course = normalizeCourse(extractCourse(courseData))

              return {
                ...enrollment,
                course,
                courseTitle: course?.title,
                courseThumbnail: getThumbnail(course),
                instructorName: getInstructorName(course),
              }
            } catch {
              return enrollment
            }
          }),
        )

        if (!cancelled) {
          setEnrollments(enrichedEnrollments)
        }
      } catch (requestError) {
        if (!cancelled) {
          setEnrollments([])
          setError(getApiErrorMessage(requestError, 'Unable to load your courses.'))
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
  }, [user?._id, user?.id, user?.role, reloadKey])

  return (
    <div className="min-h-screen bg-stone-50 flex">
      <aside className="hidden lg:flex w-64 flex-col bg-white border-r border-stone-200">
        <div className="p-6">
          <h2 className="text-lg font-bold font-heading text-slate-900">Student Portal</h2>
          <p className="text-sm text-stone-500 mt-1">Manage your learning</p>
        </div>
        <nav className="flex-1 px-4">
          {sidebarLinks.map((link) => {
            const Icon = link.icon
            return (
              <Link
                key={link.to}
                to={link.to}
                className={`flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-colors ${
                  link.to === '/my-courses'
                    ? 'bg-emerald-50 text-emerald-700'
                    : 'text-stone-600 hover:bg-stone-100 hover:text-slate-900'
                }`}
              >
                <Icon className="h-4 w-4" />
                {link.label}
              </Link>
            )
          })}
        </nav>
      </aside>

      <main className="flex-1 px-4 py-10 sm:px-6 lg:px-8">
        <div className="mb-8">
          <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="mb-2 text-sm font-semibold uppercase tracking-wide text-stone-500">
                Student dashboard
              </p>
              <h1 className="text-3xl font-bold font-heading text-slate-900">My courses</h1>
              <p className="mt-2 text-stone-600">Track your enrolled courses, progress, and upcoming quizzes.</p>
            </div>
            <Link
              to="/courses"
              className="btn-secondary"
            >
              Browse catalog
            </Link>
          </div>

          {!loading && enrollments.length > 0 && (
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="rounded-xl border border-stone-200/90 bg-white p-4 shadow-[0_2px_10px_-3px_rgba(0,0,0,0.06)]">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
                    <BookOpen className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold text-slate-900">{enrollments.length}</p>
                    <p className="text-xs text-stone-600">Enrolled courses</p>
                  </div>
                </div>
              </div>
              <div className="rounded-xl border border-stone-200/90 bg-white p-4 shadow-[0_2px_10px_-3px_rgba(0,0,0,0.06)]">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
                    <Award className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold text-slate-900">
                      {enrollments.filter((e) => e.progressPercent === 100).length}
                    </p>
                    <p className="text-xs text-stone-600">Completed</p>
                  </div>
                </div>
              </div>
              <div className="rounded-xl border border-stone-200/90 bg-white p-4 shadow-[0_2px_10px_-3px_rgba(0,0,0,0.06)]">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
                    <TrendingUp className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold text-slate-900">
                      {Math.round(enrollments.reduce((acc, e) => acc + (e.progressPercent || 0), 0) / enrollments.length)}%
                    </p>
                    <p className="text-xs text-stone-600">Avg progress</p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {loading ? (
          <div className="space-y-5">
            {Array.from({ length: 3 }).map((_, index) => (
              <EnrollmentCardSkeleton key={index} />
            ))}
          </div>
        ) : error ? (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-8 text-center" role="alert">
            <h2 className="text-lg font-semibold text-red-900">Unable to load courses</h2>
            <p className="mt-2 text-sm text-red-700">{error}</p>
            <button
              type="button"
              onClick={() => setReloadKey((value) => value + 1)}
              className="mt-5 rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-red-700"
            >
              Try again
            </button>
          </div>
        ) : enrollments.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-stone-300 bg-white p-10 text-center">
            <h2 className="text-xl font-semibold font-heading text-slate-900">No enrolled courses yet</h2>
            <p className="mt-2 text-sm text-stone-600">Browse the catalog to find your first course.</p>
            <Link
              to="/courses"
              className="mt-6 inline-flex rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-emerald-700"
            >
              Browse courses
            </Link>
          </div>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {enrollments.map((enrollment) => {
              const course = normalizeCourse(enrollment.course)
              const courseId =
                enrollment.courseId || course?.id || getEntityId(enrollment.course) || null
              const lastLessonId =
                enrollment.lastLessonId ||
                getEntityId(course?.lastLesson) ||
                getEntityId(course?.currentLesson) ||
                null
              const coursePath = courseId ? `/courses/${courseId}` : '#'
              const continueTo = courseId
                ? lastLessonId
                  ? `${coursePath}?lesson=${encodeURIComponent(lastLessonId)}`
                  : coursePath
                : '#'

              return (
                <Link key={enrollment.id || enrollment.courseId || courseId} to={continueTo}>
                  <CourseCard
                    course={course || { id: courseId, ...enrollment }}
                    showProgress={true}
                    progressPercent={enrollment.progressPercent || 0}
                  />
                </Link>
              )
            })}
          </div>
        )}
      </main>
    </div>
  )
}
