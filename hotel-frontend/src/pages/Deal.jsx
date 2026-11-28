import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PROMOTIONS } from '../constants/promotions';
import { useNotification } from '../context/NotificationContext';
import './Deal.css';

export default function Deal() {
  const navigate = useNavigate();
  const { success } = useNotification();
  const [filter, setFilter] = useState('all');
  const [copiedCode, setCopiedCode] = useState('');

  const handleCopy = (code) => {
    navigator.clipboard?.writeText(code).catch(() => {});
    setCopiedCode(code);
    success(`Đã sao chép mã ${code}`);
    setTimeout(() => setCopiedCode(''), 2500);
  };

  const handleUseNow = (code) => {
    sessionStorage.setItem('gocheap_selected_promo', code);
    success(`Đã lưu mã ${code} — sẽ tự động điền khi thanh toán!`);
    navigate('/rooms');
  };

  const filteredPromos =
    filter === 'all' ? PROMOTIONS : PROMOTIONS.filter((p) => p.category === filter);

  return (
    <div className="deals-page-container">
      <main className="deals-content">
        <div className="deals-hero-banner">
          <div className="deals-hero-text">
            <h1>Ưu Đãi & Khuyến Mãi Hot 🔥</h1>
            <p>Săn mã giảm giá độc quyền, tiết kiệm tối đa cho chuyến đi tiếp theo của bạn!</p>
          </div>
        </div>

        <div className="deals-filter-bar">
          <button
            type="button"
            className={`filter-btn ${filter === 'all' ? 'active' : ''}`}
            onClick={() => setFilter('all')}
          >
            Tất cả ưu đãi
          </button>
          <button
            type="button"
            className={`filter-btn ${filter === 'hotel' ? 'active' : ''}`}
            onClick={() => setFilter('hotel')}
          >
            Khách sạn
          </button>
          <button
            type="button"
            className={`filter-btn ${filter === 'resort' ? 'active' : ''}`}
            onClick={() => setFilter('resort')}
          >
            Resort & Biệt thự
          </button>
        </div>

        <div className="deals-grid">
          {filteredPromos.map((item) => (
            <div className="deal-card" key={item.id}>
              <div className="deal-card-badge">{item.badge}</div>
              <div className="deal-card-body">
                <div className="deal-discount">{item.discountLabel}</div>
                <h3 className="deal-title">{item.title}</h3>
                <p className="deal-desc">{item.desc}</p>
                <div className="deal-expiry">HSD: {item.expiry}</div>
              </div>

              <div className="deal-card-footer">
                <div className="promo-code-box">
                  <span>
                    MÃ: <strong>{item.code}</strong>
                  </span>
                  <button
                    type="button"
                    className="copy-btn"
                    onClick={() => handleCopy(item.code)}
                  >
                    {copiedCode === item.code ? 'Đã chép ✓' : 'Sao chép'}
                  </button>
                </div>
                <button
                  type="button"
                  className="use-now-btn"
                  onClick={() => handleUseNow(item.code)}
                >
                  Dùng ngay
                </button>
              </div>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
