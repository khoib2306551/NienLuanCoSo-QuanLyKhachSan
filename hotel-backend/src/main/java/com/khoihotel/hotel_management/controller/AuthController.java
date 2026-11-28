package com.khoihotel.hotel_management.controller;

import com.khoihotel.hotel_management.dto.ChangePasswordRequest;
import com.khoihotel.hotel_management.dto.LoginRequest;
import com.khoihotel.hotel_management.dto.RegisterRequest;
import com.khoihotel.hotel_management.dto.UserAdminRequestDTO;
import com.khoihotel.hotel_management.dto.UserResponseDTO;
import com.khoihotel.hotel_management.model.User;
import com.khoihotel.hotel_management.service.UserService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {

    private final UserService userService;

    @PostMapping("/register")
    public ResponseEntity< Map<String, Object> > register(@Valid @RequestBody RegisterRequest request) {
        UserResponseDTO registered = userService.register(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(Map.of(
                "message", "Đăng ký thành công!",
                "email", registered.getEmail(),
                "user", registered
        ));
    }

    @PostMapping("/login")
    public ResponseEntity< Map<String, Object> > login(@Valid @RequestBody LoginRequest request) {
        return ResponseEntity.ok(userService.login(request));
    }

    @GetMapping("/users")
    public ResponseEntity<List<UserResponseDTO>> getAllUsers() {
        return ResponseEntity.ok(userService.getAllUsers());
    }

    @PostMapping("/users")
    public ResponseEntity<UserResponseDTO> createUser(@Valid @RequestBody UserAdminRequestDTO request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(userService.createUserByAdmin(request));
    }

    @PutMapping("/users/{id}")
    public ResponseEntity<UserResponseDTO> updateUser(
            @PathVariable Long id,
            @Valid @RequestBody UserAdminRequestDTO request
    ) {
        return ResponseEntity.ok(userService.updateUserByAdmin(id, request));
    }

    @DeleteMapping("/users/{id}")
    public ResponseEntity< Map<String, String> > deleteUser(
            @PathVariable Long id,
            @AuthenticationPrincipal User currentAdmin
    ) {
        userService.deleteUserByAdmin(id, currentAdmin);
        return ResponseEntity.ok(Map.of("message", "Đã xóa tài khoản thành công!"));
    }

    @PutMapping("/change-password")
    public ResponseEntity<Object> changePassword(
            @Valid @RequestBody ChangePasswordRequest request,
            @AuthenticationPrincipal User currentUser
    ) {
        userService.changePassword(request, currentUser);
        return ResponseEntity.ok(Map.of("message", "Đổi mật khẩu thành công!"));
    }

    @PutMapping("/users/{id}/toggle-lock")
    public ResponseEntity<Object> toggleUserLock(
            @PathVariable Long id,
            @AuthenticationPrincipal User currentAdmin
    ) {
        return ResponseEntity.ok(userService.toggleUserLock(id, currentAdmin));
    }

    @GetMapping("/me")
    public ResponseEntity<Object> getCurrentUser(@AuthenticationPrincipal User currentUser) {
        return ResponseEntity.ok(UserResponseDTO.fromEntity(currentUser));
    }

    @PutMapping("/me")
    public ResponseEntity<UserResponseDTO> updateMyProfile(
            @AuthenticationPrincipal User currentUser,
            @RequestBody Map<String, String> body
    ) {
        return ResponseEntity.ok(
                userService.updateMyProfile(currentUser, body.get("name"), body.get("phone"))
        );
    }
}