export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL?.replace(/\/+$/, '') || 'http://localhost:8080/api';

export const SESSION_DURATION_MS = 12 * 60 * 60 * 1000; // 12 giờ
export const DEFAULT_ROOM_QUANTITY = 3;
export const SERVICE_TAX_RATE = 0.08;
