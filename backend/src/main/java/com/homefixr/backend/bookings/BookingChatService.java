package com.homefixr.backend.bookings;

import com.homefixr.backend.bookings.BookingChatView.ChatLineView;
import com.homefixr.backend.bookings.internal.Booking;
import com.homefixr.backend.bookings.internal.BookingChatMessage;
import com.homefixr.backend.bookings.internal.BookingChatRepository;
import com.homefixr.backend.bookings.internal.BookingRepository;
import com.homefixr.backend.bookings.internal.Dispatcher;
import com.homefixr.backend.common.error.ApiException;
import com.homefixr.backend.common.error.ErrorCode;
import com.homefixr.backend.common.error.NotFoundException;
import com.homefixr.backend.users.UserAccount;
import com.homefixr.backend.users.UserService;
import java.util.List;
import java.util.UUID;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * In-app chat between a booking's customer and its assigned worker (the Milestone 5 choice over
 * masked calling). Messages go out live over the WebSocket and as a push to the other side.
 */
@Service
public class BookingChatService {

    private final BookingRepository bookings;
    private final BookingChatRepository chat;
    private final UserService users;
    private final ApplicationEventPublisher events;

    BookingChatService(BookingRepository bookings, BookingChatRepository chat, UserService users,
                       ApplicationEventPublisher events) {
        this.bookings = bookings;
        this.chat = chat;
        this.users = users;
        this.events = events;
    }

    @Transactional(readOnly = true)
    public BookingChatView get(UUID userId, UUID bookingId) {
        Booking b = participantBooking(userId, bookingId);
        List<ChatLineView> lines = chat.findByBookingIdOrderByIdDesc(bookingId, PageRequest.of(0, 200)).reversed().stream()
                .map(m -> new ChatLineView(m.getId(), m.getSenderId().equals(userId), m.getBody(), m.getCreatedAt()))
                .toList();
        UUID other = userId.equals(b.getCustomerId()) ? b.getWorkerId() : b.getCustomerId();
        String otherName = other == null ? null : users.find(other).map(UserAccount::fullName).orElse(null);
        return new BookingChatView(bookingId, b.getStatus().isActiveJob(), otherName, lines);
    }

    @Transactional
    public BookingChatView send(UUID userId, UUID bookingId, String body) {
        Booking b = participantBooking(userId, bookingId);
        if (!b.getStatus().isActiveJob()) {
            throw new ApiException(ErrorCode.INVALID_STATE, "Chat is open only while a worker is assigned and the job isn't finished.");
        }
        chat.save(new BookingChatMessage(bookingId, userId, body.strip()));
        Actor sender = userId.equals(b.getCustomerId()) ? Actor.CUSTOMER : Actor.WORKER;
        events.publishEvent(Dispatcher.message(b, BookingMessage.Type.CHAT_MESSAGE, sender, List.of()));
        return get(userId, bookingId);
    }

    /** The booking, if the caller is its customer or its assigned worker; 404 otherwise. */
    private Booking participantBooking(UUID userId, UUID bookingId) {
        return bookings.findById(bookingId)
                .filter(b -> userId.equals(b.getCustomerId()) || userId.equals(b.getWorkerId()))
                .orElseThrow(() -> new NotFoundException("Booking", bookingId));
    }
}
