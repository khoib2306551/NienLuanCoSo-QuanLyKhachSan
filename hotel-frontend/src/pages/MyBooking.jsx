import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useNotification } from '../context/NotificationContext';
import { bookingService } from '../services/bookingService';
import { paymentService } from '../services/paymentService';
import { roomService } from '../services/roomService';
import { subscribeBookingUpdates } from '../services/sseService';
import { extractErrorMessage, formatDateTime } from '../utils/formatters';
import { getUserPrefs } from '../utils/userPreferences';
import ErrorState from '../components/common/ErrorState';
import BookingVoucherModal from '../components/common/BookingVoucherModal';
import './MyBooking.css';

export default function MyBooking() {
  const navigate = useNavigate();
  const { user, userId } = useAuth();
  const { success, error: showError, info, confirm } = useNotification();
  const remindedRef = useRef(false);

  const [bookings, setBookings] = useState([]);
  const [roomsMap, setRoomsMap] = useState({});
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [selectedBooking, setSelectedBooking] = useState(null);
  const [cancellingId, setCancellingId] = useState(null);

  const fetchBookings = useCallback(async () => {
    if (!userId) {
      setLoading(false);
      return;
    }

    setLoadError('');
    try {
      const [bookingData, roomData] = await Promise.all([
        bookingService.getByUser(userId),
        roomService.getAll().catch(() => [])
      ]);

      const map = {};
      if (Array.isArray(roomData)) {
        roomData.forEach((r) => {
          if (r.id && r.imageUrl) map[r.id] = r.imageUrl;
        });
      }
      setRoomsMap(map);

      if (Array.isArray(bookingData)) {
        const list = await Promise.all(
          bookingData.map(async (b) => {
            if (b.transactionCode) return b;
            try {
              const inv = await paymentService.getByBookingId(b.id);
              return { ...b, ...inv, id: b.id };
            } catch {
              return b;
            }
          })
        );
        const sortedList = list.sort((a, b) => b.id - a.id);
        setBookings(sortedList);
        setSelectedBooking((prev) =>
          prev ? sortedList.find((item) => item.id === prev.id) || null : null
        );
      }
    } catch (err) {
      setLoadError(extractErrorMessage(err, 'Không thể tải danh sách đơn đặt phòng.'));
      setBookings([]);
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    fetchBookings();
    return subscribeBookingUpdates(fetchBookings);
  }, [fetchBookings]);

  useEffect(() => {
    if (remindedRef.current || !userId || bookings.length === 0) return;
    if (!getUserPrefs(userId).checkinReminder) return;

    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    const upcoming = bookings.find((b) => {
      if (b.status === 'CANCELLED' || b.paymentStatus === 'CANCELLED') return false;
      if (!b.checkInDate) return false;
      const [y, m, d] = String(b.checkInDate).slice(0, 10).split('-').map(Number);
      const checkIn = new Date(y, m - 1, d);
      const diffDays = Math.round((checkIn - today) / (1000 * 60 * 60 * 24));
      return diffDays === 0 || diffDays === 1;
    });

    if (upcoming) {
      remindedRef.current = true;
      info(
        `Nhắc lịch Check-in: Bạn có đơn #${upcoming.id} (${upcoming.roomName || 'Phòng đã đặt'}) nhận phòng ngày ${upcoming.checkInDate} từ 14:00.`,
        6000
      );
    }
  }, [bookings, userId, info]);

  const handleCancelBooking = async (bookingId) => {
    if (cancellingId === bookingId) return;
    const accepted = await confirm({
      title: 'Xác nhận hủy đơn đặt phòng',
      message: 'Bạn có chắc chắn muốn hủy đơn đặt phòng này không?',
      confirmText: 'Hủy đơn',
      danger: true
    });
    if (!accepted) return;

    setCancellingId(bookingId);
    try {
      await bookingService.cancel(bookingId);
      setBookings((prev) =>
        prev.map((item) =>
          item.id === bookingId
            ? { ...item, status: 'CANCELLED', paymentStatus: 'CANCELLED' }
            : item
        )
      );
      if (selectedBooking?.id === bookingId) {
        setSelectedBooking((prev) => ({
          ...prev,
          status: 'CANCELLED',
          paymentStatus: 'CANCELLED'
        }));
      }
      success('Đã hủy đơn đặt phòng thành công!');
    } catch (err) {
      showError(extractErrorMessage(err, 'Không thể hủy đơn lúc này!'));
    } finally {
      setCancellingId(null);
    }
  };

  return (
    <div className="my-bookings-page-container">
      <main className="bookings-content">
        <div className="bookings-header-title">
          <h2>Đơn đặt chỗ của tôi 📋</h2>
          <p>Quản lý và xem lại lịch sử đặt phòng của bạn</p>
        </div>

        {loading ? (
          <div className="loading-state">Đang tải danh sách đơn đặt...</div>
        ) : loadError ? (
          <ErrorState message={loadError} onRetry={fetchBookings} />
        ) : bookings.length === 0 ? (
          <div className="empty-bookings-box">
            <h3>Bạn chưa có đơn đặt phòng nào</h3>
            <button type="button" className="book-now-btn" onClick={() => navigate('/')}>
              Tìm phòng ngay
            </button>
          </div>
        ) : (
          <div className="bookings-list">
            {bookings.map((item) => {
              const isCancelled =
                item.status === 'CANCELLED' || item.paymentStatus === 'CANCELLED';
              const statusClass = isCancelled
                ? 'cancelled'
                : (item.status || 'confirmed').toLowerCase();
              const displayCode = item.transactionCode || `#${item.id}`;
              const roomImg = item.imageUrl || roomsMap[item.roomId];

              return (
                <div className="booking-card" key={item.id}>
                  <div className="booking-card-top">
                    <div className="booking-card-left">
                      {roomImg && (
                        <img src={roomImg} alt={item.roomName} className="booking-room-thumb" />
                      )}
                      <div>
                        <div className="booking-code">
                          Mã đơn: <strong>{displayCode}</strong> • Đặt lúc:{' '}
                          <strong>{formatDateTime(item.paymentDate || item.createdAt)}</strong>
                        </div>
                        <h3 className="hotel-title">{item.roomName}</h3>
                        <p className="room-subtitle">
                          📍 {item.city} {item.numGuests ? `• ${item.numGuests} khách` : ''}
                        </p>
                      </div>
                    </div>

                    <div className={`booking-status-tag ${statusClass}`}>
                      {isCancelled
                        ? 'Đã hủy'
                        : item.status === 'COMPLETED'
                        ? 'Đã hoàn thành'
                        : 'Đã xác nhận'}
                    </div>
                  </div>

                  <div className="booking-card-details">
                    <div className="detail-item">
                      <span className="label">Nhận phòng:</span>
                      <span className="val">{item.checkInDate}</span>
                    </div>
                    <div className="detail-item">
                      <span className="label">Trả phòng:</span>
                      <span className="val">{item.checkOutDate}</span>
                    </div>
                    <div className="detail-item price">
                      <span className="label">Tổng thanh toán:</span>
                      <span className="val highlight">
                        {Number(item.totalPrice || 0).toLocaleString('vi-VN')} đ
                      </span>
                    </div>
                  </div>

                  <div className="booking-card-actions">
                    <button
                      type="button"
                      className="btn-detail"
                      onClick={() => setSelectedBooking(item)}
                    >
                      Xem chi tiết
                    </button>
                    {!isCancelled && item.status !== 'COMPLETED' && (
                      <button
                        type="button"
                        className="btn-cancel"
                        disabled={cancellingId === item.id}
                        onClick={() => handleCancelBooking(item.id)}
                      >
                        {cancellingId === item.id ? 'Đang hủy...' : 'Hủy đơn'}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>

      <BookingVoucherModal
        booking={selectedBooking}
        fallbackUser={user}
        roomImage={selectedBooking ? selectedBooking.imageUrl || roomsMap[selectedBooking.roomId] : null}
        onClose={() => setSelectedBooking(null)}
      />
    </div>
  );
}