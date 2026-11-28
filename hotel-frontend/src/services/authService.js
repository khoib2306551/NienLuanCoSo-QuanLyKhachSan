import apiClient from './apiClient';

export const authService = {
  login: (payload) => apiClient.post('/auth/login', payload).then((res) => res.data),
  register: (payload) => apiClient.post('/auth/register', payload).then((res) => res.data),
  getUsers: () => apiClient.get('/auth/users').then((res) => res.data),
  createUser: (payload) => apiClient.post('/auth/users', payload).then((res) => res.data),
  updateUser: (id, payload) => apiClient.put(`/auth/users/${id}`, payload).then((res) => res.data),
  deleteUser: (id) => apiClient.delete(`/auth/users/${id}`).then((res) => res.data),
  changePassword: (payload) => apiClient.put('/auth/change-password', payload).then((res) => res.data),
  toggleUserLock: (id) => apiClient.put(`/auth/users/${id}/toggle-lock`).then((res) => res.data),
  updateMyProfile: (payload) => apiClient.put('/auth/me', payload).then((res) => res.data),
};
