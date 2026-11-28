import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNotification } from '../context/NotificationContext';
import { isValidEmail, isValidPhoneVN } from '../utils/validators';
import './StaticPages.css';

export default function CustomerSupport() {
  const { user } = useAuth();
  const { success, warning } = useNotification();

  const [formData, setFormData] = useState({
    fullName: user?.name || user?.fullName || '',
    email: user?.email || '',
    phone: user?.phone || '',
    message: ''
  });
  const [isSuccess, setIsSuccess] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!formData.fullName.trim()) {
      warning('Vui lòng nhập họ và tên.');
      return;
    }
    if (!isValidEmail(formData.email)) {
      warning('Địa chỉ email không đúng định dạng.');
      return;
    }
    if (formData.phone && !isValidPhoneVN(formData.phone)) {
      warning('Số điện thoại không hợp lệ.');
      return;
    }
    if (formData.message.trim().length < 10) {
      warning('Vui lòng mô tả nội dung hỗ trợ tối thiểu 10 ký tự.');
      return;
    }

    setIsSuccess(true);
    success('Yêu cầu hỗ trợ đã được ghi nhận!');
    setFormData((prev) => ({ ...prev, message: '' }));
    setTimeout(() => setIsSuccess(false), 4000);
  };

  return (
    <div className="static-page-container">
      <div className="static-content-card">
        <div className="static-page-header">
          <h1>Trung Tâm Hỗ Trợ & Chăm Sóc Khách Hàng</h1>
          <p>GoCheap luôn sẵn sàng đồng hành và giải đáp thắc mắc của bạn 24/7.</p>
        </div>

        <div className="support-layout">
          <div>
            <h3 style={{ marginTop: 0 }}>Gửi tin nhắn cho chúng tôi</h3>
            {isSuccess && (
              <div
                style={{
                  background: '#dcfce7',
                  color: '#166534',
                  padding: '10px 14px',
                  borderRadius: '6px',
                  marginBottom: '14px',
                  fontSize: '14px'
                }}
              >
                ✓ Cảm ơn bạn! Yêu cầu hỗ trợ đã được ghi nhận. Đội ngũ CSKH sẽ liên hệ lại sớm nhất.
              </div>
            )}
            <form onSubmit={handleSubmit}>
              <div className="support-form-group">
                <label>Họ và tên *</label>
                <input
                  type="text"
                  required
                  placeholder="Ví dụ: Nguyễn Văn A"
                  value={formData.fullName}
                  onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                />
              </div>
              <div className="support-form-group">
                <label>Email liên hệ *</label>
                <input
                  type="email"
                  required
                  placeholder="email@example.com"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                />
              </div>
              <div className="support-form-group">
                <label>Số điện thoại</label>
                <input
                  type="text"
                  placeholder="0901234567"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                />
              </div>
              <div className="support-form-group">
                <label>Nội dung câu hỏi *</label>
                <textarea
                  rows="4"
                  required
                  placeholder="Nhập yêu cầu đổi ngày, hủy phòng hoặc phản ánh của bạn..."
                  value={formData.message}
                  onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                ></textarea>
              </div>
              <button type="submit" className="support-submit-btn">
                Gửi yêu cầu hỗ trợ
              </button>
            </form>
          </div>

          <div className="faq-box">
            <h3 style={{ marginTop: 0 }}>Câu hỏi thường gặp</h3>
            <div className="faq-item">
              <div className="faq-q">1. Tôi có thể hủy phòng đã đặt không?</div>
              <div className="faq-a">
                Các phòng có chính sách "Hủy miễn phí" đều có thể hủy trước thời hạn mà không mất
                bất kỳ khoản phí nào.
              </div>
            </div>
            <div className="faq-item">
              <div className="faq-q">2. Bao lâu tôi nhận được xác nhận đặt phòng?</div>
              <div className="faq-a">
                Email xác nhận và mã đơn đặt phòng sẽ được gửi ngay lập tức sau khi bạn hoàn tất
                đặt phòng.
              </div>
            </div>
            <div className="faq-item">
              <div className="faq-q">3. Hotline hỗ trợ khẩn cấp</div>
              <div className="faq-a">
                Tổng đài CSKH miễn phí: <strong>1900 6868</strong> (Phục vụ 24/7).
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
