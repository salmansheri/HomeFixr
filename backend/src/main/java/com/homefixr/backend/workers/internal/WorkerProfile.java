package com.homefixr.backend.workers.internal;

import com.homefixr.backend.workers.VerificationStatus;
import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.OrderColumn;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

/** One per worker user. The table's generated {@code base_location} is derived from the base lat/lng. */
@Entity
@Table(name = "worker_profiles")
public class WorkerProfile {

    @Id
    @Column(name = "user_id")
    private UUID userId;

    @Column(length = 500)
    private String bio;

    @Column(name = "experience_years", nullable = false)
    private short experienceYears;

    @Column(name = "base_latitude", nullable = false)
    private double baseLatitude;

    @Column(name = "base_longitude", nullable = false)
    private double baseLongitude;

    @Column(name = "service_radius_km", nullable = false)
    private short serviceRadiusKm;

    @Column(name = "profile_photo_id")
    private UUID profilePhotoId;

    @Column(name = "id_document_id", nullable = false)
    private UUID idDocumentId;

    @Enumerated(EnumType.STRING)
    @Column(name = "verification_status", nullable = false, length = 10)
    private VerificationStatus verificationStatus = VerificationStatus.PENDING;

    @Column(name = "rejection_reason", length = 300)
    private String rejectionReason;

    @Column(name = "submitted_at", nullable = false)
    private Instant submittedAt;

    @Column(name = "reviewed_at")
    private Instant reviewedAt;

    @Column(name = "reviewed_by")
    private UUID reviewedBy;

    @Column(nullable = false)
    private boolean available;

    @Column(name = "availability_changed_at")
    private Instant availabilityChangedAt;

    @Column(name = "rating_sum", nullable = false)
    private int ratingSum;

    @Column(name = "rating_count", nullable = false)
    private int ratingCount;

    @ElementCollection
    @CollectionTable(name = "worker_skills", joinColumns = @JoinColumn(name = "worker_id"))
    @Column(name = "category_id")
    private Set<Long> skillIds = new HashSet<>();

    @ElementCollection
    @CollectionTable(name = "worker_photos", joinColumns = @JoinColumn(name = "worker_id"))
    @OrderColumn(name = "sort_order")
    @Column(name = "file_id")
    private List<UUID> photoIds = new ArrayList<>();

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    protected WorkerProfile() {}

    public WorkerProfile(UUID userId) {
        this.userId = userId;
        this.submittedAt = Instant.now();
    }

    public void update(String bio, short experienceYears, double baseLatitude, double baseLongitude,
                       short serviceRadiusKm, UUID profilePhotoId, UUID idDocumentId, Set<Long> skillIds,
                       List<UUID> photoIds) {
        this.bio = bio;
        this.experienceYears = experienceYears;
        this.baseLatitude = baseLatitude;
        this.baseLongitude = baseLongitude;
        this.serviceRadiusKm = serviceRadiusKm;
        this.profilePhotoId = profilePhotoId;
        this.idDocumentId = idDocumentId;
        this.skillIds.clear();
        this.skillIds.addAll(skillIds);
        this.photoIds.clear();
        this.photoIds.addAll(photoIds);
    }

    /** Back into the review queue (new registration, resubmission after rejection, or a changed ID). */
    public void submitForReview() {
        verificationStatus = VerificationStatus.PENDING;
        setAvailable(false);
        rejectionReason = null;
        reviewedAt = null;
        reviewedBy = null;
        submittedAt = Instant.now();
    }

    public void approve(UUID adminId) {
        verificationStatus = VerificationStatus.APPROVED;
        rejectionReason = null;
        reviewedAt = Instant.now();
        reviewedBy = adminId;
    }

    public void reject(UUID adminId, String reason) {
        verificationStatus = VerificationStatus.REJECTED;
        setAvailable(false);
        rejectionReason = reason;
        reviewedAt = Instant.now();
        reviewedBy = adminId;
    }

    /** Only approved workers can switch on; callers check that. */
    public void setAvailable(boolean available) {
        if (this.available != available) {
            this.available = available;
            this.availabilityChangedAt = Instant.now();
        }
    }

    /** Adds one review's stars (1 to 5) to the ratings aggregate. */
    public void addRating(int stars) {
        ratingSum += stars;
        ratingCount++;
    }

    /** Average stars rounded to one decimal, or null before the first review. */
    public Double getRatingAverage() {
        return ratingCount == 0 ? null : Math.round(ratingSum * 10.0 / ratingCount) / 10.0;
    }

    public UUID getUserId() { return userId; }
    public String getBio() { return bio; }
    public short getExperienceYears() { return experienceYears; }
    public double getBaseLatitude() { return baseLatitude; }
    public double getBaseLongitude() { return baseLongitude; }
    public short getServiceRadiusKm() { return serviceRadiusKm; }
    public UUID getProfilePhotoId() { return profilePhotoId; }
    public UUID getIdDocumentId() { return idDocumentId; }
    public VerificationStatus getVerificationStatus() { return verificationStatus; }
    public String getRejectionReason() { return rejectionReason; }
    public Instant getSubmittedAt() { return submittedAt; }
    public Instant getReviewedAt() { return reviewedAt; }
    public Set<Long> getSkillIds() { return skillIds; }
    public List<UUID> getPhotoIds() { return photoIds; }
    public boolean isAvailable() { return available; }
    public int getRatingCount() { return ratingCount; }
}
