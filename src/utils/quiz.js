import { clampProgress, getEntityId, unwrapList } from './course'

export function extractQuiz(data) {
  if (!data) return null
  if (data.quiz && typeof data.quiz === 'object') return data.quiz
  if (data.data && typeof data.data === 'object' && !Array.isArray(data.data)) return data.data
  return data
}

function normalizeOption(option, index) {
  if (typeof option === 'string' || typeof option === 'number') return String(option)
  if (option && typeof option === 'object') {
    return String(option.text || option.label || option.value || option.answer || `Option ${index + 1}`)
  }
  return `Option ${index + 1}`
}

function normalizeQuestion(question, index) {
  const rawOptions = Array.isArray(question?.options)
    ? question.options
    : Array.isArray(question?.choices)
      ? question.choices
      : []

  let correctIndex = Number(question?.correctIndex ?? question?.correctOption ?? question?.answerIndex)
  if (!Number.isFinite(correctIndex) && question?.correctAnswer != null) {
    const normalizedOptions = rawOptions.map((option, optionIndex) => normalizeOption(option, optionIndex))
    correctIndex = normalizedOptions.findIndex((option) => option === String(question.correctAnswer))
  }

  return {
    ...question,
    id: getEntityId(question) || `question-${index}`,
    text: question?.text || question?.question || question?.title || question?.prompt || `Question ${index + 1}`,
    options: rawOptions.map((option, optionIndex) => normalizeOption(option, optionIndex)),
    correctIndex: Number.isFinite(correctIndex) && correctIndex >= 0 ? correctIndex : 0,
  }
}

export function normalizeQuestions(quiz) {
  const source =
    quiz?.questions || quiz?.quiz?.questions || quiz?.assessment?.questions || quiz?.quiz?.assessment?.questions
  if (!Array.isArray(source)) return []
  return source.map((question, index) => normalizeQuestion(question, index))
}

function toScoreObject(value) {
  if (value == null) return null

  if (typeof value === 'number') {
    return {
      score: value,
      total: null,
      percentage: value <= 100 ? clampProgress(value) : null,
      correctAnswers: null,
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

  return {
    score,
    total,
    percentage: percentage == null ? null : clampProgress(percentage),
    correctAnswers: value.correctAnswers ?? value.correct ?? null,
    attemptedAt: value.attemptedAt || value.createdAt || value.submittedAt || null,
  }
}

export function extractScore(data) {
  const scoreObject = toScoreObject(data?.score ?? data?.result ?? data) || {}
  const total = data?.total ?? data?.totalQuestions ?? scoreObject.total ?? null
  const score = data?.score != null && typeof data.score === 'number' ? data.score : scoreObject.score
  const percentage =
    data?.percentage ?? data?.scorePercent ?? scoreObject.percentage ??
    (score != null && total ? clampProgress((score / total) * 100) : null)

  return {
    score,
    total,
    percentage: percentage == null ? null : clampProgress(percentage),
    correctAnswers: data?.correctAnswers ?? scoreObject.correctAnswers ?? null,
    passed: data?.passed ?? null,
  }
}

function formatAttemptDate(value) {
  if (!value) return '—'
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? '—' : date.toLocaleString()
}

function normalizeAttempt(attempt) {
  if (!attempt || typeof attempt !== 'object') return null

  const score = extractScore({ ...attempt, score: attempt.score ?? attempt.result })
  const attemptedAt =
    attempt.attemptedAt || attempt.createdAt || attempt.submittedAt || attempt.updatedAt || null

  return {
    ...attempt,
    id: getEntityId(attempt),
    score: score.score,
    total: score.total,
    percentage: score.percentage,
    correctAnswers: score.correctAnswers,
    attemptedAt,
    displayDate: formatAttemptDate(attemptedAt),
  }
}

export function normalizeQuizAttempts(data) {
  return unwrapList(data, ['attempts', 'quizAttempts', 'history', 'results', 'items'])
    .map((attempt) => normalizeAttempt(attempt))
    .filter(Boolean)
    .sort((a, b) => (Date.parse(b.attemptedAt || '') || 0) - (Date.parse(a.attemptedAt || '') || 0))
}

function findOptionIndex(question, value) {
  if (value == null || !question?.options) return null
  if (typeof value === 'number') return value

  const text = String(value)
  const index = question.options.findIndex((option) => option === text)
  return index >= 0 ? index : null
}

function normalizeResultItem(item, index, questions, submittedAnswers) {
  const rawQuestionIndex = item?.questionIndex ?? item?.index
  const questionIndex = Number.isFinite(Number(rawQuestionIndex))
    ? Number(rawQuestionIndex)
    : index
  const question = questions[questionIndex] || questions[index]

  const selectedIndex =
    item?.selectedIndex ??
    item?.selectedOptionIndex ??
    item?.answerIndex ??
    findOptionIndex(question, item?.selectedOption ?? item?.selectedAnswer ?? item?.answer) ??
    submittedAnswers[questionIndex] ??
    submittedAnswers[index] ??
    null

  const correctIndex = item?.correctIndex ?? item?.correctOptionIndex ?? question?.correctIndex ?? 0
  const isCorrect =
    item?.isCorrect ?? item?.correct ?? (selectedIndex != null && selectedIndex === correctIndex)

  return {
    questionIndex,
    questionText: question?.text || item?.questionText || item?.text || `Question ${questionIndex + 1}`,
    selectedIndex,
    selectedText:
      question?.options?.[selectedIndex] ||
      (typeof item?.selectedOption === 'string' ? item.selectedOption : null) ||
      (typeof item?.selectedAnswer === 'string' ? item.selectedAnswer : null) ||
      (selectedIndex == null ? 'Not answered' : 'Unknown option'),
    correctIndex,
    correctText: question?.options?.[correctIndex] || item?.correctText || 'Unknown',
    isCorrect: Boolean(isCorrect),
  }
}

export function normalizeQuizResult(data, questions = [], submittedAnswers = []) {
  const score = extractScore(data || {})
  const rawResults =
    data?.results || data?.breakdown || data?.questionResults || data?.answerBreakdown

  const results = Array.isArray(rawResults)
    ? rawResults.map((item, index) => normalizeResultItem(item, index, questions, submittedAnswers))
    : questions.map((question, index) =>
        normalizeResultItem(
          { questionIndex: index },
          index,
          questions,
          submittedAnswers,
        ),
      )

  return {
    ...score,
    results,
  }
}
