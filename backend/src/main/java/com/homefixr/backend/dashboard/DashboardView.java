package com.homefixr.backend.dashboard;

import java.math.BigDecimal;
import java.util.List;

/** Admin dashboard. Money in INR; "today" is the IST day. */
public record DashboardView(
        long bookingsToday,
        long openBookings,
        long findingWorker,
        long completedLast7Days,
        long cancelledLast7Days,
        BigDecimal collectedLast30Days,
        BigDecimal commissionLast30Days,
        long workersOnlineNow,
        long approvedWorkers,
        long workersAwaitingReview,
        long customers,
        long openSupportTickets,
        long openSafetyTickets,
        List<DayView> last14Days) {

    /** One day: bookings made, completed, and money collected (paid that day, before refunds). */
    public record DayView(String date, long booked, long completed, BigDecimal collected) {}
}
