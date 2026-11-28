package com.khoihotel.hotel_management.service;

import com.khoihotel.hotel_management.dto.*;
import com.khoihotel.hotel_management.model.User;

import java.util.List;
import java.util.Map;

public interface UserService {
    UserResponseDTO register(RegisterRequest request);
    Map<String, Object> login(LoginRequest request);
    List<UserResponseDTO> getAllUsers();
    UserResponseDTO createUserByAdmin(UserAdminRequestDTO request);
    UserResponseDTO updateUserByAdmin(Long id, UserAdminRequestDTO request);
    UserResponseDTO toggleUserLock(Long id, User currentAdmin);
    UserResponseDTO updateMyProfile(User currentUser, String name, String phone);
    void deleteUserByAdmin(Long id, User currentAdmin);
    void changePassword(ChangePasswordRequest request, User currentUser);
}
