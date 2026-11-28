package com.khoihotel.hotel_management.controller;

import com.khoihotel.hotel_management.dto.ChatMessageRequestDTO;
import com.khoihotel.hotel_management.service.ChatSupportService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/bookings/support-chat")
@RequiredArgsConstructor
public class ChatSupportController {

    private final ChatSupportService chatSupportService;

    @GetMapping("/messages")
    public ResponseEntity<Map<String, Object>> getMessages(@RequestParam String sessionId) {
        return ResponseEntity.ok(chatSupportService.getSessionMessages(sessionId));
    }

    @GetMapping("/conversations")
    public ResponseEntity<List<Map<String, Object>>> getAllConversations() {
        return ResponseEntity.ok(chatSupportService.getAllConversations());
    }

    @PostMapping("/send")
    public ResponseEntity<Map<String, Object>> sendMessage(
            @Valid @RequestBody ChatMessageRequestDTO request
    ) {
        return ResponseEntity.ok(chatSupportService.sendMessage(request));
    }

    @PutMapping("/read")
    public ResponseEntity<Map<String, String>> markAsRead(@RequestParam String sessionId) {
        chatSupportService.markSessionAsRead(sessionId);
        return ResponseEntity.ok(Map.of("status", "OK"));
    }
}
