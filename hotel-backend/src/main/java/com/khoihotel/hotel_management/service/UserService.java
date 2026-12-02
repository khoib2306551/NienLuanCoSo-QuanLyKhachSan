package com.khoihotel.hotel_management.service;

import com.khoihotel.hotel_management.dto.*;
import com.khoihotel.hotel_management.model.User;

import java.util.List;
import java.util.Map;

public interface UserService {
    UserResponse register(RegisterRequest request);
    Map<String, Object> login(LoginRequest request);
    List<UserResponse> getAllUsers();
    UserResponse createUserByAdmin(UserAdminRequest request);
    UserResponse updateUserByAdmin(Long id, UserAdminRequest request);
    UserResponse toggleUserLock(Long id, User currentAdmin);
    UserResponse updateMyProfile(User currentUser, String name, String phone);
    void deleteUserByAdmin(Long id, User currentAdmin);
    void changePassword(ChangePasswordRequest request, User currentUser);
}
