package com.khoihotel.hotel_management.service;

import com.khoihotel.hotel_management.dto.BookingRequestDTO;
import com.khoihotel.hotel_management.dto.BookingResponseDTO;
import com.khoihotel.hotel_management.model.User;

import java.util.List;

public interface BookingService {
    BookingResponseDTO createBooking(BookingRequestDTO request, User currentUser);
    BookingResponseDTO getBookingById(Long id, User currentUser);
    List<BookingResponseDTO> getBookingsByUserId(Long userId, User currentUser);
    List<BookingResponseDTO> getAllBookings();
    BookingResponseDTO cancelBooking(Long id, User currentUser);
    BookingResponseDTO updateBookingStatus(Long id, String newStatus);
    BookingResponseDTO markAsPaid(Long id);
    void deleteBooking(Long id);
    int deleteAllCancelledBookings();
    int autoCompleteExpiredBookings();
}
