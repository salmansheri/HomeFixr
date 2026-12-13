package com.homefixr.backend.notifications.internal;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

/** An Expo push token for one device. Re-registering moves it to the signed-in user. */
@Entity
@Table(name = "push_tokens")
public class PushToken {

    @Id
    @Column(length = 255)
    private String token;

    @Column(name = "user_id", nullable = false)
    private UUID userId;

    @Column(nullable = false, length = 10)
    private String platform;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    protected PushToken() {}

    public PushToken(String token, UUID userId, String platform) {
        this.token = token;
        this.userId = userId;
        this.platform = platform;
    }

    public void assign(UUID userId, String platform) {
        this.userId = userId;
        this.platform = platform;
    }

    public String getToken() { return token; }
    public UUID getUserId() { return userId; }
}
