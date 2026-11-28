package com.khoihotel.hotel_management.service.impl;

import com.khoihotel.hotel_management.dto.RoomRequestDTO;
import com.khoihotel.hotel_management.dto.RoomResponseDTO;
import com.khoihotel.hotel_management.exception.ApiException;
import com.khoihotel.hotel_management.model.BookingStatus;
import com.khoihotel.hotel_management.model.Room;
import com.khoihotel.hotel_management.repository.BookingRepository;
import com.khoihotel.hotel_management.repository.RoomRepository;
import com.khoihotel.hotel_management.service.RoomService;
import com.khoihotel.hotel_management.service.SseService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class RoomServiceImpl implements RoomService {

    private static final List<BookingStatus> ACTIVE_BOOKING_STATUSES =
            List.of(BookingStatus.CONFIRMED, BookingStatus.PENDING);

    private final RoomRepository roomRepository;
    private final BookingRepository bookingRepository;
    private final SseService sseService;

    @Override
    @Transactional(readOnly = true)
    public List<RoomResponseDTO> getAllRooms() {
        return roomRepository.findAll(Sort.by(Sort.Direction.ASC, "id"))
                .stream()
                .map(RoomResponseDTO::fromEntity)
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public List<RoomResponseDTO> getRoomsByCity(String cityName) {
        if (cityName == null || cityName.isBlank()) {
            return getAllRooms();
        }
        String cleanCity = normalizeCity(cityName);
        return roomRepository.findByCityContainingIgnoreCase(cleanCity)
                .stream()
                .map(RoomResponseDTO::fromEntity)
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public List<RoomResponseDTO> searchRooms(String city, String keyword, String type, Double minRating) {
        String cleanCity = (city != null && !city.isBlank()) ? normalizeCity(city) : null;
        String cleanKeyword = (keyword != null && !keyword.isBlank()) ? keyword.trim() : null;
        String cleanType = (type != null && !type.isBlank()) ? type.trim() : null;

        return roomRepository.searchRooms(cleanCity, cleanKeyword, cleanType, minRating)
                .stream()
                .map(RoomResponseDTO::fromEntity)
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public RoomResponseDTO getRoomById(Long id) {
        Room room = roomRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy phòng với mã ID: " + id));
        return RoomResponseDTO.fromEntity(room);
    }

    @Override
    @Transactional(readOnly = true)
    public Map<Long, Long> getRoomAvailability(LocalDate checkIn, LocalDate checkOut) {
        LocalDate start = (checkIn != null) ? checkIn : LocalDate.now();
        LocalDate end = (checkOut != null && checkOut.isAfter(start)) ? checkOut : start.plusDays(1);

        List<Object[]> grouped = bookingRepository.countActiveBookingsGroupedByRoom(
                start, end, ACTIVE_BOOKING_STATUSES);

        Map<Long, Long> bookedCounts = new HashMap<>();
        for (Object[] row : grouped) {
            Long roomId = ((Number) row[0]).longValue();
            Long count = ((Number) row[1]).longValue();
            bookedCounts.put(roomId, count);
        }
        return bookedCounts;
    }

    @Override
    @Transactional
    public RoomResponseDTO createRoom(RoomRequestDTO request) {
        Room room = Room.builder()
                .name(request.getName().trim())
                .city(request.getCity().trim())
                .address(request.getAddress() != null ? request.getAddress().trim() : "")
                .type(request.getType().trim())
                .price(request.getPrice())
                .star(request.getStar() != null ? request.getStar() : 4)
                .rating(request.getRating() != null ? request.getRating() : 5.0)
                .quantity(request.getQuantity() != null ? request.getQuantity() : 3)
                .imageUrl(request.getImageUrl() != null ? request.getImageUrl().trim() : "")
                .description(request.getDescription() != null ? request.getDescription().trim() : "")
                .build();

        Room saved = roomRepository.save(room);
        sseService.notifyBookingUpdateAfterCommit();
        return RoomResponseDTO.fromEntity(saved);
    }

    @Override
    @Transactional
    public RoomResponseDTO updateRoom(Long id, RoomRequestDTO request) {
        Room existing = roomRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy phòng với mã ID: " + id));

        existing.setName(request.getName().trim());
        existing.setCity(request.getCity().trim());
        existing.setAddress(request.getAddress() != null ? request.getAddress().trim() : "");
        existing.setType(request.getType().trim());
        existing.setPrice(request.getPrice());
        existing.setStar(request.getStar() != null ? request.getStar() : existing.getStar());
        existing.setRating(request.getRating() != null ? request.getRating() : existing.getRating());
        existing.setQuantity(request.getQuantity() != null ? request.getQuantity() : existing.getQuantity());
        existing.setImageUrl(request.getImageUrl() != null ? request.getImageUrl().trim() : "");
        existing.setDescription(request.getDescription() != null ? request.getDescription().trim() : "");

        Room updated = roomRepository.save(existing);
        sseService.notifyBookingUpdateAfterCommit();
        return RoomResponseDTO.fromEntity(updated);
    }

    @Override
    @Transactional
    public void deleteRoom(Long id) {
        Room existing = roomRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy phòng với mã ID: " + id));

        if (bookingRepository.existsByRoomId(id)) {
            throw ApiException.conflict("Không thể xóa phòng này vì đang có đơn đặt phòng liên kết.");
        }

        roomRepository.delete(existing);
        sseService.notifyBookingUpdateAfterCommit();
    }

    private String normalizeCity(String cityName) {
        return switch (cityName.toLowerCase().trim()) {
            case "can-tho", "can tho", "cần thơ" -> "Cần Thơ";
            case "tp-hcm", "tphcm", "hcm", "ho-chi-minh", "tp. hồ chí minh", "hồ chí minh", "sài gòn", "sai gon" -> "TP. Hồ Chí Minh";
            case "da-nang", "da nang", "đà nẵng" -> "Đà Nẵng";
            case "hanoi", "ha-noi", "ha noi", "hà nội" -> "Hà Nội";
            case "da-lat", "da lat", "đà lạt" -> "Đà Lạt";
            case "vung-tau", "vung tau", "vũng tàu" -> "Vũng Tàu";
            default -> cityName.trim();
        };
    }
}
