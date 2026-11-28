package com.khoihotel.hotel_management.repository;

import com.khoihotel.hotel_management.model.Invoice;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

@Repository
public interface InvoiceRepository extends JpaRepository<Invoice, Long> {
    Optional<Invoice> findByBookingId(Long bookingId);

    @Query("SELECT i FROM Invoice i JOIN FETCH i.booking WHERE i.booking.id IN :bookingIds")
    List<Invoice> findByBookingIdIn(@Param("bookingIds") Collection<Long> bookingIds);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("DELETE FROM Invoice i WHERE i.booking.id = :bookingId")
    void deleteByBookingId(@Param("bookingId") Long bookingId);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("DELETE FROM Invoice i WHERE i.booking.id IN :bookingIds")
    void deleteByBookingIdIn(@Param("bookingIds") Collection<Long> bookingIds);
}