package com.homefixr.backend.common.error;

import org.springframework.http.HttpStatus;

/** Stable, machine-readable error codes. Clients switch on {@code code}, never on the message. */
public enum ErrorCode {
    VALIDATION_FAILED(HttpStatus.BAD_REQUEST),
    BAD_REQUEST(HttpStatus.BAD_REQUEST),
    UNAUTHORIZED(HttpStatus.UNAUTHORIZED),
    FORBIDDEN(HttpStatus.FORBIDDEN),
    NOT_FOUND(HttpStatus.NOT_FOUND),
    CONFLICT(HttpStatus.CONFLICT),
    INVALID_STATE(HttpStatus.CONFLICT),
    /** Another worker accepted the booking first. */
    BOOKING_TAKEN(HttpStatus.CONFLICT),
    /** The worker's offer ran out of time or was withdrawn. */
    OFFER_EXPIRED(HttpStatus.CONFLICT),
    /** No online worker covers the address for this service right now. */
    NO_WORKERS_NEARBY(HttpStatus.CONFLICT),
    OTP_INVALID(HttpStatus.BAD_REQUEST),
    OTP_EXPIRED(HttpStatus.BAD_REQUEST),
    OTP_TOO_MANY_ATTEMPTS(HttpStatus.TOO_MANY_REQUESTS),
    RATE_LIMITED(HttpStatus.TOO_MANY_REQUESTS),
    REFRESH_TOKEN_INVALID(HttpStatus.UNAUTHORIZED),
    ACCOUNT_SUSPENDED(HttpStatus.FORBIDDEN),
    FILE_TOO_LARGE(HttpStatus.PAYLOAD_TOO_LARGE),
    UNSUPPORTED_FILE_TYPE(HttpStatus.UNSUPPORTED_MEDIA_TYPE),
    /** Razorpay refused or didn't answer; safe to retry. */
    PAYMENT_GATEWAY_ERROR(HttpStatus.BAD_GATEWAY),
    /** The support chatbot's model is down or over its daily budget; show the FAQs instead. */
    AI_UNAVAILABLE(HttpStatus.SERVICE_UNAVAILABLE),
    INTERNAL_ERROR(HttpStatus.INTERNAL_SERVER_ERROR);

    private final HttpStatus status;

    ErrorCode(HttpStatus status) {
        this.status = status;
    }

    public HttpStatus status() {
        return status;
    }
}
