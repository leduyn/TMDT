package com.anhtin.tmdt.backend.modules.region.engine;

import org.springframework.stereotype.Component;

@Component
public class FuzzyMatcher {

    public int getLevenshteinDistance(String s, String t) {
        if (s == null || t == null) {
            return Integer.MAX_VALUE;
        }
        int n = s.length();
        int m = t.length();
        if (n == 0) return m;
        if (m == 0) return n;

        int[] p = new int[n + 1];
        int[] d = new int[n + 1];
        int[] _d;

        for (int i = 0; i <= n; i++) {
            p[i] = i;
        }

        for (int j = 1; j <= m; j++) {
            char t_j = t.charAt(j - 1);
            d[0] = j;

            for (int i = 1; i <= n; i++) {
                int cost = s.charAt(i - 1) == t_j ? 0 : 1;
                d[i] = Math.min(Math.min(d[i - 1] + 1, p[i] + 1), p[i - 1] + cost);
            }

            _d = p;
            p = d;
            d = _d;
        }

        return p[n];
    }

    public double getSimilarityScore(String source, String target) {
        if (source == null || target == null) return 0.0;
        
        String s = source.toLowerCase().trim();
        String t = target.toLowerCase().trim();

        if (s.equals(t)) return 1.0;

        // Contains check
        if (t.contains(s)) {
            return 0.8 + (0.19 * ((double) s.length() / t.length()));
        }
        if (s.contains(t)) {
            return 0.7 + (0.19 * ((double) t.length() / s.length()));
        }

        // Levenshtein check
        int distance = getLevenshteinDistance(s, t);
        int maxLength = Math.max(s.length(), t.length());
        
        if (distance <= 2) {
            return 1.0 - ((double) distance / maxLength);
        }

        return 0.0;
    }
}
