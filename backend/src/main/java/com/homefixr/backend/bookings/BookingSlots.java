package com.homefixr.backend.bookings;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.ZonedDateTime;
import java.util.ArrayList;
import java.util.List;
import org.springframework.stereotype.Component;

/** The bookable time slots, in the launch town's time zone. */
@Component
public class BookingSlots {

    private final BookingProperties.Slots config;
    private final ZoneId zone;
    private final Clock clock;

    BookingSlots(BookingProperties props) {
        this.config = props.slots();
        this.zone = ZoneId.of(config.timeZone());
        this.clock = Clock.system(zone);
    }

    public List<SlotView> available() {
        Instant earliest = Instant.now(clock).plus(config.minLead());
        LocalDate today = LocalDate.now(clock);
        Duration length = Duration.ofHours(config.lengthHours());
        List<SlotView> slots = new ArrayList<>();
        for (int day = 0; day <= config.daysAhead(); day++) {
            for (int hour = config.firstStartHour(); hour <= config.lastStartHour(); hour += config.lengthHours()) {
                Instant start = ZonedDateTime.of(today.plusDays(day).atTime(hour, 0), zone).toInstant();
                if (!start.isBefore(earliest)) {
                    slots.add(new SlotView(start, start.plus(length)));
                }
            }
        }
        return slots;
    }

    public boolean isAvailable(Instant start) {
        return available().stream().anyMatch(s -> s.start().equals(start));
    }
}
