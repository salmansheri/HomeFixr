package com.homefixr.backend.dashboard.web;

import com.homefixr.backend.dashboard.DashboardService;
import com.homefixr.backend.dashboard.DashboardView;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@Tag(name = "Admin dashboard")
@RestController
public class AdminDashboardController {

    private final DashboardService dashboard;

    AdminDashboardController(DashboardService dashboard) {
        this.dashboard = dashboard;
    }

    @Operation(summary = "Dashboard numbers", description = "Bookings, revenue, workers and support at a glance.")
    @GetMapping("/api/v1/admin/dashboard")
    public DashboardView get() {
        return dashboard.get();
    }
}
