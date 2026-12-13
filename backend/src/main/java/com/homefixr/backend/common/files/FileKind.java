package com.homefixr.backend.common.files;

import java.util.Set;

public enum FileKind {
    PROFILE_PHOTO(Set.of("image/jpeg", "image/png", "image/webp"), false),
    WORK_PHOTO(Set.of("image/jpeg", "image/png", "image/webp"), false),
    /** Government ID for worker verification: visible only to its owner and admins. */
    ID_DOCUMENT(Set.of("image/jpeg", "image/png", "image/webp", "application/pdf"), true);

    private final Set<String> allowedTypes;
    private final boolean restricted;

    FileKind(Set<String> allowedTypes, boolean restricted) {
        this.allowedTypes = allowedTypes;
        this.restricted = restricted;
    }

    public Set<String> allowedTypes() {
        return allowedTypes;
    }

    public boolean restricted() {
        return restricted;
    }
}
