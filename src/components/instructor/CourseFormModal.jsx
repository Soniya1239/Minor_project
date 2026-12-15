import { useState } from 'react'
import { getApiErrorMessage } from '../../api/axios'
import { createCourse, updateCourse } from '../../api/instructor'
import { getCourseSections } from '../../utils/course'

const LEVEL_OPTIONS = ['Beginner', 'Intermediate', 'Advanced']
const inputClass =
  'w-full rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none transition-colors focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100'

function createId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`
}

function contentToText(content) {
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

function initialDescription(course) {
  const value = course?.description || course?.summary || course?.content
  return typeof value === 'string' ? value : ''
}

function initialCategory(course) {
  const category = course?.category
  if (typeof category === 'object') return category?.name || category?.title || ''
  return category || ''
}

function createLesson() {
  return { id: createId(), title: '', videoUrl: '', content: '', order: 0 }
}

function createSection() {
  return { id: createId(), sectionTitle: '', order: 0, lessons: [createLesson()] }
}

function buildInitialSections(course) {
  const sections = getCourseSections(course)
  if (!sections.length) return [createSection()]

  return sections.map((section, sectionIndex) => ({
    id: section.id || createId(),
    sectionTitle: section.title || '',
    order: sectionIndex,
    lessons: section.lessons
      .map((lesson, lessonIndex) => ({
        id: lesson.id || createId(),
        _id: lesson._id,
        originalId: lesson.id,
        title: lesson.title || '',
        videoUrl: lesson.videoUrl || '',
        content: contentToText(lesson.content),
        order: lesson.order ?? lessonIndex,
      }))
      .sort((a, b) => a.order - b.order),
  }))
}

export default function CourseFormModal({ course, onClose, onSaved }) {
  const isEditing = Boolean(course)
  const [title, setTitle] = useState(course?.title || '')
  const [description, setDescription] = useState(initialDescription(course))
  const [category, setCategory] = useState(initialCategory(course))
  const [level, setLevel] = useState(course?.level || 'Beginner')
  const [thumbnail, setThumbnail] = useState(course?.thumbnail || course?.thumbnailUrl || '')
  const [isPublished, setIsPublished] = useState(course ? Boolean(course.isPublished ?? true) : true)
  const [sections, setSections] = useState(() => buildInitialSections(course))
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  const updateSection = (sectionId, field, value) => {
    setSections((previousSections) =>
      previousSections.map((section) =>
        section.id === sectionId ? { ...section, [field]: value } : section,
      ),
    )
  }

  const updateLesson = (sectionId, lessonId, field, value) => {
    setSections((previousSections) =>
      previousSections.map((section) =>
        section.id === sectionId
          ? {
              ...section,
              lessons: section.lessons.map((lesson) =>
                lesson.id === lessonId ? { ...lesson, [field]: value } : lesson,
              ),
            }
          : section,
      ),
    )
  }

  const addSection = () => {
    setSections((previousSections) => [
      ...previousSections,
      { ...createSection(), order: previousSections.length },
    ])
  }

  const removeSection = (sectionId) => {
    setSections((previousSections) => previousSections.filter((section) => section.id !== sectionId))
  }

  const addLesson = (sectionId) => {
    setSections((previousSections) =>
      previousSections.map((section) =>
        section.id === sectionId
          ? { ...section, lessons: [...section.lessons, { ...createLesson(), order: section.lessons.length }] }
          : section,
      ),
    )
  }

  const removeLesson = (sectionId, lessonId) => {
    setSections((previousSections) =>
      previousSections.map((section) =>
        section.id === sectionId
          ? { ...section, lessons: section.lessons.filter((lesson) => lesson.id !== lessonId) }
          : section,
      ),
    )
  }

  const buildPayload = () => {
    const payloadSections = sections
      .filter(
        (section) =>
          section.sectionTitle.trim() ||
          section.lessons.some(
            (lesson) => lesson.title.trim() || lesson.videoUrl.trim() || lesson.content.trim(),
          ),
      )
      .map((section, sectionIndex) => {
        const sectionTitle = section.sectionTitle.trim() || `Section ${sectionIndex + 1}`
        const lessons = section.lessons
          .filter(
            (lesson) => lesson.title.trim() || lesson.videoUrl.trim() || lesson.content.trim(),
          )
          .map((lesson, lessonIndex) => {
            const payload = {
              title: lesson.title.trim() || `Lesson ${lessonIndex + 1}`,
              videoUrl: lesson.videoUrl.trim(),
              content: lesson.content,
              order: lessonIndex,
            }

            if (lesson._id) payload._id = lesson._id
            if (lesson.originalId && !String(lesson.originalId).startsWith('lesson-')) {
              payload.id = lesson.originalId
            }

            return payload
          })

        const sectionPayload = {
          sectionTitle,
          title: sectionTitle,
          order: sectionIndex,
          lessons,
        }
        if (section._id) sectionPayload._id = section._id
        return sectionPayload
      })

    return {
      title: title.trim(),
      description: description.trim(),
      category: category.trim(),
      level,
      thumbnail: thumbnail.trim(),
      isPublished,
      sections: payloadSections,
    }
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (!title.trim()) {
      setError('Course title is required.')
      return
    }

    setSubmitting(true)
    setError('')

    try {
      const payload = buildPayload()
      const data = isEditing
        ? await updateCourse(course.id || course._id, payload)
        : await createCourse(payload)
      onSaved?.(data)
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Unable to save course. Please try again.'))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/50 p-4"
      onClick={onClose}
    >
      <div
        className="max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-2xl bg-white shadow-xl"
        onClick={(event) => event.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="course-form-title"
      >
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white px-6 py-4">
          <div>
            <h2 id="course-form-title" className="text-xl font-bold text-slate-900">
              {isEditing ? 'Edit course' : 'Create course'}
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              {isEditing ? 'Update course details, sections, and lessons.' : 'Add a new course to the catalog.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900"
            aria-label="Close course form"
          >
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6 p-6">
          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800" role="alert">
              {error}
            </div>
          )}

          <div className="grid gap-5 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label htmlFor="course-title" className="mb-2 block text-sm font-medium text-slate-700">
                Title
              </label>
              <input
                id="course-title"
                type="text"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                className={inputClass}
                placeholder="React for Beginners"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="course-description" className="mb-2 block text-sm font-medium text-slate-700">
                Description
              </label>
              <textarea
                id="course-description"
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                rows={4}
                className={inputClass}
                placeholder="What will students learn?"
              />
            </div>

            <div>
              <label htmlFor="course-category" className="mb-2 block text-sm font-medium text-slate-700">
                Category
              </label>
              <input
                id="course-category"
                type="text"
                value={category}
                onChange={(event) => setCategory(event.target.value)}
                className={inputClass}
                placeholder="Web Development"
              />
            </div>

            <div>
              <label htmlFor="course-level" className="mb-2 block text-sm font-medium text-slate-700">
                Level
              </label>
              <select
                id="course-level"
                value={level}
                onChange={(event) => setLevel(event.target.value)}
                className={inputClass}
              >
                {LEVEL_OPTIONS.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="course-thumbnail" className="mb-2 block text-sm font-medium text-slate-700">
                Thumbnail URL
              </label>
              <input
                id="course-thumbnail"
                type="url"
                value={thumbnail}
                onChange={(event) => setThumbnail(event.target.value)}
                className={inputClass}
                placeholder="https://example.com/thumbnail.jpg"
              />
            </div>

            <label className="flex items-center gap-3 sm:col-span-2">
              <input
                type="checkbox"
                checked={isPublished}
                onChange={(event) => setIsPublished(event.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
              />
              <span className="text-sm font-medium text-slate-700">Published</span>
            </label>
          </div>

          <div>
            <div className="mb-3 flex items-center justify-between">
              <div>
                <h3 className="text-lg font-semibold text-slate-900">Curriculum</h3>
                <p className="text-sm text-slate-500">Add sections and lessons for this course.</p>
              </div>
              <button
                type="button"
                onClick={addSection}
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100"
              >
                Add section
              </button>
            </div>

            <div className="space-y-4">
              {sections.map((section, sectionIndex) => (
                <div key={section.id} className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                  <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-indigo-50 text-sm font-semibold text-indigo-700">
                      {sectionIndex + 1}
                    </span>
                    <input
                      type="text"
                      value={section.sectionTitle}
                      onChange={(event) => updateSection(section.id, 'sectionTitle', event.target.value)}
                      className={inputClass}
                      placeholder="Section title"
                      aria-label={`Section ${sectionIndex + 1} title`}
                    />
                    <button
                      type="button"
                      onClick={() => removeSection(section.id)}
                      className="rounded-lg border border-red-200 px-3 py-2 text-sm font-medium text-red-600 transition-colors hover:bg-red-50"
                    >
                      Remove
                    </button>
                  </div>

                  <div className="space-y-3">
                    {section.lessons.map((lesson, lessonIndex) => (
                      <div key={lesson.id} className="rounded-lg border border-slate-200 bg-white p-4">
                        <div className="mb-3 flex items-center justify-between">
                          <p className="text-sm font-medium text-slate-700">Lesson {lessonIndex + 1}</p>
                          <button
                            type="button"
                            onClick={() => removeLesson(section.id, lesson.id)}
                            className="text-sm font-medium text-red-600 transition-colors hover:text-red-700"
                          >
                            Remove lesson
                          </button>
                        </div>

                        <div className="grid gap-3">
                          <input
                            type="text"
                            value={lesson.title}
                            onChange={(event) => updateLesson(section.id, lesson.id, 'title', event.target.value)}
                            className={inputClass}
                            placeholder="Lesson title"
                            aria-label={`Section ${sectionIndex + 1} lesson ${lessonIndex + 1} title`}
                          />
                          <input
                            type="url"
                            value={lesson.videoUrl}
                            onChange={(event) => updateLesson(section.id, lesson.id, 'videoUrl', event.target.value)}
                            className={inputClass}
                            placeholder="Video URL (YouTube or MP4)"
                            aria-label={`Section ${sectionIndex + 1} lesson ${lessonIndex + 1} video URL`}
                          />
                          <textarea
                            value={lesson.content}
                            onChange={(event) => updateLesson(section.id, lesson.id, 'content', event.target.value)}
                            rows={3}
                            className={inputClass}
                            placeholder="Lesson content"
                            aria-label={`Section ${sectionIndex + 1} lesson ${lessonIndex + 1} content`}
                          />
                        </div>
                      </div>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() => addLesson(section.id)}
                    className="mt-3 rounded-lg border border-indigo-200 px-3 py-2 text-sm font-medium text-indigo-700 transition-colors hover:bg-indigo-50"
                  >
                    Add lesson
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="flex flex-col-reverse gap-3 border-t border-slate-200 pt-5 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-indigo-400"
            >
              {submitting ? 'Saving...' : isEditing ? 'Save changes' : 'Create course'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
