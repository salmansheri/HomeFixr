package com.homefixr.backend.auth.internal;

import com.homefixr.backend.auth.OtpSender;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;

/**
 * Dev stub: logs the code instead of sending an SMS. Not available in the {@code prod} profile,
 * so production fails to start until a real {@link OtpSender} is added.
 */
@Component
@Profile("!prod")
class LoggingOtpSender implements OtpSender {

    private static final Logger log = LoggerFactory.getLogger(LoggingOtpSender.class);

    @Override
    public void send(String e164Phone, String code) {
        log.warn("DEV OTP for {}: {} (no SMS sent)", e164Phone, code);
    }

    @Override
    public boolean isDevStub() {
        return true;
    }
}
