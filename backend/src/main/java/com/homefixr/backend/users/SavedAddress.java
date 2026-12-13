package com.homefixr.backend.users;

import java.util.UUID;

/** A customer's saved address, as other modules see it. */
public record SavedAddress(UUID id, String label, String line1, String line2, String landmark, String city,
                           String pincode, double latitude, double longitude) {

    /** "12 Main St, Near the temple, Coimbatore 641001" */
    public String fullLine() {
        StringBuilder sb = new StringBuilder(line1);
        if (line2 != null && !line2.isBlank()) sb.append(", ").append(line2);
        if (landmark != null && !landmark.isBlank()) sb.append(", ").append(landmark);
        return sb.append(", ").append(area()).toString();
    }

    /** "Coimbatore 641001" */
    public String area() {
        return city + " " + pincode;
    }
}
