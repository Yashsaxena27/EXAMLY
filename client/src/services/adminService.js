import api from './api.js';

export async function fetchAdminDashboard() {
  const { data } = await api.get('/admin/dashboard');
  return data;
}

export async function fetchAdminQuestions(params = {}) {
  const { data } = await api.get('/admin/questions', { params });
  return data;
}

export async function createAdminQuestion(payload) {
  const { data } = await api.post('/admin/questions', payload);
  return data;
}

export async function updateAdminQuestion(id, payload) {
  const { data } = await api.patch(`/admin/questions/${id}`, payload);
  return data;
}

export async function deleteAdminQuestion(id) {
  const { data } = await api.delete(`/admin/questions/${id}`);
  return data;
}
