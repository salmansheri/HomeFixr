package com.homefixr.backend.auth.internal;

import com.homefixr.backend.common.error.ApiException;
import com.homefixr.backend.common.error.ErrorCode;
import com.homefixr.backend.users.UserAccount;
import com.homefixr.backend.users.UserService;
import com.homefixr.backend.users.UserStatus;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Instant;
import java.util.Base64;
import java.util.HexFormat;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Short-lived JWT access tokens plus opaque refresh tokens that rotate on every use. Presenting
 * an already-used refresh token is treated as theft and signs the user out everywhere.
 */
@Service
public class TokenService {

    public record Tokens(String accessToken, Instant accessTokenExpiresAt, String refreshToken,
                         Instant refreshTokenExpiresAt, UserAccount user) {}

    static final String ISSUER = "homefixr";
    private static final SecureRandom RANDOM = new SecureRandom();

    private final JwtEncoder encoder;
    private final RefreshTokenRepository refreshTokens;
    private final UserService users;
    private final AuthProperties props;

    TokenService(JwtEncoder encoder, RefreshTokenRepository refreshTokens, UserService users, AuthProperties props) {
        this.encoder = encoder;
        this.refreshTokens = refreshTokens;
        this.users = users;
        this.props = props;
    }

    @Transactional
    public Tokens issue(UserAccount user) {
        requireActive(user);
        Instant now = Instant.now();
        Instant accessExpiry = now.plus(props.accessTokenTtl());
        JwtClaimsSet claims = JwtClaimsSet.builder()
                .issuer(ISSUER)
                .subject(user.id().toString())
                .issuedAt(now)
                .expiresAt(accessExpiry)
                .build();
        String access = encoder.encode(JwtEncoderParameters.from(
                JwsHeader.with(MacAlgorithm.HS256).build(), claims)).getTokenValue();

        byte[] raw = new byte[32];
        RANDOM.nextBytes(raw);
        String refresh = Base64.getUrlEncoder().withoutPadding().encodeToString(raw);
        Instant refreshExpiry = now.plus(props.refreshTokenTtl());
        refreshTokens.save(new RefreshToken(user.id(), sha256(refresh), refreshExpiry));
        return new Tokens(access, accessExpiry, refresh, refreshExpiry, user);
    }

    /** Exchanges a refresh token for a new pair. Uses noRollbackFor so a reuse revocation sticks. */
    @Transactional(noRollbackFor = ApiException.class)
    public Tokens refresh(String rawRefreshToken) {
        RefreshToken token = refreshTokens.findByTokenHash(sha256(rawRefreshToken)).orElseThrow(TokenService::invalid);
        Instant now = Instant.now();
        if (token.isRevoked()) {
            refreshTokens.revokeAllForUser(token.getUserId(), now);
            throw invalid();
        }
        if (token.getExpiresAt().isBefore(now)) {
            throw invalid();
        }
        token.revoke(now);
        UserAccount user = users.find(token.getUserId()).orElseThrow(TokenService::invalid);
        return issue(user);
    }

    @Transactional
    public void revoke(String rawRefreshToken) {
        refreshTokens.findByTokenHash(sha256(rawRefreshToken))
                .filter(t -> !t.isRevoked())
                .ifPresent(t -> t.revoke(Instant.now()));
    }

    private static void requireActive(UserAccount user) {
        if (user.status() != UserStatus.ACTIVE) {
            throw new ApiException(ErrorCode.ACCOUNT_SUSPENDED, "This account is suspended.");
        }
    }

    private static ApiException invalid() {
        return new ApiException(ErrorCode.REFRESH_TOKEN_INVALID, "Your session has ended. Please sign in again.");
    }

    private static String sha256(String value) {
        try {
            return HexFormat.of().formatHex(
                    MessageDigest.getInstance("SHA-256").digest(value.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }
}
