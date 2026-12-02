package com.khoihotel.hotel_management.controller;

import com.khoihotel.hotel_management.dto.InvoiceResponse;
import com.khoihotel.hotel_management.dto.PaymentRequest;
import com.khoihotel.hotel_management.model.User;
import com.khoihotel.hotel_management.service.PaymentService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/payments")
@RequiredArgsConstructor
public class PaymentController {

    private final PaymentService paymentService;

    @PostMapping("/process")
    public ResponseEntity<InvoiceResponse> processPayment(
            @Valid @RequestBody PaymentRequest request,
            @AuthenticationPrincipal User currentUser
    ) {
        return ResponseEntity.ok(paymentService.processPayment(request, currentUser));
    }

    @GetMapping("/booking/{bookingId}")
    public ResponseEntity<InvoiceResponse> getInvoiceByBooking(
            @PathVariable Long bookingId,
            @AuthenticationPrincipal User currentUser
    ) {
        return ResponseEntity.ok(paymentService.getInvoiceByBookingId(bookingId, currentUser));
    }
}
