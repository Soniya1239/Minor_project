import api from './axios'

function cleanParams(filters = {}) {
  const params = {}

  if (filters.q?.trim()) params.q = filters.q.trim()
  if (filters.category) params.category = filters.category
  if (filters.level) params.level = filters.level

  return params
}

export async function getCourses(filters = {}) {
  const { data } = await api.get('/courses', { params: cleanParams(filters) })
  return data
}

export async function getCourse(id) {
  const { data } = await api.get(`/courses/${id}`)
  return data
}

export async function enrollInCourse(id) {
  const { data } = await api.post(`/courses/${id}/enroll`)
  return data
}

export async function getEnrollments() {
  const { data } = await api.get('/enrollments')
  return data
}

export async function completeLesson(enrollmentId, lessonId) {
  const { data } = await api.put(`/enrollments/${enrollmentId}/complete-lesson`, {
    lessonId,
  })
  return data
}
