package com.homefixr.backend.common.error;

/** Thrown when a requested resource does not exist. Mapped to HTTP 404. */
public class NotFoundException extends ApiException {

    public NotFoundException(String message) {
        super(ErrorCode.NOT_FOUND, message);
    }

    public NotFoundException(String resource, Object id) {
        super(ErrorCode.NOT_FOUND, "%s %s was not found".formatted(resource, id));
    }
}
