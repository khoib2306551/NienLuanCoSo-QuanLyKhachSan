package com.khoihotel.hotel_management.service.impl;

import com.khoihotel.hotel_management.model.Booking;
import com.khoihotel.hotel_management.model.BookingStatus;
import com.khoihotel.hotel_management.model.Invoice;
import com.khoihotel.hotel_management.repository.BookingRepository;
import com.khoihotel.hotel_management.repository.InvoiceRepository;
import com.khoihotel.hotel_management.service.RevenueStatsService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.*;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class RevenueStatsServiceImpl implements RevenueStatsService {

    private final BookingRepository bookingRepository;
    private final InvoiceRepository invoiceRepository;

    @Override
    @Transactional(readOnly = true)
    public Map<String, Object> getRevenueStatistics(Integer year) {
        int targetYear = (year != null) ? year : LocalDate.now().getYear();

        List<Map<String, Object>> monthlyData = new ArrayList<>();
        for (int m = 1; m <= 12; m++) {
            Map<String, Object> monthMap = new LinkedHashMap<>();
            monthMap.put("month", m);
            monthMap.put("label", "T" + m);
            monthMap.put("revenue", 0L);
            monthMap.put("bookingsCount", 0);
            monthlyData.add(monthMap);
        }

        List<Booking> bookings = bookingRepository.findAllWithRoomOrderByIdDesc();
        List<Long> bookingIds = bookings.stream().map(Booking::getId).toList();
        Map<Long, Invoice> invoiceByBookingId = bookingIds.isEmpty()
                ? Map.of()
                : invoiceRepository.findByBookingIdIn(bookingIds)
                        .stream()
                        .collect(Collectors.toMap(
                                inv -> inv.getBooking().getId(),
                                Function.identity(),
                                (a, b) -> a
                        ));

        long totalRevenue = 0L;
        int totalBookings = 0;
        int successCount = 0;
        int otherCount = 0;

        for (Booking booking : bookings) {
            LocalDate refDate = (booking.getCreatedAt() != null)
                    ? booking.getCreatedAt().toLocalDate()
                    : booking.getCheckInDate();
            if (refDate == null || refDate.getYear() != targetYear) {
                continue;
            }

            int monthIdx = refDate.getMonthValue() - 1;
            Invoice invoice = invoiceByBookingId.get(booking.getId());
            boolean isCancelled = booking.getStatus() == BookingStatus.CANCELLED
                    || (invoice != null && "CANCELLED".equalsIgnoreCase(invoice.getPaymentStatus()));

            totalBookings++;
            if (isCancelled) {
                otherCount++;
                continue;
            }

            long amount = 0L;
            if (invoice != null && invoice.getAmount() != null) {
                amount = invoice.getAmount().longValue();
            } else if (booking.getTotalPrice() != null) {
                amount = booking.getTotalPrice().longValue();
            }

            Map<String, Object> mItem = monthlyData.get(monthIdx);
            mItem.put("revenue", ((Number) mItem.get("revenue")).longValue() + amount);
            mItem.put("bookingsCount", ((Number) mItem.get("bookingsCount")).intValue() + 1);

            totalRevenue += amount;
            if (booking.getStatus() == BookingStatus.CONFIRMED || booking.getStatus() == BookingStatus.COMPLETED) {
                successCount++;
            } else {
                otherCount++;
            }
        }

        Map<String, Object> response = new LinkedHashMap<>();
        response.put("year", targetYear);
        response.put("totalRevenue", totalRevenue);
        response.put("totalBookings", totalBookings);
        response.put("successCount", successCount);
        response.put("otherCount", otherCount);
        response.put("monthlyRevenue", monthlyData);
        return response;
    }
}
