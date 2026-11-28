package com.khoihotel.hotel_management.controller;

import com.khoihotel.hotel_management.dto.BookingRequestDTO;
import com.khoihotel.hotel_management.dto.BookingResponseDTO;
import com.khoihotel.hotel_management.dto.BookingStatusUpdateDTO;
import com.khoihotel.hotel_management.model.User;
import com.khoihotel.hotel_management.service.BookingService;
import com.khoihotel.hotel_management.service.SseService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/bookings")
@RequiredArgsConstructor
public class BookingController {

    private final BookingService bookingService;
    private final SseService sseService;

    @GetMapping(value = "/stream", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public SseEmitter streamBookings() {
        return sseService.subscribe();
    }

    @GetMapping
    public ResponseEntity<List<BookingResponseDTO>> getAllBookings() {
        return ResponseEntity.ok(bookingService.getAllBookings());
    }

    @PostMapping
    public ResponseEntity<BookingResponseDTO> createBooking(
            @Valid @RequestBody BookingRequestDTO request,
            @AuthenticationPrincipal User currentUser
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(bookingService.createBooking(request, currentUser));
    }

    @GetMapping("/{id}")
    public ResponseEntity<BookingResponseDTO> getBookingById(
            @PathVariable Long id,
            @AuthenticationPrincipal User currentUser
    ) {
        return ResponseEntity.ok(bookingService.getBookingById(id, currentUser));
    }

    @GetMapping("/user/{userId}")
    public ResponseEntity<List<BookingResponseDTO>> getBookingsByUser(
            @PathVariable Long userId,
            @AuthenticationPrincipal User currentUser
    ) {
        return ResponseEntity.ok(bookingService.getBookingsByUserId(userId, currentUser));
    }

    @PutMapping("/{id}/cancel")
    public ResponseEntity<BookingResponseDTO> cancelBooking(
            @PathVariable Long id,
            @AuthenticationPrincipal User currentUser
    ) {
        return ResponseEntity.ok(bookingService.cancelBooking(id, currentUser));
    }

    @PutMapping("/{id}/status")
    public ResponseEntity<BookingResponseDTO> updateBookingStatus(
            @PathVariable Long id,
            @Valid @RequestBody BookingStatusUpdateDTO request
    ) {
        return ResponseEntity.ok(bookingService.updateBookingStatus(id, request.getStatus()));
    }

    @PutMapping("/{id}/pay")
    public ResponseEntity<BookingResponseDTO> markAsPaid(@PathVariable Long id) {
        return ResponseEntity.ok(bookingService.markAsPaid(id));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Map<String, String>> deleteBooking(@PathVariable Long id) {
        bookingService.deleteBooking(id);
        return ResponseEntity.ok(Map.of("message", "Đã xóa đơn đặt phòng #" + id + " thành công!"));
    }

    @DeleteMapping("/cancelled")
    public ResponseEntity<Map<String, Object>> deleteAllCancelledBookings() {
        int count = bookingService.deleteAllCancelledBookings();
        return ResponseEntity.ok(Map.of(
                "message", "Đã dọn sạch " + count + " đơn đặt phòng đã hủy!",
                "deletedCount", count
        ));
    }
}
