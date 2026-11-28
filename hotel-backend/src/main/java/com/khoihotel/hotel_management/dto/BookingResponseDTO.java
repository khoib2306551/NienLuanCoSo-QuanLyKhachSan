package com.khoihotel.hotel_management.dto;

import com.khoihotel.hotel_management.model.BookingStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class BookingResponseDTO {
    private Long id;
    private Long roomId;
    private String roomName;
    private String city;
    private String imageUrl;
    private BigDecimal pricePerNight;

    private String customerName;
    private String customerEmail;
    private String customerPhone;

    private LocalDate checkInDate;
    private LocalDate checkOutDate;
    private Integer numGuests;
    private BigDecimal totalPrice;
    private BookingStatus status;
    private String specialRequests;
    private LocalDateTime createdAt;

    private Long invoiceId;
    private String transactionCode;
    private String paymentMethod;
    private String paymentStatus;
    private LocalDateTime paymentDate;
}
