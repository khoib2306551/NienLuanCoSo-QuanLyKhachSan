package com.khoihotel.hotel_management.service.impl;

import com.khoihotel.hotel_management.dto.ChatMessageRequestDTO;
import com.khoihotel.hotel_management.model.SupportChatMessage;
import com.khoihotel.hotel_management.model.User;
import com.khoihotel.hotel_management.repository.SupportChatMessageRepository;
import com.khoihotel.hotel_management.repository.UserRepository;
import com.khoihotel.hotel_management.service.ChatSupportService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.*;

@Service
@RequiredArgsConstructor
public class ChatSupportServiceImpl implements ChatSupportService {

    private static final DateTimeFormatter TIME_FMT = DateTimeFormatter.ofPattern("HH:mm");

    private final SupportChatMessageRepository chatRepository;
    private final UserRepository userRepository;

    @Override
    @Transactional(readOnly = true)
    public Map<String, Object> getSessionMessages(String sessionId) {
        List<SupportChatMessage> rows = chatRepository.findBySessionIdOrderByIdAsc(sessionId);
        return buildSessionPayload(sessionId, rows, buildLatestUserNames());
    }

    @Override
    @Transactional(readOnly = true)
    public List< Map<String, Object> > getAllConversations() {
        List<SupportChatMessage> allRows = chatRepository.findAllByOrderByIdAsc();
        Map<String, List<SupportChatMessage>> grouped = new LinkedHashMap<>();
        Map<String, String> latestNames = buildLatestUserNames();

        for (SupportChatMessage msg : allRows) {
            grouped.computeIfAbsent(msg.getSessionId(), k -> new ArrayList<>()).add(msg);
        }

        List< Map<String, Object> > conversations = new ArrayList<>();
        for (var entry : grouped.entrySet()) {
            conversations.add(buildSessionPayload(entry.getKey(), entry.getValue(), latestNames));
        }
        Collections.reverse(conversations);
        return conversations;
    }

    @Override
    @Transactional
    public Map<String, Object> sendMessage(ChatMessageRequestDTO request) {
        String sender = (request.getSender() != null && !request.getSender().isBlank())
                ? request.getSender().trim().toUpperCase()
                : "CUSTOMER";
        String customerName = (request.getCustomerName() != null && !request.getCustomerName().isBlank())
                ? request.getCustomerName().trim()
                : "Khách vãng lai";

        SupportChatMessage entity = SupportChatMessage.builder()
                .sessionId(request.getSessionId().trim())
                .customerName(customerName)
                .sender(sender)
                .messageText(request.getText().trim())
                .timeLabel(LocalDateTime.now().format(TIME_FMT))
                .readByAdmin("ADMIN".equals(sender))
                .build();

        chatRepository.save(entity);
        return getSessionMessages(request.getSessionId().trim());
    }

    @Override
    @Transactional
    public void markSessionAsRead(String sessionId) {
        chatRepository.markCustomerMessagesAsRead(sessionId);
    }

    private Map<String, String> buildLatestUserNames() {
        Map<String, String> map = new HashMap<>();
        for (User u : userRepository.findAll()) {
            if (u.getName() == null || u.getName().isBlank()) continue;
            if (u.getEmail() != null && !u.getEmail().isBlank()) {
                String cleanEmail = u.getEmail().trim().toLowerCase().replaceAll("[^a-z0-9]", "_");
                map.put("user_" + cleanEmail, u.getName().trim());
            }
            if (u.getId() != null) {
                map.put("user_" + u.getId(), u.getName().trim());
            }
        }
        return map;
    }

    private Map<String, Object> buildSessionPayload(
            String sessionId,
            List<SupportChatMessage> rows,
            Map<String, String> latestNames
    ) {
        String customerName = "Khách hàng";
        int unreadCount = 0;
        String lastMessage = "";
        String lastTime = "";
        List< Map<String, Object> > messages = new ArrayList<>();

        for (SupportChatMessage row : rows) {
            if (!"Khách vãng lai".equals(row.getCustomerName()) && !"Khách hàng".equals(row.getCustomerName())) {
                customerName = row.getCustomerName();
            } else if ("Khách hàng".equals(customerName)) {
                customerName = row.getCustomerName();
            }

            if ("CUSTOMER".equals(row.getSender()) && !Boolean.TRUE.equals(row.getReadByAdmin())) {
                unreadCount++;
            }

            Map<String, Object> msg = new LinkedHashMap<>();
            msg.put("id", row.getId());
            msg.put("sender", row.getSender());
            msg.put("text", row.getMessageText());
            msg.put("time", row.getTimeLabel());
            messages.add(msg);

            lastMessage = row.getMessageText();
            lastTime = row.getTimeLabel();
        }

        if (latestNames != null && latestNames.containsKey(sessionId)) {
            customerName = latestNames.get(sessionId);
        }

        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("sessionId", sessionId);
        payload.put("customerName", customerName);
        payload.put("unreadForAdmin", unreadCount);
        payload.put("lastMessage", lastMessage);
        payload.put("lastTime", lastTime);
        payload.put("messages", messages);
        return payload;
    }
}