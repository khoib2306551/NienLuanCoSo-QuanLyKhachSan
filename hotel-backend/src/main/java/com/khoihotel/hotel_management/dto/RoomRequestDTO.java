package com.khoihotel.hotel_management.dto;

import jakarta.validation.constraints.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class RoomRequestDTO {

    @NotBlank(message = "Tên khách sạn / phòng không được để trống.")
    @Size(max = 200, message = "Tên khách sạn không được vượt quá 200 ký tự.")
    private String name;

    @NotBlank(message = "Thành phố không được để trống.")
    @Size(max = 100, message = "Tên thành phố không được vượt quá 100 ký tự.")
    private String city;

    @Size(max = 255, message = "Địa chỉ không được vượt quá 255 ký tự.")
    private String address;

    @NotBlank(message = "Loại hình chỗ nghỉ không được để trống.")
    private String type;

    @NotNull(message = "Giá mỗi đêm không được để trống.")
    @DecimalMin(value = "100000", message = "Giá mỗi đêm phải từ 100.000 VNĐ trở lên.")
    private BigDecimal price;

    @Min(value = 1, message = "Số sao phải từ 1 đến 5.")
    @Max(value = 5, message = "Số sao phải từ 1 đến 5.")
    private Integer star = 4;

    @DecimalMin(value = "1.0", message = "Điểm đánh giá phải từ 1.0 đến 5.0.")
    @DecimalMax(value = "5.0", message = "Điểm đánh giá phải từ 1.0 đến 5.0.")
    private Double rating = 5.0;

    @Min(value = 1, message = "Số lượng phòng phải từ 1 đến 100.")
    @Max(value = 100, message = "Số lượng phòng phải từ 1 đến 100.")
    private Integer quantity = 3;

    @Size(max = 500, message = "Đường dẫn ảnh quá dài.")
    private String imageUrl;

    private String description;
}
