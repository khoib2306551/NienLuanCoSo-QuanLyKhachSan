package com.khoihotel.hotel_management;

import com.khoihotel.hotel_management.model.Room;
import com.khoihotel.hotel_management.service.PricingService;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.time.LocalDate;

import static org.junit.jupiter.api.Assertions.assertEquals;

class HotelManagementApplicationTests {

    @Test
    void pricingServiceCalculatesTotalWithTaxAndPromo() {
        PricingService pricingService = new PricingService();
        Room room = Room.builder().price(new BigDecimal("1000000")).build();
        LocalDate checkIn = LocalDate.now().plusDays(1);
        LocalDate checkOut = checkIn.plusDays(2); // 2.000.000 + 8% (160.000) - 20% (400.000) = 1.760.000

        BigDecimal total = pricingService.calculateFinalPayableAmount(room, checkIn, checkOut, "GOCHEAP20");
        assertEquals(new BigDecimal("1760000"), total);
    }
}
