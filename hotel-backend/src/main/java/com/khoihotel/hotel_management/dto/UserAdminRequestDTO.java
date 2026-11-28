package com.khoihotel.hotel_management.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class UserAdminRequestDTO {

    @NotBlank(message = "Họ và tên không được để trống.")
    @Size(min = 2, max = 100, message = "Họ và tên phải từ 2 đến 100 ký tự.")
    private String name;

    @NotBlank(message = "Email không được để trống.")
    @Email(message = "Địa chỉ email không đúng định dạng.")
    private String email;

    @Pattern(
            regexp = "^$|^(0|\\+84)(3|5|7|8|9)[0-9]{8}$",
            message = "Số điện thoại Việt Nam không hợp lệ."
    )
    private String phone;

    // Bắt buộc khi tạo mới (kiểm tra trong Service), tùy chọn khi cập nhật
    private String password;

    @Pattern(
            regexp = "^(ROLE_USER|ROLE_ADMIN)$",
            message = "Vai trò chỉ chấp nhận ROLE_USER hoặc ROLE_ADMIN."
    )
    private String role = "ROLE_USER";
}
