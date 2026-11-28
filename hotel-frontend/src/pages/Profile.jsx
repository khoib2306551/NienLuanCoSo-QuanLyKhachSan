import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useNotification } from '../context/NotificationContext';
import { bookingService } from '../services/bookingService';
import { isValidPassword, isValidPhoneVN } from '../utils/validators';
import { authService } from '../services/authService';
import { extractErrorMessage } from '../utils/formatters';
import { getUserPrefs, saveUserPrefs } from '../utils/userPreferences';
import './Profile.css';

export default function Profile() {
  const navigate = useNavigate();
  const { user, userId, isAdmin, logout, updateLocalUser } = useAuth();
  const { success, warning, error: showError } = useNotification();

  const [activeTab, setActiveTab] = useState('info');
  const [isEditing, setIsEditing] = useState(false);
  const [bookingCount, setBookingCount] = useState(0);
  const [changingPassword, setChangingPassword] = useState(false);

  const [prefs, setPrefs] = useState(() => getUserPrefs(userId));

    useEffect(() => {
      setPrefs(getUserPrefs(userId));
    }, [userId]);

    const handleTogglePref = (key, label) => {
      const nextValue = !prefs[key];
      const updated = saveUserPrefs(userId, { ...prefs, [key]: nextValue });
      setPrefs(updated);

      if (key === 'promoDeals' && nextValue) {
        success('Đã bật nhận ưu đãi! Mã cuối tuần đang áp dụng: WEEKEND30 (giảm 30%).', 5000);
      } else {
        success(`${nextValue ? 'Đã bật' : 'Đã tắt'} "${label}".`);
      }
    };

  const [userData, setUserData] = useState({
    fullName: user?.fullName || user?.name || user?.username || '',
    email: user?.email || '',
    phone: user?.phone || user?.phoneNumber || '',
    gender: user?.gender || 'Nam',
    birthDate: user?.birthDate || '',
    address: user?.address || '',
    memberSince: '2026'
  });

  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });

  useEffect(() => {
    if (!userId) return;
    bookingService
      .getByUser(userId)
      .then((list) => {
        if (Array.isArray(list)) setBookingCount(list.length);
      })
      .catch(() => {});
  }, [userId]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setUserData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSaveProfile = async (e) => {
      e.preventDefault();
      if (!userData.fullName.trim()) {
        warning('Vui lòng nhập họ và tên.');
        return;
      }
      if (userData.phone && !isValidPhoneVN(userData.phone)) {
        warning('Số điện thoại không hợp lệ (VD: 0901234567).');
        return;
      }

      try {
        const updated = await authService.updateMyProfile({
          name: userData.fullName.trim(),
          phone: userData.phone.trim()
        });
        updateLocalUser({
          name: updated.name,
          fullName: updated.name,
          phone: updated.phone,
          gender: userData.gender,
          birthDate: userData.birthDate,
          address: userData.address.trim()
        });
        setIsEditing(false);
        success('Cập nhật hồ sơ cá nhân thành công!');
      } catch (err) {
        showError(extractErrorMessage(err, 'Không thể cập nhật hồ sơ lúc này!'));
      }
  };

  const handlePasswordChange = async (e) => {
      e.preventDefault();
      if (changingPassword) return;

      if (!passwordForm.currentPassword) {
        warning('Vui lòng nhập mật khẩu hiện tại.');
        return;
      }
      if (!isValidPassword(passwordForm.newPassword)) {
        warning('Mật khẩu mới phải có ít nhất 6 ký tự.');
        return;
      }
      if (passwordForm.newPassword !== passwordForm.confirmPassword) {
        warning('Mật khẩu xác nhận không khớp.');
        return;
      }

      setChangingPassword(true);
      try {
        const res = await authService.changePassword({
          currentPassword: passwordForm.currentPassword,
          newPassword: passwordForm.newPassword
        });
        success(res?.message || 'Đổi mật khẩu thành công!');
        setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      } catch (err) {
        showError(extractErrorMessage(err, 'Không thể đổi mật khẩu lúc này.'));
      } finally {
        setChangingPassword(false);
      }
    };

  const handleLogout = () => {
      navigate('/login', { replace: true });
      setTimeout(() => logout(), 0);
  };

  const getInitials = (name) => {
    if (!name) return 'U';
    const parts = name.trim().split(' ');
    return parts[parts.length - 1].charAt(0).toUpperCase();
  };

  return (
    <div className="profile-page-wrapper">
      <section className="profile-hero">
        <div className="profile-hero-container">
          <h1>Hồ Sơ Cá Nhân</h1>
          <p>Quản lý thông tin tài khoản, bảo mật và theo dõi hạng thành viên của bạn</p>
        </div>
      </section>

      <main className="profile-main-container">
        <aside className="profile-sidebar">
          <div className="profile-user-card">
            <div className="profile-avatar-wrapper">
              <div className="profile-avatar">{getInitials(userData.fullName)}</div>
            </div>
            <h2 className="profile-user-name">{userData.fullName || 'Thành viên GoCheap'}</h2>
            <p className="profile-user-email">{userData.email}</p>
            <span className="profile-badge">
              {isAdmin ? 'Quản trị viên' : 'Thành viên GoCheap'}
            </span>

            <div className="profile-QuickStats">
              <div className="stat-item">
                <span className="stat-number">{bookingCount}</span>
                <span className="stat-label">Đơn đặt phòng</span>
              </div>
              <div className="stat-divider"></div>
              <div className="stat-item">
                <span className="stat-number">{bookingCount * 250}</span>
                <span className="stat-label">Điểm thưởng</span>
              </div>
            </div>
          </div>

          <nav className="profile-nav-menu">
            <button
              type="button"
              className={`profile-nav-item ${activeTab === 'info' ? 'active' : ''}`}
              onClick={() => setActiveTab('info')}
            >
              <span className="nav-icon">👤</span>
              Thông tin cá nhân
            </button>

            <button
              type="button"
              className={`profile-nav-item ${activeTab === 'security' ? 'active' : ''}`}
              onClick={() => setActiveTab('security')}
            >
              <span className="nav-icon">🔒</span>
              Đổi mật khẩu & Bảo mật
            </button>

            <button
              type="button"
              className={`profile-nav-item ${activeTab === 'preferences' ? 'active' : ''}`}
              onClick={() => setActiveTab('preferences')}
            >
              <span className="nav-icon">⚙️</span>
              Tùy chọn tài khoản
            </button>

            <Link to="/my-booking" className="profile-nav-item link-item">
              <span className="nav-icon">🧳</span>
              Đặt phòng của tôi
            </Link>

            <button
              type="button"
              className="profile-nav-item logout-item"
              onClick={handleLogout}
            >
              <span className="nav-icon">🚪</span>
              Đăng xuất
            </button>
          </nav>
        </aside>

        <section className="profile-content-area">
          {activeTab === 'info' && (
            <div className="profile-card">
              <div className="profile-card-header">
                <div>
                  <h3>Thông tin cơ bản</h3>
                  <p>Cập nhật thông tin cá nhân để việc nhận phòng nhanh chóng hơn</p>
                </div>
                {!isEditing ? (
                  <button
                    type="button"
                    className="btn-outline-edit"
                    onClick={() => setIsEditing(true)}
                  >
                    ✏️ Chỉnh sửa
                  </button>
                ) : (
                  <button
                    type="button"
                    className="btn-cancel-edit"
                    onClick={() => setIsEditing(false)}
                  >
                    Hủy
                  </button>
                )}
              </div>

              <form className="profile-form" onSubmit={handleSaveProfile}>
                <div className="form-grid">
                  <div className="form-group">
                    <label>Họ và tên</label>
                    <input
                      type="text"
                      name="fullName"
                      value={userData.fullName}
                      onChange={handleInputChange}
                      disabled={!isEditing}
                      placeholder="Nhập họ và tên"
                    />
                  </div>

                  <div className="form-group">
                    <label>Địa chỉ Email</label>
                    <input
                      type="email"
                      name="email"
                      value={userData.email}
                      disabled
                      className="input-disabled"
                    />
                    <small className="input-hint">
                      Email dùng để đăng nhập và nhận vé điện tử
                    </small>
                  </div>

                  <div className="form-group">
                    <label>Số điện thoại</label>
                    <input
                      type="text"
                      name="phone"
                      value={userData.phone}
                      onChange={handleInputChange}
                      disabled={!isEditing}
                      placeholder="Nhập số điện thoại"
                    />
                  </div>

                  <div className="form-group">
                    <label>Giới tính</label>
                    <select
                      name="gender"
                      value={userData.gender}
                      onChange={handleInputChange}
                      disabled={!isEditing}
                    >
                      <option value="Nam">Nam</option>
                      <option value="Nữ">Nữ</option>
                      <option value="Khác">Khác</option>
                    </select>
                  </div>

                  <div className="form-group">
                    <label>Ngày sinh</label>
                    <input
                      type="date"
                      name="birthDate"
                      value={userData.birthDate}
                      onChange={handleInputChange}
                      disabled={!isEditing}
                    />
                  </div>

                  <div className="form-group">
                    <label>Thành viên từ</label>
                    <input
                      type="text"
                      value={userData.memberSince}
                      disabled
                      className="input-disabled"
                    />
                  </div>

                  <div className="form-group full-width">
                    <label>Địa chỉ liên hệ</label>
                    <input
                      type="text"
                      name="address"
                      value={userData.address}
                      onChange={handleInputChange}
                      disabled={!isEditing}
                      placeholder="Nhập địa chỉ của bạn"
                    />
                  </div>
                </div>

                {isEditing && (
                  <div className="form-actions">
                    <button type="submit" className="btn-primary-save" disabled={changingPassword}>
                      {changingPassword ? 'Đang cập nhật...' : 'Cập nhật thông tin'}
                    </button>
                  </div>
                )}
              </form>
            </div>
          )}

          {activeTab === 'security' && (
            <div className="profile-card">
              <div className="profile-card-header">
                <div>
                  <h3>Đổi mật khẩu</h3>
                  <p>Nên sử dụng mật khẩu mạnh để bảo vệ tài khoản đặt phòng của bạn</p>
                </div>
              </div>

              <form className="profile-form" onSubmit={handlePasswordChange}>
                <div className="form-stack">
                  <div className="form-group">
                    <label>Mật khẩu hiện tại</label>
                    <input
                      type="password"
                      placeholder="••••••••"
                      value={passwordForm.currentPassword}
                      onChange={(e) =>
                        setPasswordForm({ ...passwordForm, currentPassword: e.target.value })
                      }
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label>Mật khẩu mới</label>
                    <input
                      type="password"
                      placeholder="Nhập mật khẩu mới (tối thiểu 6 ký tự)"
                      value={passwordForm.newPassword}
                      onChange={(e) =>
                        setPasswordForm({ ...passwordForm, newPassword: e.target.value })
                      }
                      minLength={6}
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label>Xác nhận mật khẩu mới</label>
                    <input
                      type="password"
                      placeholder="Nhập lại mật khẩu mới"
                      value={passwordForm.confirmPassword}
                      onChange={(e) =>
                        setPasswordForm({ ...passwordForm, confirmPassword: e.target.value })
                      }
                      minLength={6}
                      required
                    />
                  </div>
                </div>

                <div className="form-actions">
                  <button type="submit" className="btn-primary-save">
                    Cập nhật mật khẩu
                  </button>
                </div>
              </form>
            </div>
          )}

          {activeTab === 'preferences' && (
            <div className="profile-card">
              <div className="profile-card-header">
                <div>
                  <h3>Tùy chọn & Thông báo</h3>
                  <p>Thiết lập nhận thông báo ưu đãi phòng và nhắc lịch check-in</p>
                </div>
              </div>

              <div className="preferences-list">
                  <div className="preference-item">
                    <div className="preference-info">
                      <h4>Thông báo xác nhận đặt phòng</h4>
                      <p>Nhận thông báo ngay khi thanh toán hoặc đặt phòng thành công</p>
                    </div>
                    <label className="switch">
                      <input
                        type="checkbox"
                        checked={prefs.bookingConfirm}
                        onChange={() => handleTogglePref('bookingConfirm', 'Thông báo xác nhận đặt phòng')}
                      />
                      <span className="slider"></span>
                    </label>
                  </div>

                  <div className="preference-item">
                    <div className="preference-info">
                      <h4>Nhắc lịch Check-in / Check-out</h4>
                      <p>Nhận thông báo nhắc nhở trước ngày nhận phòng 24 giờ</p>
                    </div>
                    <label className="switch">
                      <input
                        type="checkbox"
                        checked={prefs.checkinReminder}
                        onChange={() => handleTogglePref('checkinReminder', 'Nhắc lịch Check-in / Check-out')}
                      />
                      <span className="slider"></span>
                    </label>
                  </div>

                  <div className="preference-item">
                    <div className="preference-info">
                      <h4>Nhận tin khuyến mãi &amp; Deal khách sạn</h4>
                      <p>Cập nhật các mã giảm giá độc quyền cuối tuần từ hệ thống</p>
                    </div>
                    <label className="switch">
                      <input
                        type="checkbox"
                        checked={prefs.promoDeals}
                        onChange={() => handleTogglePref('promoDeals', 'Nhận tin khuyến mãi & Deal khách sạn')}
                      />
                      <span className="slider"></span>
                    </label>
                  </div>
                </div>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
