package com.homefixr.backend.catalog;

import java.text.Normalizer;
import java.util.Locale;
import java.util.function.Predicate;

/** URL-safe identifiers from display names, made unique with a numeric suffix. */
final class Slugs {

    private Slugs() {}

    static String unique(String name, int maxLength, Predicate<String> taken) {
        String base = Normalizer.normalize(name, Normalizer.Form.NFKD)
                .toLowerCase(Locale.ROOT)
                .replaceAll("[^a-z0-9]+", "-")
                .replaceAll("(^-+|-+$)", "");
        if (base.isEmpty()) {
            base = "item";
        }
        base = trim(base, maxLength - 4);
        String slug = base;
        for (int n = 2; taken.test(slug); n++) {
            slug = base + "-" + n;
        }
        return slug;
    }

    private static String trim(String s, int max) {
        return s.length() <= max ? s : s.substring(0, max).replaceAll("-+$", "");
    }
}
