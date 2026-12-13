package com.homefixr.backend.notifications.internal;

import java.util.List;
import java.util.Map;

/** Delivers push notifications to device tokens. Returns the tokens the provider says are dead. */
public interface PushSender {

    record Push(String token, String title, String body, Map<String, String> data) {}

    List<String> send(List<Push> pushes);
}
