package com.homefixr.backend.auth;

/** Delivers a login code. Replace the dev stub with a real SMS provider before launch. */
public interface OtpSender {

    void send(String e164Phone, String code);

    /** True for the local-dev stub, which may use a fixed code instead of a random one. */
    default boolean isDevStub() {
        return false;
    }
}
