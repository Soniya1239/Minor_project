import { Link } from 'react-router-dom'
import { BookOpen, PlayCircle, Clock } from 'lucide-react'
import { normalizeCourse } from '../utils/course'

export default function CourseCard({ course, showProgress = false, progressPercent = 0 }) {
  const normalized = normalizeCourse(course)

  if (!normalized) return null

  const courseId = normalized.id || normalized.slug
  const coursePath = courseId ? `/courses/${courseId}` : '#'
  const category =
    typeof normalized.category === 'object'
      ? normalized.category?.name || normalized.category?.title
      : normalized.category
  const initials = normalized.title
    ?.split(/\s+/)
    .map((word) => word[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()
  const _description =
    [normalized.description, normalized.summary].find(
      (value) => typeof value === 'string' && value.trim(),
    ) || 'No description available.'

  const instructorInitials = normalized.instructorName
    ?.split(/\s+/)
    .map((word) => word[0])
    .join('')
    .slice(0, 2)
    .toUpperCase() || 'IN'

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-stone-200/90 bg-white shadow-[0_2px_10px_-3px_rgba(0,0,0,0.06)] hover:shadow-[0_4px_20px_-3px_rgba(0,0,0,0.08)] transition-all duration-200">
      <Link to={coursePath} className="block relative aspect-video overflow-hidden">
        <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-stone-100 to-stone-200">
          <span className="text-4xl font-bold font-heading text-stone-400">{initials || 'LH'}</span>
        </div>
        {normalized.thumbnail && (
          <img
            src={normalized.thumbnail}
            alt={normalized.title}
            className="absolute inset-0 h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
            onError={(event) => {
              event.currentTarget.style.display = 'none'
            }}
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-slate-900/70 via-slate-900/20 to-transparent" />
        {normalized.level && (
          <span className="absolute top-3 right-3 rounded-full bg-white/95 backdrop-blur-sm px-2.5 py-1 text-xs font-semibold text-slate-900 shadow-sm">
            {normalized.level}
          </span>
        )}
        <div className="absolute bottom-3 left-3 flex items-center gap-1.5 text-white">
          <PlayCircle className="h-4 w-4" />
          <span className="text-xs font-medium">Preview</span>
        </div>
      </Link>

      <div className="flex flex-1 flex-col p-5">
        <div className="mb-2 flex items-center gap-2">
          {category && (
            <span className="text-xs font-semibold uppercase tracking-wide text-stone-500">{category}</span>
          )}
        </div>

        <Link to={coursePath}>
          <h2 className="text-lg font-semibold font-heading text-slate-900 line-clamp-2 leading-tight transition-colors group-hover:text-emerald-600">
            {normalized.title || 'Untitled course'}
          </h2>
        </Link>

        <div className="mt-3 flex items-center gap-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-xs font-semibold text-slate-600">
            {instructorInitials}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-slate-900 truncate">{normalized.instructorName || 'Instructor'}</p>
          </div>
        </div>

        <div className="mt-3 flex items-center gap-4 text-xs text-stone-500">
          <div className="flex items-center gap-1">
            <BookOpen className="h-3.5 w-3.5" />
            <span>{normalized.lessonCount || 'Multiple'} lessons</span>
          </div>
          <div className="flex items-center gap-1">
            <Clock className="h-3.5 w-3.5" />
            <span>{normalized.duration || 'Self-paced'}</span>
          </div>
        </div>

        {showProgress && (
          <div className="mt-4">
            <div className="mb-1.5 flex items-center justify-between text-xs">
              <span className="text-stone-600">Progress</span>
              <span className="font-medium text-slate-900">{progressPercent}%</span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-stone-100">
              <div
                className="h-full bg-emerald-500 transition-all duration-300"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>
        )}

        <Link
          to={coursePath}
          className="mt-4 inline-flex items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-slate-800"
        >
          {showProgress ? 'Continue' : 'View course'}
          <PlayCircle className="h-4 w-4" />
        </Link>
      </div>
    </article>
  )
}
