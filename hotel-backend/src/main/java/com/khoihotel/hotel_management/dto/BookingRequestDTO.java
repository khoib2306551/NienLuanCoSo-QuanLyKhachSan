package com.khoihotel.hotel_management.dto;

import jakarta.validation.constraints.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class BookingRequestDTO {

    @NotNull(message = "Mã phòng không được để trống.")
    private Long roomId;

    private Long userId;

    @NotBlank(message = "Họ và tên khách hàng không được để trống.")
    private String customerName;

    @NotBlank(message = "Email khách hàng không được để trống.")
    @Email(message = "Địa chỉ email không đúng định dạng.")
    private String customerEmail;

    @NotBlank(message = "Số điện thoại không được để trống.")
    @Pattern(
            regexp = "^(0|\\+84)(3|5|7|8|9)[0-9]{8}$",
            message = "Số điện thoại Việt Nam không hợp lệ."
    )
    private String customerPhone;

    @NotNull(message = "Ngày nhận phòng không được để trống.")
    @FutureOrPresent(message = "Ngày nhận phòng không được ở trong quá khứ.")
    private LocalDate checkInDate;

    @NotNull(message = "Ngày trả phòng không được để trống.")
    private LocalDate checkOutDate;

    @Min(value = 1, message = "Số lượng khách phải từ 1 đến 10.")
    @Max(value = 10, message = "Số lượng khách phải từ 1 đến 10.")
    private Integer numGuests = 2;

    private String specialRequests;
}
