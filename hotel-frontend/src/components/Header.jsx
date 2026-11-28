import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation, useSearchParams } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faBed,
  faHotel,
  faCircleQuestion,
  faCalendarDays,
  faXmark,
  faTag,
  faReceipt,
  faSignOutAlt,
  faUser,
  faShieldHalved
} from '@fortawesome/free-solid-svg-icons';
import { useAuth } from '../context/AuthContext';
import { useNotification } from '../context/NotificationContext';
import { getTodayStr } from '../utils/formatters';
import { validateDateRange } from '../utils/validators';
import SupportChatWidget from './SupportChatWidget';
import './Header.css';

export default function Header() {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const { user, isAdmin, logout } = useAuth();
  const { warning } = useNotification();

  const todayStr = getTodayStr();
  const isHomePage = location.pathname === '/';

  const [destination, setDestination] = useState('');
  const [checkIn, setCheckIn] = useState('');
  const [checkOut, setCheckOut] = useState('');

  useEffect(() => {
    const cityParam = searchParams.get('city');
    const checkInParam = searchParams.get('checkIn');
    const checkOutParam = searchParams.get('checkOut');

    if (cityParam !== null) setDestination(cityParam);
    if (checkInParam !== null) setCheckIn(checkInParam);
    if (checkOutParam !== null) setCheckOut(checkOutParam);
  }, [searchParams]);

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const handleSearch = (e) => {
    e.preventDefault();
    if (!destination.trim()) {
      warning('Vui lòng nhập điểm đến bạn muốn tìm.');
      return;
    }

    if (checkIn || checkOut) {
      const dateError = validateDateRange(checkIn, checkOut, { allowPast: false });
      if (dateError) {
        warning(dateError);
        return;
      }
    }

    const params = new URLSearchParams();
    params.set('city', destination.trim());
    if (checkIn) params.set('checkIn', checkIn);
    if (checkOut) params.set('checkOut', checkOut);

    navigate(`/city-results?${params.toString()}`);
  };

  const shouldShowSearchBar =
    location.pathname === '/' ||
    location.pathname === '/city-results' ||
    location.pathname === '/rooms' ||
    location.pathname === '/room-list' ||
    location.pathname.startsWith('/khach-san');

  return (
    <header className={`header-container ${isHomePage ? 'header-home-hero' : ''}`}>
      <div className="navbar-top">
        <div className="logo" onClick={() => navigate('/')} style={{ cursor: 'pointer' }}>
          GoCheap
        </div>

        <div className="navbar-center">
          <span className="currency">VND</span>
          <div className="vietnam-flag-circle" title="Tiếng Việt">
            <svg viewBox="0 0 24 24" width="24" height="24">
              <circle cx="12" cy="12" r="12" fill="#da251d" />
              <polygon
                points="12,6 13.5,10 17.5,10 14.2,12.3 15.5,16.3 12,14 8.5,16.3 9.8,12.3 6.5,10 10.5,10"
                fill="#ff0"
              />
            </svg>
          </div>

          <FontAwesomeIcon
            icon={faCircleQuestion}
            className="nav-icon"
            onClick={() => navigate('/support')}
            style={{ cursor: 'pointer' }}
            title="Trung tâm hỗ trợ khách hàng"
          />
        </div>

        <div className="navbar-right">
          {user ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              {isAdmin && (
                <button
                  type="button"
                  className="nav-btn"
                  onClick={() => navigate('/admin')}
                  style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
                >
                  <FontAwesomeIcon icon={faShieldHalved} /> Quản trị
                </button>
              )}

              <span
                className="header-user-pill"
                onClick={() => navigate('/profile')}
                title="Xem hồ sơ cá nhân"
              >
                <FontAwesomeIcon icon={faUser} />
                Chào, {user.name || user.fullName || user.email}
              </span>

              <button
                type="button"
                className="auth-btn"
                onClick={handleLogout}
                style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
              >
                <FontAwesomeIcon icon={faSignOutAlt} /> Đăng xuất
              </button>
            </div>
          ) : (
            <>
              <button type="button" className="nav-btn" onClick={() => navigate('/register')}>
                Đăng ký
              </button>
              <button type="button" className="auth-btn" onClick={() => navigate('/login')}>
                Đăng nhập
              </button>
            </>
          )}
        </div>
      </div>

      <div className="navbar-bottom">
        <div
          className={`nav-tab ${
            location.pathname === '/' ||
            location.pathname.includes('city-results') ||
            location.pathname.startsWith('/khach-san')
              ? 'active'
              : ''
          }`}
          onClick={() => navigate('/')}
          style={{ cursor: 'pointer' }}
        >
          <FontAwesomeIcon icon={faBed} />
          <span>Lưu trú</span>
        </div>

        <div
          className={`nav-tab ${
            location.pathname === '/rooms' || location.pathname === '/room-list' ? 'active' : ''
          }`}
          onClick={() => navigate('/rooms')}
          style={{ cursor: 'pointer' }}
        >
          <FontAwesomeIcon icon={faHotel} />
          <span>Danh sách phòng</span>
        </div>

        <div
          className={`nav-tab ${
            location.pathname === '/deal' || location.pathname === '/deals' ? 'active' : ''
          }`}
          onClick={() => navigate('/deal')}
          style={{ cursor: 'pointer' }}
        >
          <FontAwesomeIcon icon={faTag} />
          <span>Ưu đãi hot 🔥</span>
        </div>

        <div
          className={`nav-tab ${location.pathname === '/my-booking' ? 'active' : ''}`}
          onClick={() => navigate('/my-booking')}
          style={{ cursor: 'pointer' }}
        >
          <FontAwesomeIcon icon={faReceipt} />
          <span>Đơn đặt của tôi</span>
        </div>

        <div
          className={`nav-tab ${location.pathname === '/profile' ? 'active' : ''}`}
          onClick={() => navigate('/profile')}
          style={{ cursor: 'pointer' }}
        >
          <FontAwesomeIcon icon={faUser} />
          <span>Hồ sơ cá nhân</span>
        </div>
      </div>

      {isHomePage && (
        <div className="gc-hero-banner">
          <span className="gc-hero-kicker">Nền tảng đặt phòng thông minh • Việt Nam</span>
          <h1>Tìm chỗ nghỉ hoàn hảo cho chuyến đi tiếp theo</h1>
          <p>
            So sánh giá minh bạch, đặt phòng tức thì và tận hưởng ưu đãi độc quyền tại hàng trăm
            khách sạn, resort &amp; biệt thự cao cấp.
          </p>
        </div>
      )}

      {shouldShowSearchBar && (
        <div className="header-search-wrapper">
          <form className="search-bar-container" onSubmit={handleSearch}>
            <div className="search-input-group">
              <FontAwesomeIcon icon={faBed} className="search-icon" />
              <div className="input-field">
                <label>Điểm đến</label>
                <input
                  type="text"
                  placeholder="Bạn muốn đi đâu? (VD: Cần Thơ, Đà Nẵng...)"
                  value={destination}
                  onChange={(e) => setDestination(e.target.value)}
                />
              </div>
              {destination && (
                <FontAwesomeIcon
                  icon={faXmark}
                  className="clear-icon"
                  onClick={() => setDestination('')}
                />
              )}
            </div>

            <div className="search-input-group">
              <FontAwesomeIcon icon={faCalendarDays} className="search-icon" />
              <div className="input-field">
                <label>Ngày nhận — Ngày trả</label>
                <div style={{ display: 'flex', gap: '10px', alignItems: 'center', marginTop: '2px' }}>
                  <input
                    type="date"
                    min={todayStr}
                    value={checkIn}
                    onChange={(e) => setCheckIn(e.target.value)}
                    style={{
                      border: 'none',
                      outline: 'none',
                      background: 'transparent',
                      fontSize: '13px',
                      color: '#0f172a',
                      cursor: 'pointer'
                    }}
                  />
                  <span style={{ color: '#94a3b8', fontWeight: 'bold' }}>—</span>
                  <input
                    type="date"
                    min={checkIn || todayStr}
                    value={checkOut}
                    onChange={(e) => setCheckOut(e.target.value)}
                    style={{
                      border: 'none',
                      outline: 'none',
                      background: 'transparent',
                      fontSize: '13px',
                      color: '#0f172a',
                      cursor: 'pointer'
                    }}
                  />
                </div>
              </div>
            </div>

            <button type="submit" className="search-submit-btn">
              Tìm phòng
            </button>
          </form>
        </div>
      )}

      <SupportChatWidget isAdmin={false} />
    </header>
  );
}
