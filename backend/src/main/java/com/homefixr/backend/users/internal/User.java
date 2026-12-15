package com.homefixr.backend.users.internal;

import com.homefixr.backend.users.Role;
import com.homefixr.backend.users.UserAccount;
import com.homefixr.backend.users.UserStatus;
import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
import jakarta.persistence.Convert;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.EnumSet;
import java.util.HashSet;
import java.util.Set;
import java.util.UUID;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

@Entity
@Table(name = "users")
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(nullable = false, unique = true, length = 16)
    private String phone;

    @Column(name = "full_name", length = 120)
    private String fullName;

    @Column(length = 254)
    private String email;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private UserStatus status = UserStatus.ACTIVE;

    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "user_roles", joinColumns = @JoinColumn(name = "user_id"))
    @Column(name = "role_id")
    @Convert(converter = RoleConverter.class)
    private Set<Role> roles = new HashSet<>();

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    protected User() {}

    public User(String phone) {
        this.phone = phone;
    }

    public UUID getId() {
        return id;
    }

    public String getPhone() {
        return phone;
    }

    public UserStatus getStatus() {
        return status;
    }

    public Set<Role> getRoles() {
        return roles;
    }

    public void setFullName(String fullName) {
        this.fullName = fullName;
    }

    public void setEmail(String email) {
        this.email = email;
    }

    public void setStatus(UserStatus status) {
        this.status = status;
    }

    @Column(name = "consent_version", length = 20)
    private String consentVersion;

    @Column(name = "consent_at")
    private Instant consentAt;

    @Column(name = "deleted_at")
    private Instant deletedAt;

    public void recordConsent(String version) {
        this.consentVersion = version;
        this.consentAt = Instant.now();
    }

    /**
     * Account deletion: personal details are removed and the phone number is freed (replaced by a
     * placeholder that can't be a real number), so the person can sign up again. Bookings and
     * payments stay for the records, no longer linked to anything identifying.
     */
    public void anonymize() {
        this.phone = "X" + id.toString().replace("-", "").substring(0, 15);
        this.fullName = null;
        this.email = null;
        this.status = UserStatus.DELETED;
        this.deletedAt = Instant.now();
    }

    public UserAccount toAccount() {
        return new UserAccount(id, phone, fullName, email, status,
                roles.isEmpty() ? Set.of() : Set.copyOf(EnumSet.copyOf(roles)));
    }
}
