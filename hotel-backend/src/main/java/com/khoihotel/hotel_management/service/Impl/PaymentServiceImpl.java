package com.khoihotel.hotel_management.service.impl;

import com.khoihotel.hotel_management.dto.InvoiceResponse;
import com.khoihotel.hotel_management.dto.PaymentRequest;
import com.khoihotel.hotel_management.exception.ApiException;
import com.khoihotel.hotel_management.model.Booking;
import com.khoihotel.hotel_management.model.BookingStatus;
import com.khoihotel.hotel_management.model.Invoice;
import com.khoihotel.hotel_management.model.Room;
import com.khoihotel.hotel_management.model.User;
import com.khoihotel.hotel_management.repository.BookingRepository;
import com.khoihotel.hotel_management.repository.InvoiceRepository;
import com.khoihotel.hotel_management.repository.RoomRepository;
import com.khoihotel.hotel_management.service.PaymentService;
import com.khoihotel.hotel_management.service.PricingService;
import com.khoihotel.hotel_management.service.SseService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class PaymentServiceImpl implements PaymentService {

    private static final List<BookingStatus> ACTIVE_BOOKING_STATUSES =
            List.of(BookingStatus.CONFIRMED, BookingStatus.PENDING);

    private final InvoiceRepository invoiceRepository;
    private final BookingRepository bookingRepository;
    private final RoomRepository roomRepository;
    private final PricingService pricingService;
    private final SseService sseService;

    @Override
    @Transactional
    public InvoiceResponse processPayment(PaymentRequest request, User currentUser) {
        if (currentUser == null) {
            throw ApiException.unauthorized("Bạn cần đăng nhập tài khoản trước khi đặt phòng và thanh toán!");
        }

        Booking booking;
        Room lockedRoom;
        BigDecimal serverComputedTotal;

        if (request.getBookingId() != null) {
            booking = bookingRepository.findById(request.getBookingId())
                    .orElseThrow(() -> ApiException.notFound("Không tìm thấy đơn đặt phòng #" + request.getBookingId()));

            assertOwnerOrAdmin(booking, currentUser);

            if (booking.getStatus() == BookingStatus.CANCELLED) {
                throw ApiException.badRequest("Không thể thanh toán cho đơn đặt phòng đã bị hủy.");
            }

            Invoice existingInvoice = invoiceRepository.findByBookingId(booking.getId()).orElse(null);
            if (existingInvoice != null && "PAID".equalsIgnoreCase(existingInvoice.getPaymentStatus())) {
                throw ApiException.conflict("Đơn đặt phòng #" + booking.getId() + " đã được thanh toán trước đó.");
            }

            lockedRoom = roomRepository.findByIdForUpdate(booking.getRoom().getId())
                    .orElseThrow(() -> ApiException.notFound("Không tìm thấy phòng liên kết."));

            serverComputedTotal = pricingService.calculateFinalPayableAmount(
                    lockedRoom, booking.getCheckInDate(), booking.getCheckOutDate(), request.getPromoCode());
            booking.setTotalPrice(serverComputedTotal);
        } else {
            if (request.getRoomId() == null) {
                throw ApiException.badRequest("Thiếu thông tin phòng (roomId) hoặc mã đặt phòng (bookingId).");
            }
            if (request.getCheckInDate() == null || request.getCheckOutDate() == null) {
                throw ApiException.badRequest("Vui lòng chọn đầy đủ ngày nhận phòng và ngày trả phòng.");
            }
            if (request.getCheckInDate().isBefore(LocalDate.now())) {
                throw ApiException.badRequest("Ngày nhận phòng không được nhỏ hơn ngày hôm nay.");
            }
            if (request.getCheckOutDate().isBefore(request.getCheckInDate())) {
                throw ApiException.badRequest("Ngày trả phòng không được nhỏ hơn ngày nhận phòng.");
            }

            // Khóa bi quan trên Room chống overbooking khi nhiều yêu cầu thanh toán đồng thời
            lockedRoom = roomRepository.findByIdForUpdate(request.getRoomId())
                    .orElseThrow(() -> ApiException.notFound("Không tìm thấy phòng #" + request.getRoomId()));

            serverComputedTotal = pricingService.calculateFinalPayableAmount(
                    lockedRoom, request.getCheckInDate(), request.getCheckOutDate(), request.getPromoCode());

            booking = Booking.builder()
                    .room(lockedRoom)
                    .user(currentUser)
                    .customerName(request.getCustomerName().trim())
                    .customerEmail(request.getCustomerEmail().trim())
                    .customerPhone(request.getCustomerPhone().trim())
                    .specialRequests(request.getSpecialRequests() != null ? request.getSpecialRequests().trim() : null)
                    .checkInDate(request.getCheckInDate())
                    .checkOutDate(request.getCheckOutDate())
                    .totalPrice(serverComputedTotal)
                    .status(BookingStatus.PENDING)
                    .build();
        }

        // Kiểm tra tồn kho phòng động theo room.getQuantity()
        if (booking.getStatus() != BookingStatus.CONFIRMED) {
            int maxRooms = (lockedRoom.getQuantity() != null && lockedRoom.getQuantity() > 0)
                    ? lockedRoom.getQuantity() : 3;
            LocalDate effectiveCheckOut = booking.getCheckOutDate().isEqual(booking.getCheckInDate())
                    ? booking.getCheckInDate().plusDays(1)
                    : booking.getCheckOutDate();
            long conflicting = bookingRepository.countConflictingBookings(
                    lockedRoom.getId(),
                    booking.getCheckInDate(),
                    effectiveCheckOut,
                    ACTIVE_BOOKING_STATUSES,
                    booking.getId()
            );
            if (conflicting >= maxRooms) {
                throw ApiException.conflict(
                        "Rất tiếc! Phòng \"" + lockedRoom.getName() + "\" đã hết chỗ trong khoảng " +
                                booking.getCheckInDate() + " đến " + booking.getCheckOutDate() + "."
                );
            }
            booking.setStatus(BookingStatus.CONFIRMED);
        }

        booking = bookingRepository.save(booking);

        Invoice invoice = invoiceRepository.findByBookingId(booking.getId()).orElse(new Invoice());
        invoice.setBooking(booking);
        if (invoice.getTransactionCode() == null || invoice.getTransactionCode().isBlank()) {
            invoice.setTransactionCode("GC-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase());
        }
        invoice.setPaymentMethod(request.getPaymentMethod());
        // Luôn sử dụng tổng tiền do Server tự tính (chống thao túng giá từ Client)
        invoice.setAmount(serverComputedTotal);
        invoice.setPaymentStatus(
                "PAY_AT_HOTEL".equalsIgnoreCase(request.getPaymentMethod()) ? "PENDING_AT_HOTEL" : "PAID"
        );
        invoice.setCustomerName(request.getCustomerName().trim());
        invoice.setCustomerPhone(request.getCustomerPhone().trim());
        invoice.setCustomerEmail(request.getCustomerEmail().trim());
        invoice.setSpecialRequests(request.getSpecialRequests() != null ? request.getSpecialRequests().trim() : null);
        invoice.setPaymentDate(LocalDateTime.now());

        Invoice savedInvoice = invoiceRepository.save(invoice);
        sseService.notifyBookingUpdateAfterCommit();
        return InvoiceResponse.fromEntity(savedInvoice);
    }

    @Override
    @Transactional(readOnly = true)
    public InvoiceResponse getInvoiceByBookingId(Long bookingId, User currentUser) {
        Invoice invoice = invoiceRepository.findByBookingId(bookingId)
                .orElseThrow(() -> ApiException.notFound("Chưa có hóa đơn cho đơn đặt phòng #" + bookingId));
        assertOwnerOrAdmin(invoice.getBooking(), currentUser);
        return InvoiceResponse.fromEntity(invoice);
    }

    private void assertOwnerOrAdmin(Booking booking, User currentUser) {
        if (currentUser == null) {
            throw ApiException.unauthorized("Vui lòng đăng nhập để thực hiện thao tác này.");
        }
        boolean isAdmin = "ROLE_ADMIN".equals(currentUser.getRole()) || "ADMIN".equals(currentUser.getRole());
        if (isAdmin) {
            return;
        }
        if (booking.getUser() == null || !booking.getUser().getId().equals(currentUser.getId())) {
            throw ApiException.forbidden("Bạn không có quyền truy cập hóa đơn của người dùng khác.");
        }
    }
}
