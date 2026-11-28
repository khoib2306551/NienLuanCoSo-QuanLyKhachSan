import React from 'react';
import { useNavigate } from 'react-router-dom';
import './StaticPages.css';

export default function NotFound() {
  const navigate = useNavigate();

  return (
    <div className="static-page-container">
      <div className="static-content-card" style={{ textAlign: 'center', padding: '56px 24px' }}>
        <div style={{ fontSize: '64px', fontWeight: 800, color: '#006ce4', lineHeight: 1 }}>
          404
        </div>
        <h2 style={{ marginTop: '14px', color: '#0f172a' }}>Không tìm thấy trang bạn yêu cầu</h2>
        <p style={{ color: '#475569', marginBottom: '24px' }}>
          Đường dẫn có thể đã thay đổi hoặc không tồn tại trên hệ thống GoCheap.
        </p>
        <div style={{ display: 'flex', justifyContent: 'center', gap: '12px' }}>
          <button
            type="button"
            className="support-submit-btn"
            onClick={() => navigate('/')}
          >
            Về trang chủ
          </button>
          <button
            type="button"
            className="support-submit-btn"
            style={{ backgroundColor: '#475569' }}
            onClick={() => navigate('/rooms')}
          >
            Xem danh sách phòng
          </button>
        </div>
      </div>
    </div>
  );
}
