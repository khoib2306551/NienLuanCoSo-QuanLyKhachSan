package com.khoihotel.hotel_management.model;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "support_chat_messages")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class SupportChatMessage {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "session_id", nullable = false)
    private String sessionId;

    @Column(name = "customer_name", nullable = false)
    private String customerName;

    @Column(name = "sender", nullable = false, length = 50)
    private String sender;

    @Column(name = "message_text", nullable = false, columnDefinition = "TEXT")
    private String messageText;

    @Column(name = "time_label", nullable = false, length = 50)
    private String timeLabel;

    @Builder.Default
    @Column(name = "is_read_by_admin", nullable = false)
    private Boolean readByAdmin = false;

    @Column(name = "created_at")
    private LocalDateTime createdAt;

    @PrePersist
    protected void onCreate() {
        if (this.createdAt == null) {
            this.createdAt = LocalDateTime.now();
        }
        if (this.readByAdmin == null) {
            this.readByAdmin = false;
        }
    }
}
