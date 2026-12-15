package com.homefixr.backend.support.internal;

import java.util.Arrays;
import java.util.Comparator;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

/**
 * Picks the knowledge-base articles that share the most words with a question. Words match on a
 * common prefix of 4+ letters, so "cancelled" finds "cancel" and "refunds" finds "refund".
 * shortcut: word overlap, no embeddings; switch to pgvector if the knowledge base grows past a few hundred articles.
 */
public final class KnowledgeSearch {

    private static final Set<String> STOP_WORDS = Set.of("the", "and", "for", "you", "your", "are", "was", "can",
            "how", "what", "when", "why", "does", "did", "with", "this", "that", "have", "has", "from", "not", "but",
            "will", "would", "could", "should", "please", "about", "there", "they", "them", "who", "which", "its",
            "get", "got", "any", "our", "out", "all", "now", "one", "homefixr", "app");

    private KnowledgeSearch() {}

    /** Up to {@code limit} matching articles, best first; empty when nothing shares a word. */
    public static List<KbArticle> search(List<KbArticle> articles, String question, int limit) {
        Set<String> query = words(question);
        if (query.isEmpty()) {
            return List.of();
        }
        Map<KbArticle, Integer> scores = articles.stream().collect(Collectors.toMap(a -> a,
                a -> score(query, words(a.getQuestion() + " " + a.getKeywords() + " " + a.getTopic().name()))));
        return scores.entrySet().stream()
                .filter(e -> e.getValue() > 0)
                .sorted(Map.Entry.<KbArticle, Integer>comparingByValue(Comparator.reverseOrder())
                        .thenComparing(e -> e.getKey().getId()))
                .limit(limit)
                .map(Map.Entry::getKey)
                .toList();
    }

    /** Lower-cased words of 3+ characters, stop words dropped. Letters include Tamil vowel signs. */
    public static Set<String> words(String text) {
        return Arrays.stream(text.toLowerCase(Locale.ROOT).split("[^\\p{L}\\p{M}\\p{N}]+"))
                .filter(w -> w.length() >= 3 && !STOP_WORDS.contains(w))
                .collect(Collectors.toCollection(HashSet::new));
    }

    private static int score(Set<String> query, Set<String> article) {
        int score = 0;
        for (String q : query) {
            for (String a : article) {
                if (q.equals(a) || (q.length() >= 4 && a.length() >= 4 && (q.startsWith(a) || a.startsWith(q)))
                        || (q.length() >= 5 && a.length() >= 5 && q.regionMatches(0, a, 0, 5))) {
                    score++;
                    break;
                }
            }
        }
        return score;
    }
}
