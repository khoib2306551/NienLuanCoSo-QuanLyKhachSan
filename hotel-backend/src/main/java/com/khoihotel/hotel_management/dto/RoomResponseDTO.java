package com.khoihotel.hotel_management.dto;

import com.khoihotel.hotel_management.model.Room;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class RoomResponseDTO {
    private Long id;
    private String name;
    private String city;
    private String address;
    private String type;
    private BigDecimal price;
    private Integer star;
    private Double rating;
    private String imageUrl;
    private String description;
    private Integer quantity;

    public static RoomResponseDTO fromEntity(Room room) {
        return RoomResponseDTO.builder()
                .id(room.getId())
                .name(room.getName())
                .city(room.getCity())
                .address(room.getAddress())
                .type(room.getType())
                .price(room.getPrice())
                .star(room.getStar())
                .rating(room.getRating())
                .imageUrl(room.getImageUrl())
                .description(room.getDescription())
                .quantity(room.getQuantity())
                .build();
    }
}
