import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useNotification } from '../context/NotificationContext';
import { roomService } from '../services/roomService';
import {
  calculateNights,
  extractErrorMessage,
  getTodayStr,
  getTomorrowStr
} from '../utils/formatters';
import { isValidEmail, isValidPhoneVN, validateDateRange } from '../utils/validators';
import ErrorState from '../components/common/ErrorState';
import './RoomDetail.css';

export default function RoomDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { user, isAuthenticated } = useAuth();
  const { warning } = useNotification();

  const todayStr = getTodayStr();
  const tomorrowStr = getTomorrowStr();

  const [room, setRoom] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [formData, setFormData] = useState({
    customerName: user?.name || user?.fullName || '',
    customerEmail: user?.email || '',
    customerPhone: user?.phone || user?.phoneNumber || '',
    checkInDate: searchParams.get('checkIn') || todayStr,
    checkOutDate: searchParams.get('checkOut') || tomorrowStr,
    numGuests: 2,
    specialRequests: ''
  });

  useEffect(() => {
    if (user) {
      setFormData((prev) => ({
        ...prev,
        customerName: prev.customerName || user.name || user.fullName || '',
        customerEmail: prev.customerEmail || user.email || '',
        customerPhone: prev.customerPhone || user.phone || user.phoneNumber || ''
      }));
    }
  }, [user]);

  const fetchRoom = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const data = await roomService.getById(id);
      setRoom(data);
    } catch (err) {
      setLoadError(extractErrorMessage(err, 'Không thể tải thông tin phòng.'));
      setRoom(null);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchRoom();
  }, [fetchRoom]);

  const [remainingRooms, setRemainingRooms] = useState(null);

  useEffect(() => {
    if (!room?.id || !formData.checkInDate || !formData.checkOutDate) return;
    if (formData.checkOutDate <= formData.checkInDate) {
      setRemainingRooms(null);
      return;
    }

    roomService
      .getAvailability(formData.checkInDate, formData.checkOutDate)
      .then((counts) => {
        const capacity = Number(room.quantity || 3);
        const booked = Number(counts?.[room.id] || 0);
        setRemainingRooms(Math.max(0, capacity - booked));
      })
      .catch(() => setRemainingRooms(null));
  }, [room, formData.checkInDate, formData.checkOutDate]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const nights = calculateNights(formData.checkInDate, formData.checkOutDate);
  const pricePerNight = room?.price
    ? Number(room.price)
    : room?.pricePerNight
    ? Number(room.pricePerNight)
    : 0;
  const totalPrice = nights * pricePerNight;

  const handleSubmit = (e) => {
    e.preventDefault();

    const dateError = validateDateRange(formData.checkInDate, formData.checkOutDate);
    if (dateError) {
      warning(dateError);
      return;
    }

    if (!formData.customerName.trim()) {
      warning('Vui lòng nhập họ và tên khách hàng.');
      return;
    }
    if (!isValidEmail(formData.customerEmail)) {
      warning('Địa chỉ email không hợp lệ.');
      return;
    }
    if (!isValidPhoneVN(formData.customerPhone)) {
      warning('Số điện thoại Việt Nam không hợp lệ (VD: 0912345678).');
      return;
    }

    if (!isAuthenticated) {
      warning('Vui lòng đăng nhập để đặt phòng.');
      navigate('/login', { state: { from: `/rooms/${id}`, reason: 'auth_required' } });
      return;
    }

    navigate('/payment', {
      state: {
        room,
        roomId: Number(id),
        roomName: room.name || room.hotelName,
        roomCity: room.city,
        roomImage:
          room.image ||
          room.imageUrl ||
          'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=1200&q=80',
        roomStars: room.star || room.stars || 5,
        pricePerNight,
        checkInDate: formData.checkInDate,
        checkOutDate: formData.checkOutDate,
        numGuests: Number(formData.numGuests),
        customerName: formData.customerName.trim(),
        customerEmail: formData.customerEmail.trim(),
        customerPhone: formData.customerPhone.trim(),
        specialRequests: formData.specialRequests.trim()
      }
    });
  };

  if (loading) {
    return (
      <div className="home-container">
        <div style={{ textAlign: 'center', padding: '80px 20px', fontSize: '18px' }}>
          Đang tải thông tin phòng...
        </div>
      </div>
    );
  }

  if (loadError || !room) {
    return (
      <div className="home-container" style={{ padding: '40px 20px' }}>
        <ErrorState
          message={loadError || 'Không tìm thấy thông tin phòng!'}
          onRetry={fetchRoom}
        />
      </div>
    );
  }

  return (
    <div className="home-container">
      <div className="room-detail-page">
        <div className="detail-header">
          <button type="button" className="back-btn" onClick={() => navigate(-1)}>
            ← Quay lại
          </button>
          <h1>{room.name || room.hotelName}</h1>
          <p className="location-tag">
            📍 {room.city} {room.address ? `• ${room.address}` : ''}
          </p>
        </div>

        <div className="detail-layout">
          <div className="detail-left">
            <div className="image-gallery">
              <img
                src={
                  room.image ||
                  room.imageUrl ||
                  'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=1200&q=80'
                }
                alt={room.name || 'Room preview'}
                className="main-image"
              />
            </div>

            <div className="room-info-card">
              <h2>Mô tả phòng</h2>
              <p className="description-text">
                {room.desc ||
                  room.description ||
                  'Không gian nghỉ dưỡng sang trọng, tiện nghi cao cấp, mang lại trải nghiệm hoàn hảo cho chuyến đi của bạn.'}
              </p>

              <h3>Tiện ích nổi bật</h3>
              <div className="amenities-grid">
                <div className="amenity-item">📶 Wi-Fi tốc độ cao</div>
                <div className="amenity-item">❄️ Điều hòa không khí</div>
                <div className="amenity-item">📺 Smart TV 4K</div>
                <div className="amenity-item">🛁 Bồn tắm nước nóng</div>
                <div className="amenity-item">🍳 Bữa sáng miễn phí</div>
                <div className="amenity-item">🚗 Chỗ đỗ xe an ninh</div>
              </div>
            </div>
          </div>

          <div className="detail-right">
            <div className="booking-card">
              <div className="price-tag">
                <span className="price-amount">{pricePerNight.toLocaleString('vi-VN')} đ</span>
                <span className="price-unit"> / đêm</span>
              </div>

              <form onSubmit={handleSubmit} className="booking-form">
                <div className="form-group">
                  <label>Họ và tên</label>
                  <input
                    type="text"
                    name="customerName"
                    required
                    value={formData.customerName}
                    onChange={handleChange}
                    placeholder="Nguyễn Văn A"
                  />
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label>Email</label>
                    <input
                      type="email"
                      name="customerEmail"
                      required
                      value={formData.customerEmail}
                      onChange={handleChange}
                      placeholder="example@gmail.com"
                    />
                  </div>
                  <div className="form-group">
                    <label>Số điện thoại</label>
                    <input
                      type="tel"
                      name="customerPhone"
                      required
                      value={formData.customerPhone}
                      onChange={handleChange}
                      placeholder="0912345678"
                    />
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label>Ngày nhận phòng</label>
                    <input
                      type="date"
                      name="checkInDate"
                      min={todayStr}
                      required
                      value={formData.checkInDate}
                      onChange={handleChange}
                    />
                  </div>
                  <div className="form-group">
                    <label>Ngày trả phòng</label>
                    <input
                      type="date"
                      name="checkOutDate"
                      min={formData.checkInDate || todayStr}
                      required
                      value={formData.checkOutDate}
                      onChange={handleChange}
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label>Số lượng khách</label>
                  <input
                    type="number"
                    name="numGuests"
                    min="1"
                    max="10"
                    value={formData.numGuests}
                    onChange={handleChange}
                  />
                </div>

                <div className="form-group">
                  <label>Yêu cầu đặc biệt (tùy chọn)</label>
                  <textarea
                    name="specialRequests"
                    rows="2"
                    value={formData.specialRequests}
                    onChange={handleChange}
                    placeholder="Ví dụ: Nhận phòng muộn, tầng cao..."
                  />
                </div>

                <div className="price-breakdown">
                  <div className="breakdown-row">
                    <span>
                      {pricePerNight.toLocaleString('vi-VN')} đ x {nights} đêm
                    </span>
                    <span>{totalPrice.toLocaleString('vi-VN')} đ</span>
                  </div>
                  <div className="breakdown-row total">
                    <span>Tạm tính</span>
                    <span className="total-value">{totalPrice.toLocaleString('vi-VN')} đ</span>
                  </div>
                </div>

                {remainingRooms === 0 && (
                  <div
                    style={{
                      marginBottom: '12px',
                      padding: '10px 12px',
                      borderRadius: '8px',
                      fontSize: '13px',
                      fontWeight: 600,
                      background: '#fef2f2',
                      color: '#dc2626',
                      border: '1px solid #fecaca',
                      textAlign: 'center'
                    }}
                  >
                    Phòng đã hết chỗ trong khoảng ngày này. Vui lòng chọn ngày khác!
                  </div>
                )}

                <button
                  type="submit"
                  className="submit-booking-btn"
                  disabled={nights <= 0 || remainingRooms === 0}
                  style={
                    remainingRooms === 0
                      ? { background: '#94a3b8', cursor: 'not-allowed', boxShadow: 'none' }
                      : undefined
                  }
                >
                  {remainingRooms === 0 ? 'Đã hết phòng ngày này' : 'Thanh toán'}
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
