package com.khoihotel.hotel_management.repository;

import com.khoihotel.hotel_management.model.Room;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface RoomRepository extends JpaRepository<Room, Long> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT r FROM Room r WHERE r.id = :id")
    Optional<Room> findByIdForUpdate(@Param("id") Long id);

    List<Room> findByCityContainingIgnoreCase(String city);

    @Query("""
            SELECT r FROM Room r
            WHERE (:city IS NULL OR LOWER(r.city) LIKE LOWER(CONCAT('%', :city, '%')))
              AND (:keyword IS NULL OR LOWER(r.name) LIKE LOWER(CONCAT('%', :keyword, '%'))
                   OR LOWER(COALESCE(r.description, '')) LIKE LOWER(CONCAT('%', :keyword, '%')))
              AND (:type IS NULL OR LOWER(COALESCE(r.type, '')) = LOWER(:type))
              AND (:minRating IS NULL OR COALESCE(r.rating, 0.0) >= :minRating)
            ORDER BY r.id ASC
            """)
    List<Room> searchRooms(
            @Param("city") String city,
            @Param("keyword") String keyword,
            @Param("type") String type,
            @Param("minRating") Double minRating
    );
}
