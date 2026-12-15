package com.homefixr.backend.support.internal;

import java.util.List;
import java.util.Locale;

/**
 * What a chat message is about, decided by keyword rules (English, Tamil, common Tanglish) rather
 * than by the model: a 1.5B model can't be trusted to route safety reports or disputes.
 */
public enum Intent {
    SAFETY(List.of("unsafe", "danger", "emergency", "harass", "threat", "abuse", "assault", "police", "stole", "theft",
            "injur", "sos", "பாதுகாப்பு", "ஆபத்து")),
    HUMAN(List.of("human", "real person", "a person", "agent", "customer care", "talk to someone", "speak to",
            "call me", "staff", "மனிதர்", "அதிகாரி")),
    DISPUTE(List.of("dispute", "overcharg", "charged twice", "double charge", "fraud", "cheat", "scam", "wrong amount",
            "extra money", "not refunded", "ஏமாற்")),
    CANCEL(List.of("cancel", "ரத்து", "கேன்சல்")),
    PAYMENT(List.of("pay", "refund", "receipt", "upi", "cash", "money", "charge", "bill", "earning", "payout",
            "பணம்", "கட்டணம்", "ரசீது", "ரீஃபண்ட்", "சம்பளம்")),
    BOOKING_STATUS(List.of("where", "status", "booking", "late", "arriv", "coming", "when will", "my job", "my order",
            "எங்கே", "முன்பதிவு", "வருகிற")),
    GREETING(List.of("hi", "hello", "hey", "vanakkam", "வணக்கம்")),
    GENERAL(List.of());

    private final List<String> words;

    Intent(List<String> words) {
        this.words = words;
    }

    /** Safety, a person and disputes go straight to the team. */
    public boolean escalates() {
        return this == SAFETY || this == HUMAN || this == DISPUTE;
    }

    /** Questions the user's own bookings and payments can answer. */
    public boolean needsUserData() {
        return this == BOOKING_STATUS || this == CANCEL || this == PAYMENT;
    }

    public static Intent classify(String text) {
        String t = text.toLowerCase(Locale.ROOT).strip();
        for (Intent intent : values()) {
            if (intent == GREETING) {
                // Only a bare greeting; "hi, where is my plumber" is a status question.
                return t.length() <= 20 && GREETING.words.stream().anyMatch(w -> t.equals(w) || t.startsWith(w + " ")
                        || t.startsWith(w + ",") || t.startsWith(w + "!") || t.startsWith(w + "."))
                        ? GREETING : GENERAL;
            }
            if (intent.words.stream().anyMatch(t::contains)) {
                return intent;
            }
        }
        return GENERAL;
    }
}
