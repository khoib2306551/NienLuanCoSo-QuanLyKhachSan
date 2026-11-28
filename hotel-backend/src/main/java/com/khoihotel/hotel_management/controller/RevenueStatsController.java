package com.khoihotel.hotel_management.controller;

import com.khoihotel.hotel_management.service.RevenueStatsService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
@RequestMapping("/api/bookings/revenue-stats")
@RequiredArgsConstructor
public class RevenueStatsController {

    private final RevenueStatsService revenueStatsService;

    @GetMapping
    public ResponseEntity<Map<String, Object>> getRevenueStatistics(
            @RequestParam(required = false) Integer year
    ) {
        return ResponseEntity.ok(revenueStatsService.getRevenueStatistics(year));
    }
}
