package com.khoihotel.hotel_management.service;

import com.khoihotel.hotel_management.dto.InvoiceResponseDTO;
import com.khoihotel.hotel_management.dto.PaymentRequestDTO;
import com.khoihotel.hotel_management.model.User;

public interface PaymentService {
    InvoiceResponseDTO processPayment(PaymentRequestDTO request, User currentUser);
    InvoiceResponseDTO getInvoiceByBookingId(Long bookingId, User currentUser);
}
