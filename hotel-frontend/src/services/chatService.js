import apiClient from './apiClient';

export const chatService = {
  getMessages: (sessionId) =>
    apiClient
      .get('/bookings/support-chat/messages', { params: { sessionId } })
      .then((res) => res.data),
  getConversations: () =>
    apiClient.get('/bookings/support-chat/conversations').then((res) => res.data),
  sendMessage: (payload) =>
    apiClient.post('/bookings/support-chat/send', payload).then((res) => res.data),
  markAsRead: (sessionId) =>
    apiClient
      .put('/bookings/support-chat/read', null, { params: { sessionId } })
      .then((res) => res.data)
};
