package com.khoihotel.hotel_management.dto;

import com.khoihotel.hotel_management.model.Invoice;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class InvoiceResponseDTO {
    private Long id;
    private Long bookingId;
    private String transactionCode;
    private String paymentMethod;
    private BigDecimal amount;
    private String paymentStatus;
    private String customerName;
    private String customerPhone;
    private String customerEmail;
    private LocalDateTime paymentDate;

    public static InvoiceResponseDTO fromEntity(Invoice invoice) {
        return InvoiceResponseDTO.builder()
                .id(invoice.getId())
                .bookingId(invoice.getBooking() != null ? invoice.getBooking().getId() : null)
                .transactionCode(invoice.getTransactionCode())
                .paymentMethod(invoice.getPaymentMethod())
                .amount(invoice.getAmount())
                .paymentStatus(invoice.getPaymentStatus())
                .customerName(invoice.getCustomerName())
                .customerPhone(invoice.getCustomerPhone())
                .customerEmail(invoice.getCustomerEmail())
                .paymentDate(invoice.getPaymentDate())
                .build();
    }
}
