package com.homefixr.backend.support.internal;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import java.net.http.HttpClient;
import java.time.Duration;
import java.util.List;
import java.util.Map;
import org.springframework.http.MediaType;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

/** Ollama's chat API (POST /api/chat), non-streaming. */
class OllamaChatModel implements ChatModel {

    @JsonIgnoreProperties(ignoreUnknown = true)
    record OllamaMessage(String role, String content) {}

    @JsonIgnoreProperties(ignoreUnknown = true)
    record OllamaResponse(OllamaMessage message, Integer prompt_eval_count, Integer eval_count) {}

    private final RestClient http;
    private final String model;
    private final int maxOutputTokens;

    OllamaChatModel(AiProperties props) {
        JdkClientHttpRequestFactory factory = new JdkClientHttpRequestFactory(
                HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(3)).build());
        factory.setReadTimeout(props.timeout());
        this.http = RestClient.builder().baseUrl(props.baseUrl()).requestFactory(factory).build();
        this.model = props.model();
        this.maxOutputTokens = props.maxOutputTokens();
    }

    @Override
    public Reply chat(List<Message> messages) {
        Map<String, Object> body = Map.of(
                "model", model,
                "messages", messages,
                "stream", false,
                "keep_alive", "30m",
                // Low temperature: the bot should repeat facts, not be creative.
                "options", Map.of("temperature", 0.2, "num_predict", maxOutputTokens, "num_ctx", 2048));
        try {
            OllamaResponse res = http.post().uri("/api/chat").contentType(MediaType.APPLICATION_JSON).body(body)
                    .retrieve().body(OllamaResponse.class);
            if (res == null || res.message() == null || res.message().content() == null) {
                throw new ModelUnavailableException("Ollama returned no message", null);
            }
            return new Reply(res.message().content().strip(),
                    res.prompt_eval_count() == null ? 0 : res.prompt_eval_count(),
                    res.eval_count() == null ? 0 : res.eval_count());
        } catch (RestClientException e) {
            throw new ModelUnavailableException("Ollama call failed: " + e.getMessage(), e);
        }
    }
}
