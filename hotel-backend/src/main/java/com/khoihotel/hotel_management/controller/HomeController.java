package com.khoihotel.hotel_management.controller;

import com.khoihotel.hotel_management.dto.DestinationDTO;
import com.khoihotel.hotel_management.dto.PropertyTypeDTO;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/home")
public class HomeController {

    @GetMapping("/destinations")
    public ResponseEntity<List<DestinationDTO>> getDestinations() {
        return ResponseEntity.ok(List.of(
                new DestinationDTO("Cần Thơ", "/city-results?city=Cần Thơ", "can-tho-bg", "large"),
                new DestinationDTO("TP. Hồ Chí Minh", "/city-results?city=TP. Hồ Chí Minh", "hcm-bg", "large"),
                new DestinationDTO("Đà Nẵng", "/city-results?city=Đà Nẵng", "danang-bg", "small"),
                new DestinationDTO("Hà Nội", "/city-results?city=Hà Nội", "hanoi-bg", "small"),
                new DestinationDTO("Đà Lạt", "/city-results?city=Đà Lạt", "dalat-bg", "small")
        ));
    }

    @GetMapping("/property-types")
    public ResponseEntity<List<PropertyTypeDTO>> getPropertyTypes() {
        return ResponseEntity.ok(List.of(
                new PropertyTypeDTO("Khách sạn", "hotel-type-bg"),
                new PropertyTypeDTO("Căn hộ", "apartment-type-bg"),
                new PropertyTypeDTO("Các resort", "resort-type-bg"),
                new PropertyTypeDTO("Các biệt thự", "villa-type-bg")
        ));
    }
}
