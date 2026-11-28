package com.khoihotel.hotel_management.service.impl;

import com.khoihotel.hotel_management.dto.BookingRequestDTO;
import com.khoihotel.hotel_management.dto.BookingResponseDTO;
import com.khoihotel.hotel_management.exception.ApiException;
import com.khoihotel.hotel_management.model.Booking;
import com.khoihotel.hotel_management.model.BookingStatus;
import com.khoihotel.hotel_management.model.Invoice;
import com.khoihotel.hotel_management.model.Room;
import com.khoihotel.hotel_management.model.User;
import com.khoihotel.hotel_management.repository.BookingRepository;
import com.khoihotel.hotel_management.repository.InvoiceRepository;
import com.khoihotel.hotel_management.repository.RoomRepository;
import com.khoihotel.hotel_management.service.BookingService;
import com.khoihotel.hotel_management.service.PricingService;
import com.khoihotel.hotel_management.service.SseService;
import lombok.RequiredArgsConstructor;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class BookingServiceImpl implements BookingService {

    private static final List<BookingStatus> ACTIVE_BOOKING_STATUSES =
            List.of(BookingStatus.CONFIRMED, BookingStatus.PENDING);

    private final BookingRepository bookingRepository;
    private final RoomRepository roomRepository;
    private final InvoiceRepository invoiceRepository;
    private final PricingService pricingService;
    private final SseService sseService;

    @Override
    @Transactional
    public BookingResponseDTO createBooking(BookingRequestDTO request, User currentUser) {
        if (currentUser == null) {
            throw ApiException.unauthorized("Vui lòng đăng nhập tài khoản để đặt phòng!");
        }
        if (request.getCheckInDate().isBefore(LocalDate.now())) {
            throw ApiException.badRequest("Ngày nhận phòng không được nhỏ hơn ngày hôm nay.");
        }
        if (!request.getCheckOutDate().isAfter(request.getCheckInDate())) {
            throw ApiException.badRequest("Ngày trả phòng phải sau ngày nhận phòng ít nhất 1 ngày.");
        }

        // Khóa bi quan PESSIMISTIC_WRITE trên bản ghi Room để ngăn race condition (overbooking)
        Room room = roomRepository.findByIdForUpdate(request.getRoomId())
                .orElseThrow(() -> ApiException.notFound("Phòng không tồn tại: " + request.getRoomId()));

        int maxRooms = (room.getQuantity() != null && room.getQuantity() > 0) ? room.getQuantity() : 3;
        long overlapping = bookingRepository.countConflictingBookings(
                room.getId(),
                request.getCheckInDate(),
                request.getCheckOutDate(),
                ACTIVE_BOOKING_STATUSES,
                null
        );

        if (overlapping >= maxRooms) {
            throw ApiException.conflict(
                    "Rất tiếc, phòng \"" + room.getName() + "\" đã hết chỗ trong khoảng " +
                            request.getCheckInDate() + " đến " + request.getCheckOutDate() + "."
            );
        }

        BigDecimal totalPrice = pricingService.calculateRoomSubtotal(
                room, request.getCheckInDate(), request.getCheckOutDate());

        Booking booking = Booking.builder()
                .room(room)
                .user(currentUser)
                .customerName(request.getCustomerName().trim())
                .customerEmail(request.getCustomerEmail().trim())
                .customerPhone(request.getCustomerPhone().trim())
                .checkInDate(request.getCheckInDate())
                .checkOutDate(request.getCheckOutDate())
                .numGuests(request.getNumGuests() != null ? request.getNumGuests() : 2)
                .totalPrice(totalPrice)
                .status(BookingStatus.CONFIRMED)
                .specialRequests(request.getSpecialRequests() != null ? request.getSpecialRequests().trim() : null)
                .build();

        Booking saved = bookingRepository.save(booking);
        sseService.notifyBookingUpdateAfterCommit();
        return mapToDTO(saved, null);
    }

    @Override
    @Transactional(readOnly = true)
    public BookingResponseDTO getBookingById(Long id, User currentUser) {
        Booking booking = bookingRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy đơn đặt phòng #" + id));
        assertOwnerOrAdmin(booking, currentUser);
        Invoice invoice = invoiceRepository.findByBookingId(booking.getId()).orElse(null);
        return mapToDTO(booking, invoice);
    }

    @Override
    @Transactional(readOnly = true)
    public List<BookingResponseDTO> getBookingsByUserId(Long userId, User currentUser) {
        if (currentUser == null) {
            throw ApiException.unauthorized("Vui lòng đăng nhập để xem đơn đặt phòng.");
        }
        if (!isAdmin(currentUser) && !currentUser.getId().equals(userId)) {
            throw ApiException.forbidden("Bạn không có quyền xem đơn đặt phòng của người dùng khác.");
        }

        List<Booking> bookings = bookingRepository.findByUserIdWithRoomOrderByCreatedAtDesc(userId);
        return mapListWithInvoices(bookings);
    }

    @Override
    @Transactional(readOnly = true)
    public List<BookingResponseDTO> getAllBookings() {
        List<Booking> bookings = bookingRepository.findAllWithRoomOrderByIdDesc();
        return mapListWithInvoices(bookings);
    }

    @Override
    @Transactional
    public BookingResponseDTO cancelBooking(Long id, User currentUser) {
        Booking booking = bookingRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy đơn đặt phòng #" + id));
        assertOwnerOrAdmin(booking, currentUser);

        if (booking.getStatus() == BookingStatus.COMPLETED) {
            throw ApiException.badRequest("Đơn đặt phòng đã hoàn thành, không thể hủy.");
        }
        if (booking.getStatus() == BookingStatus.CANCELLED) {
            throw ApiException.badRequest("Đơn đặt phòng này đã được hủy trước đó.");
        }

        booking.setStatus(BookingStatus.CANCELLED);
        bookingRepository.save(booking);

        Invoice invoice = invoiceRepository.findByBookingId(booking.getId()).orElse(null);
        if (invoice != null) {
            invoice.setPaymentStatus("CANCELLED");
            invoiceRepository.save(invoice);
        }

        sseService.notifyBookingUpdateAfterCommit();
        return mapToDTO(booking, invoice);
    }

    @Override
    @Transactional
    public BookingResponseDTO updateBookingStatus(Long id, String rawStatus) {
        Booking booking = bookingRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy đơn đặt phòng #" + id));

        BookingStatus newStatus;
        try {
            newStatus = BookingStatus.valueOf(rawStatus.trim().toUpperCase());
        } catch (IllegalArgumentException e) {
            throw ApiException.badRequest("Trạng thái đơn không hợp lệ: " + rawStatus);
        }

        BookingStatus currentStatus = booking.getStatus();
        if (currentStatus == newStatus) {
            Invoice inv = invoiceRepository.findByBookingId(booking.getId()).orElse(null);
            return mapToDTO(booking, inv);
        }

        // Chặn luồng chuyển trạng thái bất hợp lệ
        if (currentStatus == BookingStatus.COMPLETED && newStatus == BookingStatus.CANCELLED) {
            throw ApiException.badRequest("Không thể hủy đơn đặt phòng đã hoàn thành.");
        }

        // Nếu khôi phục từ CANCELLED sang CONFIRMED/PENDING: khóa phòng & kiểm tra lại trùng lịch
        if (currentStatus == BookingStatus.CANCELLED && ACTIVE_BOOKING_STATUSES.contains(newStatus)) {
            Room room = roomRepository.findByIdForUpdate(booking.getRoom().getId())
                    .orElseThrow(() -> ApiException.notFound("Không tìm thấy phòng liên kết."));
            int maxRooms = (room.getQuantity() != null && room.getQuantity() > 0) ? room.getQuantity() : 3;
            long overlapping = bookingRepository.countConflictingBookings(
                    room.getId(),
                    booking.getCheckInDate(),
                    booking.getCheckOutDate(),
                    ACTIVE_BOOKING_STATUSES,
                    booking.getId()
            );
            if (overlapping >= maxRooms) {
                throw ApiException.conflict(
                        "Không thể khôi phục đơn #" + id + " vì phòng đã kín (" + overlapping + "/" + maxRooms + ")."
                );
            }
        }

        booking.setStatus(newStatus);
        bookingRepository.save(booking);

        Invoice invoice = invoiceRepository.findByBookingId(booking.getId()).orElse(null);
        if (invoice != null) {
            if (newStatus == BookingStatus.CANCELLED) {
                invoice.setPaymentStatus("CANCELLED");
                invoiceRepository.save(invoice);
            } else if ("CANCELLED".equals(invoice.getPaymentStatus())) {
                invoice.setPaymentStatus(
                        "PAY_AT_HOTEL".equalsIgnoreCase(invoice.getPaymentMethod()) ? "PENDING_AT_HOTEL" : "PAID"
                );
                invoiceRepository.save(invoice);
            }
        }

        sseService.notifyBookingUpdateAfterCommit();
        return mapToDTO(booking, invoice);
    }

    @Override
    @Transactional
    public BookingResponseDTO markAsPaid(Long id) {
        Booking booking = bookingRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy đơn đặt phòng #" + id));

        if (booking.getStatus() == BookingStatus.CANCELLED) {
            throw ApiException.badRequest("Không thể xác nhận thu tiền cho đơn đã hủy.");
        }

        Invoice invoice = invoiceRepository.findByBookingId(booking.getId()).orElse(null);
        if (invoice != null && "PAID".equalsIgnoreCase(invoice.getPaymentStatus())) {
            throw ApiException.badRequest("Đơn đặt phòng này đã được thanh toán trước đó.");
        }

        if (invoice == null) {
            invoice = Invoice.builder()
                    .booking(booking)
                    .transactionCode("GC-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase())
                    .paymentMethod("PAY_AT_HOTEL")
                    .amount(booking.getTotalPrice())
                    .customerName(booking.getCustomerName())
                    .customerPhone(booking.getCustomerPhone())
                    .customerEmail(booking.getCustomerEmail())
                    .specialRequests(booking.getSpecialRequests())
                    .build();
        }
        invoice.setPaymentStatus("PAID");
        invoice.setPaymentDate(LocalDateTime.now());
        invoiceRepository.save(invoice);

        sseService.notifyBookingUpdateAfterCommit();
        return mapToDTO(booking, invoice);
    }

    @Override
    @Transactional
    public void deleteBooking(Long id) {
        Booking booking = bookingRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy đơn đặt phòng #" + id));

        invoiceRepository.deleteByBookingId(id);
        bookingRepository.delete(booking);
        sseService.notifyBookingUpdateAfterCommit();
    }

    @Override
    @Transactional
    public int deleteAllCancelledBookings() {
        List<Booking> cancelled = bookingRepository.findByStatus(BookingStatus.CANCELLED);
        if (cancelled.isEmpty()) {
            return 0;
        }
        List<Long> ids = cancelled.stream().map(Booking::getId).toList();
        invoiceRepository.deleteByBookingIdIn(ids);
        bookingRepository.deleteAllInBatch(cancelled);
        sseService.notifyBookingUpdateAfterCommit();
        return cancelled.size();
    }

    @Override
    @Transactional
    @Scheduled(cron = "0 5 0 * * *")
    public int autoCompleteExpiredBookings() {
        int updated = bookingRepository.markExpiredBookingsCompleted(LocalDate.now());
        if (updated > 0) {
            sseService.notifyBookingUpdateAfterCommit();
        }
        return updated;
    }

    private List<BookingResponseDTO> mapListWithInvoices(List<Booking> bookings) {
        if (bookings.isEmpty()) {
            return List.of();
        }
        List<Long> bookingIds = bookings.stream().map(Booking::getId).toList();
        Map<Long, Invoice> invoiceByBookingId = invoiceRepository.findByBookingIdIn(bookingIds)
                .stream()
                .collect(Collectors.toMap(
                        inv -> inv.getBooking().getId(),
                        Function.identity(),
                        (a, b) -> a
                ));

        return bookings.stream()
                .map(b -> mapToDTO(b, invoiceByBookingId.get(b.getId())))
                .toList();
    }

    private BookingResponseDTO mapToDTO(Booking booking, Invoice invoice) {
        Room room = booking.getRoom();
        return BookingResponseDTO.builder()
                .id(booking.getId())
                .roomId(room != null ? room.getId() : null)
                .roomName(room != null ? room.getName() : null)
                .city(room != null ? room.getCity() : null)
                .imageUrl(room != null ? room.getImageUrl() : null)
                .pricePerNight(room != null ? room.getPrice() : null)
                .customerName(booking.getCustomerName())
                .customerEmail(booking.getCustomerEmail())
                .customerPhone(booking.getCustomerPhone())
                .checkInDate(booking.getCheckInDate())
                .checkOutDate(booking.getCheckOutDate())
                .numGuests(booking.getNumGuests())
                .totalPrice(booking.getTotalPrice())
                .status(booking.getStatus())
                .specialRequests(booking.getSpecialRequests())
                .createdAt(booking.getCreatedAt())
                .invoiceId(invoice != null ? invoice.getId() : null)
                .transactionCode(invoice != null ? invoice.getTransactionCode() : null)
                .paymentMethod(invoice != null ? invoice.getPaymentMethod() : null)
                .paymentStatus(invoice != null ? invoice.getPaymentStatus() : null)
                .paymentDate(invoice != null ? invoice.getPaymentDate() : null)
                .build();
    }

    private boolean isAdmin(User user) {
        return user != null && ("ROLE_ADMIN".equals(user.getRole()) || "ADMIN".equals(user.getRole()));
    }

    private void assertOwnerOrAdmin(Booking booking, User currentUser) {
        if (currentUser == null) {
            throw ApiException.unauthorized("Vui lòng đăng nhập để thực hiện thao tác này.");
        }
        if (isAdmin(currentUser)) {
            return;
        }
        if (booking.getUser() == null || !booking.getUser().getId().equals(currentUser.getId())) {
            throw ApiException.forbidden("Bạn không có quyền truy cập đơn đặt phòng của người khác.");
        }
    }
}
