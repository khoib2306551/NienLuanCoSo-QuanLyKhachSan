import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useNotification } from '../context/NotificationContext';
import { bookingService } from '../services/bookingService';
import { roomService } from '../services/roomService';
import { paymentService } from '../services/paymentService';
import { SERVICE_TAX_RATE } from '../config/env';
import { evaluatePromotion } from '../constants/promotions';
import { calculateNights, extractErrorMessage, formatCurrency } from '../utils/formatters';
import { isValidEmail, isValidPhoneVN, validateDateRange } from '../utils/validators';
import { getUserPrefs } from '../utils/userPreferences';
import './Payment.css';

export default function Payment() {
  const location = useLocation();
  const navigate = useNavigate();
  const { bookingId } = useParams();
  const { user, userId, isAuthenticated } = useAuth();
  const { success } = useNotification();

  const stateData = location.state || {};

  const [loadingBooking, setLoadingBooking] = useState(false);
  const [bookingData, setBookingData] = useState({
    bookingId: bookingId || stateData.bookingId || null,
    roomId: stateData.roomId || stateData.room?.id || null,
    roomName:
      stateData.roomName || stateData.room?.name || stateData.room?.hotelName || '',
    roomCity: stateData.roomCity || stateData.room?.city || '',
    roomImage: stateData.roomImage || stateData.room?.image || stateData.room?.imageUrl || '',
    roomStars: stateData.roomStars || stateData.room?.star || stateData.room?.stars || 4,
    pricePerNight:
      stateData.pricePerNight !== undefined
        ? Number(stateData.pricePerNight)
        : stateData.room?.price !== undefined
        ? Number(stateData.room.price)
        : 0,
    checkInDate: stateData.checkInDate || '',
    checkOutDate: stateData.checkOutDate || '',
    numGuests: stateData.numGuests || 2,
    totalOverride: null
  });

  const [customerInfo, setCustomerInfo] = useState({
    customerName:
      stateData.customerName || user?.name || user?.fullName || user?.username || '',
    customerEmail: stateData.customerEmail || user?.email || '',
    customerPhone: stateData.customerPhone || user?.phone || user?.phoneNumber || '',
    specialRequests: stateData.specialRequests || ''
  });

  const [paymentMethod, setPaymentMethod] = useState('VNPAY_QR');
  const [promoCode, setPromoCode] = useState(
    () => sessionStorage.getItem('gocheap_selected_promo') || ''
  );
  const [discountAmount, setDiscountAmount] = useState(0);
  const [promoMessage, setPromoMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [invoiceResult, setInvoiceResult] = useState(null);

  useEffect(() => {
    let active = true;

    const fetchRealBookingAndRoom = async () => {
      try {
        setLoadingBooking(true);
        setErrorMsg('');

        if (bookingId) {
          const data = await bookingService.getById(bookingId);
          const targetRoomId = data.roomId || data.room?.id;
          let roomDetail = data.room || {};

          if (targetRoomId && !roomDetail.imageUrl) {
            try {
              roomDetail = await roomService.getById(targetRoomId);
            } catch {
              // keep partial roomDetail
            }
          }

          if (!active) return;
          setBookingData({
            bookingId: data.id,
            roomId: targetRoomId,
            roomName: data.roomName || roomDetail.name || '',
            roomCity: data.city || roomDetail.city || '',
            roomImage: roomDetail.imageUrl || '',
            roomStars: roomDetail.star || 4,
            pricePerNight: Number(data.pricePerNight || roomDetail.price || 0),
            checkInDate: data.checkInDate || '',
            checkOutDate: data.checkOutDate || '',
            numGuests: data.numGuests || 2,
            totalOverride: data.totalPrice ? Number(data.totalPrice) : null
          });

          setCustomerInfo((prev) => ({
            customerName: data.customerName || prev.customerName,
            customerEmail: data.customerEmail || prev.customerEmail,
            customerPhone: data.customerPhone || prev.customerPhone,
            specialRequests: data.specialRequests || prev.specialRequests
          }));
          return;
        }

        const targetRoomId = stateData.roomId || stateData.room?.id;
        if (targetRoomId && !stateData.roomName && !stateData.room?.name) {
          const roomDetail = await roomService.getById(targetRoomId);
          if (!active) return;
          setBookingData((prev) => ({
            ...prev,
            roomId: roomDetail.id,
            roomName: roomDetail.name || '',
            roomCity: roomDetail.city || '',
            roomImage: roomDetail.imageUrl || '',
            roomStars: roomDetail.star || 4,
            pricePerNight: Number(roomDetail.price || 0)
          }));
        }
      } catch (err) {
        if (active) {
          setErrorMsg(extractErrorMessage(err, 'Không thể tải thông tin đặt phòng.'));
        }
      } finally {
        if (active) setLoadingBooking(false);
      }
    };

    fetchRealBookingAndRoom();
    return () => {
      active = false;
    };
  }, [bookingId, stateData.roomId, stateData.room, stateData.roomName]);

  const nights = calculateNights(bookingData.checkInDate, bookingData.checkOutDate) || 1;
  const roomSubTotal =
    bookingData.totalOverride !== null
      ? bookingData.totalOverride
      : Number(bookingData.pricePerNight) * nights;
  const taxAndFee = Math.round(roomSubTotal * SERVICE_TAX_RATE);
  const finalTotal = Math.max(0, roomSubTotal + taxAndFee - discountAmount);

  const handleApplyPromo = () => {
    const result = evaluatePromotion(promoCode, roomSubTotal);
    setDiscountAmount(result.discount);
    setPromoMessage(result.message);
    if (result.valid) {
      sessionStorage.removeItem('gocheap_selected_promo');
    }
  };

  const handleConfirmPayment = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;
    setErrorMsg('');

    if (!isAuthenticated || !userId) {
      navigate('/login', { state: { from: location.pathname, reason: 'auth_required' } });
      return;
    }

    if (!bookingData.roomId && !bookingData.bookingId) {
      setErrorMsg('Chưa có thông tin phòng để thanh toán. Vui lòng chọn phòng!');
      return;
    }

    if (!bookingData.bookingId) {
      const dateErr = validateDateRange(bookingData.checkInDate, bookingData.checkOutDate);
      if (dateErr) {
        setErrorMsg(dateErr);
        return;
      }
    }

    if (!customerInfo.customerName.trim()) {
      setErrorMsg('Vui lòng nhập họ và tên khách hàng.');
      return;
    }
    if (!isValidPhoneVN(customerInfo.customerPhone)) {
      setErrorMsg('Số điện thoại liên hệ không đúng định dạng Việt Nam (VD: 0901234567).');
      return;
    }
    if (!isValidEmail(customerInfo.customerEmail)) {
      setErrorMsg('Địa chỉ email nhận hóa đơn không đúng định dạng.');
      return;
    }

    setIsSubmitting(true);
    try {
      const payload = {
        bookingId: bookingData.bookingId,
        roomId: bookingData.roomId,
        userId: Number(userId),
        checkInDate: bookingData.checkInDate,
        checkOutDate: bookingData.checkOutDate,
        amount: finalTotal,
        promoCode: discountAmount > 0 ? promoCode.trim().toUpperCase() : null,
        paymentMethod,
        customerName: customerInfo.customerName.trim(),
        customerPhone: customerInfo.customerPhone.trim(),
        customerEmail: customerInfo.customerEmail.trim(),
        specialRequests: customerInfo.specialRequests.trim()
      };

      const data = await paymentService.processPayment(payload);
      setInvoiceResult(data);
      if (getUserPrefs(userId).bookingConfirm) {
        success('Đặt phòng và ghi nhận thanh toán thành công!');
      }
    } catch (err) {
      setErrorMsg(extractErrorMessage(err, 'Có lỗi xảy ra khi xử lý thanh toán.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="payment-page-wrapper">
      <div className="checkout-stepper">
        <div className="stepper-container">
          <div className="step-item completed">
            <span className="step-circle">✓</span>
            <span className="step-label">1. Chọn phòng</span>
          </div>
          <div className="step-line completed"></div>
          <div className={`step-item ${invoiceResult ? 'completed' : 'active'}`}>
            <span className="step-circle">{invoiceResult ? '✓' : '2'}</span>
            <span className="step-label">2. Thông tin & Thanh toán</span>
          </div>
          <div className={`step-line ${invoiceResult ? 'completed' : ''}`}></div>
          <div className={`step-item ${invoiceResult ? 'active' : ''}`}>
            <span className="step-circle">3</span>
            <span className="step-label">3. Hoàn tất đặt phòng</span>
          </div>
        </div>
      </div>

      <main className="payment-main-container">
        {loadingBooking ? (
          <div className="payment-success-card">
            <p>Đang tải thông tin đặt phòng...</p>
          </div>
        ) : !bookingData.roomId && !bookingData.bookingId ? (
          <div className="payment-success-card">
            <h2>Chưa có thông tin phòng đặt</h2>
            <p className="success-subtitle">
              Vui lòng chọn phòng và ngày nhận — trả phòng trước khi tiến hành thanh toán.
            </p>
            <div className="success-actions">
              <button
                type="button"
                className="btn-primary-action"
                onClick={() => navigate('/rooms')}
              >
                Chọn phòng ngay
              </button>
            </div>
          </div>
        ) : invoiceResult ? (
          <div className="payment-success-card">
            <div className="success-icon-badge">✓</div>
            <h2>Đặt phòng & Thanh toán thành công!</h2>
            <p className="success-subtitle">
              Cảm ơn <strong>{invoiceResult.customerName}</strong>! Thông tin xác nhận đã được ghi
              nhận cho email <strong>{invoiceResult.customerEmail}</strong>.
            </p>

            <div className="invoice-details-box">
              <div className="invoice-row">
                <span>Mã giao dịch:</span>
                <strong className="highlight-code">{invoiceResult.transactionCode}</strong>
              </div>
              <div className="invoice-row">
                <span>Phòng đã đặt:</span>
                <strong>{bookingData.roomName}</strong>
              </div>
              <div className="invoice-row">
                <span>Nhận phòng - Trả phòng:</span>
                <strong>
                  {bookingData.checkInDate} → {bookingData.checkOutDate} ({nights} đêm)
                </strong>
              </div>
              <div className="invoice-row">
                <span>Phương thức thanh toán:</span>
                <strong>{invoiceResult.paymentMethod}</strong>
              </div>
              <div className="invoice-row">
                <span>Trạng thái:</span>
                <span className="status-pill paid">
                  {invoiceResult.paymentStatus === 'PAID'
                    ? 'ĐÃ THANH TOÁN'
                    : 'THANH TOÁN TẠI KHÁCH SẠN'}
                </span>
              </div>
              <div className="invoice-row total-row">
                <span>Tổng thanh toán:</span>
                <strong className="total-price-text">
                  {formatCurrency(invoiceResult.amount)}
                </strong>
              </div>
            </div>

            <div className="success-actions">
              <button
                type="button"
                className="btn-primary-action"
                onClick={() => navigate('/my-booking')}
              >
                Xem Đơn đặt của tôi
              </button>
              <button
                type="button"
                className="btn-secondary-action"
                onClick={() => navigate('/')}
              >
                Về trang chủ
              </button>
            </div>
          </div>
        ) : (
          <form className="payment-grid" onSubmit={handleConfirmPayment}>
            <div className="payment-left-col">
              <section className="payment-section-card">
                <h3 className="section-heading">1. Thông tin liên hệ của bạn</h3>
                <p className="section-note">
                  Vé điện tử và phiếu xác nhận nhận phòng sẽ được gửi qua thông tin này.
                </p>

                <div className="form-row-grid">
                  <div className="form-group">
                    <label>Họ và tên khách hàng *</label>
                    <input
                      type="text"
                      placeholder="Nhập họ và tên"
                      value={customerInfo.customerName}
                      onChange={(e) =>
                        setCustomerInfo({ ...customerInfo, customerName: e.target.value })
                      }
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label>Số điện thoại liên hệ *</label>
                    <input
                      type="tel"
                      placeholder="VD: 0901234567"
                      value={customerInfo.customerPhone}
                      onChange={(e) =>
                        setCustomerInfo({ ...customerInfo, customerPhone: e.target.value })
                      }
                      required
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label>Địa chỉ Email nhận hóa đơn *</label>
                  <input
                    type="email"
                    placeholder="Nhập địa chỉ email"
                    value={customerInfo.customerEmail}
                    onChange={(e) =>
                      setCustomerInfo({ ...customerInfo, customerEmail: e.target.value })
                    }
                    required
                  />
                </div>

                <div className="form-group">
                  <label>Yêu cầu đặc biệt (Không bắt buộc)</label>
                  <textarea
                    rows="3"
                    placeholder="Ghi chú thêm cho lễ tân (nếu có)..."
                    value={customerInfo.specialRequests}
                    onChange={(e) =>
                      setCustomerInfo({ ...customerInfo, specialRequests: e.target.value })
                    }
                  />
                </div>
              </section>

              <section className="payment-section-card">
                <h3 className="section-heading">2. Chọn phương thức thanh toán</h3>

                <div className="payment-methods-list">
                  <label
                    className={`method-option ${paymentMethod === 'VNPAY_QR' ? 'selected' : ''}`}
                  >
                    <input
                      type="radio"
                      name="paymentMethod"
                      value="VNPAY_QR"
                      checked={paymentMethod === 'VNPAY_QR'}
                      onChange={(e) => setPaymentMethod(e.target.value)}
                    />
                    <div className="method-info">
                      <span className="method-title">Quét mã QR Ngân hàng / VNPay</span>
                      <span className="method-desc">
                        Xác nhận tức thì - Hỗ trợ mọi ứng dụng Ngân hàng Việt Nam
                      </span>
                    </div>
                  </label>

                  <label
                    className={`method-option ${
                      paymentMethod === 'PAY_AT_HOTEL' ? 'selected' : ''
                    }`}
                  >
                    <input
                      type="radio"
                      name="paymentMethod"
                      value="PAY_AT_HOTEL"
                      checked={paymentMethod === 'PAY_AT_HOTEL'}
                      onChange={(e) => setPaymentMethod(e.target.value)}
                    />
                    <div className="method-info">
                      <span className="method-title">
                        Thanh toán khi nhận phòng (Pay at Hotel)
                      </span>
                      <span className="method-desc">
                        Giữ phòng trước, thanh toán bằng tiền mặt hoặc thẻ tại lễ tân
                      </span>
                    </div>
                  </label>
                </div>

                <div className="method-detail-panel">
                  {paymentMethod === 'VNPAY_QR' && (
                    <div className="qr-payment-box">
                      <img
                        src={`https://img.vietqr.io/image/VCB-0123456789-compact2.png?amount=${finalTotal}&addInfo=GOCHEAP%20THANH%20TOAN&accountName=KHACH%20SAN%20GOCHEAP`}
                        alt="Mã QR Thanh Toán"
                        className="qr-code-img"
                      />
                      <div className="qr-instructions">
                        <h4>Hướng dẫn thanh toán QR:</h4>
                        <ol>
                          <li>
                            Mở ứng dụng Ngân hàng (Mobile Banking) hoặc VNPay trên điện thoại.
                          </li>
                          <li>Quét mã QR bên cạnh.</li>
                          <li>
                            Sau khi chuyển khoản thành công, nhấn nút{' '}
                            <strong>"Xác nhận thanh toán"</strong> bên dưới.
                          </li>
                        </ol>
                      </div>
                    </div>
                  )}

                  {paymentMethod === 'PAY_AT_HOTEL' && (
                    <div className="pay-hotel-notice">
                      <p>
                        ✓ Không cần thanh toán ngay hôm nay. Đơn đặt phòng của bạn sẽ được giữ chỗ
                        và bạn chỉ cần thanh toán trực tiếp tại quầy lễ tân khi làm thủ tục Check-in
                        vào ngày <strong>{bookingData.checkInDate}</strong>.
                      </p>
                    </div>
                  )}
                </div>

                {errorMsg && (
                  <div className="payment-error-alert">
                    <div>{errorMsg}</div>
                    {bookingData.roomId && errorMsg.toLowerCase().includes('hết chỗ') && (
                      <div style={{ display: 'flex', gap: '10px', marginTop: '10px' }}>
                        <button
                          type="button"
                          onClick={() => navigate(`/rooms/${bookingData.roomId}`)}
                          style={{
                            padding: '7px 14px',
                            borderRadius: '8px',
                            border: 'none',
                            background: '#006ce4',
                            color: '#fff',
                            fontWeight: 600,
                            cursor: 'pointer'
                          }}
                        >
                          ← Chọn lại ngày khác
                        </button>
                        <button
                          type="button"
                          onClick={() => navigate('/rooms')}
                          style={{
                            padding: '7px 14px',
                            borderRadius: '8px',
                            border: '1px solid #cbd5e1',
                            background: '#fff',
                            color: '#334155',
                            fontWeight: 600,
                            cursor: 'pointer'
                          }}
                        >
                          Xem phòng khác
                        </button>
                      </div>
                    )}
                  </div>
                )}

                <button type="submit" className="btn-submit-payment" disabled={isSubmitting}>
                  {isSubmitting
                    ? 'Đang xử lý giao dịch...'
                    : paymentMethod === 'PAY_AT_HOTEL'
                    ? `Hoàn tất đặt phòng (${formatCurrency(finalTotal)})`
                    : `Xác nhận thanh toán (${formatCurrency(finalTotal)})`}
                </button>
              </section>
            </div>

            <aside className="payment-right-col">
              <div className="summary-sticky-card">
                <h3 className="summary-title">Tóm tắt đặt phòng</h3>

                <div className="room-preview-box">
                  {bookingData.roomImage && (
                    <img
                      src={bookingData.roomImage}
                      alt={bookingData.roomName}
                      className="room-thumb"
                    />
                  )}
                  <div className="room-preview-meta">
                    <span className="room-stars">
                      {'★'.repeat(Number(bookingData.roomStars) || 4)}
                    </span>
                    <h4>{bookingData.roomName}</h4>
                    {bookingData.roomCity && (
                      <p className="room-city-text">📍 {bookingData.roomCity}</p>
                    )}
                  </div>
                </div>

                <div className="stay-dates-box">
                  <div className="date-col">
                    <span className="date-label">Nhận phòng</span>
                    <strong>{bookingData.checkInDate}</strong>
                    <span className="time-note">Từ 14:00</span>
                  </div>
                  <div className="nights-pill">{nights} đêm</div>
                  <div className="date-col">
                    <span className="date-label">Trả phòng</span>
                    <strong>{bookingData.checkOutDate}</strong>
                    <span className="time-note">Trước 12:00</span>
                  </div>
                </div>

                <div className="promo-box">
                  <div className="promo-input-group">
                    <input
                      type="text"
                      placeholder="Nhập mã ưu đãi (VD: GOCHEAP20)"
                      value={promoCode}
                      onChange={(e) => setPromoCode(e.target.value)}
                    />
                    <button type="button" onClick={handleApplyPromo}>
                      Áp dụng
                    </button>
                  </div>
                  {promoMessage && <p className="promo-feedback">{promoMessage}</p>}
                </div>

                <div className="price-breakdown">
                  <div className="price-line">
                    <span>
                      Giá phòng ({nights} đêm × {formatCurrency(bookingData.pricePerNight)})
                    </span>
                    <span>{formatCurrency(roomSubTotal)}</span>
                  </div>
                  <div className="price-line">
                    <span>Thuế & Phí dịch vụ (8%)</span>
                    <span>{formatCurrency(taxAndFee)}</span>
                  </div>
                  {discountAmount > 0 && (
                    <div className="price-line discount">
                      <span>Mã giảm giá ưu đãi</span>
                      <span>-{formatCurrency(discountAmount)}</span>
                    </div>
                  )}
                  <div className="price-line total">
                    <span>Tổng thanh toán</span>
                    <span className="final-amount">{formatCurrency(finalTotal)}</span>
                  </div>
                </div>

                <div className="guarantee-badges">
                  <p>🔒 Thông tin thanh toán được mã hóa an toàn</p>
                  <p>⚡ Xác nhận đặt phòng tức thì qua hệ thống GoCheap</p>
                </div>
              </div>
            </aside>
          </form>
        )}
      </main>
    </div>
  );
}
