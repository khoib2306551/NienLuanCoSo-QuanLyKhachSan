import apiClient from './apiClient';

export const bookingService = {
  getAll: () => apiClient.get('/bookings').then((res) => res.data),
  getById: (id) => apiClient.get(`/bookings/${id}`).then((res) => res.data),
  getByUser: (userId) => apiClient.get(`/bookings/user/${userId}`).then((res) => res.data),
  updateStatus: (bookingId, status) =>
    apiClient.put(`/bookings/${bookingId}/status`, { status }).then((res) => res.data),
  markAsPaid: (bookingId) =>
    apiClient.put(`/bookings/${bookingId}/pay`).then((res) => res.data),
  cancel: (bookingId) =>
    apiClient.put(`/bookings/${bookingId}/cancel`).then((res) => res.data),
  remove: (bookingId) => apiClient.delete(`/bookings/${bookingId}`).then((res) => res.data),
  deleteAllCancelled: () => apiClient.delete('/bookings/cancelled').then((res) => res.data),
  getRevenueStats: (year) =>
    apiClient.get('/bookings/revenue-stats', { params: { year } }).then((res) => res.data)
};
