package com.khoihotel.hotel_management.model;

import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;

@Entity
@Table(name = "rooms")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Room {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String name;

    @Column(nullable = false)
    private String city;

    private String address;

    private String type;

    @Column(nullable = false)
    private BigDecimal price;

    @Builder.Default
    private Integer star = 4;

    @Builder.Default
    private Double rating = 5.0;

    private String imageUrl;

    @Column(columnDefinition = "TEXT")
    private String description;

    @Builder.Default
    @Column(nullable = false, columnDefinition = "INT DEFAULT 3")
    private Integer quantity = 3;
}
