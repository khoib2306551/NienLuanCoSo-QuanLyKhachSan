import apiClient from './apiClient';

export const paymentService = {
  processPayment: (payload) =>
    apiClient.post('/payments/process', payload).then((res) => res.data),
  getByBookingId: (bookingId) =>
    apiClient.get(`/payments/booking/${bookingId}`).then((res) => res.data)
};
