import React, { useState, useEffect } from 'react';
import { bookingService } from '../services/bookingService';
import { formatCurrency } from '../utils/formatters';
import './AdminRevenueChart.css';

const createEmptyMonths = () =>
  Array.from({ length: 12 }, (_, idx) => ({
    month: idx + 1,
    label: `T${idx + 1}`,
    revenue: 0,
    bookingsCount: 0
  }));

function calculateFromBookings(bookingList, selectedYear) {
  const months = createEmptyMonths();
  let totalRev = 0;
  let totalCnt = 0;
  let successCnt = 0;
  let cancelledCnt = 0;

  bookingList.forEach((b) => {
    const dateStr = b.createdAt || b.checkInDate || b.checkIn;
    if (!dateStr) return;
    const d = new Date(dateStr);
    if (Number.isNaN(d.getTime()) || d.getFullYear() !== selectedYear) return;

    const m = d.getMonth();
    const isCancelled = b.status === 'CANCELLED' || b.paymentStatus === 'CANCELLED';

    totalCnt += 1;
    if (isCancelled) {
      cancelledCnt += 1;
    } else {
      const price = Number(b.totalPrice || 0);
      months[m].revenue += price;
      months[m].bookingsCount += 1;
      totalRev += price;
      successCnt += 1;
    }
  });

  return {
    totalRevenue: totalRev,
    totalBookings: totalCnt,
    successCount: successCnt,
    otherCount: cancelledCnt,
    monthlyRevenue: months
  };
}

export default function AdminRevenueChart({ bookings = [] }) {
  const [year, setYear] = useState(new Date().getFullYear());
  const [chartType, setChartType] = useState('bar');
  const [stats, setStats] = useState({
    totalRevenue: 0,
    totalBookings: 0,
    successCount: 0,
    otherCount: 0,
    monthlyRevenue: createEmptyMonths()
  });

  useEffect(() => {
    let active = true;

    if (Array.isArray(bookings) && bookings.length > 0) {
      setStats(calculateFromBookings(bookings, year));
    }

    bookingService
      .getRevenueStats(year)
      .then((data) => {
        if (active && data && Array.isArray(data.monthlyRevenue)) {
          setStats(data);
        }
      })
      .catch(() => {
        // Giữ dữ liệu tính từ danh sách bookings nếu API thống kê gặp lỗi
      });

    return () => {
      active = false;
    };
  }, [year, bookings]);

  const maxRevenue = Math.max(...stats.monthlyRevenue.map((m) => m.revenue), 1);
  const totalAllOrders = stats.successCount + stats.otherCount;
  const avgOrderValue =
    stats.successCount > 0 ? Math.round(stats.totalRevenue / stats.successCount) : 0;
  const successRate =
    totalAllOrders > 0 ? Math.round((stats.successCount / totalAllOrders) * 100) : 0;
  const cancelRate = totalAllOrders > 0 ? 100 - successRate : 0;

  return (
    <div className="admin-rev-wrapper">
      <div className="admin-rev-header">
        <div className="admin-rev-title">
          <h3>📊 Biểu đồ Thống kê Doanh thu</h3>
          <p>Tổng hợp doanh thu đặt phòng thực tế theo tháng (Năm {year})</p>
        </div>

        <div className="admin-rev-controls">
          <button
            type="button"
            className={`admin-rev-btn ${chartType === 'bar' ? 'active' : ''}`}
            onClick={() => setChartType('bar')}
          >
            Biểu đồ Cột
          </button>
          <button
            type="button"
            className={`admin-rev-btn ${chartType === 'line' ? 'active' : ''}`}
            onClick={() => setChartType('line')}
          >
            Biểu đồ Đường
          </button>
          <select
            className="admin-rev-select"
            value={year}
            onChange={(e) => setYear(Number(e.target.value))}
          >
            <option value={2026}>Năm 2026</option>
            <option value={2025}>Năm 2025</option>
          </select>
        </div>
      </div>

      <div className="admin-rev-kpis">
        <div className="admin-kpi-card">
          <div className="admin-kpi-label">Tổng Doanh Thu (Trừ đơn hủy)</div>
          <div className="admin-kpi-value">{formatCurrency(stats.totalRevenue, ' đ')}</div>
          <div className="admin-kpi-sub">↑ Đã ghi nhận trên hệ thống</div>
        </div>

        <div className="admin-kpi-card">
          <div className="admin-kpi-label">Tổng Số Đơn Đặt (Năm {year})</div>
          <div className="admin-kpi-value">{totalAllOrders} đơn</div>
          <div className="admin-kpi-sub">
            {stats.successCount} thành công •{' '}
            <span style={{ color: '#dc2626' }}>{stats.otherCount} đã hủy</span>
          </div>
        </div>

        <div className="admin-kpi-card">
          <div className="admin-kpi-label">Giá Trị Đơn Trung Bình</div>
          <div className="admin-kpi-value">{formatCurrency(avgOrderValue, ' đ')}</div>
          <div className="admin-kpi-sub">Tính trên mỗi đơn hợp lệ</div>
        </div>
      </div>

      <div className="admin-chart-grid">
        <div className="admin-chart-box">
          <h4>Biến động doanh thu 12 tháng ({year})</h4>

          {chartType === 'bar' ? (
            <div className="bar-chart-container">
              {stats.monthlyRevenue.map((item) => {
                const heightPercent =
                  item.revenue > 0
                    ? Math.max(Math.round((item.revenue / maxRevenue) * 100), 6)
                    : 2;
                return (
                  <div className="bar-col" key={item.month}>
                    <div
                      className="bar-fill"
                      style={{
                        height: `${heightPercent}%`,
                        opacity: item.revenue > 0 ? 1 : 0.25
                      }}
                    >
                      <div className="bar-tooltip">
                        {formatCurrency(item.revenue, ' đ')} ({item.bookingsCount} đơn)
                      </div>
                    </div>
                    <span className="bar-label">{item.label}</span>
                  </div>
                );
              })}
            </div>
          ) : (
            <div style={{ width: '100%', height: '240px', paddingTop: '10px' }}>
              <svg viewBox="0 0 600 200" style={{ width: '100%', height: '100%', overflow: 'visible' }}>
                {[0, 50, 100, 150].map((yLine) => (
                  <line
                    key={yLine}
                    x1="20"
                    y1={yLine}
                    x2="580"
                    y2={yLine}
                    stroke="#f1f5f9"
                    strokeWidth="1"
                  />
                ))}

                <polyline
                  fill="none"
                  stroke="#2563eb"
                  strokeWidth="3"
                  points={stats.monthlyRevenue
                    .map((item, idx) => {
                      const x = 30 + idx * 48;
                      const y =
                        stats.totalRevenue > 0
                          ? 165 - Math.round((item.revenue / maxRevenue) * 140)
                          : 165;
                      return `${x},${y}`;
                    })
                    .join(' ')}
                />

                {stats.monthlyRevenue.map((item, idx) => {
                  const x = 30 + idx * 48;
                  const y =
                    stats.totalRevenue > 0
                      ? 165 - Math.round((item.revenue / maxRevenue) * 140)
                      : 165;
                  return (
                    <g key={item.month}>
                      <circle cx={x} cy={y} r="4.5" fill="#1d4ed8" />
                      <text x={x} y="190" textAnchor="middle" fontSize="11" fill="#64748b">
                        {item.label}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>
          )}
        </div>

        <div className="admin-chart-box donut-box">
          <h4>Tỷ lệ trạng thái đơn đặt</h4>
          <svg width="140" height="140" viewBox="0 0 36 36">
            <path
              d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
              fill="none"
              stroke={stats.otherCount > 0 ? '#fca5a5' : '#e2e8f0'}
              strokeWidth="3.8"
            />
            {successRate > 0 && (
              <path
                d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                fill="none"
                stroke="#10b981"
                strokeWidth="3.8"
                strokeDasharray={`${successRate}, 100`}
              />
            )}
            <text
              x="18"
              y="20.5"
              textAnchor="middle"
              fontSize="7.5"
              fontWeight="bold"
              fill="#0f172a"
            >
              {successRate}%
            </text>
          </svg>

          <div className="donut-legend">
            <div className="legend-item">
              <span>
                <span className="legend-dot" style={{ background: '#10b981' }} />
                Đã xác nhận / Hoàn thành ({successRate}%)
              </span>
              <strong>{stats.successCount} đơn</strong>
            </div>
            <div className="legend-item">
              <span>
                <span className="legend-dot" style={{ background: '#ef4444' }} />
                Đã hủy / Khác ({cancelRate}%)
              </span>
              <strong style={{ color: '#dc2626' }}>{stats.otherCount} đơn</strong>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
