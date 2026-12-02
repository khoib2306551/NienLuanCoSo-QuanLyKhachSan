package com.khoihotel.hotel_management.service;

import com.khoihotel.hotel_management.dto.BookingRequest;
import com.khoihotel.hotel_management.dto.BookingResponse;
import com.khoihotel.hotel_management.model.User;

import java.util.List;

public interface BookingService {
    BookingResponse createBooking(BookingRequest request, User currentUser);
    BookingResponse getBookingById(Long id, User currentUser);
    List<BookingResponse> getBookingsByUserId(Long userId, User currentUser);
    List<BookingResponse> getAllBookings();
    BookingResponse cancelBooking(Long id, User currentUser);
    BookingResponse updateBookingStatus(Long id, String newStatus);
    BookingResponse markAsPaid(Long id);
    void deleteBooking(Long id);
    int deleteAllCancelledBookings();
    int autoCompleteExpiredBookings();
}
