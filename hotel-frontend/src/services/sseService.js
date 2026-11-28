import { API_BASE_URL } from '../config/env';

export function subscribeBookingUpdates(onUpdate) {
  const eventSource = new EventSource(`${API_BASE_URL}/bookings/stream`);

  eventSource.addEventListener('booking-update', () => {
    if (typeof onUpdate === 'function') {
      onUpdate();
    }
  });

  eventSource.onerror = () => {
    // Trình duyệt tự động kết nối lại khi đường truyền SSE gián đoạn
  };

  return () => {
    eventSource.close();
  };
}
