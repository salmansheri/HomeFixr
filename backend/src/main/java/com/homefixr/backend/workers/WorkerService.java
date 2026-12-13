package com.homefixr.backend.workers;

import com.homefixr.backend.catalog.CategoryService;
import com.homefixr.backend.common.error.ApiException;
import com.homefixr.backend.common.error.ErrorCode;
import com.homefixr.backend.common.error.NotFoundException;
import com.homefixr.backend.common.files.FileKind;
import com.homefixr.backend.common.files.FileService;
import com.homefixr.backend.users.Role;
import com.homefixr.backend.users.UserAccount;
import com.homefixr.backend.users.UserService;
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

/** Worker registration and verification. */
@Service
public class WorkerService {

    public record Registration(String fullName, String bio, int experienceYears, Set<Long> categoryIds,
                               double baseLatitude, double baseLongitude, int serviceRadiusKm,
                               UUID profilePhotoId, UUID idDocumentId, List<UUID> photoIds) {}

    private final WorkerProfileRepository profiles;
    private final UserService users;
    private final CategoryService categories;
    private final FileService files;

    WorkerService(WorkerProfileRepository profiles, UserService users, CategoryService categories, FileService files) {
        this.profiles = profiles;
        this.users = users;
        this.categories = categories;
        this.files = files;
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

    private WorkerProfile load(UUID workerId) {
        return profiles.findById(workerId).orElseThrow(() -> new NotFoundException("Worker not found."));
    }

    private WorkerProfileView toView(WorkerProfile p) {
        UserAccount user = users.get(p.getUserId());
        return new WorkerProfileView(p.getUserId(), user.fullName(), user.phone(), p.getBio(), p.getExperienceYears(),
                categories.byIds(p.getSkillIds()), p.getBaseLatitude(), p.getBaseLongitude(), p.getServiceRadiusKm(),
                p.getProfilePhotoId(), p.getIdDocumentId(), List.copyOf(p.getPhotoIds()), p.getVerificationStatus(),
                p.getRejectionReason(), p.getSubmittedAt(), p.getReviewedAt());
    }

    private static String blankToNull(String s) {
        return s == null || s.isBlank() ? null : s.strip();
    }
}
