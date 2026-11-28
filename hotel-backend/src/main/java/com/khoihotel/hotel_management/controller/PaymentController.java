package com.khoihotel.hotel_management.controller;

import com.khoihotel.hotel_management.dto.InvoiceResponseDTO;
import com.khoihotel.hotel_management.dto.PaymentRequestDTO;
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
    public ResponseEntity<InvoiceResponseDTO> processPayment(
            @Valid @RequestBody PaymentRequestDTO request,
            @AuthenticationPrincipal User currentUser
    ) {
        return ResponseEntity.ok(paymentService.processPayment(request, currentUser));
    }

    @GetMapping("/booking/{bookingId}")
    public ResponseEntity<InvoiceResponseDTO> getInvoiceByBooking(
            @PathVariable Long bookingId,
            @AuthenticationPrincipal User currentUser
    ) {
        return ResponseEntity.ok(paymentService.getInvoiceByBookingId(bookingId, currentUser));
    }
}
