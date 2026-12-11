import api from './axios'

export async function getQuiz(id) {
  const { data } = await api.get(`/quizzes/${id}`)
  return data
}

export async function getQuizAttempts(id) {
  const { data } = await api.get(`/quizzes/${id}/attempts`)
  return data
}

export async function submitQuizAttempt(id, answers) {
  const { data } = await api.post(`/quizzes/${id}/attempt`, { answers })
  return data
}
