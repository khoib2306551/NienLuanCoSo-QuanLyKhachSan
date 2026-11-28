import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import MainLayout from './layouts/MainLayout';
import ProtectedRoute from './routes/ProtectedRoute';
import AdminRoute from './routes/AdminRoute';

import Home from './pages/Home';
import Deal from './pages/Deal';
import MyBooking from './pages/MyBooking';
import CityResults from './pages/CityResults';
import RoomDetail from './pages/RoomDetail';
import Auth from './pages/Auth';
import CustomerSupport from './pages/CustomerSupport';
import TermsOfService from './pages/TermsOfService';
import About from './pages/About';
import Payment from './pages/Payment';
import Profile from './pages/Profile';
import NotFound from './pages/NotFound';
import AdminManagement from './pages/admin/AdminManagement';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Nhóm trang dùng chung Header & Footer */}
        <Route element={<MainLayout />}>
          <Route path="/" element={<Home />} />
          <Route path="/deal" element={<Deal />} />
          <Route path="/deals" element={<Navigate to="/deal" replace />} />

          {/* Tìm kiếm & Danh mục chỗ nghỉ (hợp nhất /room-list vào /rooms) */}
          <Route path="/rooms" element={<CityResults />} />
          <Route path="/city-results" element={<CityResults />} />
          <Route path="/khach-san-:slug" element={<CityResults />} />
          <Route path="/room-list" element={<Navigate to="/rooms" replace />} />
          <Route path="/rooms/:id" element={<RoomDetail />} />

          {/* Các trang yêu cầu đăng nhập */}
          <Route
            path="/profile"
            element={
              <ProtectedRoute>
                <Profile />
              </ProtectedRoute>
            }
          />
          <Route
            path="/my-booking"
            element={
              <ProtectedRoute>
                <MyBooking />
              </ProtectedRoute>
            }
          />
          <Route
            path="/payment"
            element={
              <ProtectedRoute>
                <Payment />
              </ProtectedRoute>
            }
          />
          <Route
            path="/payment/:bookingId"
            element={
              <ProtectedRoute>
                <Payment />
              </ProtectedRoute>
            }
          />

          {/* Các trang thông tin */}
          <Route path="/support" element={<CustomerSupport />} />
          <Route path="/terms" element={<TermsOfService />} />
          <Route path="/about" element={<About />} />

          {/* Route fallback 404 */}
          <Route path="*" element={<NotFound />} />
        </Route>

        {/* Trang xác thực dùng layout tối giản riêng */}
        <Route path="/login" element={<Auth />} />
        <Route path="/register" element={<Auth />} />

        {/* Trang quản trị được bảo vệ bằng AdminRoute */}
        <Route
          path="/admin"
          element={
            <AdminRoute>
              <AdminManagement />
            </AdminRoute>
          }
        />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
