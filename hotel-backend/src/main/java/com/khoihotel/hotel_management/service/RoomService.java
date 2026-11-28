package com.khoihotel.hotel_management.service;

import com.khoihotel.hotel_management.dto.RoomRequestDTO;
import com.khoihotel.hotel_management.dto.RoomResponseDTO;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

public interface RoomService {
    List<RoomResponseDTO> getAllRooms();
    List<RoomResponseDTO> getRoomsByCity(String cityName);
    List<RoomResponseDTO> searchRooms(String city, String keyword, String type, Double minRating);
    RoomResponseDTO getRoomById(Long id);
    Map<Long, Long> getRoomAvailability(LocalDate checkIn, LocalDate checkOut);
    RoomResponseDTO createRoom(RoomRequestDTO request);
    RoomResponseDTO updateRoom(Long id, RoomRequestDTO request);
    void deleteRoom(Long id);
}
