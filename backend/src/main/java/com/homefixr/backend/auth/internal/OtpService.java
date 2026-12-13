package com.homefixr.backend.auth.internal;

import com.homefixr.backend.auth.OtpSender;
import com.homefixr.backend.common.error.ApiException;
import com.homefixr.backend.common.error.ErrorCode;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Duration;
import java.util.HexFormat;
import java.util.Map;
import java.util.concurrent.TimeUnit;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Service;

/** One-time login codes in Redis: hashed, short-lived, rate-limited and attempt-limited. */
@Service
public class OtpService {

    public record Challenge(long expiresInSeconds, long resendInSeconds) {}

    private static final SecureRandom RANDOM = new SecureRandom();

    private final StringRedisTemplate redis;
    private final OtpSender sender;
    private final AuthProperties.Otp config;

    OtpService(StringRedisTemplate redis, OtpSender sender, AuthProperties props) {
        this.redis = redis;
        this.sender = sender;
        this.config = props.otp();
    }

    public Challenge request(String phone) {
        Long cooldown = redis.getExpire(cooldownKey(phone), TimeUnit.SECONDS);
        if (cooldown != null && cooldown > 0) {
            throw new ApiException(ErrorCode.RATE_LIMITED,
                    "Please wait %d seconds before asking for another code.".formatted(cooldown));
        }
        Long sends = redis.opsForValue().increment(sendsKey(phone));
        if (sends != null && sends == 1) {
            redis.expire(sendsKey(phone), Duration.ofHours(1));
        }
        if (sends != null && sends > config.maxSendsPerHour()) {
            throw new ApiException(ErrorCode.RATE_LIMITED, "Too many codes requested. Try again in an hour.");
        }

        String code = newCode();
        redis.opsForHash().putAll(codeKey(phone), Map.of("hash", hash(phone, code), "attempts", "0"));
        redis.expire(codeKey(phone), config.ttl());
        redis.opsForValue().set(cooldownKey(phone), "1", config.resendCooldown());
        sender.send(phone, code);
        return new Challenge(config.ttl().toSeconds(), config.resendCooldown().toSeconds());
    }

    /** Succeeds silently, or throws OTP_EXPIRED / OTP_INVALID / OTP_TOO_MANY_ATTEMPTS. */
    public void verify(String phone, String code) {
        String key = codeKey(phone);
        Map<Object, Object> entry = redis.opsForHash().entries(key);
        if (entry.isEmpty()) {
            throw new ApiException(ErrorCode.OTP_EXPIRED, "This code has expired. Ask for a new one.");
        }
        byte[] expected = String.valueOf(entry.get("hash")).getBytes(StandardCharsets.UTF_8);
        byte[] actual = hash(phone, code).getBytes(StandardCharsets.UTF_8);
        if (MessageDigest.isEqual(expected, actual)) {
            redis.delete(key);
            return;
        }
        long attempts = redis.opsForHash().increment(key, "attempts", 1);
        long left = config.maxAttempts() - attempts;
        if (left <= 0) {
            redis.delete(key);
            throw new ApiException(ErrorCode.OTP_TOO_MANY_ATTEMPTS, "Too many wrong tries. Ask for a new code.");
        }
        throw new ApiException(ErrorCode.OTP_INVALID,
                "That code is wrong. %d %s left.".formatted(left, left == 1 ? "try" : "tries"));
    }

    private String newCode() {
        String fixed = config.fixedCode();
        if (sender.isDevStub() && fixed != null && fixed.matches("\\d{6}")) {
            return fixed;
        }
        return "%06d".formatted(RANDOM.nextInt(1_000_000));
    }

    static String hash(String phone, String code) {
        try {
            byte[] digest = MessageDigest.getInstance("SHA-256")
                    .digest((phone + ":" + code).getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(digest);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }

    private static String codeKey(String phone) {
        return "otp:code:" + phone;
    }

    private static String cooldownKey(String phone) {
        return "otp:cooldown:" + phone;
    }

    private static String sendsKey(String phone) {
        return "otp:sends:" + phone;
    }
}
