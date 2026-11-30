import React, { useState, useMemo } from 'react';
import { useNotification } from '../../context/NotificationContext';
import { roomService } from '../../services/roomService';
import { DEFAULT_ROOM_QUANTITY } from '../../config/env';
import { extractErrorMessage, getTodayStr } from '../../utils/formatters';
import { validateRoomForm } from '../../utils/validators';

const INITIAL_ROOM_FORM = {
  name: '',
  city: 'Cần Thơ',
  address: '',
  type: 'Khách sạn',
  price: '',
  star: 4,
  rating: 5.0,
  quantity: DEFAULT_ROOM_QUANTITY,
  imageUrl: '',
  description: ''
};

const WEEKDAY_LABELS = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];

function addDays(baseDateStr, offsetDays) {
  const [y, m, d] = baseDateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + offsetDays));
  return dt.toISOString().split('T')[0];
}

function formatDayHeader(dateStr) {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return {
    weekday: WEEKDAY_LABELS[dt.getUTCDay()],
    shortDate: `${String(d).padStart(2, '0')}/${String(m).padStart(2, '0')}`
  };
}

export default function RoomsTab({
  rooms,
  bookings = [],
  bookedCounts,
  availCheckIn,
  availCheckOut,
  onChangeCheckIn,
  onChangeCheckOut,
  onSelectBooking,
  onRefresh
}) {
  const { success, error: showError, warning, confirm } = useNotification();
  const [editingRoom, setEditingRoom] = useState(null);
  const [roomForm, setRoomForm] = useState(INITIAL_ROOM_FORM);
  const [submitting, setSubmitting] = useState(false);

  // Chế độ xem & bộ lọc nhanh
  const [viewMode, setViewMode] = useState('calendar'); // 'calendar' | 'table'
  const [searchRoom, setSearchRoom] = useState('');
  const [availFilter, setAvailFilter] = useState('ALL'); // 'ALL' | 'FULL' | 'AVAILABLE'
  const [calendarStart, setCalendarStart] = useState(() => getTodayStr());
  const [selectedCell, setSelectedCell] = useState(null); // { room, dateStr, matchedBookings }

  const activeBookings = useMemo(
      () =>
        bookings.filter(
          (b) =>
            b.status !== 'CANCELLED' &&
            b.status !== 'COMPLETED' &&
            b.paymentStatus !== 'CANCELLED'
        ),
      [bookings]
  );

  const calendarDays = useMemo(
    () => Array.from({ length: 7 }, (_, i) => addDays(calendarStart, i)),
    [calendarStart]
  );

  const getBookingsForRoomOnDate = (roomId, dateStr) =>
    activeBookings.filter(
      (b) =>
        String(b.roomId) === String(roomId) &&
        b.checkInDate &&
        b.checkOutDate &&
        b.checkInDate <= dateStr &&
        b.checkOutDate > dateStr
    );

  const filteredRooms = useMemo(() => {
    const q = searchRoom.toLowerCase().trim();
    return rooms.filter((r) => {
      const matchSearch =
        !q ||
        (r.name && r.name.toLowerCase().includes(q)) ||
        (r.city && r.city.toLowerCase().includes(q)) ||
        (r.type && r.type.toLowerCase().includes(q));
      if (!matchSearch) return false;

      if (availFilter === 'ALL') return true;
      const capacity = Number(r.quantity || DEFAULT_ROOM_QUANTITY);
      if (viewMode === 'table') {
        const booked = Number(bookedCounts[r.id] || 0);
        return availFilter === 'FULL' ? booked >= capacity : booked < capacity;
      }
      const hasFullDay = calendarDays.some(
        (d) => getBookingsForRoomOnDate(r.id, d).length >= capacity
      );
      return availFilter === 'FULL' ? hasFullDay : !hasFullDay;
    });
  }, [rooms, searchRoom, availFilter, viewMode, bookedCounts, calendarDays, activeBookings]);

  const resetRoomForm = () => {
    setEditingRoom(null);
    setRoomForm(INITIAL_ROOM_FORM);
  };

  const handleRoomSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;

    const validationError = validateRoomForm(roomForm);
    if (validationError) {
      warning(validationError);
      return;
    }

    const payload = {
      ...roomForm,
      name: roomForm.name.trim(),
      address: roomForm.address.trim(),
      imageUrl: roomForm.imageUrl.trim(),
      description: roomForm.description.trim(),
      price: Number(roomForm.price),
      star: Number(roomForm.star),
      rating: Number(roomForm.rating),
      quantity: Number(roomForm.quantity)
    };

    setSubmitting(true);
    try {
      if (editingRoom) {
        await roomService.update(editingRoom.id, payload);
        success('Cập nhật thông tin phòng thành công!');
      } else {
        await roomService.create(payload);
        success('Thêm phòng mới thành công!');
      }
      resetRoomForm();
      onRefresh();
    } catch (err) {
      showError(extractErrorMessage(err, 'Có lỗi xảy ra khi lưu phòng!'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleEditRoom = (r) => {
    setEditingRoom(r);
    setRoomForm({
      name: r.name || '',
      city: r.city || 'Cần Thơ',
      address: r.address || '',
      type: r.type || 'Khách sạn',
      price: r.price ?? '',
      star: r.star ?? 4,
      rating: r.rating ?? 5.0,
      quantity: r.quantity ?? DEFAULT_ROOM_QUANTITY,
      imageUrl: r.imageUrl || '',
      description: r.description || ''
    });
  };

  const handleDeleteRoom = async (room) => {
    const accepted = await confirm({
      title: 'Xóa phòng',
      message: `Bạn có chắc chắn muốn xóa "${room.name}" (#${room.id})?`,
      confirmText: 'Xóa phòng',
      danger: true
    });
    if (!accepted) return;

    try {
      await roomService.remove(room.id);
      success(`Đã xóa phòng #${room.id}.`);
      if (editingRoom?.id === room.id) resetRoomForm();
      onRefresh();
    } catch (err) {
      showError(extractErrorMessage(err, 'Không thể xóa phòng đang có đơn đặt!'));
    }
  };

  return (
    <div className="admin-grid">
      <div className="admin-card form-card">
        <h3>{editingRoom ? `Chỉnh sửa phòng #${editingRoom.id}` : 'Thêm khách sạn'}</h3>

        <form onSubmit={handleRoomSubmit}>
          <div className="admin-form-group">
            <label>Tên khách sạn *</label>
            <input
              type="text"
              required
              value={roomForm.name}
              onChange={(e) => setRoomForm({ ...roomForm, name: e.target.value })}
              placeholder="VD: Azerai Resort Cần Thơ"
            />
          </div>

          <div className="admin-form-row">
            <div className="admin-form-group">
              <label>Thành phố *</label>
              <select
                value={roomForm.city}
                onChange={(e) => setRoomForm({ ...roomForm, city: e.target.value })}
              >
                <option value="Cần Thơ">Cần Thơ</option>
                <option value="TP. Hồ Chí Minh">TP. Hồ Chí Minh</option>
                <option value="Đà Nẵng">Đà Nẵng</option>
                <option value="Hà Nội">Hà Nội</option>
                <option value="Đà Lạt">Đà Lạt</option>
                <option value="Vũng Tàu">Vũng Tàu</option>
              </select>
            </div>

            <div className="admin-form-group">
              <label>Loại hình *</label>
              <select
                value={roomForm.type}
                onChange={(e) => setRoomForm({ ...roomForm, type: e.target.value })}
              >
                <option value="Khách sạn">Khách sạn</option>
                <option value="Resort">Resort</option>
                <option value="Căn hộ">Căn hộ</option>
                <option value="Biệt thự">Biệt thự</option>
              </select>
            </div>
          </div>

          <div className="admin-form-group">
            <label>Địa chỉ</label>
            <input
              type="text"
              value={roomForm.address}
              onChange={(e) => setRoomForm({ ...roomForm, address: e.target.value })}
              placeholder="Địa chỉ chi tiết..."
            />
          </div>

          <div className="admin-form-row">
            <div className="admin-form-group">
              <label>Giá mỗi đêm (VNĐ) *</label>
              <input
                type="number"
                required
                min="100000"
                step="10000"
                value={roomForm.price}
                onChange={(e) => setRoomForm({ ...roomForm, price: e.target.value })}
                placeholder="VD: 2500000"
              />
            </div>

            <div className="admin-form-group">
              <label>Số sao (1 - 5)</label>
              <input
                type="number"
                min="1"
                max="5"
                value={roomForm.star}
                onChange={(e) => setRoomForm({ ...roomForm, star: e.target.value })}
              />
            </div>
          </div>

          <div className="admin-form-row">
            <div className="admin-form-group">
              <label>Điểm đánh giá (1.0 - 5.0)</label>
              <input
                type="number"
                step="0.1"
                min="1"
                max="5"
                value={roomForm.rating}
                onChange={(e) => setRoomForm({ ...roomForm, rating: e.target.value })}
              />
            </div>

            <div className="admin-form-group">
              <label>Số lượng phòng (1 - 100)</label>
              <input
                type="number"
                min="1"
                max="100"
                value={roomForm.quantity}
                onChange={(e) => setRoomForm({ ...roomForm, quantity: e.target.value })}
              />
            </div>
          </div>

          <div className="admin-form-group">
            <label>Link ảnh đại diện</label>
            <input
              type="text"
              value={roomForm.imageUrl}
              onChange={(e) => setRoomForm({ ...roomForm, imageUrl: e.target.value })}
              placeholder="/images/hotel1.jpg hoặc https://..."
            />
          </div>

          <div className="admin-form-group">
            <label>Mô tả chi tiết</label>
            <textarea
              rows="3"
              value={roomForm.description}
              onChange={(e) => setRoomForm({ ...roomForm, description: e.target.value })}
              placeholder="Mô tả tiện ích phòng..."
            />
          </div>

          <div className="form-actions">
            <button type="submit" className="btn-primary" disabled={submitting}>
              {submitting ? 'Đang lưu...' : editingRoom ? 'Lưu thay đổi' : 'Thêm phòng mới'}
            </button>
            {editingRoom && (
              <button type="button" className="btn-secondary" onClick={resetRoomForm}>
                Hủy
              </button>
            )}
          </div>
        </form>
      </div>

      <div className="admin-card table-card">
        <div className="table-header-row" style={{ flexWrap: 'wrap', gap: '12px' }}>
          <div>
            <h3>Quản lý lịch &amp; trạng thái phòng ({filteredRooms.length})</h3>
            <span className="sub-text">
              {viewMode === 'calendar'
                ? 'Xem nhanh 7 ngày liên tiếp - bấm vào ô màu vàng/đỏ để xem đơn đặt trong ngày'
                : 'Chọn ngày Nhận - Trả để xem số lượng phòng đã đặt'}
            </span>
          </div>

          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
            <button
              type="button"
              onClick={() => {
                setViewMode('calendar');
                setSelectedCell(null);
              }}
              style={{
                padding: '7px 14px',
                borderRadius: '8px',
                border: '1px solid #cbd5e1',
                background: viewMode === 'calendar' ? '#006ce4' : '#fff',
                color: viewMode === 'calendar' ? '#fff' : '#334155',
                fontWeight: 600,
                fontSize: '13px',
                cursor: 'pointer'
              }}
            >
              📅 Lịch 7 ngày
            </button>
            <button
              type="button"
              onClick={() => {
                setViewMode('table');
                setSelectedCell(null);
              }}
              style={{
                padding: '7px 14px',
                borderRadius: '8px',
                border: '1px solid #cbd5e1',
                background: viewMode === 'table' ? '#006ce4' : '#fff',
                color: viewMode === 'table' ? '#fff' : '#334155',
                fontWeight: 600,
                fontSize: '13px',
                cursor: 'pointer'
              }}
            >
              📋 Dạng bảng
            </button>
          </div>
        </div>

        {/* Thanh tìm kiếm & lọc nhanh */}
        <div
          style={{
            display: 'flex',
            gap: '10px',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: '14px'
          }}
        >
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
            <input
              type="text"
              className="search-input"
              placeholder="Tìm tên khách sạn, thành phố..."
              value={searchRoom}
              onChange={(e) => setSearchRoom(e.target.value)}
              style={{ minWidth: '210px' }}
            />
            <select
              className="filter-select"
              value={availFilter}
              onChange={(e) => setAvailFilter(e.target.value)}
            >
              <option value="ALL">Tất cả tình trạng</option>
              <option value="FULL">Có ngày kín phòng</option>
              <option value="AVAILABLE">Còn phòng trống</option>
            </select>
          </div>

          {viewMode === 'calendar' ? (
            <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
              <button
                type="button"
                className="btn-edit"
                onClick={() => setCalendarStart(addDays(calendarStart, -7))}
              >
                ◀ 7 ngày trước
              </button>
              <button
                type="button"
                className="btn-edit"
                onClick={() => setCalendarStart(getTodayStr())}
              >
                Hôm nay
              </button>
              <button
                type="button"
                className="btn-edit"
                onClick={() => setCalendarStart(addDays(calendarStart, 7))}
              >
                7 ngày sau ▶
              </button>
            </div>
          ) : (
            <div className="date-checker-box">
              <label>
                Nhận:
                <input
                  type="date"
                  value={availCheckIn}
                  onChange={(e) => onChangeCheckIn(e.target.value)}
                />
              </label>
              <label>
                Trả:
                <input
                  type="date"
                  value={availCheckOut}
                  min={availCheckIn}
                  onChange={(e) => onChangeCheckOut(e.target.value)}
                />
              </label>
            </div>
          )}
        </div>

        {/* Chế độ 1: LỊCH LƯỚI 7 NGÀY (TAPE CHART) */}
        {viewMode === 'calendar' ? (
          <>
            <div className="table-responsive">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th style={{ minWidth: '180px' }}>Khách sạn / Phòng</th>
                    {calendarDays.map((d) => {
                      const { weekday, shortDate } = formatDayHeader(d);
                      const isToday = d === getTodayStr();
                      return (
                        <th
                          key={d}
                          style={{
                            textAlign: 'center',
                            minWidth: '72px',
                            color: isToday ? '#006ce4' : undefined
                          }}
                        >
                          <div>{weekday}</div>
                          <div style={{ fontSize: '11px', fontWeight: 700 }}>{shortDate}</div>
                        </th>
                      );
                    })}
                    <th>Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredRooms.map((r) => {
                    const capacity = Number(r.quantity || DEFAULT_ROOM_QUANTITY);
                    return (
                      <tr key={r.id}>
                        <td>
                          <strong>{r.name}</strong>
                          <div className="sub-text">
                            {r.city} • {Number(r.price || 0).toLocaleString('vi-VN')} đ
                          </div>
                        </td>

                        {calendarDays.map((d) => {
                          const matched = getBookingsForRoomOnDate(r.id, d);
                          const booked = matched.length;
                          const isFull = booked >= capacity;
                          const isPartial = booked > 0 && booked < capacity;

                          const bg = isFull ? '#fee2e2' : isPartial ? '#fef3c7' : '#dcfce7';
                          const fg = isFull ? '#dc2626' : isPartial ? '#b45309' : '#15803d';

                          return (
                            <td key={d} style={{ textAlign: 'center', padding: '6px 4px' }}>
                              <button
                                type="button"
                                title={
                                  booked > 0
                                    ? `${booked}/${capacity} phòng đã đặt — bấm để xem đơn`
                                    : `Còn trống ${capacity}/${capacity} phòng`
                                }
                                onClick={() =>
                                  booked > 0 &&
                                  setSelectedCell({ room: r, dateStr: d, matchedBookings: matched })
                                }
                                style={{
                                  width: '100%',
                                  padding: '6px 4px',
                                  borderRadius: '8px',
                                  border: 'none',
                                  background: bg,
                                  color: fg,
                                  fontWeight: 700,
                                  fontSize: '12px',
                                  cursor: booked > 0 ? 'pointer' : 'default'
                                }}
                              >
                                {booked}/{capacity}
                              </button>
                            </td>
                          );
                        })}

                        <td>
                          <div className="action-btns">
                            <button
                              type="button"
                              className="btn-edit"
                              onClick={() => handleEditRoom(r)}
                            >
                              Sửa
                            </button>
                            <button
                              type="button"
                              className="btn-delete"
                              onClick={() => handleDeleteRoom(r)}
                            >
                              Xóa
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {selectedCell && (
              <div
                style={{
                  marginTop: '14px',
                  padding: '14px 16px',
                  borderRadius: '12px',
                  background: '#f8fafc',
                  border: '1px solid #cbd5e1'
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginBottom: '8px'
                  }}
                >
                  <strong>
                    Đơn đặt tại "{selectedCell.room.name}" ngày {selectedCell.dateStr} (
                    {selectedCell.matchedBookings.length} đơn)
                  </strong>
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => setSelectedCell(null)}
                  >
                    Đóng
                  </button>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  {selectedCell.matchedBookings.map((b) => (
                    <div
                      key={b.id}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        background: '#fff',
                        padding: '8px 12px',
                        borderRadius: '8px',
                        border: '1px solid #e2e8f0',
                        fontSize: '13px'
                      }}
                    >
                      <span>
                        <strong>#{b.id}</strong> — {b.customerName} ({b.customerPhone}) •{' '}
                        {b.checkInDate} → {b.checkOutDate}
                      </span>
                      {onSelectBooking && (
                        <button
                          type="button"
                          className="btn-edit"
                          onClick={() => onSelectBooking(b)}
                        >
                          Xem chi tiết
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        ) : (
          /* Chế độ 2: DẠNG BẢNG THEO KHOẢNG NGÀY */
          <div className="table-responsive">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Khách sạn / Phòng</th>
                  <th>Thành phố</th>
                  <th>Giá / đêm</th>
                  <th>Tình trạng đặt</th>
                  <th>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {filteredRooms.map((r) => {
                  const capacity = Number(r.quantity || DEFAULT_ROOM_QUANTITY);
                  const booked = Number(bookedCounts[r.id] || 0);
                  const remaining = Math.max(0, capacity - booked);
                  const isFull = booked >= capacity;

                  return (
                    <tr key={r.id}>
                      <td>#{r.id}</td>
                      <td>
                        <div className="room-cell">
                          <img
                            src={r.imageUrl || 'https://via.placeholder.com/60x45?text=Hotel'}
                            alt={r.name}
                          />
                          <div>
                            <strong>{r.name}</strong>
                            <div className="sub-text">
                              {r.type} • {r.star || 4} sao • ★ {r.rating || 5.0}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td>{r.city}</td>
                      <td className="price-col">
                        {Number(r.price || 0).toLocaleString('vi-VN')} đ
                      </td>
                      <td>
                        <div className="availability-cell">
                          <span className={`qty-badge ${isFull ? 'sold-out' : 'available'}`}>
                            {isFull
                              ? `Hết phòng (Đã đặt ${booked}/${capacity})`
                              : `Đã đặt ${booked}/${capacity} • Còn ${remaining} phòng`}
                          </span>
                          <div className="mini-progress">
                            <div
                              className={`mini-progress-bar ${isFull ? 'full' : ''}`}
                              style={{ width: `${Math.min(100, (booked / capacity) * 100)}%` }}
                            />
                          </div>
                        </div>
                      </td>
                      <td>
                        <div className="action-btns">
                          <button
                            type="button"
                            className="btn-edit"
                            onClick={() => handleEditRoom(r)}
                          >
                            Sửa
                          </button>
                          <button
                            type="button"
                            className="btn-delete"
                            onClick={() => handleDeleteRoom(r)}
                          >
                            Xóa
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}