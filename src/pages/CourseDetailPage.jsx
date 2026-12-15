import { useEffect, useMemo, useState } from 'react'
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { getApiErrorMessage } from '../api/axios'
import { completeLesson, enrollInCourse, getCourse, getEnrollments } from '../api/courses'
import ProgressBar from '../components/ProgressBar'
import { DetailSkeleton } from '../components/Skeletons'
import { useAuth } from '../context/auth'
import {
  extractCourse,
  extractEnrollment,
  findEnrollmentForCourse,
  getCourseLessons,
  getCourseQuizId,
  getCourseSections,
  getEntityId,
  getInstructorName,
  getThumbnail,
  normalizeCourse,
  normalizeEnrollment,
  normalizeEnrollments,
} from '../utils/course'
import { getVideoEmbed } from '../utils/video'

function getContentText(content) {
  if (typeof content === 'string') return content

  if (Array.isArray(content)) {
    return content
      .map((block) => {
        if (typeof block === 'string') return block
        const value = block?.text || block?.content || block?.body || ''
        return typeof value === 'string' ? value : JSON.stringify(value)
      })
      .filter(Boolean)
      .join('\n\n')
  }

  if (content && typeof content === 'object') {
    const value = content.text || content.body || content.content
    return typeof value === 'string' ? value : JSON.stringify(content, null, 2)
  }

  return ''
}

function LessonContent({ content }) {
  const text = getContentText(content)

  if (!text) {
    return <p className="text-sm text-slate-500">No written content for this lesson.</p>
  }

  return (
    <div className="space-y-4">
      {text.split(/\n{2,}/).map((paragraph, index) => (
        <p key={index} className="text-sm leading-7 text-slate-700 whitespace-pre-line">
          {paragraph}
        </p>
      ))}
    </div>
  )
}

function LessonVideo({ videoUrl }) {
  const embed = getVideoEmbed(videoUrl)

  if (!embed) {
    return (
      <div className="flex aspect-video w-full items-center justify-center rounded-2xl bg-stone-100 text-sm text-stone-500">
        Video unavailable
      </div>
    )
  }

  if (embed.type === 'youtube') {
    return (
      <div className="aspect-video w-full overflow-hidden rounded-2xl bg-stone-100 shadow-xl">
        <iframe
          src={embed.src}
          title="Lesson video"
          className="h-full w-full"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin"
        />
      </div>
    )
  }

  if (embed.type === 'video') {
    return (
      <video
        src={embed.src}
        controls
        className="aspect-video w-full rounded-2xl bg-stone-100 shadow-xl"
      />
    )
  }

  return (
    <div className="flex aspect-video w-full flex-col items-center justify-center gap-3 rounded-2xl border border-stone-200 bg-stone-100 px-6 text-center">
      <p className="text-sm text-stone-600">This lesson links to an external video resource.</p>
      <a
        href={embed.href}
        target="_blank"
        rel="noreferrer"
        className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-emerald-700"
      >
        Open video
      </a>
    </div>
  )
}

export default function CourseDetailPage() {
  const { id } = useParams()
  const { user } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [searchParams] = useSearchParams()
  const lessonParam = searchParams.get('lesson')

  const [courseData, setCourseData] = useState(null)
  const [enrollment, setEnrollment] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)
  const [enrollmentRefresh, setEnrollmentRefresh] = useState(0)
  const [enrollLoading, setEnrollLoading] = useState(false)
  const [completingLessonId, setCompletingLessonId] = useState(null)
  const [actionError, setActionError] = useState('')
  const [selectedLessonId, setSelectedLessonId] = useState(null)

  const course = useMemo(() => normalizeCourse(extractCourse(courseData)), [courseData])
  const sections = useMemo(() => getCourseSections(course), [course])
  const lessons = useMemo(() => getCourseLessons(course), [course])
  const courseId = course?.id || id
  const authUserId = user?._id || user?.id

  const enrollmentFromCourse = useMemo(() => {
    const directEnrollment =
      course?.enrollment && typeof course.enrollment === 'object'
        ? normalizeEnrollment(course.enrollment)
        : null

    if (directEnrollment) return directEnrollment

    const fallbackEnrollmentId =
      getEntityId(course?.enrollment) || getEntityId(course?.enrollmentId) || course?.enrollmentId

    if (!fallbackEnrollmentId) return null

    return normalizeEnrollment({
      id: fallbackEnrollmentId,
      courseId: course?.id || id,
      progressPercent: course?.progressPercent || course?.progress,
      completedLessons: course?.completedLessons || course?.completedLessonIds,
    })
  }, [course, id])

  const activeEnrollment = enrollment || enrollmentFromCourse
  const enrollmentId = activeEnrollment?.id || enrollmentFromCourse?.id || null
  const isEnrolled = Boolean(
    enrollmentId || activeEnrollment?.courseId || course?.isEnrolled || course?.enrolled,
  )
  const isOwner = course?.instructor && (course.instructor._id === authUserId || course.instructor.id === authUserId)
  const canViewContent = isEnrolled || isOwner || user?.role === 'admin'
  const completedLessonIds = useMemo(
    () => new Set(activeEnrollment?.completedLessons || []),
    [activeEnrollment],
  )
  const selectedLesson = lessons.find((lesson) => lesson.id === selectedLessonId) || lessons[0] || null
  const quizId = getCourseQuizId(course)
  const quizTo = quizId ? `/quizzes/${quizId}` : undefined

  useEffect(() => {
    let cancelled = false

    const timeout = setTimeout(async () => {
      if (cancelled) return

      setLoading(true)
      setError('')
      setActionError('')
      setSelectedLessonId(null)

      try {
        const data = await getCourse(id)
        const normalizedCourse = normalizeCourse(extractCourse(data))
        const courseLessons = getCourseLessons(normalizedCourse)
        const requestedLesson = courseLessons.find(
          (lesson) => String(lesson.id) === String(lessonParam),
        )
        const initialLesson = requestedLesson || courseLessons[0]

        if (!cancelled) {
          setCourseData(data)
          if (initialLesson) {
            setSelectedLessonId(initialLesson.id)
          }
        }
      } catch (requestError) {
        if (!cancelled) {
          setCourseData(null)
          setError(getApiErrorMessage(requestError, 'Unable to load this course.'))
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
  }, [id, reloadKey, lessonParam])

  useEffect(() => {
    let cancelled = false

    const timeout = setTimeout(async () => {
      if (cancelled) return

      if (user?.role !== 'student') {
        setEnrollment(null)
        return
      }

      try {
        const data = await getEnrollments()
        if (!cancelled) {
          setEnrollment(findEnrollmentForCourse(normalizeEnrollments(data), courseId))
        }
      } catch {
        if (!cancelled) {
          setEnrollment(null)
        }
      }
    }, 0)

    return () => {
      cancelled = true
      clearTimeout(timeout)
    }
  }, [authUserId, user?.role, courseId, enrollmentRefresh])

  const handleEnroll = async () => {
    if (!user) {
      navigate('/login', { state: { from: location }, replace: true })
      return
    }

    if (user.role !== 'student') {
      setActionError('Only student accounts can enroll in courses.')
      return
    }

    setEnrollLoading(true)
    setActionError('')

    try {
      const data = await enrollInCourse(courseId)
      const enrolled = extractEnrollment(data)
      setReloadKey((value) => value + 1)

      if (enrolled?.id) {
        setEnrollment(enrolled)
      } else {
        setEnrollmentRefresh((value) => value + 1)
      }
    } catch (requestError) {
      setActionError(getApiErrorMessage(requestError, 'Unable to enroll in this course.'))
    } finally {
      setEnrollLoading(false)
    }
  }

  const handleCompleteLesson = async () => {
    if (!selectedLesson || !enrollmentId || completingLessonId) return
    if (completedLessonIds.has(selectedLesson.id)) return

    setCompletingLessonId(selectedLesson.id)
    setActionError('')

    try {
      const data = await completeLesson(enrollmentId, selectedLesson.id)
      const updatedEnrollment = extractEnrollment(data)

      if (updatedEnrollment && (updatedEnrollment.id || updatedEnrollment.courseId)) {
        setEnrollment(updatedEnrollment)
      } else {
        setEnrollment((previousEnrollment) => {
          const baseEnrollment =
            previousEnrollment || activeEnrollment || {
              id: enrollmentId,
              courseId,
              progressPercent: 0,
              completedLessons: [],
            }
          const completedLessons = [
            ...new Set([...baseEnrollment.completedLessons, selectedLesson.id]),
          ]
          const progressPercent = lessons.length
            ? Math.round((completedLessons.length / lessons.length) * 100)
            : baseEnrollment.progressPercent

          return {
            ...baseEnrollment,
            completedLessons,
            progressPercent,
          }
        })
      }

      const currentIndex = lessons.findIndex((lesson) => lesson.id === selectedLesson.id)
      const nextLesson = lessons[currentIndex + 1]
      if (nextLesson) {
        setSelectedLessonId(nextLesson.id)
      }
    } catch (requestError) {
      setActionError(getApiErrorMessage(requestError, 'Unable to mark this lesson as complete.'))
    } finally {
      setCompletingLessonId(null)
    }
  }

  if (loading) {
    return <DetailSkeleton />
  }

  if (error) {
    return (
      <section className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
        <Link to="/courses" className="text-sm font-medium text-emerald-600 hover:text-emerald-700">
          ← Back to courses
        </Link>
        <div className="mt-6 rounded-2xl border border-red-200 bg-red-50 p-8 text-center" role="alert">
          <h1 className="text-xl font-bold font-heading text-red-900">Unable to load course</h1>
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

  if (!course) {
    return (
      <section className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
        <Link to="/courses" className="inline-flex items-center gap-2 text-sm font-medium text-stone-600 hover:text-slate-900 transition-colors">
          <ArrowLeft className="h-4 w-4" />
          Back to courses
        </Link>
        <div className="mt-6 rounded-2xl border border-dashed border-stone-300 bg-white p-10 text-center">
          <h1 className="text-xl font-bold font-heading text-slate-900">Course not found</h1>
          <p className="mt-2 text-sm text-stone-600">This course may have been removed or is unavailable.</p>
        </div>
      </section>
    )
  }

  const category =
    typeof course.category === 'object'
      ? course.category?.name || course.category?.title
      : course.category
  const description =
    [course.description, course.summary].find(
      (value) => typeof value === 'string' && value.trim(),
    ) || (typeof course.content === 'string' ? course.content : '')
  const lessonCount = lessons.length

  return (
    <section className="min-h-screen bg-stone-50">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <Link to="/courses" className="inline-flex items-center gap-2 text-sm font-medium text-stone-600 hover:text-slate-900 transition-colors">
          <ArrowLeft className="h-4 w-4" />
          Back to courses
        </Link>

        <div className="mt-6 overflow-hidden rounded-2xl border border-stone-200/90 bg-white shadow-[0_2px_10px_-3px_rgba(0,0,0,0.06)]">
          <div className="grid md:grid-cols-[280px,1fr]">
            <div className="relative flex h-52 items-center justify-center overflow-hidden bg-gradient-to-br from-stone-100 to-stone-200 md:h-full">
              <span className="text-5xl font-bold font-heading text-stone-400">
                {course.title
                  ?.split(/\s+/)
                  .map((word) => word[0])
                  .join('')
                  .slice(0, 2)
                  .toUpperCase() || 'LH'}
              </span>
              {getThumbnail(course) && (
                <img
                  src={getThumbnail(course)}
                  alt={course.title}
                  className="absolute inset-0 h-full w-full object-cover"
                  onError={(event) => {
                    event.currentTarget.style.display = 'none'
                  }}
                />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-slate-900/40 to-transparent" />
            </div>

            <div className="p-6 sm:p-8">
              <div className="flex flex-wrap items-center gap-2">
                {category && (
                  <span className="badge-category">{category}</span>
                )}
                {course.level && (
                  <span className="badge-level">{course.level}</span>
                )}
                <span className="text-sm text-stone-500">{lessonCount} lessons</span>
              </div>

              <h1 className="mt-4 text-2xl font-bold font-heading text-slate-900">
                {course.title || 'Untitled course'}
              </h1>
              <p className="mt-2 text-sm text-stone-500">By {getInstructorName(course)}</p>

              {description && (
                <p className="mt-4 max-w-3xl text-sm leading-7 text-stone-600 line-clamp-4">
                  {description}
                </p>
              )}

              <div className="mt-6">
                {isEnrolled ? (
                  <ProgressBar
                    progressPercent={activeEnrollment?.progressPercent || 0}
                    quizTo={quizTo}
                    className="max-w-md"
                  />
                ) : !isOwner && user?.role !== 'admin' && (user?.role === 'student' || !user) ? (
                  <button
                    type="button"
                    onClick={handleEnroll}
                    disabled={enrollLoading}
                    className="rounded-lg bg-emerald-600 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-emerald-400"
                  >
                    {enrollLoading ? 'Enrolling...' : 'Enroll Now'}
                  </button>
                ) : (
                  <p className="text-sm text-stone-600">
                    {isOwner || user?.role === 'admin' ? 'You are the course owner.' : 'Enrollment is available to student accounts.'}
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>

        {actionError && (
          <div className="mt-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800" role="alert">
            {actionError}
          </div>
        )}

        <div className="mt-8 grid gap-8 lg:grid-cols-[18rem,1fr]">
          <aside className="space-y-4">
            <div className="rounded-2xl border border-stone-200/90 bg-white p-4 shadow-[0_2px_10px_-3px_rgba(0,0,0,0.06)]">
              <h2 className="text-lg font-semibold font-heading text-slate-900">Curriculum</h2>
              <p className="mt-1 text-sm text-stone-500">
                {sections.length} {sections.length === 1 ? 'section' : 'sections'} · {lessonCount}{' '}
                {lessonCount === 1 ? 'lesson' : 'lessons'}
              </p>
            </div>

            {sections.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-stone-300 bg-white p-6 text-center">
                <p className="text-sm text-stone-600">No lessons are available for this course yet.</p>
              </div>
            ) : (
              sections.map((section) => (
                <div
                  key={section.id}
                  className="overflow-hidden rounded-2xl border border-stone-200/90 bg-white shadow-[0_2px_10px_-3px_rgba(0,0,0,0.06)]"
                >
                  <div className="border-b border-stone-200 px-4 py-3">
                    <h3 className="font-semibold text-slate-900">{section.title}</h3>
                    <p className="mt-1 text-xs text-stone-500">
                      {section.lessons.length} {section.lessons.length === 1 ? 'lesson' : 'lessons'}
                    </p>
                  </div>
                  <div className="divide-y divide-stone-100">
                    {section.lessons.map((lesson) => {
                      const isCompleted = completedLessonIds.has(lesson.id)
                      const isActive = selectedLesson?.id === lesson.id

                      return (
                        <button
                          key={lesson.id}
                          type="button"
                          onClick={() => setSelectedLessonId(lesson.id)}
                          className={`flex w-full items-start gap-3 px-4 py-3 text-left transition-colors ${
                            isActive ? 'bg-emerald-50' : 'hover:bg-stone-50'
                          }`}
                        >
                          <span
                            className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${
                              isCompleted
                                ? 'bg-emerald-100 text-emerald-700'
                                : isActive
                                  ? 'bg-emerald-600 text-white'
                                  : 'bg-stone-100 text-stone-500'
                            }`}
                          >
                            {isCompleted ? '✓' : lessons.findIndex((item) => item.id === lesson.id) + 1}
                          </span>
                          <span className="min-w-0">
                            <span
                              className={`block truncate text-sm font-medium ${
                                isActive ? 'text-emerald-800' : 'text-slate-800'
                              }`}
                            >
                              {lesson.title}
                            </span>
                            {lesson.duration && (
                              <span className="mt-1 block text-xs text-stone-400">
                                {lesson.duration} min
                              </span>
                            )}
                          </span>
                        </button>
                      )
                    })}
                  </div>
                </div>
              ))
            )}
          </aside>

          <div className="rounded-2xl border border-stone-200/90 bg-white p-5 shadow-[0_2px_10px_-3px_rgba(0,0,0,0.06)] sm:p-6">
            {!canViewContent ? (
              <div className="flex min-h-[24rem] flex-col items-center justify-center text-center">
                <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
                  <svg className="h-7 w-7" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={1.8}
                      d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
                    />
                  </svg>
                </div>
                <h2 className="text-xl font-bold font-heading text-slate-900">
                  {isOwner || user?.role === 'admin' ? 'Course Preview' : 'Enroll to start learning'}
                </h2>
                <p className="mt-2 max-w-md text-sm text-stone-600">
                  {isOwner || user?.role === 'admin'
                    ? 'You are viewing this course as the owner. Students can enroll to unlock progress tracking.'
                    : 'Enroll in this course to unlock video lessons, reading content, and progress tracking.'}
                </p>
                {!isOwner && user?.role !== 'admin' && (user?.role === 'student' || !user) ? (
                  <button
                    type="button"
                    onClick={handleEnroll}
                    disabled={enrollLoading}
                    className="mt-6 rounded-lg bg-emerald-600 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-emerald-400"
                  >
                    {enrollLoading ? 'Enrolling...' : user ? 'Enroll Now' : 'Log in to enroll'}
                  </button>
                ) : (
                  <p className="mt-6 text-sm text-stone-600">
                    {isOwner || user?.role === 'admin' ? 'You are the course owner.' : 'Enrollment is available to student accounts.'}
                  </p>
                )}
              </div>
            ) : selectedLesson ? (
              <div>
                <div className="mb-5">
                  <p className="text-xs font-semibold uppercase tracking-wide text-emerald-600">
                    {selectedLesson.sectionTitle || 'Lesson'}
                  </p>
                  <h2 className="mt-1 text-2xl font-bold font-heading text-slate-900">{selectedLesson.title}</h2>
                  {selectedLesson.duration && (
                    <p className="mt-1 text-sm text-stone-500">{selectedLesson.duration} min</p>
                  )}
                </div>

                {selectedLesson.videoUrl ? (
                  <LessonVideo videoUrl={selectedLesson.videoUrl} />
                ) : (
                  <div className="flex aspect-video w-full items-center justify-center rounded-2xl border border-dashed border-stone-300 bg-stone-100 text-sm text-stone-500">
                    No video for this lesson
                  </div>
                )}

                <div className="mt-6">
                  <h3 className="text-lg font-semibold font-heading text-slate-900">Lesson content</h3>
                  <div className="mt-3">
                    <LessonContent content={selectedLesson.content} />
                  </div>
                </div>

                {isEnrolled && (
                  <div className="mt-6 flex flex-wrap items-center gap-4 border-t border-stone-200 pt-5">
                    <button
                      type="button"
                      onClick={handleCompleteLesson}
                      disabled={
                        !enrollmentId ||
                        completingLessonId === selectedLesson.id ||
                        completedLessonIds.has(selectedLesson.id)
                      }
                      className="rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-emerald-300"
                    >
                      {completedLessonIds.has(selectedLesson.id)
                        ? 'Completed'
                        : completingLessonId === selectedLesson.id
                          ? 'Saving...'
                          : 'Mark as Completed'}
                    </button>
                    {!enrollmentId && (
                      <p className="text-sm text-stone-500">Progress tracking is unavailable for this enrollment.</p>
                    )}
                  </div>
                )}
              </div>
            ) : (
              <div className="flex min-h-[24rem] items-center justify-center text-center">
                <div>
                  <h2 className="text-xl font-bold font-heading text-slate-900">No lessons available</h2>
                  <p className="mt-2 text-sm text-stone-600">This course does not have any lessons yet.</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}
