import api from './api.js';

export async function registerUser(payload) {
  const { data } = await api.post('/auth/register', payload);
  return data;
}

export async function loginUser(payload) {
  const { data } = await api.post('/auth/login', payload);
  return data;
}

export async function logoutUser() {
  const { data } = await api.post('/auth/logout');
  return data;
}

export async function fetchCurrentUser() {
  const { data } = await api.get('/auth/me');
  return data;
}

export async function updateUserProfile(payload) {
  const { data } = await api.patch('/auth/me', payload);
  return data;
}

export async function changeUserPassword(payload) {
  const { data } = await api.patch('/auth/password', payload);
  return data;
}
