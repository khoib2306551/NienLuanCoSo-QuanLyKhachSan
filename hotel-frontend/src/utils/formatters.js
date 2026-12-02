export function getTodayStr() {
  return new Date().toISOString().split('T')[0];
}

export function getTomorrowStr() {
  return new Date(Date.now() + 86400000).toISOString().split('T')[0];
}

export function formatCurrency(value, suffix = ' ₫') {
  return `${Number(value || 0).toLocaleString('vi-VN')}${suffix}`;
}

export function formatDateTime(dateTime) {
  if (!dateTime) return '—';
  try {
    const d = new Date(dateTime);
    if (Number.isNaN(d.getTime())) return dateTime;
    return d.toLocaleString('vi-VN', {
      hour: '2-digit',
      minute: '2-digit',
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    });
  } catch {
    return dateTime;
  }
}

export function calculateNights(checkInDate, checkOutDate) {
  if (!checkInDate || !checkOutDate) return 0;
  const start = new Date(checkInDate);
  const end = new Date(checkOutDate);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return 0;
  const diff = Math.round((end - start) / (1000 * 60 * 60 * 24));
  if (diff < 0) return 0;
  return diff === 0 ? 1 : diff;
}

export function extractErrorMessage(error, fallback = 'Có lỗi xảy ra, vui lòng thử lại.') {
  if (!error) return fallback;
  if (typeof error === 'string') return error;
  const data = error.response?.data;
  if (typeof data === 'string' && data.trim()) return data;
  if (data?.message) return data.message;
  if (data?.error) return data.error;
  if (error.message === 'Network Error') {
    return 'Không thể kết nối đến máy chủ. Vui lòng kiểm tra Backend đang chạy.';
  }
  return error.message || fallback;
}
