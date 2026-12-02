package com.khoihotel.hotel_management.service;

import com.khoihotel.hotel_management.dto.InvoiceResponse;
import com.khoihotel.hotel_management.dto.PaymentRequest;
import com.khoihotel.hotel_management.model.User;

public interface PaymentService {
    InvoiceResponse processPayment(PaymentRequest request, User currentUser);
    InvoiceResponse getInvoiceByBookingId(Long bookingId, User currentUser);
}
