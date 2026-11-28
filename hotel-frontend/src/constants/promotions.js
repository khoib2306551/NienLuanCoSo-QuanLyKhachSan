// Nguồn dữ liệu mã khuyến mãi đồng bộ duy nhất cho cả trang Deal và trang Payment
export const PROMOTIONS = [
  {
    id: 1,
    category: 'hotel',
    code: 'GOCHEAP20',
    discountLabel: 'Giảm 20%',
    type: 'percent',
    value: 0.2,
    minOrder: 1000000,
    maxDiscount: 1000000,
    title: 'Chào bạn mới - Giảm ngay 20% đặt phòng lần đầu',
    desc: 'Áp dụng cho tất cả khách sạn tại Đà Nẵng, Cần Thơ, Đà Lạt cho đơn từ 1.000.000đ.',
    expiry: '31/12/2026',
    expiresAt: '2026-12-31',
    badge: 'HOT NHẤT'
  },
  {
    id: 2,
    category: 'hotel',
    code: 'WEEKEND30',
    discountLabel: 'Giảm 300K',
    type: 'fixed',
    value: 300000,
    minOrder: 800000,
    title: 'Cuối tuần thảnh thơi - Nghỉ dưỡng thả ga',
    desc: 'Giảm trực tiếp 300.000đ cho kỳ nghỉ check-in từ Thứ 6 đến Chủ nhật (đơn từ 800.000đ).',
    expiry: '31/12/2026',
    expiresAt: '2026-12-31',
    badge: 'CUỐI TUẦN'
  },
  {
    id: 3,
    category: 'resort',
    code: 'RESORT500',
    discountLabel: 'Giảm 500K',
    type: 'fixed',
    value: 500000,
    minOrder: 2000000,
    title: 'Ưu đãi Resort & Biệt thự cao cấp',
    desc: 'Tặng voucher ẩm thực và giảm 500.000đ cho các Resort tiêu chuẩn 4 - 5 sao (đơn từ 2.000.000đ).',
    expiry: '31/12/2026',
    expiresAt: '2026-12-31',
    badge: 'VIP'
  },
  {
    id: 4,
    category: 'hotel',
    code: 'SUMMERVIBE',
    discountLabel: 'Giảm 15%',
    type: 'percent',
    value: 0.15,
    minOrder: 1000000,
    maxDiscount: 750000,
    title: 'Mùa du lịch sôi động cùng gia đình',
    desc: 'Giảm 15% (tối đa 750.000đ) khi đặt phòng tại các khách sạn trung tâm TP.HCM & Hà Nội.',
    expiry: '31/12/2026',
    expiresAt: '2026-12-31',
    badge: 'TIẾT KIỆM'
  },
  {
    id: 5,
    category: 'hotel',
    code: 'GOCHEAP10',
    discountLabel: 'Giảm 10%',
    type: 'percent',
    value: 0.1,
    minOrder: 0,
    maxDiscount: 500000,
    title: 'Ưu đãi thành viên GoCheap',
    desc: 'Giảm ngay 10% giá phòng (tối đa 500.000đ) cho mọi đơn đặt phòng trên hệ thống.',
    expiry: '31/12/2026',
    expiresAt: '2026-12-31',
    badge: 'THÀNH VIÊN'
  },
  {
    id: 6,
    category: 'hotel',
    code: 'WELCOME50K',
    discountLabel: 'Giảm 50K',
    type: 'fixed',
    value: 50000,
    minOrder: 200000,
    title: 'Quà tặng chào mừng khách hàng mới',
    desc: 'Giảm trực tiếp 50.000đ cho đơn đặt phòng từ 200.000đ trở lên.',
    expiry: '31/12/2026',
    expiresAt: '2026-12-31',
    badge: 'CHÀO BẠN MỚI'
  }
];

export function evaluatePromotion(rawCode, roomSubTotal) {
  const code = (rawCode || '').trim().toUpperCase();
  if (!code) {
    return { valid: false, discount: 0, message: 'Vui lòng nhập mã ưu đãi.' };
  }

  const promo = PROMOTIONS.find((p) => p.code === code);
  if (!promo) {
    return {
      valid: false,
      discount: 0,
      message: 'Mã giảm giá không hợp lệ. Thử: GOCHEAP20, WEEKEND30, RESORT500 hoặc GOCHEAP10.'
    };
  }

  const todayStr = new Date().toISOString().split('T')[0];
  if (promo.expiresAt && todayStr > promo.expiresAt) {
    return {
      valid: false,
      discount: 0,
      message: `Mã ${promo.code} đã hết hạn sử dụng (${promo.expiry}).`
    };
  }

  if (promo.minOrder && roomSubTotal < promo.minOrder) {
    return {
      valid: false,
      discount: 0,
      message: `Mã ${promo.code} yêu cầu tiền phòng tối thiểu ${promo.minOrder.toLocaleString('vi-VN')} ₫.`
    };
  }

  let discount =
    promo.type === 'percent' ? Math.round(roomSubTotal * promo.value) : promo.value;

  if (promo.maxDiscount) {
    discount = Math.min(discount, promo.maxDiscount);
  }
  discount = Math.min(discount, roomSubTotal);

  return {
    valid: true,
    discount,
    promo,
    message: `Đã áp dụng mã ${promo.code}: Giảm ${discount.toLocaleString('vi-VN')} ₫!`
  };
}
