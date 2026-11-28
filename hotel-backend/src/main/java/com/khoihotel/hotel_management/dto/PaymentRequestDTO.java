package com.khoihotel.hotel_management.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDate;

@Data
@AllArgsConstructor
@NoArgsConstructor
public class PaymentRequestDTO {
    private Long bookingId;
    private Long roomId;
    private Long userId;
    private LocalDate checkInDate;
    private LocalDate checkOutDate;

    // Giữ trường để tương thích client, nhưng Server luôn tự tính lại tổng tiền (chống thao túng giá)
    private BigDecimal amount;

    // Mã khuyến mãi đồng bộ với Frontend (GOCHEAP20, WEEKEND30, RESORT500, SUMMERVIBE, GOCHEAP10, WELCOME50K)
    private String promoCode;

    @NotBlank(message = "Phương thức thanh toán không được để trống.")
    @Pattern(
            regexp = "^(VNPAY_QR|PAY_AT_HOTEL)$",
            message = "Phương thức thanh toán chỉ chấp nhận VNPAY_QR hoặc PAY_AT_HOTEL."
    )
    private String paymentMethod;

    @NotBlank(message = "Họ và tên khách hàng không được để trống.")
    private String customerName;

    @NotBlank(message = "Số điện thoại không được để trống.")
    @Pattern(
            regexp = "^(0|\\+84)(3|5|7|8|9)[0-9]{8}$",
            message = "Số điện thoại Việt Nam không hợp lệ."
    )
    private String customerPhone;

    @NotBlank(message = "Email nhận hóa đơn không được để trống.")
    @Email(message = "Địa chỉ email không đúng định dạng.")
    private String customerEmail;

    private String specialRequests;
}
