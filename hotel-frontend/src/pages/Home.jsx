import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faCheckSquare,
  faThumbsUp,
  faGlobe,
  faHeadset
} from '@fortawesome/free-solid-svg-icons';
import { homeService } from '../services/homeService';
import './Home.css';

const DEFAULT_DESTINATIONS = {
  large: [
    { name: 'Cần Thơ', slug: '/city-results?city=Cần Thơ', bgClass: 'can-tho-bg' },
    { name: 'TP. Hồ Chí Minh', slug: '/city-results?city=TP. Hồ Chí Minh', bgClass: 'hcm-bg' }
  ],
  small: [
    { name: 'Đà Nẵng', slug: '/city-results?city=Đà Nẵng', bgClass: 'danang-bg' },
    { name: 'Hà Nội', slug: '/city-results?city=Hà Nội', bgClass: 'hanoi-bg' },
    { name: 'Đà Lạt', slug: '/city-results?city=Đà Lạt', bgClass: 'dalat-bg' }
  ]
};

const DEFAULT_PROPERTY_TYPES = [
  { name: 'Khách sạn', type: 'hotel', bgClass: 'hotel-type-bg' },
  { name: 'Căn hộ', type: 'apartment', bgClass: 'apartment-type-bg' },
  { name: 'Các resort', type: 'resort', bgClass: 'resort-type-bg' },
  { name: 'Các biệt thự', type: 'villa', bgClass: 'villa-type-bg' }
];

export default function Home() {
  const navigate = useNavigate();
  const [destinations, setDestinations] = useState(DEFAULT_DESTINATIONS);
  const [propertyTypes, setPropertyTypes] = useState(DEFAULT_PROPERTY_TYPES);

  useEffect(() => {
    let active = true;

    homeService
      .getDestinations()
      .then((data) => {
        if (!active || !Array.isArray(data) || data.length === 0) return;
        const large = data.filter((item) => item.isLarge === 'large');
        const small = data.filter((item) => item.isLarge === 'small');
        setDestinations({
          large: large.length ? large : DEFAULT_DESTINATIONS.large,
          small: small.length ? small : DEFAULT_DESTINATIONS.small
        });
      })
      .catch(() => {
        // Giữ danh mục mặc định nếu Backend chưa trả dữ liệu
      });

    homeService
      .getPropertyTypes()
      .then((data) => {
        if (active && Array.isArray(data) && data.length > 0) {
          setPropertyTypes(data);
        }
      })
      .catch(() => {
        // Giữ danh mục mặc định
      });

    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="home-container">
      <div className="main-features-section">
        <h2>Vì sao lại chọn GoCheap?</h2>

        <div className="features-grid">
          <div className="feature-card">
            <div className="feature-icon-box">
              <FontAwesomeIcon icon={faCheckSquare} className="feature-icon" />
            </div>
            <h3>Đặt bây giờ, thanh toán tại chỗ nghỉ</h3>
            <p>MIỄN PHÍ hủy cho hầu hết các phòng</p>
          </div>

          <div className="feature-card">
            <div className="feature-icon-box">
              <FontAwesomeIcon icon={faThumbsUp} className="feature-icon" />
            </div>
            <h3>Hơn 300 triệu đánh giá từ khách khác</h3>
            <p>Tham khảo thông tin đáng tin cậy từ du khách như bạn</p>
          </div>

          <div className="feature-card">
            <div className="feature-icon-box">
              <FontAwesomeIcon icon={faGlobe} className="feature-icon" />
            </div>
            <h3>Hơn 2 triệu chỗ nghỉ toàn cầu</h3>
            <p>Khách sạn, guest house, căn hộ và nhiều loại chỗ ở khác...</p>
          </div>

          <div className="feature-card">
            <div className="feature-icon-box">
              <FontAwesomeIcon icon={faHeadset} className="feature-icon" />
            </div>
            <h3>Dịch vụ khách hàng đáng tin cậy, hoạt động 24/7</h3>
            <p>Chúng tôi luôn sẵn sàng giúp đỡ bạn</p>
          </div>
        </div>
      </div>

      <section className="trending-destinations-section">
        <h2>Điểm đến đang thịnh hành</h2>

        <div className="trending-grid-top">
          {destinations.large.map((item, index) => (
            <Link
              to={item.slug || `/city-results?city=${encodeURIComponent(item.name)}`}
              className="trending-card large"
              key={item.name || index}
            >
              <div className={`trending-img ${item.imageBgClass || item.bgClass}`}></div>
              <div className="trending-overlay">
                <h3>
                  {item.name} <span className="flag">🇻🇳</span>
                </h3>
              </div>
            </Link>
          ))}
        </div>

        <div className="trending-grid-bottom">
          {destinations.small.map((item, index) => (
            <Link
              to={item.slug || `/city-results?city=${encodeURIComponent(item.name)}`}
              className="trending-card small"
              key={item.name || index}
            >
              <div className={`trending-img ${item.imageBgClass || item.bgClass}`}></div>
              <div className="trending-overlay">
                <h3>
                  {item.name} <span className="flag">🇻🇳</span>
                </h3>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <section className="property-types-section">
        <h2>Tìm theo loại chỗ nghỉ</h2>

        <div className="property-grid">
          {propertyTypes.map((item, index) => (
            <div
              className="property-card"
              key={item.name || index}
              onClick={() => navigate(`/rooms?type=${encodeURIComponent(item.name)}`)}
            >
              <div className={`property-img ${item.imageBgClass || item.bgClass}`}></div>
              <h3>{item.name}</h3>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
