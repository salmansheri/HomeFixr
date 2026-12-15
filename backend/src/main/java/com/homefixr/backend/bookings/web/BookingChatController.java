package com.homefixr.backend.bookings.web;

import com.homefixr.backend.bookings.BookingChatService;
import com.homefixr.backend.bookings.BookingChatView;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.util.UUID;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@Tag(name = "Booking chat")
@RestController
@RequestMapping("/api/v1/bookings/{id}/messages")
public class BookingChatController {

    record SendRequest(@NotBlank @Size(max = 1000) String body) {}

    private final BookingChatService chat;

    BookingChatController(BookingChatService chat) {
        this.chat = chat;
    }

    @Operation(summary = "Chat with the worker or customer",
            description = "The booking's customer or assigned worker only. A CHAT_MESSAGE event arrives over the WebSocket when the other side writes.")
    @GetMapping
    public BookingChatView get(@AuthenticationPrincipal UUID userId, @PathVariable UUID id) {
        return chat.get(userId, id);
    }

    @Operation(summary = "Send a chat message", description = "409 INVALID_STATE unless a worker is assigned and the job isn't finished.")
    @PostMapping
    public BookingChatView send(@AuthenticationPrincipal UUID userId, @PathVariable UUID id, @Valid @RequestBody SendRequest req) {
        return chat.send(userId, id, req.body());
    }
}
