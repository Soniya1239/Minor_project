import { Link } from 'react-router-dom'
import { clampProgress } from '../utils/course'

export default function ProgressBar({ progressPercent = 0, quizTo, className = '' }) {
  const percent = clampProgress(progressPercent)

  return (
    <div className={className}>
      <div className="mb-2 flex items-center justify-between text-sm">
        <span className="font-medium text-slate-600">Progress</span>
        <span className="font-semibold text-slate-900">{percent}%</span>
      </div>

      <div
        className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200"
        role="progressbar"
        aria-valuenow={percent}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label="Course progress"
      >
        <div
          className="h-full rounded-full bg-indigo-600 transition-all"
          style={{ width: `${percent}%` }}
        />
      </div>

      {quizTo && (
        <Link
          to={quizTo}
          className="mt-3 inline-flex text-sm font-medium text-indigo-600 transition-colors hover:text-indigo-700"
        >
          Take course quiz →
        </Link>
      )}
    </div>
  )
}
