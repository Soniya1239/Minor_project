import { clampProgress, getEntityId, unwrapList } from './course'

function toScoreObject(value) {
  if (value == null) return null

  if (typeof value === 'number') {
    return {
      score: value,
      total: null,
      percentage: value <= 100 ? clampProgress(value) : null,
      label: value <= 100 ? `${clampProgress(value)}%` : String(value),
    }
  }

  if (typeof value !== 'object') return null

  const rawScore =
    value.score ?? value.result ?? value.points ??
    (typeof value.correct === 'number' ? value.correct : null)
  const score =
    typeof rawScore === 'number'
      ? rawScore
      : rawScore && typeof rawScore === 'object'
        ? rawScore.score ?? rawScore.correct ?? rawScore.points ?? null
        : null

  const total =
    value.total ?? value.totalQuestions ?? value.outOf ??
    (rawScore && typeof rawScore === 'object' ? rawScore.total ?? rawScore.totalQuestions ?? rawScore.outOf : null)

  const percentage =
    value.percentage ?? value.scorePercent ?? value.percent ??
    (rawScore && typeof rawScore === 'object' ? rawScore.percentage ?? rawScore.percent : null) ??
    (score != null && total ? clampProgress((score / total) * 100) : null)

  if (score == null && total == null && percentage == null) return null

  const label =
    score != null && total != null
      ? `${score}/${total}${percentage != null ? ` (${percentage}%)` : ''}`
      : percentage != null
        ? `${percentage}%`
        : String(score ?? total)

  return {
    score,
    total,
    percentage: percentage == null ? null : clampProgress(percentage),
    label,
    attemptedAt: value.attemptedAt || value.createdAt || value.submittedAt || null,
  }
}

function getBestQuizScore(record) {
  const candidates = [
    record?.quizScore,
    record?.bestScore,
    record?.score,
    ...(Array.isArray(record?.quizScores) ? record.quizScores : []),
    ...(Array.isArray(record?.quizAttempts) ? record.quizAttempts : []),
    ...(Array.isArray(record?.attempts) ? record.attempts : []),
  ]

  const scores = candidates.map(toScoreObject).filter(Boolean)
  if (!scores.length) return null

  return scores.reduce((best, current) => {
    const bestValue = best.percentage ?? best.score ?? -1
    const currentValue = current.percentage ?? current.score ?? -1
    return currentValue > bestValue ? current : best
  })
}

export function normalizeStudentRecord(record) {
  if (!record || typeof record !== 'object') return null

  const student =
    [record.student, record.user, record.enrollment?.student, record.enrollment?.user].find(
      (value) => value && typeof value === 'object' && !Array.isArray(value),
    ) || record

  const name =
    student.name ||
    student.fullName ||
    [student.firstName, student.lastName].filter(Boolean).join(' ') ||
    record.name ||
    record.studentName ||
    'Student'

  const email = student.email || record.email || ''
  const progressPercent = clampProgress(
    record.progressPercent ??
      record.progress ??
      student.progressPercent ??
      record.enrollment?.progressPercent,
  )
  const quizScore = getBestQuizScore(record) || getBestQuizScore(student)

  return {
    id: getEntityId(student) || getEntityId(record.student) || getEntityId(record) || null,
    name,
    email,
    progressPercent,
    quizScore,
  }
}

export function extractStudents(data) {
  return unwrapList(data, ['students', 'enrollments', 'roster', 'data', 'items', 'results'])
    .map((student) => normalizeStudentRecord(student))
    .filter(Boolean)
}
