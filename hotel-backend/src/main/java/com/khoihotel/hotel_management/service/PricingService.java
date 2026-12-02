package com.khoihotel.hotel_management.service;

import com.khoihotel.hotel_management.exception.ApiException;
import com.khoihotel.hotel_management.model.Room;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.Map;

@Service
public class PricingService {

    private static final BigDecimal SERVICE_TAX_RATE = new BigDecimal("0.08");

    private record PromoRule(
            boolean percent,
            BigDecimal value,
            BigDecimal minOrder,
            BigDecimal maxDiscount,
            LocalDate expiresAt
    ) {}

    // Đồng bộ chính xác với danh sách mã ưu đãi bên hotel-frontend (src/constants/promotions.js)
    private static final Map<String, PromoRule> PROMOTIONS = Map.of(
            "GOCHEAP20", new PromoRule(true, new BigDecimal("0.20"), new BigDecimal("1000000"), new BigDecimal("1000000"), LocalDate.of(2026, 12, 31)),
            "WEEKEND30", new PromoRule(false, new BigDecimal("300000"), new BigDecimal("800000"), null, LocalDate.of(2026, 12, 31)),
            "RESORT500", new PromoRule(false, new BigDecimal("500000"), new BigDecimal("2000000"), null, LocalDate.of(2026, 12, 31)),
            "SUMMERVIBE", new PromoRule(true, new BigDecimal("0.15"), new BigDecimal("1000000"), new BigDecimal("750000"), LocalDate.of(2026, 12, 31)),
            "GOCHEAP10", new PromoRule(true, new BigDecimal("0.10"), BigDecimal.ZERO, new BigDecimal("500000"), LocalDate.of(2026, 12, 31)),
            "WELCOME50K", new PromoRule(false, new BigDecimal("50000"), new BigDecimal("200000"), null, LocalDate.of(2026, 12, 31))
    );

    public BigDecimal calculateRoomSubtotal(Room room, LocalDate checkIn, LocalDate checkOut) {
        long days = ChronoUnit.DAYS.between(checkIn, checkOut);
        if (days < 0) {
            throw ApiException.badRequest("Ngày trả phòng không được nhỏ hơn ngày nhận phòng.");
        }
        long nights = (days == 0) ? 1 : days;
        BigDecimal pricePerNight = room.getPrice() != null ? room.getPrice() : BigDecimal.ZERO;
        return pricePerNight.multiply(BigDecimal.valueOf(nights));
    }

    public BigDecimal calculateFinalPayableAmount(Room room, LocalDate checkIn, LocalDate checkOut, String promoCode) {
        BigDecimal roomSubTotal = calculateRoomSubtotal(room, checkIn, checkOut);
        BigDecimal taxAndFee = roomSubTotal.multiply(SERVICE_TAX_RATE).setScale(0, RoundingMode.HALF_UP);
        BigDecimal discount = calculateDiscount(promoCode, roomSubTotal);
        BigDecimal total = roomSubTotal.add(taxAndFee).subtract(discount);
        return total.compareTo(BigDecimal.ZERO) < 0 ? BigDecimal.ZERO : total;
    }

    private BigDecimal calculateDiscount(String rawCode, BigDecimal roomSubTotal) {
        if (rawCode == null || rawCode.isBlank()) {
            return BigDecimal.ZERO;
        }
        String code = rawCode.trim().toUpperCase();
        PromoRule rule = PROMOTIONS.get(code);
        if (rule == null) {
            throw ApiException.badRequest("Mã giảm giá không hợp lệ: " + code);
        }
        if (rule.expiresAt() != null && LocalDate.now().isAfter(rule.expiresAt())) {
            throw ApiException.badRequest("Mã giảm giá " + code + " đã hết hạn.");
        }
        if (roomSubTotal.compareTo(rule.minOrder()) < 0) {
            throw ApiException.badRequest("Đơn hàng chưa đạt mức tối thiểu để áp dụng mã " + code + ".");
        }

        BigDecimal discount = rule.percent()
                ? roomSubTotal.multiply(rule.value()).setScale(0, RoundingMode.HALF_UP)
                : rule.value();

        if (rule.maxDiscount() != null && discount.compareTo(rule.maxDiscount()) > 0) {
            discount = rule.maxDiscount();
        }
        return discount.min(roomSubTotal);
    }
}
