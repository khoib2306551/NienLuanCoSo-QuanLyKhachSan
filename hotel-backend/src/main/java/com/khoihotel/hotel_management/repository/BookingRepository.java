package com.khoihotel.hotel_management.repository;

import com.khoihotel.hotel_management.model.Booking;
import com.khoihotel.hotel_management.model.BookingStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.Collection;
import java.util.List;

@Repository
public interface BookingRepository extends JpaRepository<Booking, Long> {

    @Query("SELECT b FROM Booking b JOIN FETCH b.room LEFT JOIN FETCH b.user ORDER BY b.id DESC")
    List<Booking> findAllWithRoomOrderByIdDesc();

    @Query("SELECT b FROM Booking b JOIN FETCH b.room WHERE b.user.id = :userId ORDER BY b.createdAt DESC")
    List<Booking> findByUserIdWithRoomOrderByCreatedAtDesc(@Param("userId") Long userId);

    List<Booking> findByUserIdOrderByCreatedAtDesc(Long userId);

    boolean existsByRoomId(Long roomId);

    List<Booking> findByStatus(BookingStatus status);

    @Query("SELECT COUNT(b) FROM Booking b " +
            "WHERE b.room.id = :roomId " +
            "AND b.status IN :activeStatuses " +
            "AND b.checkInDate < :checkOut " +
            "AND (b.checkOutDate > :checkIn " +
            "OR (b.checkOutDate = b.checkInDate AND b.checkInDate >= :checkIn)) " +
            "AND (:excludeBookingId IS NULL OR b.id <> :excludeBookingId)")
    long countConflictingBookings(
            @Param("roomId") Long roomId,
            @Param("checkIn") LocalDate checkIn,
            @Param("checkOut") LocalDate checkOut,
            @Param("activeStatuses") Collection<BookingStatus> activeStatuses,
            @Param("excludeBookingId") Long excludeBookingId
    );

    @Query("SELECT b.room.id, COUNT(b) FROM Booking b " +
            "WHERE b.status IN :activeStatuses " +
            "AND b.checkInDate < :checkOut " +
            "AND (b.checkOutDate > :checkIn " +
            "OR (b.checkOutDate = b.checkInDate AND b.checkInDate >= :checkIn)) " +
            "GROUP BY b.room.id")
    List<Object[]> countActiveBookingsGroupedByRoom(
            @Param("checkIn") LocalDate checkIn,
            @Param("checkOut") LocalDate checkOut,
            @Param("activeStatuses") Collection<BookingStatus> activeStatuses
    );

    @Modifying
    @Query("UPDATE Booking b " +
            "SET b.status = com.khoihotel.hotel_management.model.BookingStatus.COMPLETED " +
            "WHERE b.checkOutDate < :today " +
            "AND b.status = com.khoihotel.hotel_management.model.BookingStatus.CONFIRMED " +
            "AND EXISTS (SELECT i FROM Invoice i WHERE i.booking = b AND i.paymentStatus = 'PAID')")
    int markExpiredBookingsCompleted(@Param("today") LocalDate today);
}