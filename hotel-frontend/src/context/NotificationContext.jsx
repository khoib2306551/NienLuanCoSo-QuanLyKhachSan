import React, { createContext, useContext, useState, useCallback, useMemo } from 'react';
import '../components/common/NotificationUI.css';

const NotificationContext = createContext(null);

export function NotificationProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const [confirmState, setConfirmState] = useState(null);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const notify = useCallback(
      (message, type = 'info', duration = 3500) => {
        const id = Date.now() + Math.random();
        setToasts((prev) => {
          if (prev.some((t) => t.message === message && t.type === type)) {
            return prev;
          }
          return [...prev, { id, message, type }];
        });
        if (duration > 0) {
          setTimeout(() => removeToast(id), duration);
        }
      },
      [removeToast]
  );

  const confirm = useCallback((options) => {
    const normalized =
      typeof options === 'string'
        ? { title: 'Xác nhận thao tác', message: options }
        : options;

    return new Promise((resolve) => {
      setConfirmState({
        title: normalized.title || 'Xác nhận thao tác',
        message: normalized.message || 'Bạn có chắc chắn muốn tiếp tục?',
        confirmText: normalized.confirmText || 'Xác nhận',
        cancelText: normalized.cancelText || 'Hủy',
        danger: Boolean(normalized.danger),
        resolve
      });
    });
  }, []);

  const handleConfirmClose = (result) => {
    if (confirmState?.resolve) {
      confirmState.resolve(result);
    }
    setConfirmState(null);
  };

  const value = useMemo(
    () => ({
      notify,
      success: (msg, duration) => notify(msg, 'success', duration),
      error: (msg, duration) => notify(msg, 'error', duration),
      warning: (msg, duration) => notify(msg, 'warning', duration),
      info: (msg, duration) => notify(msg, 'info', duration),
      confirm
    }),
    [notify, confirm]
  );

  return (
    <NotificationContext.Provider value={value}>
      {children}

      {/* Toast Stack */}
      <div className="gc-toast-stack" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`gc-toast gc-toast-${t.type}`}>
            <span className="gc-toast-icon">
              {t.type === 'success'
                ? '✓'
                : t.type === 'error'
                ? '✕'
                : t.type === 'warning'
                ? '!'
                : 'i'}
            </span>
            <span className="gc-toast-msg">{t.message}</span>
            <button
              type="button"
              className="gc-toast-close"
              onClick={() => removeToast(t.id)}
              aria-label="Đóng thông báo"
            >
              ✕
            </button>
          </div>
        ))}
      </div>

      {/* Confirm Modal */}
      {confirmState && (
        <div className="gc-confirm-overlay" onClick={() => handleConfirmClose(false)}>
          <div className="gc-confirm-box" onClick={(e) => e.stopPropagation()}>
            <h4 className="gc-confirm-title">{confirmState.title}</h4>
            <p className="gc-confirm-message">{confirmState.message}</p>
            <div className="gc-confirm-actions">
              <button
                type="button"
                className="gc-btn-cancel"
                onClick={() => handleConfirmClose(false)}
              >
                {confirmState.cancelText}
              </button>
              <button
                type="button"
                className={`gc-btn-confirm ${confirmState.danger ? 'danger' : ''}`}
                onClick={() => handleConfirmClose(true)}
              >
                {confirmState.confirmText}
              </button>
            </div>
          </div>
        </div>
      )}
    </NotificationContext.Provider>
  );
}

export function useNotification() {
  const ctx = useContext(NotificationContext);
  if (!ctx) {
    throw new Error('useNotification phải được sử dụng bên trong NotificationProvider');
  }
  return ctx;
}
