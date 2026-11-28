const DEFAULT_PREFS = {
  bookingConfirm: true,
  checkinReminder: true,
  promoDeals: false
};

const getKey = (userId) => `gocheap_prefs_${userId || 'guest'}`;

export const getUserPrefs = (userId) => {
  try {
    const raw = localStorage.getItem(getKey(userId));
    if (!raw) return { ...DEFAULT_PREFS };
    return { ...DEFAULT_PREFS, ...JSON.parse(raw) };
  } catch {
    return { ...DEFAULT_PREFS };
  }
};

export const saveUserPrefs = (userId, nextPrefs) => {
  const merged = { ...DEFAULT_PREFS, ...nextPrefs };
  localStorage.setItem(getKey(userId), JSON.stringify(merged));
  return merged;
};