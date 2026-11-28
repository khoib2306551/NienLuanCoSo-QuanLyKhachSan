import React from 'react';
import './NotificationUI.css';

export default function ErrorState({
  message = 'Không thể tải dữ liệu từ máy chủ.',
  onRetry
}) {
  return (
    <div className="gc-error-box" role="alert">
      <p>{message}</p>
      {typeof onRetry === 'function' && (
        <button type="button" className="gc-retry-btn" onClick={onRetry}>
          Thử lại
        </button>
      )}
    </div>
  );
}
