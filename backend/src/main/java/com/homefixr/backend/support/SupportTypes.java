package com.homefixr.backend.support;

/** Holder for the module's small enums, so each doesn't need its own file. */
public final class SupportTypes {

    private SupportTypes() {}

    public enum KbTopic { BOOKING, CANCELLATION, PAYMENT, REFUND, PRICING, ACCOUNT, SAFETY, WORKER }

    public enum TicketCategory { COMPLAINT, DISPUTE, SAFETY, OTHER }

    /** REPORT: "Report a problem". SOS: the emergency button. */
    public enum TicketSource { REPORT, SOS }

    public enum TicketStatus { OPEN, ASSIGNED, RESOLVED }
}
