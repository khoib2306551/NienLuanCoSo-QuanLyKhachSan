package com.khoihotel.hotel_management.service.impl;

import com.khoihotel.hotel_management.dto.LoginRequest;
import com.khoihotel.hotel_management.dto.RegisterRequest;
import com.khoihotel.hotel_management.dto.UserAdminRequestDTO;
import com.khoihotel.hotel_management.dto.UserResponseDTO;
import com.khoihotel.hotel_management.exception.ApiException;
import com.khoihotel.hotel_management.model.Booking;
import com.khoihotel.hotel_management.model.User;
import com.khoihotel.hotel_management.repository.BookingRepository;
import com.khoihotel.hotel_management.repository.UserRepository;
import com.khoihotel.hotel_management.security.JwtService;
import com.khoihotel.hotel_management.service.SseService;
import com.khoihotel.hotel_management.service.UserService;
import com.khoihotel.hotel_management.dto.ChangePasswordRequest;
import jakarta.annotation.PostConstruct;
import lombok.RequiredArgsConstructor;
import org.apache.coyote.BadRequestException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.Sort;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class UserServiceImpl implements UserService {

    private final UserRepository userRepository;
    private final BookingRepository bookingRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final SseService sseService;

    @Value("${app.admin.email:admin@gmail.com}")
    private String defaultAdminEmail;

    @Value("${app.admin.password:admin123}")
    private String defaultAdminPassword;

    @PostConstruct
    public void initAdminAccount() {
        if (!userRepository.existsByEmail(defaultAdminEmail)) {
            User admin = User.builder()
                    .name("Quản trị viên")
                    .email(defaultAdminEmail)
                    .password(passwordEncoder.encode(defaultAdminPassword))
                    .phone("0900000000")
                    .role("ROLE_ADMIN")
                    .build();
            userRepository.save(admin);
        }
    }

    @Override
    @Transactional
    public UserResponseDTO register(RegisterRequest request) {
        String email = request.getEmail().trim().toLowerCase();
        if (userRepository.existsByEmail(email)) {
            throw ApiException.conflict("Email đã được sử dụng!");
        }

        User user = User.builder()
                .name(request.getName().trim())
                .email(email)
                .password(passwordEncoder.encode(request.getPassword()))
                .phone(request.getPhone().trim())
                .role("ROLE_USER")
                .build();

        User saved = userRepository.save(user);
        sseService.notifyBookingUpdateAfterCommit();
        return UserResponseDTO.fromEntity(saved);
    }

    @Override
    @Transactional(readOnly = true)
    public Map<String, Object> login(LoginRequest request) {
        String email = request.getEmail().trim().toLowerCase();
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> ApiException.unauthorized("Email hoặc mật khẩu không chính xác!"));

        if (!passwordEncoder.matches(request.getPassword(), user.getPassword())) {
            throw ApiException.unauthorized("Email hoặc mật khẩu không chính xác!");
        }

        if (Boolean.FALSE.equals(user.getActive())) {
            throw ApiException.forbidden("Tài khoản của bạn đã bị khóa. Vui lòng liên hệ Quản trị viên!");
        }

        String token = jwtService.generateToken(user);

        Map<String, Object> response = new LinkedHashMap<>();
        response.put("userId", user.getId());
        response.put("name", user.getName());
        response.put("email", user.getEmail());
        response.put("phone", user.getPhone());
        response.put("role", user.getRole());
        response.put("token", token);
        return response;
    }

    @Override
    @Transactional(readOnly = true)
    public List<UserResponseDTO> getAllUsers() {
        return userRepository.findAll(Sort.by(Sort.Direction.ASC, "id"))
                .stream()
                .map(UserResponseDTO::fromEntity)
                .toList();
    }

    @Override
    @Transactional
    public UserResponseDTO createUserByAdmin(UserAdminRequestDTO request) {
        String email = request.getEmail().trim().toLowerCase();
        if (userRepository.existsByEmail(email)) {
            throw ApiException.conflict("Email này đã được sử dụng!");
        }
        if (request.getPassword() == null || request.getPassword().trim().length() < 6) {
            throw ApiException.badRequest("Mật khẩu khởi tạo phải có ít nhất 6 ký tự.");
        }

        User newUser = User.builder()
                .name(request.getName().trim())
                .email(email)
                .phone(request.getPhone() != null ? request.getPhone().trim() : "")
                .password(passwordEncoder.encode(request.getPassword().trim()))
                .role(request.getRole() != null && !request.getRole().isBlank() ? request.getRole() : "ROLE_USER")
                .build();

        User saved = userRepository.save(newUser);
        sseService.notifyBookingUpdateAfterCommit();
        return UserResponseDTO.fromEntity(saved);
    }

    @Override
    @Transactional
    public UserResponseDTO updateUserByAdmin(Long id, UserAdminRequestDTO request) {
        User existing = userRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy tài khoản #" + id));

        String newEmail = request.getEmail().trim().toLowerCase();
        if (!newEmail.equalsIgnoreCase(existing.getEmail())) {
            if (userRepository.existsByEmail(newEmail)) {
                throw ApiException.conflict("Email mới đã tồn tại trên hệ thống!");
            }
            existing.setEmail(newEmail);
        }

        existing.setName(request.getName().trim());
        existing.setPhone(request.getPhone() != null ? request.getPhone().trim() : "");

        if (request.getRole() != null && !request.getRole().isBlank()) {
            boolean wasAdmin = "ROLE_ADMIN".equals(existing.getRole());
            boolean becomingUser = !"ROLE_ADMIN".equals(request.getRole());
            if (wasAdmin && becomingUser && userRepository.countByRole("ROLE_ADMIN") <= 1) {
                throw ApiException.badRequest("Không thể hạ quyền Quản trị viên cuối cùng của hệ thống.");
            }
            existing.setRole(request.getRole());
        }

        if (request.getPassword() != null && !request.getPassword().trim().isEmpty()) {
            if (request.getPassword().trim().length() < 6) {
                throw ApiException.badRequest("Mật khẩu mới phải có ít nhất 6 ký tự.");
            }
            existing.setPassword(passwordEncoder.encode(request.getPassword().trim()));
        }

        User updated = userRepository.save(existing);
        sseService.notifyBookingUpdateAfterCommit();
        return UserResponseDTO.fromEntity(updated);
    }

    @Override
    @Transactional
    public void deleteUserByAdmin(Long id, User currentAdmin) {
        User existing = userRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy tài khoản #" + id));

        if (currentAdmin != null && existing.getId().equals(currentAdmin.getId())) {
            throw ApiException.badRequest("Bạn không thể tự xóa tài khoản Quản trị viên đang đăng nhập.");
        }

        if ("ROLE_ADMIN".equals(existing.getRole()) && userRepository.countByRole("ROLE_ADMIN") <= 1) {
            throw ApiException.badRequest("Không thể xóa tài khoản Quản trị viên cuối cùng của hệ thống.");
        }

        List<Booking> userBookings = bookingRepository.findByUserIdOrderByCreatedAtDesc(id);
        for (Booking booking : userBookings) {
            booking.setUser(null);
        }
        bookingRepository.saveAll(userBookings);

        userRepository.delete(existing);
        sseService.notifyBookingUpdateAfterCommit();
    }

    @Override
    @Transactional
    public void changePassword(ChangePasswordRequest request, User currentUser) {
        if (currentUser == null) {
            throw ApiException.unauthorized("Vui lòng đăng nhập để đổi mật khẩu.");
        }
        User user = userRepository.findById(currentUser.getId())
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy tài khoản."));

        if (!passwordEncoder.matches(request.getCurrentPassword(), user.getPassword())) {
            throw ApiException.badRequest("Mật khẩu hiện tại không chính xác!");
        }
        if (passwordEncoder.matches(request.getNewPassword(), user.getPassword())) {
            throw ApiException.badRequest("Mật khẩu mới không được trùng với mật khẩu hiện tại.");
        }

        user.setPassword(passwordEncoder.encode(request.getNewPassword()));
        userRepository.save(user);
    }

    @Override
    @Transactional
    public UserResponseDTO toggleUserLock(Long id, User currentAdmin) {
        User existing = userRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy tài khoản #" + id));

        if (currentAdmin != null && existing.getId().equals(currentAdmin.getId())) {
            throw ApiException.badRequest("Bạn không thể tự khóa tài khoản đang đăng nhập.");
        }

        boolean currentlyActive = !Boolean.FALSE.equals(existing.getActive());
        if (currentlyActive && "ROLE_ADMIN".equals(existing.getRole())
                && userRepository.countByRole("ROLE_ADMIN") <= 1) {
            throw ApiException.badRequest("Không thể khóa Quản trị viên cuối cùng của hệ thống.");
        }

        existing.setActive(!currentlyActive);
        User updated = userRepository.save(existing);
        sseService.notifyBookingUpdateAfterCommit();
        return UserResponseDTO.fromEntity(updated);
    }

    @Override
    @Transactional
    public UserResponseDTO updateMyProfile(User currentUser, String name, String phone) {
        if (currentUser == null) {
            throw ApiException.unauthorized("Vui lòng đăng nhập lại.");
        }
        User user = userRepository.findById(currentUser.getId()).orElseThrow(() -> ApiException.notFound("Không tìm thấy tài khoản."));
        if (name != null && !name.isBlank()) {
            user.setName(name.trim());
        }
        if (phone != null) {
            user.setPhone(phone.trim());
        }
        return UserResponseDTO.fromEntity(userRepository.save(user));
    }
}
