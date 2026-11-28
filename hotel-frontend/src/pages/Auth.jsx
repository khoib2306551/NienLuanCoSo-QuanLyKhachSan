import React, { useState, useEffect } from 'react';
import { useLocation, Link, useNavigate } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faCircleQuestion } from '@fortawesome/free-solid-svg-icons';
import Footer from '../components/Footer';
import { useAuth } from '../context/AuthContext';
import { useNotification } from '../context/NotificationContext';
import { authService } from '../services/authService';
import { extractErrorMessage } from '../utils/formatters';
import { isValidEmail, isValidPassword, isValidPhoneVN } from '../utils/validators';
import './Auth.css';

export default function Auth() {
  const location = useLocation();
  const navigate = useNavigate();
  const { login } = useAuth();
  const { success, warning } = useNotification();

  const [isLogin, setIsLogin] = useState(location.pathname === '/login');
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState('');

  const [formData, setFormData] = useState({
    ho: '',
    ten: '',
    gender: 'Nam',
    phone: '',
    email: '',
    password: '',
    confirmPassword: '',
    newsletter: true
  });

  useEffect(() => {
    setIsLogin(location.pathname === '/login');
    setMessage('');
  }, [location.pathname]);

  useEffect(() => {
    if (location.state?.reason === 'auth_required') {
      warning('Vui lòng đăng nhập để tiếp tục.');
    } else if (location.state?.reason === 'admin_required') {
      warning('Vui lòng đăng nhập bằng tài khoản Quản trị viên.');
    }
  }, [location.state, warning]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
    setMessage('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setMessage('');

    const email = formData.email.trim();
    if (!isValidEmail(email)) {
      setMessage('Địa chỉ email không đúng định dạng.');
      return;
    }

    if (!isValidPassword(formData.password)) {
      setMessage('Mật khẩu phải có ít nhất 6 ký tự.');
      return;
    }

    if (isLogin) {
      setSubmitting(true);
      try {
        const data = await authService.login({
          email,
          password: formData.password
        });
        const loggedUser = login(data);
        success('Đăng nhập thành công!');

        const role = loggedUser?.role || loggedUser?.user?.role;
        if (role === 'ROLE_ADMIN' || role === 'ADMIN') {
          navigate('/admin', { replace: true });
        } else if (location.state?.from) {
          navigate(location.state.from, { replace: true });
        } else {
          navigate('/', { replace: true });
        }
      } catch (error) {
        setMessage(extractErrorMessage(error, 'Email hoặc mật khẩu không chính xác!'));
      } finally {
        setSubmitting(false);
      }
      return;
    }

    // Kiểm tra hợp lệ cho Đăng ký
    const fullName = `${formData.ho.trim()} ${formData.ten.trim()}`.trim();
    if (!fullName) {
      setMessage('Vui lòng nhập đầy đủ Họ và Tên.');
      return;
    }
    if (!isValidPhoneVN(formData.phone)) {
      setMessage('Số điện thoại không hợp lệ (VD: 0901234567).');
      return;
    }
    if (formData.password !== formData.confirmPassword) {
      setMessage('Mật khẩu xác nhận không khớp.');
      return;
    }

    setSubmitting(true);
    try {
      await authService.register({
        name: fullName,
        email,
        password: formData.password,
        phone: formData.phone.replace(/[\s.-]/g, '')
      });
      success('Đăng ký thành công! Vui lòng đăng nhập.');
      setFormData((prev) => ({ ...prev, password: '', confirmPassword: '' }));
      setIsLogin(true);
      navigate('/login', { replace: true });
    } catch (error) {
      setMessage(extractErrorMessage(error, 'Đăng ký thất bại, email có thể đã được sử dụng!'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      <header className="auth-minimal-header">
        <div className="auth-header-container">
          <Link to="/" className="auth-logo">
            GoCheap
          </Link>
          <div className="auth-header-right">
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
              style={{ cursor: 'pointer' }}
              onClick={() => navigate('/support')}
            />
          </div>
        </div>
      </header>

      <div className="auth-container">
        <div className="auth-card">
          <div className="auth-tabs">
            <button
              type="button"
              className={`auth-tab-btn ${isLogin ? 'active' : ''}`}
              onClick={() => {
                setIsLogin(true);
                setMessage('');
              }}
            >
              Đăng nhập
            </button>
            <button
              type="button"
              className={`auth-tab-btn ${!isLogin ? 'active' : ''}`}
              onClick={() => {
                setIsLogin(false);
                setMessage('');
              }}
            >
              Đăng ký
            </button>
          </div>

          {message && (
            <div
              style={{
                color: '#da251d',
                textAlign: 'center',
                marginBottom: '15px',
                fontSize: '14px',
                fontWeight: '500'
              }}
            >
              {message}
            </div>
          )}

          {!isLogin ? (
            <div className="auth-form-content">
              <div className="auth-header-text">
                <h2>Đăng ký tài khoản thành viên</h2>
              </div>

              <form onSubmit={handleSubmit}>
                <div className="form-row">
                  <div className="form-group">
                    <label>Họ *</label>
                    <input
                      type="text"
                      name="ho"
                      placeholder="Họ của bạn"
                      value={formData.ho}
                      onChange={handleChange}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label>Tên *</label>
                    <input
                      type="text"
                      name="ten"
                      placeholder="Tên của bạn"
                      value={formData.ten}
                      onChange={handleChange}
                      required
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label>Giới tính</label>
                  <div className="gender-options">
                    <label className="radio-label">
                      <input
                        type="radio"
                        name="gender"
                        value="Nam"
                        checked={formData.gender === 'Nam'}
                        onChange={handleChange}
                      />{' '}
                      Nam
                    </label>
                    <label className="radio-label">
                      <input
                        type="radio"
                        name="gender"
                        value="Nữ"
                        checked={formData.gender === 'Nữ'}
                        onChange={handleChange}
                      />{' '}
                      Nữ
                    </label>
                  </div>
                </div>

                <div className="form-group">
                  <label>Số điện thoại *</label>
                  <input
                    type="tel"
                    name="phone"
                    placeholder="VD: 0901234567"
                    value={formData.phone}
                    onChange={handleChange}
                    required
                  />
                </div>

                <div className="form-group">
                  <label>Email đăng ký *</label>
                  <input
                    type="email"
                    name="email"
                    placeholder="Địa chỉ email của bạn"
                    value={formData.email}
                    onChange={handleChange}
                    required
                  />
                </div>

                <div className="form-group">
                  <label>Mật khẩu *</label>
                  <input
                    type="password"
                    name="password"
                    placeholder="Tạo mật khẩu (tối thiểu 6 ký tự)"
                    value={formData.password}
                    onChange={handleChange}
                    minLength={6}
                    required
                  />
                </div>

                <div className="form-group">
                  <label>Xác nhận mật khẩu *</label>
                  <input
                    type="password"
                    name="confirmPassword"
                    placeholder="Nhập lại mật khẩu"
                    value={formData.confirmPassword}
                    onChange={handleChange}
                    minLength={6}
                    required
                  />
                </div>

                <div className="form-checkbox">
                  <input
                    type="checkbox"
                    id="newsletter"
                    name="newsletter"
                    checked={formData.newsletter}
                    onChange={handleChange}
                  />
                  <label htmlFor="newsletter">
                    Đăng ký nhận thông tin ưu đãi và mã giảm giá từ GoCheap
                  </label>
                </div>

                <button type="submit" className="auth-submit-btn" disabled={submitting}>
                  {submitting ? 'Đang xử lý...' : 'Đăng ký thành viên'}
                </button>

                <div className="auth-switch-text">
                  Đã có tài khoản GoCheap?{' '}
                  <span
                    className="switch-link"
                    onClick={() => {
                      setIsLogin(true);
                      setMessage('');
                    }}
                  >
                    Đăng nhập ngay
                  </span>
                </div>
              </form>
            </div>
          ) : (
            <div className="auth-form-content">
              <div className="auth-header-text">
                <h2>Đăng nhập tài khoản</h2>
                <p>Chào mừng bạn quay trở lại với hệ thống đặt phòng GoCheap</p>
              </div>

              <form onSubmit={handleSubmit}>
                <div className="form-group">
                  <label>Email đăng nhập *</label>
                  <input
                    type="email"
                    name="email"
                    placeholder="Nhập địa chỉ email của bạn"
                    value={formData.email}
                    onChange={handleChange}
                    required
                  />
                </div>

                <div className="form-group">
                  <label>Mật khẩu *</label>
                  <input
                    type="password"
                    name="password"
                    placeholder="Nhập mật khẩu"
                    value={formData.password}
                    onChange={handleChange}
                    required
                  />
                </div>

                <button type="submit" className="auth-submit-btn" disabled={submitting}>
                  {submitting ? 'Đang đăng nhập...' : 'Đăng nhập'}
                </button>

                <div className="auth-footer-links">
                  <span
                    className="forgot-password"
                    onClick={() =>
                      warning('Vui lòng liên hệ tổng đài 1900 6868 hoặc trang Hỗ trợ để đặt lại mật khẩu.')
                    }
                  >
                    Quên mật khẩu?
                  </span>
                  <div className="auth-switch-text">
                    Chưa có tài khoản?{' '}
                    <span
                      className="switch-link"
                      onClick={() => {
                        setIsLogin(false);
                        setMessage('');
                      }}
                    >
                      Đăng ký ngay
                    </span>
                  </div>
                </div>
              </form>
            </div>
          )}
        </div>
      </div>

      <Footer />
    </div>
  );
}
