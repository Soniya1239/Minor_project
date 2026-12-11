import api from './axios'

function isMethodNotAllowed(error) {
  const status = error.response?.status
  return status === 404 || status === 405
}

export async function createCourse(payload) {
  const { data } = await api.post('/courses', payload)
  return data
}

export async function updateCourse(id, payload) {
  try {
    const { data } = await api.put(`/courses/${id}`, payload)
    return data
  } catch (error) {
    if (isMethodNotAllowed(error)) {
      const { data } = await api.patch(`/courses/${id}`, payload)
      return data
    }
    throw error
  }
}

export async function toggleCoursePublish(id, isPublished) {
  try {
    const { data } = await api.patch(`/courses/${id}`, { isPublished })
    return data
  } catch (error) {
    if (isMethodNotAllowed(error)) {
      const { data } = await api.put(`/courses/${id}`, { isPublished })
      return data
    }
    throw error
  }
}

export async function getInstructorCourses() {
  try {
    const { data } = await api.get('/instructor/courses')
    return data
  } catch {
    const { data } = await api.get('/courses')
    return data
  }
}

export async function getInstructorCourse(id) {
  try {
    const { data } = await api.get(`/instructor/courses/${id}`)
    return data
  } catch {
    const { data } = await api.get(`/courses/${id}`)
    return data
  }
}

export async function createQuiz(payload) {
  const { courseId, ...quizPayload } = payload

  try {
    const { data } = await api.post('/quizzes', { courseId, ...quizPayload })
    return data
  } catch (error) {
    if (isMethodNotAllowed(error)) {
      const { data } = await api.post(`/courses/${courseId}/quiz`, quizPayload)
      return data
    }
    throw error
  }
}

export async function getCourseStudents(courseId) {
  const { data } = await api.get(`/instructor/courses/${courseId}/students`)
  return data
}
