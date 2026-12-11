package com.homefixr.backend.common.error;

/** Base class for expected business errors. The message is safe to show to API clients. */
public class ApiException extends RuntimeException {

    private final ErrorCode code;

    public ApiException(ErrorCode code, String message) {
        super(message);
        this.code = code;
    }

    public ErrorCode code() {
        return code;
    }
}
