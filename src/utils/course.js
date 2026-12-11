export function getEntityId(entity) {
  if (!entity) return null
  if (typeof entity === 'string' || typeof entity === 'number') return String(entity)
  if (typeof entity !== 'object') return null

  const id = entity._id ?? entity.id ?? entity.enrollmentId ?? entity.enrollment
  if (id == null) return null

  if (typeof id === 'object') {
    const nestedId = id._id ?? id.id
    return nestedId == null ? null : String(nestedId)
  }

  return String(id)
}

export function clampProgress(value) {
  const number = Number(value)
  if (!Number.isFinite(number)) return 0
  return Math.min(100, Math.max(0, Math.round(number)))
}

export function unwrapList(data, keys = []) {
  if (Array.isArray(data)) return data
  if (!data || typeof data !== 'object') return []

  for (const key of keys) {
    if (Array.isArray(data[key])) return data[key]
  }

  if (Array.isArray(data.data)) return data.data

  if (data.data && typeof data.data === 'object' && data.data !== data) {
    return unwrapList(data.data, keys)
  }

  if (Array.isArray(data.items)) return data.items
  if (Array.isArray(data.results)) return data.results

  return []
}

export function extractCourses(data) {
  return unwrapList(data, ['courses', 'catalog', 'results', 'items'])
}

export function extractCourse(data) {
  if (!data) return null
  if (data.course && typeof data.course === 'object') return data.course
  if (data.data && typeof data.data === 'object' && !Array.isArray(data.data)) return data.data
  return data
}

export function getThumbnail(course) {
  return (
    course?.thumbnail ||
    course?.thumbnailUrl ||
    course?.image ||
    course?.coverImage ||
    course?.cover ||
    null
  )
}

export function getInstructorName(course) {
  const instructor = course?.instructor
  if (typeof instructor === 'string') return instructor

  return (
    instructor?.name ||
    course?.instructorName ||
    course?.instructor?.name ||
    course?.teacher?.name ||
    'LearnHub instructor'
  )
}

export function normalizeCourse(course) {
  if (!course || typeof course !== 'object') return null

  const courseId = course._id ?? course.id ?? course.slug ?? null

  return {
    ...course,
    id: courseId == null ? null : String(courseId),
    thumbnail: getThumbnail(course),
    instructorName: getInstructorName(course),
  }
}

export function getCourseQuizId(course) {
  const quiz = course?.quiz

  if (typeof quiz === 'string' || typeof quiz === 'number') return String(quiz)

  const quizId =
    course?.quizId ||
    quiz?._id ||
    quiz?.id ||
    course?.id ||
    course?._id ||
    null

  if (quizId == null) return null
  if (typeof quizId === 'object') return getEntityId(quizId)
  return String(quizId)
}

export function normalizeCompletedLessonIds(value) {
  if (!value) return []

  if (Array.isArray(value)) {
    return value.map((item) => getEntityId(item)).filter(Boolean)
  }

  if (typeof value === 'object') {
    return Object.entries(value)
      .filter(([, completed]) => Boolean(completed))
      .map(([lessonId]) => lessonId)
  }

  return []
}

export function normalizeEnrollment(enrollment) {
  if (!enrollment || typeof enrollment !== 'object') return null

  const course =
    [enrollment.course, enrollment.courseId, enrollment.course_id].find(
      (value) => value && typeof value === 'object' && !Array.isArray(value),
    ) || null

  const courseId =
    getEntityId(enrollment.course) ||
    getEntityId(enrollment.courseId) ||
    getEntityId(enrollment.course_id) ||
    null

  const completedLessons = normalizeCompletedLessonIds(
    enrollment.completedLessons ||
      enrollment.completedLessonIds ||
      enrollment.completed_lessons ||
      course?.completedLessons,
  )

  const progressPercent = clampProgress(
    enrollment.progressPercent ??
      enrollment.progress ??
      enrollment.progressPercentage ??
      enrollment.percentage ??
      course?.progressPercent ??
      course?.progress,
  )

  const lastLessonId =
    getEntityId(enrollment.lastLessonId) ||
    getEntityId(enrollment.currentLessonId) ||
    getEntityId(enrollment.lastAccessedLessonId) ||
    getEntityId(enrollment.lastLesson) ||
    getEntityId(enrollment.currentLesson) ||
    getEntityId(course?.lastLesson) ||
    null

  return {
    ...enrollment,
    id: getEntityId(enrollment),
    course: course ? normalizeCourse(course) : null,
    courseId,
    progressPercent,
    completedLessons,
    lastLessonId,
    enrolledAt: enrollment.enrolledAt || enrollment.enrolled_at || enrollment.createdAt || null,
    lastAccessedAt:
      enrollment.lastAccessedAt || enrollment.lastAccessed || enrollment.updatedAt || null,
  }
}

export function extractEnrollment(data) {
  if (!data) return null
  if (data.enrollment && typeof data.enrollment === 'object') {
    return normalizeEnrollment(data.enrollment)
  }
  if (data.data && typeof data.data === 'object' && !Array.isArray(data.data)) {
    return normalizeEnrollment(data.data)
  }
  return normalizeEnrollment(data)
}

export function normalizeEnrollments(data) {
  return unwrapList(data, ['enrollments', 'myCourses', 'courses', 'items', 'results'])
    .map((enrollment) => normalizeEnrollment(enrollment))
    .filter((enrollment) => enrollment && (enrollment.id || enrollment.courseId))
    .sort((a, b) => {
      const aTime = Date.parse(a.lastAccessedAt || a.enrolledAt || '') || 0
      const bTime = Date.parse(b.lastAccessedAt || b.enrolledAt || '') || 0
      return bTime - aTime
    })
}

export function findEnrollmentForCourse(enrollments, courseId) {
  if (!courseId) return null
  const target = String(courseId)

  return (
    enrollments.find(
      (enrollment) =>
        String(enrollment.courseId) === target ||
        String(enrollment.course?.id) === target ||
        String(enrollment.course?._id) === target,
    ) || null
  )
}

function toOrder(value, fallback) {
  const number = Number(value)
  return Number.isFinite(number) ? number : fallback
}

function normalizeLesson(lesson, index, sectionTitle) {
  const video = lesson?.videoUrl || lesson?.video || lesson?.mediaUrl || lesson?.url

  return {
    ...lesson,
    id: getEntityId(lesson) || `lesson-${index}`,
    title: lesson?.title || lesson?.name || `Lesson ${index + 1}`,
    sectionTitle:
      lesson?.sectionTitle || lesson?.section?.title || lesson?.section?.name || sectionTitle,
    videoUrl: typeof video === 'object' ? video?.url || video?.src || null : video || null,
    content: lesson?.content ?? lesson?.description ?? lesson?.body ?? '',
    order: toOrder(lesson?.order ?? lesson?.position, index),
    duration: lesson?.duration ?? lesson?.durationMinutes ?? null,
  }
}

export function getCourseSections(course) {
  if (!course || typeof course !== 'object') return []

  const rawSections = Array.isArray(course.sections)
    ? course.sections
    : Array.isArray(course.modules)
      ? course.modules
      : null

  if (rawSections?.length) {
    return rawSections
      .map((section, sectionIndex) => {
        const sectionTitle =
          section?.sectionTitle || section?.title || section?.name || `Section ${sectionIndex + 1}`
        const rawLessons = Array.isArray(section?.lessons)
          ? section.lessons
          : Array.isArray(section?.items)
            ? section.items
            : []

        return {
          id: getEntityId(section) || `section-${sectionIndex}`,
          title: sectionTitle,
          order: toOrder(section?.order ?? section?.position, sectionIndex),
          lessons: rawLessons
            .map((lesson, lessonIndex) => normalizeLesson(lesson, lessonIndex, sectionTitle))
            .sort((a, b) => a.order - b.order),
        }
      })
      .sort((a, b) => a.order - b.order)
  }

  const flatLessons = Array.isArray(course.lessons) ? course.lessons : []
  if (!flatLessons.length) return []

  const groups = new Map()

  flatLessons.forEach((lesson, index) => {
    const sectionTitle =
      lesson?.sectionTitle || lesson?.section?.title || lesson?.section?.name || 'Course content'

    if (!groups.has(sectionTitle)) {
      groups.set(sectionTitle, {
        id: `section-${groups.size}`,
        title: sectionTitle,
        order: toOrder(lesson?.sectionOrder ?? lesson?.order, index),
        lessons: [],
      })
    }

    groups.get(sectionTitle).lessons.push(normalizeLesson(lesson, index, sectionTitle))
  })

  return [...groups.values()]
    .map((section) => ({
      ...section,
      lessons: section.lessons.sort((a, b) => a.order - b.order),
    }))
    .sort((a, b) => a.order - b.order)
}

export function getCourseLessons(course) {
  return getCourseSections(course).flatMap((section) => section.lessons)
}
