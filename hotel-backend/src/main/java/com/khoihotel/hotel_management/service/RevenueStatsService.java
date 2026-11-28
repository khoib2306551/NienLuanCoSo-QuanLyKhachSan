package com.khoihotel.hotel_management.service;

import java.util.Map;

public interface RevenueStatsService {
    Map<String, Object> getRevenueStatistics(Integer year);
}
