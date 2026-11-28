import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faSignOutAlt } from '@fortawesome/free-solid-svg-icons';
import { useAuth } from '../../context/AuthContext';
import { bookingService } from '../../services/bookingService';
import { roomService } from '../../services/roomService';
import { authService } from '../../services/authService';
import { subscribeBookingUpdates } from '../../services/sseService';
import { extractErrorMessage, getTodayStr, getTomorrowStr } from '../../utils/formatters';
import SupportChatWidget from '../../components/SupportChatWidget';
import ErrorState from '../../components/common/ErrorState';
import BookingsTab from './BookingsTab';
import BookingDetailModal from './BookingDetailModal';
import RoomsTab from './RoomsTab';
import UsersTab from './UsersTab';
import './AdminManagement.css';

export default function AdminManagement() {
  const navigate = useNavigate();
  const { user: adminUser, userId: adminUserId, logout } = useAuth();

  const [activeTab, setActiveTab] = useState('bookings');
  const [bookings, setBookings] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [users, setUsers] = useState([]);
  const [bookedCounts, setBookedCounts] = useState({});
  const [selectedBooking, setSelectedBooking] = useState(null);
  const [loadError, setLoadError] = useState('');

  const todayStr = getTodayStr();
  const tomorrowStr = getTomorrowStr();
  const [availCheckIn, setAvailCheckIn] = useState(todayStr);
  const [availCheckOut, setAvailCheckOut] = useState(tomorrowStr);

  const dateFilterRef = useRef({ checkIn: todayStr, checkOut: tomorrowStr });
  useEffect(() => {
    dateFilterRef.current = { checkIn: availCheckIn, checkOut: availCheckOut };
  }, [availCheckIn, availCheckOut]);

  const fetchBookings = useCallback(async () => {
    try {
      const data = await bookingService.getAll();
      setBookings(Array.isArray(data) ? data : []);
      setLoadError('');
    } catch (err) {
      setLoadError(extractErrorMessage(err, 'Không thể tải danh sách đơn đặt phòng.'));
    }
  }, []);

  const fetchRoomAvailability = useCallback(async (checkInDate, checkOutDate) => {
    try {
      const data = await roomService.getAvailability(
        checkInDate || dateFilterRef.current.checkIn,
        checkOutDate || dateFilterRef.current.checkOut
      );
      setBookedCounts(data || {});
    } catch {
      // Giữ trạng thái cũ nếu lỗi tạm thời
    }
  }, []);

  const fetchRooms = useCallback(async () => {
    try {
      const data = await roomService.getAll();
      setRooms(Array.isArray(data) ? data : []);
      await fetchRoomAvailability(dateFilterRef.current.checkIn, dateFilterRef.current.checkOut);
    } catch (err) {
      setLoadError(extractErrorMessage(err, 'Không thể tải danh sách phòng.'));
    }
  }, [fetchRoomAvailability]);

  const fetchUsers = useCallback(async () => {
    try {
      const data = await authService.getUsers();
      setUsers(Array.isArray(data) ? data : []);
    } catch (err) {
      setLoadError(extractErrorMessage(err, 'Không thể tải danh sách tài khoản khách hàng.'));
    }
  }, []);

  const refreshAll = useCallback(() => {
    fetchBookings();
    fetchRooms();
    fetchUsers();
  }, [fetchBookings, fetchRooms, fetchUsers]);

  useEffect(() => {
    refreshAll();
    return subscribeBookingUpdates(refreshAll);
  }, [refreshAll]);

  useEffect(() => {
    if (availCheckIn && availCheckOut && availCheckOut > availCheckIn) {
      fetchRoomAvailability(availCheckIn, availCheckOut);
    }
  }, [availCheckIn, availCheckOut, fetchRoomAvailability]);

  const handleLogout = () => {
      navigate('/login', { replace: true });
      setTimeout(() => logout(), 0);
  };

  return (
    <div className="admin-page-wrapper">
      <div className="admin-container">
        <div className="admin-top-bar">
          <div className="admin-tabs" style={{ marginBottom: 0 }}>
            <button
              type="button"
              className={`admin-tab-btn ${activeTab === 'bookings' ? 'active' : ''}`}
              onClick={() => setActiveTab('bookings')}
            >
              📋 Quản lý Đơn đặt phòng ({bookings.length})
            </button>
            <button
              type="button"
              className={`admin-tab-btn ${activeTab === 'rooms' ? 'active' : ''}`}
              onClick={() => setActiveTab('rooms')}
            >
              🏨 Quản lý Phòng ({rooms.length})
            </button>
            <button
              type="button"
              className={`admin-tab-btn ${activeTab === 'users' ? 'active' : ''}`}
              onClick={() => setActiveTab('users')}
            >
              👥 Quản lý tài khoản Khách hàng ({users.length})
            </button>
          </div>

          <div className="admin-account-box">
            <span className="admin-account-name">
              Chào, {adminUser?.name || adminUser?.fullName || adminUser?.email || 'Admin'}
            </span>
            <button type="button" className="admin-logout-btn" onClick={handleLogout}>
              <FontAwesomeIcon icon={faSignOutAlt} /> Đăng xuất
            </button>
          </div>
        </div>

        {loadError && <ErrorState message={loadError} onRetry={refreshAll} />}

        {activeTab === 'bookings' && (
          <BookingsTab
            bookings={bookings}
            rooms={rooms}
            onSelectBooking={setSelectedBooking}
            onRefresh={() => {
              fetchBookings();
              fetchRoomAvailability(availCheckIn, availCheckOut);
            }}
          />
        )}

        {activeTab === 'rooms' && (
          <RoomsTab
            rooms={rooms}
            bookings={bookings}
            bookedCounts={bookedCounts}
            availCheckIn={availCheckIn}
            availCheckOut={availCheckOut}
            onChangeCheckIn={setAvailCheckIn}
            onChangeCheckOut={setAvailCheckOut}
            onSelectBooking={setSelectedBooking}
            onRefresh={fetchRooms}
          />
        )}

        {activeTab === 'users' && (
          <UsersTab
            users={users}
            bookings={bookings}
            currentAdminId={adminUserId}
            onRefresh={fetchUsers} />
        )}
      </div>

      <BookingDetailModal
        booking={selectedBooking}
        onClose={() => setSelectedBooking(null)}
      />

      <SupportChatWidget isAdmin={true} />
    </div>
  );
}
