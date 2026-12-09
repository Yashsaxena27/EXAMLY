import api from './api.js';

export async function startExam() {
  const { data } = await api.post('/exams/start');
  return data;
}

export async function fetchActiveExam() {
  const { data } = await api.get('/exams/active');
  return data;
}

export async function fetchExamAttempt(attemptId) {
  const { data } = await api.get(`/exams/${attemptId}`);
  return data;
}

export async function saveExamAnswer(attemptId, { questionId, selectedOptionIndex }) {
  const { data } = await api.patch(`/exams/${attemptId}/answers`, {
    questionId,
    selectedOptionIndex,
  });
  return data;
}

export async function submitExamAttempt(attemptId) {
  const { data } = await api.post(`/exams/${attemptId}/submit`);
  return data;
}

export async function fetchExamResult(attemptId) {
  const { data } = await api.get(`/exams/${attemptId}/result`);
  return data;
}

export async function fetchAttemptHistory({ page = 1, limit = 10 } = {}) {
  const { data } = await api.get('/history', { params: { page, limit } });
  return data;
}

export async function fetchStudentAnalytics() {
  const { data } = await api.get('/history/analytics');
  return data;
}
