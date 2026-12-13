package com.homefixr.backend.auth.internal;

import com.homefixr.backend.auth.PhoneNumbers;
import com.homefixr.backend.users.Role;
import com.homefixr.backend.users.UserAccount;
import com.homefixr.backend.users.UserService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.stereotype.Component;

/** Admins are never self-registered: phones in {@code homefixr.auth.admin-phones} get ADMIN on start-up. */
@Component
class AdminBootstrap implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(AdminBootstrap.class);

    private final AuthProperties props;
    private final UserService users;

    AdminBootstrap(AuthProperties props, UserService users) {
        this.props = props;
        this.users = users;
    }

    @Override
    public void run(ApplicationArguments args) {
        for (String raw : props.adminPhones()) {
            if (raw == null || raw.isBlank()) {
                continue;
            }
            String phone = PhoneNumbers.normalizeIndian(raw);
            UserAccount user = users.findOrCreateByPhone(phone);
            if (!user.has(Role.ADMIN)) {
                users.addRole(user.id(), Role.ADMIN);
                log.info("Granted ADMIN to {}", phone);
            }
        }
    }
}
