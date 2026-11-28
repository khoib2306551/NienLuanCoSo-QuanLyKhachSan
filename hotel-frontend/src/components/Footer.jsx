import React from 'react';
import { useNavigate } from 'react-router-dom';
import './Footer.css';

export default function Footer() {
  const navigate = useNavigate();

  return (
    <footer className="footer-container">
      <div className="footer-links-grid">
        <div className="footer-column">
          <h4>Hỗ trợ</h4>
          <ul>
            <li onClick={() => navigate('/support')} style={{ cursor: 'pointer' }}>
              Liên hệ Dịch vụ Khách hàng
            </li>
          </ul>
        </div>

        <div className="footer-column">
          <h4>Khám phá thêm</h4>
          <ul>
            <li onClick={() => navigate('/deal')} style={{ cursor: 'pointer' }}>
              Ưu đãi theo mùa và dịp lễ
            </li>
          </ul>
        </div>

        <div className="footer-column">
          <h4>Điều khoản và cài đặt</h4>
          <ul>
            <li onClick={() => navigate('/terms')} style={{ cursor: 'pointer' }}>
              Điều khoản dịch vụ
            </li>
          </ul>
        </div>

        <div className="footer-column">
          <h4>Về chúng tôi</h4>
          <ul>
            <li onClick={() => navigate('/about')} style={{ cursor: 'pointer' }}>
              Về GoCheap
            </li>
          </ul>
        </div>
      </div>

      <div className="footer-bottom-info">
        <p className="footer-copyright">Bản quyền © 2026 GoCheap™.</p>

        <div className="footer-brand-logos">
          <span className="brand-logo booking">GoCheap</span>
          <span className="brand-logo priceline">priceline®</span>
          <span className="brand-logo kayak">KAYAK</span>
          <span className="brand-logo agoda">agoda</span>
          <span className="brand-logo opentable">OpenTable</span>
        </div>
      </div>
    </footer>
  );
}
