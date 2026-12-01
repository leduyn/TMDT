package com.anhtin.tmdt.backend.modules.notification.service;

import com.anhtin.tmdt.backend.modules.notification.entity.NotificationDeviceToken;
import com.anhtin.tmdt.backend.modules.notification.repository.NotificationDeviceTokenRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.*;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestTemplate;

import java.util.*;

@Component
public class ExpoPushClient {

    private static final Logger log = LoggerFactory.getLogger(ExpoPushClient.class);
    private static final String EXPO_PUSH_URL = "https://exp.host/--/api/v2/push/send";
    private static final int MAX_BATCH_SIZE = 100;

    private final RestTemplate restTemplate;
    private final NotificationDeviceTokenRepository tokenRepository;

    public ExpoPushClient(NotificationDeviceTokenRepository tokenRepository) {
        this.tokenRepository = tokenRepository;
        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(5000);
        factory.setReadTimeout(10000);
        this.restTemplate = new RestTemplate(factory);
    }

    public static class PushMessage {
        private final String to;
        private final String title;
        private final String body;
        private final Map<String, Object> data;

        public PushMessage(String to, String title, String body, Map<String, Object> data) {
            this.to = to;
            this.title = title;
            this.body = body;
            this.data = data;
        }

        public String getTo() { return to; }
        public String getTitle() { return title; }
        public String getBody() { return body; }
        public Map<String, Object> getData() { return data; }
    }

    public static class BatchPushResult {
        private int sentCount;
        private int failedCount;
        private String lastError;

        public int getSentCount() { return sentCount; }
        public int getFailedCount() { return failedCount; }
        public String getLastError() { return lastError; }
    }

    public BatchPushResult sendBatch(List<PushMessage> messages) {
        BatchPushResult result = new BatchPushResult();
        if (messages == null || messages.isEmpty()) {
            return result;
        }

        // Filter only valid Expo push tokens
        List<PushMessage> validMessages = messages.stream()
                .filter(m -> m.getTo() != null && (m.getTo().startsWith("ExponentPushToken[") || m.getTo().startsWith("ExpoPushToken[")))
                .toList();

        if (validMessages.isEmpty()) {
            result.failedCount = messages.size();
            result.lastError = "No valid Expo Push Tokens";
            return result;
        }

        for (int i = 0; i < validMessages.size(); i += MAX_BATCH_SIZE) {
            List<PushMessage> chunk = validMessages.subList(i, Math.min(i + MAX_BATCH_SIZE, validMessages.size()));
            sendChunk(chunk, result);
        }
        return result;
    }

    @SuppressWarnings("unchecked")
    private void sendChunk(List<PushMessage> chunk, BatchPushResult result) {
        try {
            List<Map<String, Object>> payload = new ArrayList<>();
            for (PushMessage msg : chunk) {
                Map<String, Object> item = new LinkedHashMap<>();
                item.put("to", msg.getTo());
                item.put("sound", "default");
                item.put("title", msg.getTitle());
                item.put("body", msg.getBody());
                item.put("priority", "high");
                item.put("channelId", "default");
                if (msg.getData() != null && !msg.getData().isEmpty()) {
                    item.put("data", msg.getData());
                }
                payload.add(item);
            }

            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);
            headers.setAccept(List.of(MediaType.APPLICATION_JSON));

            HttpEntity<List<Map<String, Object>>> entity = new HttpEntity<>(payload, headers);
            ResponseEntity<Map> response = restTemplate.exchange(EXPO_PUSH_URL, HttpMethod.POST, entity, Map.class);

            if (response.getStatusCode().is2xxSuccessful() && response.getBody() != null) {
                Object dataObj = response.getBody().get("data");
                if (dataObj instanceof List<?> tickets) {
                    for (int idx = 0; idx < tickets.size(); idx++) {
                        Object t = tickets.get(idx);
                        String targetToken = idx < chunk.size() ? chunk.get(idx).getTo() : null;
                        if (t instanceof Map<?, ?> ticketMap) {
                            String status = String.valueOf(ticketMap.get("status"));
                            if ("ok".equalsIgnoreCase(status)) {
                                result.sentCount++;
                            } else {
                                result.failedCount++;
                                String message = String.valueOf(ticketMap.get("message"));
                                result.lastError = message;
                                Object details = ticketMap.get("details");
                                if (details instanceof Map<?, ?> detailsMap) {
                                    String errCode = String.valueOf(detailsMap.get("error"));
                                    if ("DeviceNotRegistered".equals(errCode) && targetToken != null) {
                                        deactivateToken(targetToken);
                                    }
                                }
                            }
                        }
                    }
                } else {
                    result.sentCount += chunk.size();
                }
            } else {
                result.failedCount += chunk.size();
                result.lastError = "Expo Push HTTP " + response.getStatusCode().value();
            }
        } catch (Exception ex) {
            log.warn("Failed sending Expo push batch: {}", ex.getMessage());
            result.failedCount += chunk.size();
            result.lastError = ex.getMessage();
        }
    }

    private void deactivateToken(String tokenStr) {
        try {
            Optional<NotificationDeviceToken> opt = tokenRepository.findByExpoPushToken(tokenStr);
            if (opt.isPresent()) {
                NotificationDeviceToken token = opt.get();
                token.setActive(false);
                tokenRepository.save(token);
                log.info("Deactivated unregistered Expo push token id={}", token.getId());
            }
        } catch (Exception e) {
            log.warn("Error deactivating push token: {}", e.getMessage());
        }
    }
}
