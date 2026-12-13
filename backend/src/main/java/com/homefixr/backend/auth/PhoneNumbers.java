package com.homefixr.backend.auth;

import com.homefixr.backend.common.error.ApiException;
import com.homefixr.backend.common.error.ErrorCode;
import java.util.regex.Pattern;

/** Indian mobile numbers only for the launch: accepts 10 digits with an optional +91/91/0 prefix. */
public final class PhoneNumbers {

    private static final Pattern INDIAN_MOBILE = Pattern.compile("[6-9]\\d{9}");

    private PhoneNumbers() {}

    /** Returns the number in E.164 form ({@code +91XXXXXXXXXX}) or throws VALIDATION_FAILED. */
    public static String normalizeIndian(String raw) {
        String digits = raw == null ? "" : raw.replaceAll("[\\s\\-()]", "");
        if (digits.startsWith("+91")) {
            digits = digits.substring(3);
        } else if (digits.length() == 12 && digits.startsWith("91")) {
            digits = digits.substring(2);
        } else if (digits.length() == 11 && digits.startsWith("0")) {
            digits = digits.substring(1);
        }
        if (!INDIAN_MOBILE.matcher(digits).matches()) {
            throw new ApiException(ErrorCode.VALIDATION_FAILED, "Enter a valid 10-digit Indian mobile number.");
        }
        return "+91" + digits;
    }
}
