package com.homefixr.backend.workers;

import com.homefixr.backend.catalog.CategoryService;
import com.homefixr.backend.catalog.ServiceCatalog;
import com.homefixr.backend.catalog.ServiceSummary;
import com.homefixr.backend.common.error.ApiException;
import com.homefixr.backend.common.error.ErrorCode;
import com.homefixr.backend.common.error.NotFoundException;
import com.homefixr.backend.common.files.FileKind;
import com.homefixr.backend.common.files.FileService;
import com.homefixr.backend.users.Role;
import com.homefixr.backend.users.UserAccount;
import com.homefixr.backend.users.UserService;
import com.homefixr.backend.users.UserStatus;
import com.homefixr.backend.workers.internal.NearbyWorkerQuery;
import com.homefixr.backend.workers.internal.WorkerProfile;
import com.homefixr.backend.workers.internal.WorkerProfileRepository;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Objects;
import java.util.Set;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Worker registration, verification, availability and search. */
@Service
public class WorkerService {

    public record Registration(String fullName, String bio, int experienceYears, Set<Long> categoryIds,
                               double baseLatitude, double baseLongitude, int serviceRadiusKm,
                               UUID profilePhotoId, UUID idDocumentId, List<UUID> photoIds) {}

    private final WorkerProfileRepository profiles;
    private final UserService users;
    private final CategoryService categories;
    private final FileService files;
    private final ServiceCatalog services;
    private final NearbyWorkerQuery nearby;

    WorkerService(WorkerProfileRepository profiles, UserService users, CategoryService categories, FileService files,
                  ServiceCatalog services, NearbyWorkerQuery nearby) {
        this.profiles = profiles;
        this.users = users;
        this.categories = categories;
        this.files = files;
        this.services = services;
        this.nearby = nearby;
    }

    @Transactional(readOnly = true)
    public WorkerProfileView getMine(UUID userId) {
        return toView(profiles.findById(userId)
                .orElseThrow(() -> new NotFoundException("You haven't registered as a worker yet.")));
    }

    /**
     * Creates or updates the caller's worker profile. A new or previously rejected profile goes to
     * PENDING; an approved one goes back to PENDING only when the ID document changes.
     */
    @Transactional
    public WorkerProfileView register(UUID userId, Registration r) {
        categories.requireActive(r.categoryIds());
        files.requireOwned(r.idDocumentId(), userId, FileKind.ID_DOCUMENT);
        if (r.profilePhotoId() != null) {
            files.requireOwned(r.profilePhotoId(), userId, FileKind.PROFILE_PHOTO);
        }
        List<UUID> photos = List.copyOf(new LinkedHashSet<>(r.photoIds()));
        photos.forEach(id -> files.requireOwned(id, userId, FileKind.WORK_PHOTO));

        users.updateProfile(userId, r.fullName(), null);
        WorkerProfile profile = profiles.findById(userId).orElse(null);
        boolean isNew = profile == null;
        UUID previousIdDocument = isNew ? null : profile.getIdDocumentId();
        if (isNew) {
            profile = new WorkerProfile(userId);
        }
        profile.update(blankToNull(r.bio()), (short) r.experienceYears(), r.baseLatitude(), r.baseLongitude(),
                (short) r.serviceRadiusKm(), r.profilePhotoId(), r.idDocumentId(), r.categoryIds(), photos);

        VerificationStatus status = profile.getVerificationStatus();
        if (isNew || status == VerificationStatus.REJECTED
                || (status == VerificationStatus.APPROVED && !Objects.equals(previousIdDocument, r.idDocumentId()))) {
            profile.submitForReview();
        }
        profiles.save(profile);
        users.addRole(userId, Role.WORKER);
        return toView(profile);
    }

    @Transactional(readOnly = true)
    public Page<WorkerProfileView> listByStatus(VerificationStatus status, int page, int size) {
        Sort sort = status == VerificationStatus.PENDING
                ? Sort.by("submittedAt").ascending()
                : Sort.by("reviewedAt").descending();
        return profiles.findByVerificationStatus(status, PageRequest.of(page, size, sort)).map(this::toView);
    }

    @Transactional(readOnly = true)
    public WorkerProfileView get(UUID workerId) {
        return toView(load(workerId));
    }

    @Transactional
    public WorkerProfileView approve(UUID workerId, UUID adminId) {
        WorkerProfile profile = load(workerId);
        if (profile.getVerificationStatus() != VerificationStatus.PENDING) {
            throw new ApiException(ErrorCode.INVALID_STATE, "Only pending workers can be approved.");
        }
        profile.approve(adminId);
        return toView(profile);
    }

    @Transactional
    public WorkerProfileView reject(UUID workerId, UUID adminId, String reason) {
        WorkerProfile profile = load(workerId);
        if (profile.getVerificationStatus() == VerificationStatus.REJECTED) {
            throw new ApiException(ErrorCode.INVALID_STATE, "This worker is already rejected.");
        }
        profile.reject(adminId, reason.strip());
        return toView(profile);
    }

    /** Switches the caller on or off for new jobs. Only approved workers can switch on. */
    @Transactional
    public WorkerProfileView setAvailability(UUID userId, boolean available) {
        WorkerProfile profile = profiles.findById(userId)
                .orElseThrow(() -> new NotFoundException("You haven't registered as a worker yet."));
        if (available && profile.getVerificationStatus() != VerificationStatus.APPROVED) {
            throw new ApiException(ErrorCode.INVALID_STATE, "You can go online once HomeFixr has verified you.");
        }
        profile.setAvailable(available);
        return toView(profile);
    }

    /** Approved, available workers whose service area covers the point and who do the service's category. */
    @Transactional(readOnly = true)
    public List<NearbyWorkerSummary> nearby(Long serviceId, double latitude, double longitude, UUID viewerId,
                                            int limit) {
        ServiceSummary service = services.getActive(serviceId);
        return nearby.find(service.category().id(), latitude, longitude, viewerId, limit);
    }

    /** An approved, active worker's public profile; 404 for anyone else. */
    @Transactional(readOnly = true)
    public PublicWorkerProfileView publicProfile(UUID workerId) {
        WorkerProfile p = profiles.findById(workerId)
                .filter(w -> w.getVerificationStatus() == VerificationStatus.APPROVED)
                .orElseThrow(() -> new NotFoundException("Worker not found."));
        UserAccount user = users.get(workerId);
        if (user.status() != UserStatus.ACTIVE) {
            throw new NotFoundException("Worker not found.");
        }
        return new PublicWorkerProfileView(p.getUserId(), user.fullName(), p.getBio(), p.getExperienceYears(),
                categories.byIds(p.getSkillIds()), p.getProfilePhotoId(), List.copyOf(p.getPhotoIds()),
                p.isAvailable(), p.getRatingAverage(), p.getRatingCount(), p.getReviewedAt());
    }

    /**
     * Workers who could take a job in {@code categoryId} at the point: approved, active, with the skill
     * and an area covering it. {@code onlyAvailable} keeps only those who are online. Nearest first.
     */
    @Transactional(readOnly = true)
    public List<WorkerCandidate> candidates(long categoryId, double latitude, double longitude,
                                                       boolean onlyAvailable, int limit) {
        return nearby.candidates(categoryId, latitude, longitude, onlyAvailable, limit);
    }

    /** True if the worker is approved, online and their account is active. */
    @Transactional(readOnly = true)
    public boolean canTakeJobs(UUID workerId) {
        return profiles.findById(workerId)
                .filter(p -> p.getVerificationStatus() == VerificationStatus.APPROVED && p.isAvailable())
                .isPresent()
                && users.find(workerId).map(u -> u.status() == UserStatus.ACTIVE).orElse(false);
    }

    /** Name, photo, rating and experience for showing an assigned worker; empty if no profile. */
    @Transactional(readOnly = true)
    public java.util.Optional<WorkerCardView> card(UUID workerId) {
        return profiles.findById(workerId).map(p -> new WorkerCardView(p.getUserId(), users.get(workerId).fullName(),
                p.getProfilePhotoId(), p.getExperienceYears(), p.getRatingAverage(), p.getRatingCount()));
    }

    /** Adds a review's stars to the worker's ratings aggregate. Called by reviews (Milestone 4). */
    @Transactional
    public void recordRating(UUID workerId, int stars) {
        if (stars < 1 || stars > 5) {
            throw new ApiException(ErrorCode.VALIDATION_FAILED, "Ratings are 1 to 5 stars.");
        }
        if (profiles.addRating(workerId, stars) == 0) {
            throw new NotFoundException("Worker not found.");
        }
    }

    private WorkerProfile load(UUID workerId) {
        return profiles.findById(workerId).orElseThrow(() -> new NotFoundException("Worker not found."));
    }

    private WorkerProfileView toView(WorkerProfile p) {
        UserAccount user = users.get(p.getUserId());
        return new WorkerProfileView(p.getUserId(), user.fullName(), user.phone(), p.getBio(), p.getExperienceYears(),
                categories.byIds(p.getSkillIds()), p.getBaseLatitude(), p.getBaseLongitude(), p.getServiceRadiusKm(),
                p.getProfilePhotoId(), p.getIdDocumentId(), List.copyOf(p.getPhotoIds()), p.getVerificationStatus(),
                p.getRejectionReason(), p.getSubmittedAt(), p.getReviewedAt(), p.isAvailable(),
                p.getRatingAverage(), p.getRatingCount());
    }

    private static String blankToNull(String s) {
        return s == null || s.isBlank() ? null : s.strip();
    }
}
