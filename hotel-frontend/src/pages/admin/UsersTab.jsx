import React, { useState, useMemo, useEffect } from 'react';
import { useNotification } from '../../context/NotificationContext';
import { authService } from '../../services/authService';
import { extractErrorMessage } from '../../utils/formatters';
import { validateUserForm } from '../../utils/validators';

const PAGE_SIZE = 10;

const INITIAL_USER_FORM = {
  name: '',
  email: '',
  phone: '',
  password: '',
  role: 'ROLE_USER'
};

export default function UsersTab({ users, bookings = [], currentAdminId, onRefresh }) {
  const { success, error: showError, warning, confirm } = useNotification();

  const [searchUser, setSearchUser] = useState('');
  const [roleFilter, setRoleFilter] = useState('ALL'); // 'ALL' | 'USER' | 'ADMIN'
  const [sortBy, setSortBy] = useState('ID_ASC'); // 'ID_ASC' | 'SPENT_DESC' | 'BOOKINGS_DESC'
  const [currentPage, setCurrentPage] = useState(1);

  const [showModal, setShowModal] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [userForm, setUserForm] = useState(INITIAL_USER_FORM);
  const [submitting, setSubmitting] = useState(false);

  // Thống kê số đơn và tổng chi tiêu thực tế của từng khách theo email
  const statsByEmail = useMemo(() => {
    const map = {};
    bookings.forEach((b) => {
      if (b.status === 'CANCELLED' || b.paymentStatus === 'CANCELLED') return;
      const emailKey = String(b.customerEmail || '').trim().toLowerCase();
      if (!emailKey) return;
      if (!map[emailKey]) {
        map[emailKey] = { count: 0, spent: 0 };
      }
      map[emailKey].count += 1;
      map[emailKey].spent += Number(b.totalPrice || 0);
    });
    return map;
  }, [bookings]);

  const roleCounts = useMemo(() => {
    let admin = 0;
    let customer = 0;
    users.forEach((u) => {
      if (u.role === 'ROLE_ADMIN' || u.role === 'ADMIN') admin += 1;
      else customer += 1;
    });
    return { all: users.length, customer, admin };
  }, [users]);

  const filteredUsers = useMemo(() => {
    const q = searchUser.toLowerCase().trim();
    const list = users.filter((u) => {
      const isAdmin = u.role === 'ROLE_ADMIN' || u.role === 'ADMIN';
      if (roleFilter === 'ADMIN' && !isAdmin) return false;
      if (roleFilter === 'USER' && isAdmin) return false;

      if (!q) return true;
      return (
        String(u.id || '').includes(q) ||
        (u.name && u.name.toLowerCase().includes(q)) ||
        (u.email && u.email.toLowerCase().includes(q)) ||
        (u.phone && u.phone.toLowerCase().includes(q))
      );
    });

    return [...list].sort((a, b) => {
      const statA = statsByEmail[String(a.email || '').trim().toLowerCase()] || { count: 0, spent: 0 };
      const statB = statsByEmail[String(b.email || '').trim().toLowerCase()] || { count: 0, spent: 0 };

      if (sortBy === 'SPENT_DESC') return statB.spent - statA.spent;
      if (sortBy === 'BOOKINGS_DESC') return statB.count - statA.count;
      return Number(a.id || 0) - Number(b.id || 0);
    });
  }, [users, searchUser, roleFilter, sortBy, statsByEmail]);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchUser, roleFilter, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filteredUsers.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const startIdx = (safePage - 1) * PAGE_SIZE;
  const paginatedUsers = filteredUsers.slice(startIdx, startIdx + PAGE_SIZE);

  const openCreateModal = () => {
    setEditingUser(null);
    setUserForm(INITIAL_USER_FORM);
    setShowModal(true);
  };

  const openEditModal = (u) => {
    setEditingUser(u);
    setUserForm({
      name: u.name || '',
      email: u.email || '',
      phone: u.phone || '',
      password: '',
      role: u.role || 'ROLE_USER'
    });
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingUser(null);
    setUserForm(INITIAL_USER_FORM);
  };

  const handleUserSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;

    const validationError = validateUserForm(userForm, Boolean(editingUser));
    if (validationError) {
      warning(validationError);
      return;
    }

    const payload = {
      name: userForm.name.trim(),
      email: userForm.email.trim(),
      phone: userForm.phone.trim(),
      password: userForm.password,
      role: userForm.role
    };

    setSubmitting(true);
    try {
      if (editingUser) {
        await authService.updateUser(editingUser.id, payload);
        success('Cập nhật tài khoản thành công!');
      } else {
        await authService.createUser(payload);
        success('Thêm tài khoản mới thành công!');
      }
      closeModal();
      onRefresh();
    } catch (err) {
      showError(extractErrorMessage(err, 'Có lỗi xảy ra khi lưu tài khoản!'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleLock = async (targetUser) => {
      const isActive = targetUser.active !== false;
      const accepted = await confirm({
        title: isActive ? 'Khóa tài khoản' : 'Mở khóa tài khoản',
        message: isActive
          ? `Khóa tài khoản "${targetUser.name || targetUser.email}"? Người dùng sẽ không thể đăng nhập.`
          : `Mở khóa lại tài khoản "${targetUser.name || targetUser.email}"?`,
        confirmText: isActive ? 'Khóa tài khoản' : 'Mở khóa',
        danger: isActive
      });
      if (!accepted) return;

      try {
        await authService.toggleUserLock(targetUser.id);
        success(isActive ? `Đã khóa tài khoản #${targetUser.id}.` : `Đã mở khóa tài khoản #${targetUser.id}.`);
        onRefresh();
      } catch (err) {
        showError(extractErrorMessage(err, 'Không thể thay đổi trạng thái tài khoản!'));
      }
    };

  const roleChips = [
    { key: 'ALL', label: `Tất cả (${roleCounts.all})` },
    { key: 'USER', label: `👤 Khách hàng (${roleCounts.customer})` },
    { key: 'ADMIN', label: `🛡️ Quản trị viên (${roleCounts.admin})` }
  ];

  return (
    <>
      <div className="admin-card">
        <div className="table-header-row" style={{ flexWrap: 'wrap', gap: '12px' }}>
          <div>
            <h3>Danh sách tài khoản Khách hàng &amp; Quản trị ({filteredUsers.length})</h3>
            <span className="sub-text">
              Theo dõi thông tin liên hệ, vai trò và tổng chi tiêu đặt phòng của từng khách hàng
            </span>
          </div>

          <button
            type="button"
            className="btn-primary"
            onClick={openCreateModal}
            style={{ padding: '9px 18px', whiteSpace: 'nowrap' }}
          >
            + Thêm tài khoản
          </button>
        </div>

        {/* Thanh tìm kiếm, lọc vai trò & sắp xếp */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '10px',
            marginBottom: '16px'
          }}
        >
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            {roleChips.map((chip) => {
              const active = roleFilter === chip.key;
              return (
                <button
                  key={chip.key}
                  type="button"
                  onClick={() => setRoleFilter(chip.key)}
                  style={{
                    padding: '6px 14px',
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

          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <input
              type="text"
              className="search-input"
              placeholder="Tìm tên, email, SĐT..."
              value={searchUser}
              onChange={(e) => setSearchUser(e.target.value)}
              style={{ minWidth: '210px' }}
            />
            <select
              className="filter-select"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
            >
              <option value="ID_ASC">Sắp xếp: ID tăng dần</option>
              <option value="SPENT_DESC">Sắp xếp: Chi tiêu cao nhất</option>
              <option value="BOOKINGS_DESC">Sắp xếp: Nhiều đơn nhất</option>
            </select>
          </div>
        </div>

        <div className="table-responsive">
          <table className="admin-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Khách hàng</th>
                <th>Email</th>
                <th>Số điện thoại</th>
                <th>Lịch sử đặt phòng</th>
                <th>Vai trò</th>
                <th>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {paginatedUsers.length === 0 ? (
                <tr>
                  <td colSpan="7" style={{ textAlign: 'center', padding: '32px', color: '#6b7280' }}>
                    Không tìm thấy tài khoản nào khớp với bộ lọc.
                  </td>
                </tr>
              ) : (
                paginatedUsers.map((u) => {
                  const isSelf = String(u.id) === String(currentAdminId);
                  const isAdmin = u.role === 'ROLE_ADMIN' || u.role === 'ADMIN';
                  const stat = statsByEmail[String(u.email || '').trim().toLowerCase()] || {
                    count: 0,
                    spent: 0
                  };
                  const isVip = !isAdmin && (stat.count >= 5 || stat.spent >= 10000000);

                  return (
                    <tr key={u.id}>
                      <td>#{u.id}</td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <strong>{u.name || 'Chưa cập nhật'}</strong>
                          {isSelf && <span className="sub-text">(Bạn)</span>}
                          {isVip && (
                            <span
                              style={{
                                background: '#fef3c7',
                                color: '#b45309',
                                fontSize: '11px',
                                fontWeight: 700,
                                padding: '2px 8px',
                                borderRadius: '999px'
                              }}
                            >
                              ★ VIP
                            </span>
                          )}
                        </div>
                      </td>
                      <td>{u.email}</td>
                      <td style={{ whiteSpace: 'nowrap' }}>{u.phone || '—'}</td>
                      <td style={{ whiteSpace: 'nowrap' }}>
                        {stat.count > 0 ? (
                          <div>
                            <strong>{stat.count} đơn</strong>
                            <div className="sub-text" style={{ color: '#006ce4', fontWeight: 600 }}>
                              {stat.spent.toLocaleString('vi-VN')} đ
                            </div>
                          </div>
                        ) : (
                          <span className="sub-text">Chưa đặt đơn</span>
                        )}
                      </td>
                      <td>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', alignItems: 'flex-start' }}>
                            <span className={`role-badge ${isAdmin ? 'admin' : 'user'}`}>
                              {isAdmin ? 'Quản trị viên' : 'Khách hàng'}
                            </span>
                            {u.active === false && (
                              <span className="status-pill cancelled" style={{ fontSize: '11px' }}>
                                🔒 Đã khóa
                              </span>
                            )}
                          </div>
                        </td>
                        <td>
                          <div className="action-btns">
                            <button
                              type="button"
                              className="btn-edit"
                              onClick={() => openEditModal(u)}
                            >
                              Sửa
                            </button>
                            {!isSelf && (
                              <button
                                type="button"
                                className={u.active === false ? 'btn-mark-paid' : 'btn-delete'}
                                onClick={() => handleToggleLock(u)}
                              >
                                {u.active === false ? '🔓 Mở khóa' : '🔒 Khóa'}
                              </button>
                            )}
                          </div>
                        </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Phân trang */}
        {filteredUsers.length > 0 && (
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
              <strong>{Math.min(startIdx + PAGE_SIZE, filteredUsers.length)}</strong> /{' '}
              <strong>{filteredUsers.length}</strong> tài khoản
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
      </div>

      {/* MODAL THÊM / CHỈNH SỬA TÀI KHOẢN */}
      {showModal && (
        <div className="admin-modal-overlay" onClick={closeModal}>
          <div
            className="admin-modal-box"
            style={{ maxWidth: '460px' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="admin-modal-header">
              <h3>
                {editingUser ? `Cập nhật tài khoản #${editingUser.id}` : 'Thêm tài khoản mới'}
              </h3>
              <button type="button" className="admin-modal-close" onClick={closeModal}>
                ✕
              </button>
            </div>

            <div className="admin-modal-body">
              <form onSubmit={handleUserSubmit}>
                <div className="admin-form-group">
                  <label>Họ và tên *</label>
                  <input
                    type="text"
                    required
                    value={userForm.name}
                    onChange={(e) => setUserForm({ ...userForm, name: e.target.value })}
                    placeholder="Nguyễn Văn A"
                  />
                </div>

                <div className="admin-form-group">
                  <label>Email đăng nhập *</label>
                  <input
                    type="email"
                    required
                    value={userForm.email}
                    onChange={(e) => setUserForm({ ...userForm, email: e.target.value })}
                    placeholder="khachhang@gmail.com"
                  />
                </div>

                <div className="admin-form-group">
                  <label>Số điện thoại</label>
                  <input
                    type="text"
                    value={userForm.phone}
                    onChange={(e) => setUserForm({ ...userForm, phone: e.target.value })}
                    placeholder="0901234567"
                  />
                </div>

                <div className="admin-form-group">
                  <label>
                    {editingUser
                      ? 'Mật khẩu mới (Bỏ trống nếu giữ nguyên)'
                      : 'Mật khẩu khởi tạo (tối thiểu 6 ký tự) *'}
                  </label>
                  <input
                    type="password"
                    required={!editingUser}
                    minLength={editingUser ? undefined : 6}
                    value={userForm.password}
                    onChange={(e) => setUserForm({ ...userForm, password: e.target.value })}
                    placeholder="••••••••"
                  />
                </div>

                <div className="admin-form-group">
                  <label>Vai trò</label>
                  <select
                    value={userForm.role}
                    onChange={(e) => setUserForm({ ...userForm, role: e.target.value })}
                  >
                    <option value="ROLE_USER">Khách hàng</option>
                    <option value="ROLE_ADMIN">Quản trị viên</option>
                  </select>
                </div>

                <div className="form-actions" style={{ marginTop: '16px' }}>
                  <button type="submit" className="btn-primary" disabled={submitting}>
                    {submitting ? 'Đang lưu...' : editingUser ? 'Lưu cập nhật' : 'Tạo tài khoản'}
                  </button>
                  <button type="button" className="btn-secondary" onClick={closeModal}>
                    Hủy
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </>
  );
}