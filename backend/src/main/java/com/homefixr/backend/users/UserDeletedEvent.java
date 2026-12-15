package com.homefixr.backend.users;

import java.util.UUID;

/** Published when an account is deleted (anonymized), inside that transaction. */
public record UserDeletedEvent(UUID userId) {}
