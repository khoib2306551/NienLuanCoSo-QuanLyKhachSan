package com.khoihotel.hotel_management.repository;

import com.khoihotel.hotel_management.model.SupportChatMessage;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface SupportChatMessageRepository extends JpaRepository<SupportChatMessage, Long> {

    List<SupportChatMessage> findBySessionIdOrderByIdAsc(String sessionId);

    List<SupportChatMessage> findAllByOrderByIdAsc();

    @Modifying
    @Query("""
            UPDATE SupportChatMessage m
            SET m.readByAdmin = true
            WHERE m.sessionId = :sessionId AND m.sender = 'CUSTOMER' AND m.readByAdmin = false
            """)
    int markCustomerMessagesAsRead(@Param("sessionId") String sessionId);
}
