import React from 'react';
import { useNotification } from '../../context/NotificationContext';
import { calculateNights, formatCurrency, formatDateTime } from '../../utils/formatters';
import './BookingVoucherModal.css';

export default function BookingVoucherModal({ booking, fallbackUser, roomImage, isAdmin = false, onClose }) {
  const { success } = useNotification();
  if (!booking) return null;

  const isCancelled = booking.status === 'CANCELLED' || booking.paymentStatus === 'CANCELLED';
  const nights = calculateNights(booking.checkInDate, booking.checkOutDate) || 1;
  const displayCode = booking.transactionCode || `#${booking.id}`;
  const thumb = roomImage || booking.imageUrl;

  const statusText = isCancelled
    ? '✕ Đã hủy'
    : booking.status === 'COMPLETED'
    ? '✓ Đã hoàn thành'
    : '✓ Đã xác nhận';

  const statusClass = isCancelled
    ? 'cancelled'
    : booking.status === 'COMPLETED'
    ? 'completed'
    : 'confirmed';

  const payMethodLabel =
    booking.paymentMethod === 'VNPAY_QR'
      ? 'Chuyển khoản / VNPAY QR'
      : booking.paymentMethod === 'PAY_AT_HOTEL'
      ? 'Thanh toán tại khách sạn'
      : booking.paymentMethod || 'Chưa cập nhật';

  const payStatusLabel =
    booking.paymentStatus === 'CANCELLED' || isCancelled
      ? 'Đã hủy'
      : booking.paymentStatus === 'PAID'
      ? 'Đã thanh toán'
      : 'Chờ thu tại khách sạn';

  const payStatusClass =
    booking.paymentStatus === 'CANCELLED' || isCancelled
      ? 'cancelled'
      : booking.paymentStatus === 'PAID'
      ? 'paid'
      : 'pending';

  const handleCopyCode = () => {
    navigator.clipboard?.writeText(displayCode).catch(() => {});
    success(`Đã sao chép mã ${displayCode}`);
  };

  return (
    <div className="voucher-overlay" onClick={onClose}>
      <div className="voucher-card" onClick={(e) => e.stopPropagation()}>
        <div className="voucher-header">
          <div>
            <div className="voucher-brand">
              ✦ GoCheap • {isAdmin ? 'Chi tiết quản trị' : 'Phiếu xác nhận đặt phòng'}
            </div>
            <h3>Đơn đặt phòng #{booking.id}</h3>
            <div className="voucher-meta-pills">
              <button
                type="button"
                className="voucher-code-pill"
                onClick={handleCopyCode}
                title="Bấm để sao chép mã"
              >
                Mã GD: {displayCode} ⧉
              </button>
              <span className={`voucher-status-pill ${statusClass}`}>{statusText}</span>
            </div>
          </div>

          <button type="button" className="voucher-close-btn" onClick={onClose} aria-label="Đóng">
            ✕
          </button>
        </div>

        <div className="voucher-body">
          {/* Thông tin phòng */}
          <div className="voucher-room-banner">
            {thumb && <img src={thumb} alt={booking.roomName} className="voucher-room-thumb" />}
            <div>
              <h4>{booking.roomName}</h4>
              <p>
                📍 {booking.city || 'Việt Nam'} • 👥 {booking.numGuests || 2} khách
              </p>
            </div>
          </div>

          {/* Lịch nhận - trả phòng */}
          <div className="voucher-dates-strip">
            <div className="voucher-date-col">
              <span className="voucher-date-label">Nhận phòng</span>
              <span className="voucher-date-val">{booking.checkInDate}</span>
              <span className="voucher-date-sub">Từ 14:00</span>
            </div>

            <div className="voucher-nights-badge">🌙 {nights} đêm</div>

            <div className="voucher-date-col right">
              <span className="voucher-date-label">Trả phòng</span>
              <span className="voucher-date-val">{booking.checkOutDate}</span>
              <span className="voucher-date-sub">Trước 12:00</span>
            </div>
          </div>

          {/* Lưới thông tin khách hàng */}
          <div className="voucher-info-grid">
            <div className="voucher-info-item">
              <span>Khách hàng</span>
              <strong>{booking.customerName || fallbackUser?.fullName || fallbackUser?.name || '—'}</strong>
            </div>
            <div className="voucher-info-item">
              <span>Số điện thoại</span>
              <strong>{booking.customerPhone || 'Chưa cập nhật'}</strong>
            </div>
            <div className="voucher-info-item">
              <span>Email xác nhận</span>
              <strong>{booking.customerEmail || fallbackUser?.email || '—'}</strong>
            </div>
            <div className="voucher-info-item">
              <span>Thời gian đặt</span>
              <strong>{formatDateTime(booking.paymentDate || booking.createdAt)}</strong>
            </div>
            {booking.specialRequests && (
              <div className="voucher-info-item full">
                <span>Yêu cầu đặc biệt</span>
                <strong>{booking.specialRequests}</strong>
              </div>
            )}
          </div>

          {/* Biên lai thanh toán */}
          <div className="voucher-payment-box">
            <div className="voucher-pay-row">
              <span>Phương thức thanh toán</span>
              <strong>{payMethodLabel}</strong>
            </div>
            <div className="voucher-pay-row">
              <span>Trạng thái thanh toán</span>
              <span className={`voucher-pay-badge ${payStatusClass}`}>{payStatusLabel}</span>
            </div>
            <div className="voucher-total-row">
              <span>Tổng thanh toán</span>
              <strong>{formatCurrency(booking.totalPrice)}</strong>
            </div>
          </div>
        </div>

        <div className="voucher-footer">
          <button type="button" className="voucher-btn-print" onClick={() => window.print()}>
            🖨️ In phiếu
          </button>
          <button type="button" className="voucher-btn-close" onClick={onClose}>
            Đóng
          </button>
        </div>
      </div>
    </div>
  );
}