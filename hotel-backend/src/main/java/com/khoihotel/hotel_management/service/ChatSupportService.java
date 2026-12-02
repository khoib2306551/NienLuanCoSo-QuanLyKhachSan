package com.khoihotel.hotel_management.service;

import com.khoihotel.hotel_management.dto.ChatMessageRequest;

import java.util.List;
import java.util.Map;

public interface ChatSupportService {
    Map<String, Object> getSessionMessages(String sessionId);
    List<Map<String, Object>> getAllConversations();
    Map<String, Object> sendMessage(ChatMessageRequest request);
    void markSessionAsRead(String sessionId);
}
