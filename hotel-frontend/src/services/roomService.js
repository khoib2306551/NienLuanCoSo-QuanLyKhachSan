import apiClient from './apiClient';

export const roomService = {
  getAll: () => apiClient.get('/rooms').then((res) => res.data),
  getById: (id) => apiClient.get(`/rooms/${id}`).then((res) => res.data),
  getByCity: (city) =>
    apiClient.get(`/rooms/city/${encodeURIComponent(city)}`).then((res) => res.data),
  filter: (params) => apiClient.get('/rooms/filter', { params }).then((res) => res.data),
  getAvailability: (checkIn, checkOut) =>
    apiClient
      .get('/rooms/availability', { params: { checkIn, checkOut } })
      .then((res) => res.data),
  create: (payload) => apiClient.post('/rooms', payload).then((res) => res.data),
  update: (id, payload) => apiClient.put(`/rooms/${id}`, payload).then((res) => res.data),
  remove: (id) => apiClient.delete(`/rooms/${id}`).then((res) => res.data)
};
