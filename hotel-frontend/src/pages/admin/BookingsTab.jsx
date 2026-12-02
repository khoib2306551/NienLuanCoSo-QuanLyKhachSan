import React, { useState, useMemo, useEffect } from 'react';
import AdminRevenueChart from '../../components/AdminRevenueChart';
import { useNotification } from '../../context/NotificationContext';
import { bookingService } from '../../services/bookingService';
import { DEFAULT_ROOM_QUANTITY } from '../../config/env';
import { extractErrorMessage, formatDateTime, getTodayStr } from '../../utils/formatters';

const PAGE_SIZE = 8;

export default function BookingsTab({ bookings, rooms, onSelectBooking, onRefresh }) {
  const { success, error: showError, warning, confirm } = useNotification();

  const [searchBooking, setSearchBooking] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [roomFilter, setRoomFilter] = useState('ALL');
  const [viewMode, setViewMode] = useState('list'); // 'list' | 'by_room' | 'by_customer'
  const [sortBy, setSortBy] = useState('NEWEST');
  const [currentPage, setCurrentPage] = useState(1);
  const [expandedGroups, setExpandedGroups] = useState({});
  const [busyId, setBusyId] = useState(null);
  const [cleaningCancelled, setCleaningCancelled] = useState(false);

  const todayStr = getTodayStr();

  const roomsById = useMemo(() => {
    const map = {};
    rooms.forEach((r) => {
      if (r.id) map[r.id] = r;
    });
    return map;
  }, [rooms]);

  // Danh sách tên phòng duy nhất có đơn đặt để hiện trong dropdown lọc
  const roomOptions = useMemo(() => {
    const names = new Set();
    bookings.forEach((b) => {
      if (b.roomName) names.add(b.roomName);
    });
    return Array.from(names).sort((a, b) => a.localeCompare(b, 'vi'));
  }, [bookings]);

  const activeBookings = useMemo(
    () => bookings.filter((b) => b.status !== 'CANCELLED' && b.paymentStatus !== 'CANCELLED'),
    [bookings]
  );

  const cancelledBookings = useMemo(
    () => bookings.filter((b) => b.status === 'CANCELLED' || b.paymentStatus === 'CANCELLED'),
    [bookings]
  );

  const quickCounts = useMemo(() => {
    let todayCheckIn = 0;
    let upcoming = 0;
    let pendingHotel = 0;
    let completed = 0;

    activeBookings.forEach((b) => {
      if (b.checkInDate === todayStr) todayCheckIn += 1;
      if (b.checkInDate && b.checkInDate > todayStr) upcoming += 1;
      if (b.paymentStatus === 'PENDING_AT_HOTEL') pendingHotel += 1;
      if (b.status === 'COMPLETED') completed += 1;
    });

    return {
      all: bookings.length,
      todayCheckIn,
      upcoming,
      pendingHotel,
      completed,
      cancelled: cancelledBookings.length
    };
  }, [bookings.length, activeBookings, cancelledBookings.length, todayStr]);

  const revenueByRoom = useMemo(() => {
    return Object.values(
      activeBookings.reduce((acc, b) => {
        const key = b.roomName || 'Phòng khách sạn';
        if (!acc[key]) {
          acc[key] = { roomName: key, city: b.city || '', count: 0, revenue: 0 };
        }
        acc[key].count += 1;
        acc[key].revenue += Number(b.totalPrice || 0);
        return acc;
      }, {})
    ).sort((a, b) => b.revenue - a.revenue);
  }, [activeBookings]);

  const filteredBookings = useMemo(() => {
    const list = bookings.filter((b) => {
      if (roomFilter !== 'ALL' && b.roomName !== roomFilter) return false;

      const isCancelled = b.status === 'CANCELLED' || b.paymentStatus === 'CANCELLED';
      let matchStatus = true;

      if (statusFilter === 'TODAY_CHECKIN') {
        matchStatus = !isCancelled && b.checkInDate === todayStr;
      } else if (statusFilter === 'UPCOMING') {
        matchStatus = !isCancelled && Boolean(b.checkInDate && b.checkInDate > todayStr);
      } else if (statusFilter === 'CANCELLED') {
        matchStatus = isCancelled;
      } else if (statusFilter === 'PAID') {
        matchStatus = !isCancelled && b.paymentStatus === 'PAID';
      } else if (statusFilter === 'PENDING_AT_HOTEL') {
        matchStatus = !isCancelled && b.paymentStatus === 'PENDING_AT_HOTEL';
      } else if (statusFilter === 'CONFIRMED' || statusFilter === 'COMPLETED') {
        matchStatus = b.status === statusFilter;
      }

      const q = searchBooking.toLowerCase().trim();
      if (!q) return matchStatus;

      const matchQuery =
        String(b.id || '').includes(q) ||
        (b.transactionCode && b.transactionCode.toLowerCase().includes(q)) ||
        (b.customerName && b.customerName.toLowerCase().includes(q)) ||
        (b.customerPhone && b.customerPhone.toLowerCase().includes(q)) ||
        (b.customerEmail && b.customerEmail.toLowerCase().includes(q)) ||
        (b.roomName && b.roomName.toLowerCase().includes(q));

      return matchStatus && matchQuery;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'CHECKIN_ASC') {
        return String(a.checkInDate || '').localeCompare(String(b.checkInDate || ''));
      }
      if (sortBy === 'PRICE_DESC') {
        return Number(b.totalPrice || 0) - Number(a.totalPrice || 0);
      }
      return Number(b.id || 0) - Number(a.id || 0);
    });
  }, [bookings, roomFilter, statusFilter, searchBooking, sortBy, todayStr]);

  // Gom nhóm theo Phòng hoặc theo Khách hàng
  const groupedBookings = useMemo(() => {
    if (viewMode === 'list') return [];

    const map = new Map();
    filteredBookings.forEach((b) => {
      const key =
        viewMode === 'by_room'
          ? b.roomName || 'Phòng khác'
          : (b.customerEmail || b.customerPhone || b.customerName || 'Khách vãng lai').toLowerCase();

      if (!map.has(key)) {
        map.set(key, {
          key,
          title:
            viewMode === 'by_room'
              ? b.roomName || 'Phòng khác'
              : b.customerName || 'Khách vãng lai',
          subtitle:
            viewMode === 'by_room'
              ? b.city || ''
              : `${b.customerPhone || '—'} • ${b.customerEmail || '—'}`,
          totalRevenue: 0,
          items: []
        });
      }
      const group = map.get(key);
      group.items.push(b);
      if (b.status !== 'CANCELLED' && b.paymentStatus !== 'CANCELLED') {
        group.totalRevenue += Number(b.totalPrice || 0);
      }
    });

    return Array.from(map.values()).sort((a, b) => b.items.length - a.items.length);
  }, [filteredBookings, viewMode]);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchBooking, statusFilter, roomFilter, sortBy, viewMode]);

  const toggleGroup = (key) => {
    setExpandedGroups((prev) => ({ ...prev, [key]: !(prev[key] ?? true) }));
  };

  const totalPages = Math.max(1, Math.ceil(filteredBookings.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const startIdx = (safePage - 1) * PAGE_SIZE;
  const paginatedBookings = filteredBookings.slice(startIdx, startIdx + PAGE_SIZE);

  const handleUpdateStatus = async (booking, newStatus) => {
      if (busyId === booking.id || booking.status === newStatus) return;

      if (booking.status === 'COMPLETED' || booking.status === 'CANCELLED') {
        warning(`Đơn #${booking.id} đã chốt trạng thái, không thể chỉnh sửa thêm.`);
        return;
      }

      if (newStatus === 'COMPLETED' && booking.paymentStatus !== 'PAID') {
        warning(`Vui lòng xác nhận thu tiền cho đơn #${booking.id} trước khi hoàn thành.`);
        return;
      }

      if (newStatus === 'COMPLETED' || newStatus === 'CANCELLED') {
        const isCancelAction = newStatus === 'CANCELLED';
        const accepted = await confirm({
          title: isCancelAction ? 'Xác nhận hủy đơn' : 'Xác nhận hoàn thành đơn',
          message: isCancelAction
            ? `Sau khi hủy đơn #${booking.id}, trạng thái sẽ bị khóa và không thể đổi lại. Bạn chắc chắn muốn hủy?`
            : `Sau khi chuyển đơn #${booking.id} sang Hoàn thành, trạng thái sẽ bị khóa. Bạn chắc chắn muốn xác nhận?`,
          confirmText: isCancelAction ? 'Hủy đơn' : 'Hoàn thành',
          danger: isCancelAction
        });
        if (!accepted) return;
      }

      setBusyId(booking.id);
      try {
        await bookingService.updateStatus(booking.id, newStatus);
        success(`Đã cập nhật trạng thái đơn #${booking.id}.`);
        onRefresh();
      } catch (err) {
        showError(extractErrorMessage(err, 'Không thể cập nhật trạng thái đơn đặt phòng.'));
      } finally {
        setBusyId(null);
      }
  };

  const handleMarkAsPaid = async (bookingId) => {
    if (busyId === bookingId) return;
    const accepted = await confirm({
      title: 'Xác nhận thu tiền',
      message: `Xác nhận đã thu tiền trực tiếp tại lễ tân cho đơn #${bookingId}?`,
      confirmText: 'Đã thu tiền'
    });
    if (!accepted) return;

    setBusyId(bookingId);
    try {
      await bookingService.markAsPaid(bookingId);
      success(`Đã xác nhận thu tiền cho đơn #${bookingId}.`);
      onRefresh();
    } catch (err) {
      showError(extractErrorMessage(err, 'Lỗi xác nhận thanh toán.'));
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteBooking = async (bookingId) => {
    if (busyId === bookingId) return;
    const accepted = await confirm({
      title: 'Xóa đơn đặt phòng',
      message: `Bạn có chắc chắn muốn xóa vĩnh viễn đơn đặt phòng #${bookingId}?`,
      confirmText: 'Xóa vĩnh viễn',
      danger: true
    });
    if (!accepted) return;

    setBusyId(bookingId);
    try {
      await bookingService.remove(bookingId);
      success(`Đã xóa đơn đặt phòng #${bookingId}.`);
      onRefresh();
    } catch (err) {
      showError(extractErrorMessage(err, 'Lỗi xóa đơn đặt phòng.'));
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteAllCancelled = async () => {
    if (cleaningCancelled) return;
    const accepted = await confirm({
      title: 'Dọn sạch đơn đã hủy',
      message: `Bạn có muốn xóa toàn bộ ${cancelledBookings.length} đơn đặt phòng đã hủy?`,
      confirmText: 'Dọn sạch',
      danger: true
    });
    if (!accepted) return;

    setCleaningCancelled(true);
    try {
      const res = await bookingService.deleteAllCancelled();
      success(res?.message || (typeof res === 'string' && res) || 'Đã dọn sạch các đơn đã hủy!');
      onRefresh();
    } catch (err) {
      showError(extractErrorMessage(err, 'Lỗi khi dọn đơn đã hủy.'));
    } finally {
      setCleaningCancelled(false);
    }
  };

  const renderBookingRow = (b, { hideRoom = false, hideCustomer = false } = {}) => {
      const isCancelled = b.status === 'CANCELLED' || b.paymentStatus === 'CANCELLED';
      const isCompleted = b.status === 'COMPLETED';
      const isLocked = isCancelled || isCompleted;
      const isOverdueUnpaid =
        !isLocked &&
        Boolean(b.checkOutDate && b.checkOutDate < todayStr) &&
        b.paymentStatus !== 'PAID';
      const isBusy = busyId === b.id;

    return (
      <tr key={b.id} className={isCancelled ? 'row-cancelled' : ''}>
        <td style={{ whiteSpace: 'nowrap' }}>
          <strong>#{b.id}</strong>
          <div className="sub-text">{formatDateTime(b.createdAt)}</div>
        </td>

        {!hideCustomer && (
          <td>
            <strong>{b.customerName || 'Khách vãng lai'}</strong>
            <div className="sub-text" style={{ whiteSpace: 'nowrap' }}>
              📞 {b.customerPhone || '—'}
            </div>
          </td>
        )}

        {!hideRoom && (
          <td>
            <strong>{b.roomName}</strong>
            <div className="sub-text">
              {b.city} • {b.numGuests || 2} khách
            </div>
          </td>
        )}

        <td style={{ whiteSpace: 'nowrap' }}>
          <div>
            Nhận: <strong>{b.checkInDate}</strong>
          </div>
          <div>
            Trả: <strong>{b.checkOutDate}</strong>
          </div>
        </td>

        <td className="price-col" style={{ whiteSpace: 'nowrap' }}>
          {Number(b.totalPrice || 0).toLocaleString('vi-VN')} đ
          <div className="sub-text" style={{ fontWeight: 400 }}>
            {b.paymentMethod === 'PAY_AT_HOTEL'
              ? 'Trả tại KS'
              : b.paymentMethod || 'Chuyển khoản'}
          </div>
        </td>

        <td>
          <span
            className={`status-pill ${
              isCancelled ? 'cancelled' : b.paymentStatus === 'PAID' ? 'paid' : 'pending'
            }`}
            style={{ whiteSpace: 'nowrap', display: 'inline-block' }}
          >
            {isCancelled
              ? 'Đã hủy'
              : b.paymentStatus === 'PAID'
              ? 'Đã thanh toán'
              : 'Chờ thu tại KS'}
          </span>

          {!isCancelled && b.paymentStatus === 'PENDING_AT_HOTEL' && (
            <div style={{ marginTop: '6px' }}>
              <button
                type="button"
                className="btn-mark-paid"
                disabled={isBusy}
                onClick={() => handleMarkAsPaid(b.id)}
              >
                💵 Thu tiền
              </button>
            </div>
          )}
        </td>

        <td>
          {isLocked ? (
            <span
              className={`status-pill ${isCancelled ? 'cancelled' : 'paid'}`}
              style={{ whiteSpace: 'nowrap', display: 'inline-block' }}
              title="Trạng thái đã chốt, không thể thay đổi"
            >
              {isCancelled ? '✕ Đã hủy' : '✓ Hoàn thành'}
            </span>
          ) : (
            <>
              <select
                className={`status-select ${(b.status || 'CONFIRMED').toLowerCase()}`}
                value={b.status || 'CONFIRMED'}
                disabled={isBusy}
                onChange={(e) => handleUpdateStatus(b, e.target.value)}
              >
                <option value="CONFIRMED">Đã xác nhận</option>
                <option value="COMPLETED">Hoàn thành</option>
                <option value="CANCELLED">Đã hủy</option>
              </select>

              {isOverdueUnpaid && (
                <div
                  style={{
                    marginTop: '6px',
                    fontSize: '11.5px',
                    fontWeight: 600,
                    color: '#b45309'
                  }}
                >
                  Quá hạn trả — cần thu tiền hoặc hủy
                </div>
              )}
            </>
          )}
        </td>

        <td>
          <div className="action-btns">
            <button type="button" className="btn-edit" onClick={() => onSelectBooking(b)}>
              Chi tiết
            </button>
            <button
              type="button"
              className="btn-delete"
              disabled={isBusy}
              onClick={() => handleDeleteBooking(b.id)}
            >
              Xóa
            </button>
          </div>
        </td>
      </tr>
    );
  };

  const filterChips = [
    { key: 'ALL', label: `Tất cả (${quickCounts.all})` },
    { key: 'TODAY_CHECKIN', label: `📅 Nhận hôm nay (${quickCounts.todayCheckIn})` },
    { key: 'UPCOMING', label: `🛫 Sắp đến (${quickCounts.upcoming})` },
    { key: 'PENDING_AT_HOTEL', label: `💵 Chờ thu tại KS (${quickCounts.pendingHotel})` },
    { key: 'COMPLETED', label: `✓ Hoàn thành (${quickCounts.completed})` },
    { key: 'CANCELLED', label: `✕ Đã hủy (${quickCounts.cancelled})` }
  ];

  const viewTabs = [
    { key: 'list', label: '📋 Danh sách' },
    { key: 'by_room', label: '🏨 Theo phòng' },
    { key: 'by_customer', label: '👤 Theo khách' }
  ];

  return (
    <>
      <AdminRevenueChart bookings={bookings} />

      {revenueByRoom.length > 0 && (
        <div className="admin-card" style={{ marginBottom: '20px' }}>
          <h3>📊 Thống kê doanh thu theo Phòng / Khách sạn</h3>
          <div className="table-responsive">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Khách sạn / Phòng</th>
                  <th>Thành phố</th>
                  <th>Số đơn thành công</th>
                  <th>Tổng doanh thu</th>
                </tr>
              </thead>
              <tbody>
                {revenueByRoom.map((item) => (
                  <tr key={item.roomName}>
                    <td>
                      <strong>{item.roomName}</strong>
                    </td>
                    <td>{item.city || '—'}</td>
                    <td>{item.count} đơn</td>
                    <td className="price-col">{item.revenue.toLocaleString('vi-VN')} đ</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <div className="admin-card">
        <div className="table-header-row" style={{ flexWrap: 'wrap', gap: '12px' }}>
          <div>
            <h3>Danh sách Đơn đặt phòng &amp; Hóa đơn</h3>
            <span className="sub-text">
              Lọc theo phòng hoặc gom nhóm theo khách hàng/phòng để theo dõi dễ dàng
            </span>
          </div>

          {/* 3 chế độ xem: Danh sách | Theo phòng | Theo khách */}
          <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
            {viewTabs.map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setViewMode(tab.key)}
                style={{
                  padding: '7px 14px',
                  borderRadius: '8px',
                  border: '1px solid #cbd5e1',
                  background: viewMode === tab.key ? '#081c3a' : '#ffffff',
                  color: viewMode === tab.key ? '#ffffff' : '#334155',
                  fontWeight: 600,
                  fontSize: '13px',
                  cursor: 'pointer'
                }}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Bộ lọc tìm kiếm + Lọc theo Phòng + Sắp xếp */}
        <div
          className="admin-filter-controls"
          style={{ flexWrap: 'wrap', marginBottom: '12px', justifyContent: 'space-between' }}
        >
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', flex: 1 }}>
            <input
              type="text"
              className="search-input"
              placeholder="Tìm mã đơn, tên khách, SĐT, tên phòng..."
              value={searchBooking}
              onChange={(e) => setSearchBooking(e.target.value)}
              style={{ minWidth: '220px' }}
            />

            <select
              className="filter-select"
              value={roomFilter}
              onChange={(e) => setRoomFilter(e.target.value)}
            >
              <option value="ALL">🏨 Tất cả phòng ({roomOptions.length})</option>
              {roomOptions.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>

            <select
              className="filter-select"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
            >
              <option value="NEWEST">Sắp xếp: Mới nhất</option>
              <option value="CHECKIN_ASC">Sắp xếp: Ngày nhận gần nhất</option>
              <option value="PRICE_DESC">Sắp xếp: Tổng tiền cao nhất</option>
            </select>
          </div>

          {cancelledBookings.length > 0 && (
            <button
              type="button"
              className="btn-clean-cancelled"
              disabled={cleaningCancelled}
              onClick={handleDeleteAllCancelled}
            >
              🗑️{' '}
              {cleaningCancelled
                ? 'Đang dọn...'
                : `Dọn đơn đã hủy (${cancelledBookings.length})`}
            </button>
          )}
        </div>

        {/* Thanh chip lọc nhanh 1 chạm */}
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '16px' }}>
          {filterChips.map((chip) => {
            const active = statusFilter === chip.key;
            return (
              <button
                key={chip.key}
                type="button"
                onClick={() => setStatusFilter(chip.key)}
                style={{
                  padding: '6px 13px',
                  borderRadius: '999px',
                  border: active ? '1px solid #006ce4' : '1px solid #cbd5e1',
                  background: active ? '#006ce4' : '#f8fafc',
                  color: active ? '#ffffff' : '#334155',
                  fontWeight: 600,
                  fontSize: '12.5px',
                  cursor: 'pointer'
                }}
              >
                {chip.label}
              </button>
            );
          })}
        </div>

        {/* CHẾ ĐỘ 1: DANH SÁCH PHẲNG CÓ PHÂN TRANG */}
        {viewMode === 'list' ? (
          <>
            <div className="table-responsive">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Mã đơn</th>
                    <th>Khách hàng</th>
                    <th>Phòng đặt</th>
                    <th>Nhận — Trả phòng</th>
                    <th>Tổng tiền</th>
                    <th>Thanh toán</th>
                    <th>Trạng thái đơn</th>
                    <th>Hành động</th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedBookings.length === 0 ? (
                    <tr>
                      <td colSpan="8" style={{ textAlign: 'center', padding: '32px', color: '#6b7280' }}>
                        Không có đơn đặt phòng nào khớp với bộ lọc.
                      </td>
                    </tr>
                  ) : (
                    paginatedBookings.map((b) => renderBookingRow(b))
                  )}
                </tbody>
              </table>
            </div>

            {filteredBookings.length > 0 && (
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '10px',
                  marginTop: '16px',
                  paddingTop: '12px',
                  borderTop: '1px solid #e2e8f0',
                  fontSize: '13px',
                  color: '#475569'
                }}
              >
                <span>
                  Hiển thị <strong>{startIdx + 1}</strong>–
                  <strong>{Math.min(startIdx + PAGE_SIZE, filteredBookings.length)}</strong> /{' '}
                  <strong>{filteredBookings.length}</strong> đơn
                </span>

                {totalPages > 1 && (
                  <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                    <button
                      type="button"
                      className="btn-edit"
                      disabled={safePage === 1}
                      onClick={() => setCurrentPage(safePage - 1)}
                    >
                      « Trước
                    </button>
                    <span style={{ padding: '0 8px', fontWeight: 600 }}>
                      Trang {safePage} / {totalPages}
                    </span>
                    <button
                      type="button"
                      className="btn-edit"
                      disabled={safePage === totalPages}
                      onClick={() => setCurrentPage(safePage + 1)}
                    >
                      Sau »
                    </button>
                  </div>
                )}
              </div>
            )}
          </>
        ) : (
          /* CHẾ ĐỘ 2 & 3: GOM NHÓM THEO PHÒNG HOẶC THEO KHÁCH HÀNG */
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            {groupedBookings.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '32px', color: '#6b7280' }}>
                Không có đơn đặt phòng nào khớp với bộ lọc.
              </div>
            ) : (
              groupedBookings.map((group) => {
                const isOpen = expandedGroups[group.key] ?? true;
                return (
                  <div
                    key={group.key}
                    style={{
                      border: '1px solid #e2e8f0',
                      borderRadius: '12px',
                      overflow: 'hidden',
                      background: '#ffffff'
                    }}
                  >
                    <div
                      onClick={() => toggleGroup(group.key)}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        flexWrap: 'wrap',
                        gap: '10px',
                        padding: '12px 16px',
                        background: '#f8fafc',
                        cursor: 'pointer',
                        borderBottom: isOpen ? '1px solid #e2e8f0' : 'none'
                      }}
                    >
                      <div>
                        <strong style={{ fontSize: '15px', color: '#081c3a' }}>
                          {isOpen ? '▾' : '▸'}{' '}
                          {viewMode === 'by_room' ? '🏨' : '👤'} {group.title}
                        </strong>
                        {group.subtitle && (
                          <span className="sub-text" style={{ marginLeft: '10px' }}>
                            {group.subtitle}
                          </span>
                        )}
                      </div>

                      <div style={{ display: 'flex', gap: '10px', alignItems: 'center', fontSize: '13px' }}>
                        <span
                          style={{
                            background: '#eff6ff',
                            color: '#006ce4',
                            padding: '4px 10px',
                            borderRadius: '999px',
                            fontWeight: 700
                          }}
                        >
                          {group.items.length} đơn
                        </span>
                        <strong style={{ color: '#081c3a' }}>
                          {group.totalRevenue.toLocaleString('vi-VN')} đ
                        </strong>
                      </div>
                    </div>

                    {isOpen && (
                      <div className="table-responsive">
                        <table className="admin-table">
                          <thead>
                            <tr>
                              <th>Mã đơn</th>
                              {viewMode === 'by_room' && <th>Khách hàng</th>}
                              {viewMode === 'by_customer' && <th>Phòng đặt</th>}
                              <th>Nhận — Trả phòng</th>
                              <th>Tổng tiền</th>
                              <th>Thanh toán</th>
                              <th>Trạng thái đơn</th>
                              <th>Hành động</th>
                            </tr>
                          </thead>
                          <tbody>
                            {group.items.map((b) =>
                              renderBookingRow(b, {
                                hideRoom: viewMode === 'by_room',
                                hideCustomer: viewMode === 'by_customer'
                              })
                            )}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        )}
      </div>
    </>
  );
}