import { useEffect, useState } from 'react'
import { BookOpen, Plus, BarChart3 } from 'lucide-react'
import { getApiErrorMessage } from '../api/axios'
import { getInstructorCourse, getInstructorCourses, toggleCoursePublish } from '../api/instructor'
import CourseFormModal from '../components/instructor/CourseFormModal'
import QuizBuilder from '../components/instructor/QuizBuilder'
import StudentAnalytics from '../components/instructor/StudentAnalytics'
import { Skeleton } from '../components/Skeletons'
import { useAuth } from '../context/auth'
import { extractCourse, extractCourses, normalizeCourse } from '../utils/course'

const sidebarLinks = [
  { id: 'courses', label: 'Course Management', icon: BookOpen },
  { id: 'quizzes', label: 'Quiz Builder', icon: Plus },
  { id: 'analytics', label: 'Student Analytics', icon: BarChart3 },
]

function categoryLabel(course) {
  const category = course?.category
  if (typeof category === 'object') return category?.name || category?.title || 'Uncategorized'
  return category || 'Uncategorized'
}

function isCoursePublished(course) {
  return course?.isPublished !== false
}

export default function InstructorDashboard() {
  const { user } = useAuth()
  const canManage = ['instructor', 'admin'].includes(user?.role)

  const [courses, setCourses] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)
  const [activeTab, setActiveTab] = useState('courses')
  const [modalOpen, setModalOpen] = useState(false)
  const [editingCourse, setEditingCourse] = useState(null)
  const [editLoadingId, setEditLoadingId] = useState(null)
  const [publishingId, setPublishingId] = useState(null)
  const [actionError, setActionError] = useState('')

  useEffect(() => {
    let cancelled = false

    const timeout = setTimeout(async () => {
      if (cancelled) return

      if (!canManage) {
        setCourses([])
        setLoading(false)
        return
      }

      setLoading(true)
      setError('')

      try {
        const data = await getInstructorCourses()
        const courseList = extractCourses(data)
          .map((course) => normalizeCourse(course))
          .filter((course) => course?.id)
          .sort((a, b) => (a.title || '').localeCompare(b.title || ''))

        if (!cancelled) {
          setCourses(courseList)
        }
      } catch (requestError) {
        if (!cancelled) {
          setCourses([])
          setError(getApiErrorMessage(requestError, 'Unable to load courses.'))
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
  }, [canManage, reloadKey])

  const openCreateModal = () => {
    setEditingCourse(null)
    setActionError('')
    setModalOpen(true)
  }

  const handleEditCourse = async (course) => {
    setEditLoadingId(course.id)
    setActionError('')

    try {
      const data = await getInstructorCourse(course.id)
      const fullCourse = normalizeCourse(extractCourse(data)) || course
      setEditingCourse(fullCourse)
      setModalOpen(true)
    } catch (requestError) {
      setActionError(getApiErrorMessage(requestError, 'Unable to load course details.'))
    } finally {
      setEditLoadingId(null)
    }
  }

  const handleCourseSaved = () => {
    setModalOpen(false)
    setEditingCourse(null)
    setReloadKey((value) => value + 1)
  }

  const handleTogglePublish = async (course) => {
    const nextPublished = !isCoursePublished(course)
    setPublishingId(course.id)
    setActionError('')

    try {
      await toggleCoursePublish(course.id, nextPublished)
      setCourses((previousCourses) =>
        previousCourses.map((item) =>
          item.id === course.id ? { ...item, isPublished: nextPublished } : item,
        ),
      )
    } catch (requestError) {
      setActionError(getApiErrorMessage(requestError, 'Unable to update publish status.'))
    } finally {
      setPublishingId(null)
    }
  }

  if (!canManage) {
    return (
      <section className="mx-auto max-w-4xl px-4 py-16 text-center sm:px-6 lg:px-8">
        <h1 className="text-2xl font-bold font-heading text-slate-900">Access denied</h1>
        <p className="mt-2 text-stone-600">This area is available to instructors and admins only.</p>
      </section>
    )
  }

  const publishedCount = courses.filter(isCoursePublished).length
  const draftCount = courses.length - publishedCount

  return (
    <div className="min-h-screen bg-stone-50 flex">
      <aside className="hidden lg:flex w-64 flex-col bg-white border-r border-stone-200">
        <div className="p-6">
          <h2 className="text-lg font-bold font-heading text-slate-900">Instructor Portal</h2>
          <p className="text-sm text-stone-500 mt-1">Manage your content</p>
        </div>
        <nav className="flex-1 px-4">
          {sidebarLinks.map((link) => {
            const Icon = link.icon
            return (
              <button
                key={link.id}
                type="button"
                onClick={() => setActiveTab(link.id)}
                className={`flex w-full items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-colors ${
                  activeTab === link.id
                    ? 'bg-emerald-50 text-emerald-700'
                    : 'text-stone-600 hover:bg-stone-100 hover:text-slate-900'
                }`}
              >
                <Icon className="h-4 w-4" />
                {link.label}
              </button>
            )
          })}
        </nav>
      </aside>

      <main className="flex-1 px-4 py-10 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="mb-2 text-sm font-semibold uppercase tracking-wide text-stone-500">Instructor</p>
            <h1 className="text-3xl font-bold font-heading text-slate-900">Dashboard</h1>
            <p className="mt-3 text-stone-600">Manage courses, quizzes, and student progress.</p>
          </div>
          {activeTab === 'courses' && (
            <button
              type="button"
              onClick={openCreateModal}
              className="w-fit rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-700"
            >
              Create course
            </button>
          )}
        </div>

        <div className="lg:hidden mb-6 overflow-x-auto">
          <div className="flex gap-2 border-b border-stone-200 pb-1">
            {sidebarLinks.map((link) => {
              const Icon = link.icon
              return (
                <button
                  key={link.id}
                  type="button"
                  onClick={() => setActiveTab(link.id)}
                  className={`flex items-center gap-2 px-4 py-2 text-sm font-medium transition-colors whitespace-nowrap ${
                    activeTab === link.id
                      ? 'border-b-2 border-emerald-600 text-emerald-700'
                      : 'text-stone-600 hover:text-slate-900'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {link.label}
                </button>
              )
            })}
          </div>
        </div>

        <div className="mb-8 grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-stone-200/90 bg-white p-5 shadow-[0_2px_10px_-3px_rgba(0,0,0,0.06)]">
            <p className="text-sm text-stone-500">Total courses</p>
            <p className="mt-2 text-3xl font-bold text-slate-900">{courses.length}</p>
          </div>
          <div className="rounded-2xl border border-stone-200/90 bg-white p-5 shadow-[0_2px_10px_-3px_rgba(0,0,0,0.06)]">
            <p className="text-sm text-stone-500">Published</p>
            <p className="mt-2 text-3xl font-bold text-emerald-600">{publishedCount}</p>
          </div>
          <div className="rounded-2xl border border-stone-200/90 bg-white p-5 shadow-[0_2px_10px_-3px_rgba(0,0,0,0.06)]">
            <p className="text-sm text-stone-500">Drafts</p>
            <p className="mt-2 text-3xl font-bold text-amber-600">{draftCount}</p>
          </div>
        </div>

        {actionError && (
          <div className="mb-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800" role="alert">
            {actionError}
          </div>
        )}

        {activeTab === 'courses' && (
          <div>
            {loading ? (
              <div className="space-y-3">
                {Array.from({ length: 4 }).map((_, index) => (
                  <Skeleton key={index} className="h-20 w-full" />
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
            ) : courses.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-stone-300 bg-white p-10 text-center">
                <h2 className="text-xl font-semibold font-heading text-slate-900">No courses yet</h2>
                <p className="mt-2 text-sm text-stone-600">Create your first course to get started.</p>
                <button
                  type="button"
                  onClick={openCreateModal}
                  className="mt-6 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-emerald-700"
                >
                  Create course
                </button>
              </div>
            ) : (
              <div className="overflow-x-auto rounded-2xl border border-stone-200/90 bg-white shadow-[0_2px_10px_-3px_rgba(0,0,0,0.06)]">
                <table className="min-w-full divide-y divide-stone-200 text-sm">
                  <thead className="bg-stone-50">
                    <tr>
                      <th className="px-4 py-3 text-left font-medium text-stone-600">Course</th>
                      <th className="px-4 py-3 text-left font-medium text-stone-600">Category</th>
                      <th className="px-4 py-3 text-left font-medium text-stone-600">Level</th>
                      <th className="px-4 py-3 text-left font-medium text-stone-600">Status</th>
                      <th className="px-4 py-3 text-right font-medium text-stone-600">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100">
                    {courses.map((course) => {
                      const published = isCoursePublished(course)
                      const editing = editLoadingId === course.id
                      const publishing = publishingId === course.id

                      return (
                        <tr key={course.id} className="hover:bg-stone-50">
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-3">
                              <div className="flex h-10 w-14 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-slate-100 text-xs font-bold text-slate-600">
                                {course.thumbnail ? (
                                  <img
                                    src={course.thumbnail}
                                    alt={course.title}
                                    className="h-full w-full object-cover"
                                    onError={(event) => {
                                      event.currentTarget.style.display = 'none'
                                    }}
                                  />
                                ) : (
                                  course.title?.slice(0, 2).toUpperCase() || 'LH'
                                )}
                              </div>
                              <div className="min-w-0">
                                <p className="truncate font-medium text-slate-900">{course.title}</p>
                                <p className="truncate text-xs text-stone-500">{course.instructorName}</p>
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-3 text-stone-600">{categoryLabel(course)}</td>
                          <td className="px-4 py-3 text-stone-600">{course.level || '—'}</td>
                          <td className="px-4 py-3">
                            <span
                              className={`rounded-full px-3 py-1 text-xs font-medium ${
                                published ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'
                              }`}
                            >
                              {published ? 'Published' : 'Draft'}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex justify-end gap-2">
                              <button
                                type="button"
                                onClick={() => handleEditCourse(course)}
                                disabled={editing || publishing}
                                className="rounded-lg border border-stone-300 px-3 py-1.5 text-xs font-medium text-stone-700 transition-colors hover:bg-stone-100 disabled:opacity-50"
                              >
                                {editing ? 'Loading...' : 'Edit'}
                              </button>
                              <button
                                type="button"
                                onClick={() => handleTogglePublish(course)}
                                disabled={publishing || editing}
                                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors disabled:opacity-50 ${
                                  published
                                    ? 'border border-amber-300 text-amber-700 hover:bg-amber-50'
                                    : 'border border-emerald-300 text-emerald-700 hover:bg-emerald-50'
                                }`}
                              >
                                {publishing ? 'Saving...' : published ? 'Unpublish' : 'Publish'}
                              </button>
                            </div>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {activeTab === 'quizzes' && <QuizBuilder courses={courses} onCreated={() => setReloadKey((value) => value + 1)} />}
        {activeTab === 'analytics' && <StudentAnalytics courses={courses} />}

        {modalOpen && (
          <CourseFormModal
            course={editingCourse}
            onClose={() => {
              setModalOpen(false)
              setEditingCourse(null)
            }}
            onSaved={handleCourseSaved}
          />
        )}
      </main>
    </div>
  )
}
