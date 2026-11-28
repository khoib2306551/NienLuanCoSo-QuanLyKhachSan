import { getTodayStr } from './formatters';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_VN_REGEX = /^(0|\+84)(3|5|7|8|9)[0-9]{8}$/;

export function isValidEmail(email) {
  return EMAIL_REGEX.test(String(email || '').trim());
}

export function isValidPhoneVN(phone) {
  const cleaned = String(phone || '').replace(/[\s.-]/g, '');
  return PHONE_VN_REGEX.test(cleaned);
}

export function isValidPassword(password) {
  return String(password || '').length >= 6;
}

export function isValidImageUrl(url) {
  const trimmed = String(url || '').trim();
  if (!trimmed) return true; // Cho phép để trống để dùng ảnh mặc định
  return (
    trimmed.startsWith('/') ||
    trimmed.startsWith('http://') ||
    trimmed.startsWith('https://')
  );
}

export function validateDateRange(checkIn, checkOut, { allowPast = false } = {}) {
  const today = getTodayStr();
  if (!checkIn || !checkOut) {
    return 'Vui lòng chọn đầy đủ ngày nhận phòng và ngày trả phòng.';
  }
  if (!allowPast && checkIn < today) {
    return 'Ngày nhận phòng không được nhỏ hơn ngày hôm nay.';
  }
  if (checkOut <= checkIn) {
    return 'Ngày trả phòng phải sau ngày nhận phòng ít nhất 1 ngày.';
  }
  return null;
}

export function validateRoomForm(roomForm) {
  if (!String(roomForm.name || '').trim()) {
    return 'Vui lòng nhập tên khách sạn / phòng.';
  }
  const price = Number(roomForm.price);
  if (!Number.isFinite(price) || price < 100000) {
    return 'Giá mỗi đêm phải là số hợp lệ từ 100.000 đ trở lên.';
  }
  const star = Number(roomForm.star);
  if (!Number.isInteger(star) || star < 1 || star > 5) {
    return 'Số sao phải là số nguyên từ 1 đến 5.';
  }
  const rating = Number(roomForm.rating);
  if (!Number.isFinite(rating) || rating < 1 || rating > 5) {
    return 'Điểm đánh giá phải nằm trong khoảng 1.0 đến 5.0.';
  }
  const quantity = Number(roomForm.quantity ?? 3);
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 100) {
    return 'Số lượng phòng phải là số nguyên từ 1 đến 100.';
  }
  if (!isValidImageUrl(roomForm.imageUrl)) {
    return 'Link ảnh phải bắt đầu bằng "/", "http://" hoặc "https://".';
  }
  return null;
}

export function validateUserForm(userForm, isEditing = false) {
  if (!String(userForm.name || '').trim()) {
    return 'Vui lòng nhập họ và tên.';
  }
  if (!isValidEmail(userForm.email)) {
    return 'Địa chỉ email không đúng định dạng.';
  }
  if (userForm.phone && !isValidPhoneVN(userForm.phone)) {
    return 'Số điện thoại Việt Nam không hợp lệ (VD: 0901234567).';
  }
  if (!isEditing && !isValidPassword(userForm.password)) {
    return 'Mật khẩu khởi tạo phải có ít nhất 6 ký tự.';
  }
  if (isEditing && userForm.password && !isValidPassword(userForm.password)) {
    return 'Mật khẩu mới phải có ít nhất 6 ký tự.';
  }
  return null;
}
