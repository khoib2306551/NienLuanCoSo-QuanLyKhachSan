package com.khoihotel.hotel_management.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class ChatMessageRequestDTO {

    @NotBlank(message = "Thiếu mã phiên hội thoại (sessionId).")
    private String sessionId;

    private String customerName;

    @Pattern(
            regexp = "^(CUSTOMER|ADMIN)$",
            message = "Người gửi chỉ chấp nhận CUSTOMER hoặc ADMIN."
    )
    private String sender = "CUSTOMER";

    @NotBlank(message = "Nội dung tin nhắn không được để trống.")
    @Size(max = 2000, message = "Tin nhắn không được vượt quá 2000 ký tự.")
    private String text;
}
