import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useSearchParams, useNavigate } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faMapLocationDot,
  faStar,
  faHeart,
  faWandMagicSparkles,
  faCircleInfo,
  faXmark
} from '@fortawesome/free-solid-svg-icons';
import { roomService } from '../services/roomService';
import { subscribeBookingUpdates } from '../services/sseService';
import { extractErrorMessage } from '../utils/formatters';
import ErrorState from '../components/common/ErrorState';
import './CityResults.css';

const CITY_MAP = {
  'can-tho': 'Cần Thơ',
  'cần thơ': 'Cần Thơ',
  'vung-tau': 'Vũng Tàu',
  'vũng tàu': 'Vũng Tàu',
  'tp-hcm': 'TP. Hồ Chí Minh',
  'tp. hồ chí minh': 'TP. Hồ Chí Minh',
  hcm: 'TP. Hồ Chí Minh',
  'da-nang': 'Đà Nẵng',
  'đà nẵng': 'Đà Nẵng',
  hanoi: 'Hà Nội',
  'hà nội': 'Hà Nội',
  'da-lat': 'Đà Lạt',
  'đà lạt': 'Đà Lạt'
};

function formatCityName(slugKey) {
  if (CITY_MAP[slugKey]) return CITY_MAP[slugKey];
  return slugKey
    ? slugKey.replace(/-/g, ' ').replace(/^./, (str) => str.toUpperCase())
    : 'Việt Nam';
}

function getStarCount(item) {
  if (!item) return 0;
  const s = item.star ?? item.stars ?? item.starRating ?? 4;
  return Number(s) || 4;
}

function checkSingleType(item, typeKey) {
  if (!typeKey) return true;
  const target = typeKey.toLowerCase();
  const itemType = (item.type || item.propertyType || item.roomType || '').toLowerCase();
  const itemName = (item.name || item.hotelName || '').toLowerCase();

  if (target.includes('khách sạn') || target.includes('hotel')) {
    return (
      itemType.includes('hotel') ||
      itemType.includes('khách sạn') ||
      itemName.includes('khách sạn') ||
      itemName.includes('hotel')
    );
  }
  if (target.includes('căn hộ') || target.includes('apartment')) {
    return (
      itemType.includes('apartment') ||
      itemType.includes('căn hộ') ||
      itemName.includes('căn hộ') ||
      itemName.includes('apartment')
    );
  }
  if (target.includes('resort')) {
    return itemType.includes('resort') || itemName.includes('resort');
  }
  if (target.includes('biệt thự') || target.includes('villa')) {
    return (
      itemType.includes('villa') ||
      itemType.includes('biệt thự') ||
      itemName.includes('biệt thự') ||
      itemName.includes('villa')
    );
  }
  return true;
}

export default function CityResults() {
  const navigate = useNavigate();
  const { slug } = useParams();
  const [searchParams] = useSearchParams();

  const typeParam = searchParams.get('type') || '';
  const cityParam = searchParams.get('city') || '';
  const checkInParam = searchParams.get('checkIn') || '';
  const checkOutParam = searchParams.get('checkOut') || '';

  const [smartQuery, setSmartQuery] = useState('');
  const [appliedSmartQuery, setAppliedSmartQuery] = useState('');
  const [allHotels, setAllHotels] = useState([]);
  const [selectedStars, setSelectedStars] = useState([]);
  const [selectedTypes, setSelectedTypes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [showMapModal, setShowMapModal] = useState(false);
  const [selectedHotelForMap, setSelectedHotelForMap] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const hotelsPerPage = 5;

  useEffect(() => {
    if (typeParam) {
      const normalized = typeParam.toLowerCase();
      if (normalized.includes('khách sạn') || normalized.includes('hotel')) {
        setSelectedTypes(['Khách sạn']);
      } else if (normalized.includes('căn hộ') || normalized.includes('apartment')) {
        setSelectedTypes(['Căn hộ']);
      } else if (normalized.includes('resort')) {
        setSelectedTypes(['Resort']);
      } else if (normalized.includes('biệt thự') || normalized.includes('villa')) {
        setSelectedTypes(['Biệt thự']);
      }
    } else {
      setSelectedTypes([]);
    }
  }, [typeParam]);

  const cityName = slug ? slug.toLowerCase() : cityParam.toLowerCase();
  const currentCity = formatCityName(cityName);

  const fetchHotels = useCallback(async () => {
    setLoadError('');
    try {
      const data = cityName
        ? await roomService.getByCity(cityName)
        : await roomService.getAll();
      setAllHotels(Array.isArray(data) ? data : []);
    } catch (err) {
      setLoadError(extractErrorMessage(err, 'Không thể tải danh sách chỗ nghỉ.'));
      setAllHotels([]);
    } finally {
      setLoading(false);
    }
  }, [cityName]);

  useEffect(() => {
    setLoading(true);
    fetchHotels();
    return subscribeBookingUpdates(fetchHotels);
  }, [fetchHotels]);

  useEffect(() => {
    setCurrentPage(1);
  }, [selectedStars, selectedTypes, appliedSmartQuery, smartQuery, cityName]);

  const matchesSelectedTypes = (item, typesList) =>
    !typesList.length || typesList.some((t) => checkSingleType(item, t));

  const matchesStars = (item, stars) => !stars.length || stars.includes(getStarCount(item));

  const matchesSmartFilter = (item, query) => {
    if (!query || !query.trim()) return true;
    const keywords = query
      .toLowerCase()
      .split(/[,;.]+|\s+/)
      .map((k) => k.trim())
      .filter((k) => k.length >= 2);

    const searchableText = [item.name, item.city, item.address, item.type, item.description]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();

    if (keywords.length === 0) {
      return searchableText.includes(query.toLowerCase().trim());
    }
    return keywords.some((kw) => searchableText.includes(kw));
  };

  const handleToggleStar = (starNumber) => {
    setSelectedStars((prev) =>
      prev.includes(starNumber) ? prev.filter((s) => s !== starNumber) : [...prev, starNumber]
    );
  };

  const handleToggleType = (typeKey) => {
    setSelectedTypes((prev) =>
      prev.includes(typeKey) ? prev.filter((t) => t !== typeKey) : [...prev, typeKey]
    );
  };

  const handleResetFilters = () => {
    setSelectedStars([]);
    setSelectedTypes([]);
    setSmartQuery('');
    setAppliedSmartQuery('');
    setCurrentPage(1);
  };

  const hotels = allHotels.filter(
    (h) =>
      matchesSelectedTypes(h, selectedTypes) &&
      matchesStars(h, selectedStars) &&
      matchesSmartFilter(h, appliedSmartQuery || smartQuery)
  );

  const totalPages = Math.ceil(hotels.length / hotelsPerPage);
  const currentHotels = hotels.slice((currentPage - 1) * hotelsPerPage, currentPage * hotelsPerPage);

  const handlePageChange = (pageNumber) => {
    setCurrentPage(pageNumber);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const hasActiveFilter =
    selectedStars.length > 0 ||
    selectedTypes.length > 0 ||
    Boolean((appliedSmartQuery || smartQuery).trim());

  const displayTitle = selectedTypes.length === 1 ? selectedTypes[0] : currentCity;

  const cityMapQuery =
    currentCity !== 'Việt Nam' ? `${currentCity}, Việt Nam` : 'Cần Thơ, Việt Nam';
  const sidebarMapUrl = `https://maps.google.com/maps?q=${encodeURIComponent(
    cityMapQuery
  )}&t=&z=13&ie=UTF8&iwloc=&output=embed`;

  const getModalMapUrl = () => {
    if (selectedHotelForMap) {
      if (selectedHotelForMap.latitude && selectedHotelForMap.longitude) {
        return `https://maps.google.com/maps?q=${selectedHotelForMap.latitude},${selectedHotelForMap.longitude}&t=&z=16&ie=UTF8&iwloc=&output=embed`;
      }
      const hotelTarget = `${selectedHotelForMap.name || ''}, ${
        selectedHotelForMap.address || ''
      }, ${selectedHotelForMap.city || currentCity}`;
      return `https://maps.google.com/maps?q=${encodeURIComponent(
        hotelTarget
      )}&t=&z=16&ie=UTF8&iwloc=&output=embed`;
    }
    return sidebarMapUrl;
  };

  const goToDetail = (hotelId) => {
    const query = new URLSearchParams();
    if (checkInParam) query.set('checkIn', checkInParam);
    if (checkOutParam) query.set('checkOut', checkOutParam);
    const qs = query.toString();
    navigate(`/rooms/${hotelId}${qs ? `?${qs}` : ''}`);
  };

  return (
    <div className="home-container">
      <div className="results-page-spacer"></div>

      <div className="search-results-layout">
        <div className="results-content-wrapper">
          <div className="filters-sidebar">
            <div className="map-box">
              <iframe
                title="Google Maps Location"
                src={sidebarMapUrl}
                className="map-iframe"
                loading="lazy"
              ></iframe>
              <button
                type="button"
                className="map-btn map-btn-overlay"
                onClick={() => {
                  setSelectedHotelForMap(null);
                  setShowMapModal(true);
                }}
              >
                <FontAwesomeIcon icon={faMapLocationDot} /> Hiển thị trên bản đồ
              </button>
            </div>

            <div className="filter-card">
              <div className="city-filter-group">
                <div className="filter-group-header">
                  <h4>Các bộ lọc phổ biến</h4>
                  {hasActiveFilter && (
                    <button
                      type="button"
                      className="clear-filter-link"
                      onClick={handleResetFilters}
                    >
                      Xóa lọc
                    </button>
                  )}
                </div>

                {[4, 5].map((star) => (
                  <label className="city-filter-item" key={star}>
                    <span className="filter-checkbox-left">
                      <input
                        type="checkbox"
                        checked={selectedStars.includes(star)}
                        onChange={() => handleToggleStar(star)}
                      />
                      <span>{star} sao</span>
                    </span>
                    <span className="count">
                      {allHotels.filter((h) => getStarCount(h) === star).length}
                    </span>
                  </label>
                ))}

                {['Khách sạn', 'Căn hộ', 'Resort', 'Biệt thự'].map((typeLabel) => (
                  <label className="city-filter-item" key={typeLabel}>
                    <span className="filter-checkbox-left">
                      <input
                        type="checkbox"
                        checked={selectedTypes.includes(typeLabel)}
                        onChange={() => handleToggleType(typeLabel)}
                      />
                      <span>{typeLabel}</span>
                    </span>
                    <span className="count">
                      {allHotels.filter((h) => checkSingleType(h, typeLabel)).length}
                    </span>
                  </label>
                ))}
              </div>

              <hr className="filter-divider" />

              <div className="city-filter-group smart-filter-box">
                <div className="smart-filter-title">
                  <FontAwesomeIcon icon={faWandMagicSparkles} className="sparkle-icon" />
                  <h4>Bộ lọc thông minh</h4>
                </div>
                <div className="smart-filter-subtitle">
                  <span>Bạn đang tìm kiếm điều gì?</span>
                  <FontAwesomeIcon
                    icon={faCircleInfo}
                    className="info-icon"
                    title="Nhập từ khóa bất kỳ như: View sông, Ninh Kiều, gần biển, hồ bơi..."
                  />
                </div>
                <textarea
                  className="smart-filter-input"
                  rows="3"
                  placeholder="Ví dụ: View sông, gần bến Ninh Kiều..."
                  value={smartQuery}
                  onChange={(e) => {
                    setSmartQuery(e.target.value);
                    setAppliedSmartQuery(e.target.value);
                  }}
                />
                <button
                  type="button"
                  className="smart-search-btn"
                  onClick={() => setAppliedSmartQuery(smartQuery)}
                >
                  Áp dụng bộ lọc
                </button>
              </div>
            </div>
          </div>

          <div className="hotels-main-content">
            <div className="results-header-info">
              <h2>
                {displayTitle}: tìm thấy {hotels.length} chỗ nghỉ
              </h2>
            </div>

            {loading ? (
              <div className="status-msg">Đang tải danh sách chỗ nghỉ...</div>
            ) : loadError ? (
              <ErrorState message={loadError} onRetry={fetchHotels} />
            ) : hotels.length === 0 ? (
              <div className="status-msg">
                Không tìm thấy chỗ nghỉ nào phù hợp với bộ lọc của bạn.{' '}
                {hasActiveFilter && (
                  <button
                    type="button"
                    onClick={handleResetFilters}
                    style={{
                      marginLeft: '10px',
                      color: '#006ce4',
                      background: 'none',
                      border: 'none',
                      textDecoration: 'underline',
                      cursor: 'pointer',
                      fontWeight: 600
                    }}
                  >
                    Xóa bộ lọc
                  </button>
                )}
              </div>
            ) : (
              <>
                {currentHotels.map((hotel) => (
                  <div className="hotel-card" key={hotel.id}>
                    <div className="hotel-img-wrap">
                      <img
                        src={
                          hotel.imageUrl ||
                          'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=600'
                        }
                        alt={hotel.name}
                        className="hotel-img-cover"
                      />
                      <button type="button" className="wishlist-btn" title="Lưu vào yêu thích">
                        <FontAwesomeIcon icon={faHeart} />
                      </button>
                    </div>

                    <div className="hotel-info">
                      <div className="hotel-title-row">
                        <h3 onClick={() => goToDetail(hotel.id)} style={{ cursor: 'pointer' }}>
                          {hotel.name}
                        </h3>
                        <div className="hotel-stars">
                          {Array.from({ length: getStarCount(hotel) }).map((_, idx) => (
                            <FontAwesomeIcon key={idx} icon={faStar} className="star-icon" />
                          ))}
                        </div>
                      </div>

                      <div className="hotel-location">
                        <span>{hotel.address || hotel.city}</span>
                        <span className="dot-sep">·</span>
                        <span
                          className="map-link"
                          onClick={() => {
                            setSelectedHotelForMap(hotel);
                            setShowMapModal(true);
                          }}
                        >
                          Xem trên bản đồ
                        </span>
                      </div>

                      <p className="hotel-desc">
                        {hotel.description ||
                          `Chỗ nghỉ ${getStarCount(hotel)} sao sang trọng tại ${hotel.city}, đầy đủ tiện nghi hiện đại.`}
                      </p>
                    </div>

                    <div className="hotel-price-box">
                      <div className="rating-row">
                        <div className="rating-text">
                          <span className="rating-label">Tốt</span>
                        </div>
                        <div className="rating-badge">{hotel.rating || '5.0'}</div>
                      </div>

                      <div className="price-info">
                        <span className="price-Meta">1 đêm, 2 người lớn</span>
                        <div className="price-amount">
                          {Number(hotel.price || 0).toLocaleString('vi-VN')} đ
                        </div>
                        <button
                          type="button"
                          className="view-detail-btn"
                          onClick={() => goToDetail(hotel.id)}
                        >
                          Xem chi tiết
                        </button>
                      </div>
                    </div>
                  </div>
                ))}

                {totalPages > 1 && (
                  <div
                    className="pagination-container"
                    style={{
                      display: 'flex',
                      justifyContent: 'center',
                      alignItems: 'center',
                      gap: '8px',
                      marginTop: '24px',
                      padding: '12px 0'
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => handlePageChange(currentPage - 1)}
                      disabled={currentPage === 1}
                      style={{
                        padding: '8px 14px',
                        borderRadius: '6px',
                        border: '1px solid #cbd5e1',
                        backgroundColor: currentPage === 1 ? '#f1f5f9' : '#ffffff',
                        color: currentPage === 1 ? '#94a3b8' : '#006ce4',
                        cursor: currentPage === 1 ? 'not-allowed' : 'pointer',
                        fontWeight: 600,
                        fontSize: '14px'
                      }}
                    >
                      « Trước
                    </button>

                    {Array.from({ length: totalPages }, (_, index) => index + 1).map((page) => (
                      <button
                        type="button"
                        key={page}
                        onClick={() => handlePageChange(page)}
                        style={{
                          width: '38px',
                          height: '38px',
                          borderRadius: '6px',
                          border:
                            currentPage === page ? '1px solid #006ce4' : '1px solid #cbd5e1',
                          backgroundColor: currentPage === page ? '#006ce4' : '#ffffff',
                          color: currentPage === page ? '#ffffff' : '#1e293b',
                          cursor: 'pointer',
                          fontWeight: 600,
                          fontSize: '14px'
                        }}
                      >
                        {page}
                      </button>
                    ))}

                    <button
                      type="button"
                      onClick={() => handlePageChange(currentPage + 1)}
                      disabled={currentPage === totalPages}
                      style={{
                        padding: '8px 14px',
                        borderRadius: '6px',
                        border: '1px solid #cbd5e1',
                        backgroundColor: currentPage === totalPages ? '#f1f5f9' : '#ffffff',
                        color: currentPage === totalPages ? '#94a3b8' : '#006ce4',
                        cursor: currentPage === totalPages ? 'not-allowed' : 'pointer',
                        fontWeight: 600,
                        fontSize: '14px'
                      }}
                    >
                      Sau »
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      {showMapModal && (
        <div className="map-modal-overlay" onClick={() => setShowMapModal(false)}>
          <div className="map-modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="map-modal-header">
              <h3>
                {selectedHotelForMap
                  ? `${selectedHotelForMap.name} — ${selectedHotelForMap.address || ''}`
                  : `Bản đồ khu vực ${currentCity}`}
              </h3>
              <button
                type="button"
                className="close-map-btn"
                onClick={() => setShowMapModal(false)}
              >
                <FontAwesomeIcon icon={faXmark} />
              </button>
            </div>
            <div className="map-modal-body">
              <iframe
                title="Hotel Detail Map"
                src={getModalMapUrl()}
                className="map-modal-iframe"
                loading="lazy"
              ></iframe>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
