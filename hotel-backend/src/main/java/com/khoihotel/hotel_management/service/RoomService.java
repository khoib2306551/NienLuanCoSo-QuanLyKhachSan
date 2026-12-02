package com.khoihotel.hotel_management.service;

import com.khoihotel.hotel_management.dto.RoomRequest;
import com.khoihotel.hotel_management.dto.RoomResponse;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

public interface RoomService {
    List<RoomResponse> getAllRooms();
    List<RoomResponse> getRoomsByCity(String cityName);
    List<RoomResponse> searchRooms(String city, String keyword, String type, Double minRating);
    RoomResponse getRoomById(Long id);
    Map<Long, Long> getRoomAvailability(LocalDate checkIn, LocalDate checkOut);
    RoomResponse createRoom(RoomRequest request);
    RoomResponse updateRoom(Long id, RoomRequest request);
    void deleteRoom(Long id);
}
