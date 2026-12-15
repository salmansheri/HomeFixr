package com.homefixr.backend.support.internal;

import java.util.List;

/**
 * The one interface the chatbot talks to. Ollama today; a hosted model (Claude) can implement it
 * later without touching the chatbot.
 */
public interface ChatModel {

    /** role: system, user or assistant. */
    record Message(String role, String content) {}

    record Reply(String text, int promptTokens, int outputTokens) {}

    /** @throws ModelUnavailableException when the model can't be reached or fails */
    Reply chat(List<Message> messages);

    class ModelUnavailableException extends RuntimeException {
        public ModelUnavailableException(String message, Throwable cause) {
            super(message, cause);
        }
    }
}
