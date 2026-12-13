package com.homefixr.backend.users;

/** Account roles; ids match the rows seeded in the {@code roles} table. */
public enum Role {
    CUSTOMER((short) 1),
    WORKER((short) 2),
    ADMIN((short) 3);

    private final short id;

    Role(short id) {
        this.id = id;
    }

    public short id() {
        return id;
    }

    public static Role fromId(short id) {
        for (Role r : values()) {
            if (r.id == id) {
                return r;
            }
        }
        throw new IllegalArgumentException("Unknown role id " + id);
    }
}
