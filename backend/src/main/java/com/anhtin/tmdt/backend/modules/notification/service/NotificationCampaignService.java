package com.anhtin.tmdt.backend.modules.notification.service;

import com.anhtin.tmdt.backend.modules.agency.entity.Agency;
import com.anhtin.tmdt.backend.modules.agency.entity.AgencyStatus;
import com.anhtin.tmdt.backend.modules.agency.entity.AgencyType;
import com.anhtin.tmdt.backend.modules.agency.repository.AgencyRepository;
import com.anhtin.tmdt.backend.modules.notification.dto.*;
import com.anhtin.tmdt.backend.modules.notification.entity.*;
import com.anhtin.tmdt.backend.modules.notification.repository.NotificationCampaignRepository;
import com.anhtin.tmdt.backend.modules.notification.repository.NotificationDeviceTokenRepository;
import com.anhtin.tmdt.backend.modules.notification.repository.NotificationRepository;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class NotificationCampaignService {

    private static final Logger log = LoggerFactory.getLogger(NotificationCampaignService.class);

    private final NotificationCampaignRepository campaignRepository;
    private final NotificationRepository notificationRepository;
    private final NotificationDeviceTokenRepository tokenRepository;
    private final AgencyRepository agencyRepository;
    private final ExpoPushClient expoPushClient;
    private final NotificationService notificationService;
    private final ObjectMapper objectMapper;

    public NotificationCampaignService(
            NotificationCampaignRepository campaignRepository,
            NotificationRepository notificationRepository,
            NotificationDeviceTokenRepository tokenRepository,
            AgencyRepository agencyRepository,
            ExpoPushClient expoPushClient,
            NotificationService notificationService,
            ObjectMapper objectMapper
    ) {
        this.campaignRepository = campaignRepository;
        this.notificationRepository = notificationRepository;
        this.tokenRepository = tokenRepository;
        this.agencyRepository = agencyRepository;
        this.expoPushClient = expoPushClient;
        this.notificationService = notificationService;
        this.objectMapper = objectMapper;
    }

    @Transactional(readOnly = true)
    public Page<NotificationCampaignDTO> searchCampaigns(
            String statusStr,
            String categoryStr,
            String search,
            int page,
            int size
    ) {
        NotificationCampaignStatus status = parseCampaignStatus(statusStr);
        NotificationCategory category = notificationService.parseCategory(categoryStr);
        String q = (search != null && !search.isBlank()) ? search.trim() : null;

        Page<NotificationCampaign> result = campaignRepository.searchCampaigns(
                status, category, q, PageRequest.of(Math.max(0, page), Math.min(Math.max(1, size), 100))
        );
        return result.map(this::toCampaignDTO);
    }

    @Transactional(readOnly = true)
    public NotificationCampaignDTO getCampaignById(Long id) {
        NotificationCampaign c = campaignRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy chiến dịch thông báo"));
        return toCampaignDTO(c);
    }

    @Transactional
    public NotificationCampaignDTO createCampaign(NotificationCampaignRequest req, String username) {
        validateCampaignRequest(req);
        NotificationCampaign c = new NotificationCampaign();
        applyRequest(c, req);
        c.setCreatedBy(username != null ? username : "Admin");

        if (req.isSendNow()) {
            c.setStatus(NotificationCampaignStatus.DRAFT);
            c.setScheduledAt(null);
            c = campaignRepository.save(c);
            return executeBroadcast(c);
        } else if (req.getScheduledAt() != null) {
            c.setStatus(NotificationCampaignStatus.SCHEDULED);
            c.setScheduledAt(req.getScheduledAt());
            c = campaignRepository.save(c);
            return toCampaignDTO(c);
        } else {
            c.setStatus(NotificationCampaignStatus.DRAFT);
            c.setScheduledAt(null);
            c = campaignRepository.save(c);
            return toCampaignDTO(c);
        }
    }

    @Transactional
    public NotificationCampaignDTO updateCampaign(Long id, NotificationCampaignRequest req) {
        validateCampaignRequest(req);
        NotificationCampaign c = campaignRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy chiến dịch thông báo"));

        if (c.getStatus() != NotificationCampaignStatus.DRAFT && c.getStatus() != NotificationCampaignStatus.SCHEDULED) {
            throw new RuntimeException("Chỉ có thể chỉnh sửa chiến dịch ở trạng thái Nháp hoặc Hẹn giờ");
        }

        applyRequest(c, req);
        if (req.isSendNow()) {
            c.setScheduledAt(null);
            c = campaignRepository.save(c);
            return executeBroadcast(c);
        } else if (req.getScheduledAt() != null) {
            c.setStatus(NotificationCampaignStatus.SCHEDULED);
            c.setScheduledAt(req.getScheduledAt());
            c = campaignRepository.save(c);
            return toCampaignDTO(c);
        } else {
            c.setStatus(NotificationCampaignStatus.DRAFT);
            c.setScheduledAt(null);
            c = campaignRepository.save(c);
            return toCampaignDTO(c);
        }
    }

    @Transactional
    public void deleteCampaign(Long id) {
        NotificationCampaign c = campaignRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy chiến dịch thông báo"));
        if (c.getStatus() == NotificationCampaignStatus.SENDING || c.getStatus() == NotificationCampaignStatus.SENT) {
            throw new RuntimeException("Không thể xóa chiến dịch đã hoặc đang gửi");
        }
        campaignRepository.delete(c);
    }

    @Transactional
    public NotificationCampaignDTO sendCampaignNow(Long id) {
        NotificationCampaign c = campaignRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy chiến dịch thông báo"));
        if (c.getStatus() == NotificationCampaignStatus.SENT || c.getStatus() == NotificationCampaignStatus.SENDING) {
            throw new RuntimeException("Chiến dịch này đã được gửi hoặc đang trong quá trình gửi");
        }
        return executeBroadcast(c);
    }

    @Transactional
    public NotificationCampaignDTO cancelCampaign(Long id) {
        NotificationCampaign c = campaignRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy chiến dịch thông báo"));
        if (c.getStatus() != NotificationCampaignStatus.SCHEDULED) {
            throw new RuntimeException("Chỉ có thể hủy chiến dịch đang ở trạng thái Hẹn giờ");
        }
        c.setStatus(NotificationCampaignStatus.CANCELLED);
        c = campaignRepository.save(c);
        return toCampaignDTO(c);
    }

    @Transactional
    public NotificationCampaignDTO duplicateCampaign(Long id, String username) {
        NotificationCampaign src = campaignRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy chiến dịch nguồn"));
        NotificationCampaign copy = new NotificationCampaign();
        copy.setTitle(src.getTitle() + " (Bản sao)");
        copy.setBody(src.getBody());
        copy.setDetailContent(src.getDetailContent());
        copy.setImageUrl(src.getImageUrl());
        copy.setCategory(src.getCategory());
        copy.setTargetType(src.getTargetType());
        copy.setTargetAgencyType(src.getTargetAgencyType());
        copy.setTargetAgencyIdsJson(src.getTargetAgencyIdsJson());
        copy.setActionType(src.getActionType());
        copy.setActionTarget(src.getActionTarget());
        copy.setAttachedProductIdsJson(src.getAttachedProductIdsJson());
        copy.setAttachedCategoryIdsJson(src.getAttachedCategoryIdsJson());
        copy.setLinkedPromotionType(src.getLinkedPromotionType());
        copy.setLinkedPromotionId(src.getLinkedPromotionId());
        copy.setStatus(NotificationCampaignStatus.DRAFT);
        copy.setCreatedBy(username != null ? username : "Admin");
        copy = campaignRepository.save(copy);
        return toCampaignDTO(copy);
    }

    @Transactional
    public void processScheduledCampaigns() {
        List<NotificationCampaign> due = campaignRepository.findByStatusAndScheduledAtLessThanEqual(
                NotificationCampaignStatus.SCHEDULED,
                LocalDateTime.now()
        );
        for (NotificationCampaign c : due) {
            try {
                log.info("Auto-sending scheduled notification campaign id={} title={}", c.getId(), c.getTitle());
                executeBroadcast(c);
            } catch (Exception ex) {
                log.error("Failed broadcasting scheduled campaign {}: {}", c.getId(), ex.getMessage(), ex);
                c.setStatus(NotificationCampaignStatus.FAILED);
                campaignRepository.save(c);
            }
        }
    }

    @Transactional
    public NotificationCampaignDTO executeBroadcast(NotificationCampaign campaign) {
        campaign.setStatus(NotificationCampaignStatus.SENDING);
        campaign = campaignRepository.save(campaign);

        List<Agency> targetAgencies = resolveTargetAgencies(campaign);
        List<Long> productIds = notificationService.parseLongList(campaign.getAttachedProductIdsJson());
        List<Long> categoryIds = notificationService.parseLongList(campaign.getAttachedCategoryIdsJson());

        boolean hasRichContent = (campaign.getDetailContent() != null && !campaign.getDetailContent().isBlank())
                || (campaign.getImageUrl() != null && !campaign.getImageUrl().isBlank())
                || !productIds.isEmpty()
                || !categoryIds.isEmpty()
                || campaign.getLinkedPromotionId() != null;

        String deepLinkScreen = resolveCampaignDeepLinkScreen(campaign, hasRichContent);

        Map<String, Object> baseMeta = new LinkedHashMap<>();
        baseMeta.put("campaignId", campaign.getId());
        baseMeta.put("deepLinkScreen", deepLinkScreen);
        baseMeta.put("actionType", campaign.getActionType());
        if (campaign.getActionTarget() != null) baseMeta.put("actionTarget", campaign.getActionTarget());
        if (!productIds.isEmpty()) baseMeta.put("productCount", productIds.size());
        if (!categoryIds.isEmpty()) baseMeta.put("categoryCount", categoryIds.size());
        if (campaign.getLinkedPromotionId() != null) {
            baseMeta.put("linkedPromotionType", campaign.getLinkedPromotionType());
            baseMeta.put("linkedPromotionId", campaign.getLinkedPromotionId());
        }
        String metaJson = toJson(baseMeta);

        // Save notifications for each recipient
        List<Notification> savedNotifications = new ArrayList<>();
        for (Agency agency : targetAgencies) {
            Notification n = new Notification();
            n.setCampaignId(campaign.getId());
            n.setRecipientType(NotificationRecipientType.AGENCY);
            n.setRecipientId(agency.getId());
            n.setAgencyId(agency.getId());
            n.setCategory(campaign.getCategory());
            n.setEventCode("CAMPAIGN_PUSH");
            n.setTitle(campaign.getTitle());
            n.setBody(campaign.getBody());
            n.setImageUrl(campaign.getImageUrl());
            n.setHasRichContent(hasRichContent);
            n.setReferenceType("CAMPAIGN");
            n.setReferenceId(campaign.getId());
            n.setMetadataJson(metaJson);
            n.setPushStatus(NotificationPushStatus.PENDING);
            savedNotifications.add(n);
        }
        savedNotifications = notificationRepository.saveAll(savedNotifications);

        // Collect all active Expo push tokens for target agencies
        List<Long> agencyIds = targetAgencies.stream().map(Agency::getId).toList();
        List<NotificationDeviceToken> tokens = agencyIds.isEmpty()
                ? Collections.emptyList()
                : tokenRepository.findByRecipientTypeAndRecipientIdInAndActiveTrue(
                        NotificationRecipientType.AGENCY, agencyIds
                );

        Map<Long, List<NotificationDeviceToken>> tokensByAgency = tokens.stream()
                .collect(Collectors.groupingBy(NotificationDeviceToken::getRecipientId));

        List<ExpoPushClient.PushMessage> pushBatch = new ArrayList<>();
        List<Notification> withTokens = new ArrayList<>();
        List<Notification> withoutTokens = new ArrayList<>();

        for (Notification n : savedNotifications) {
            List<NotificationDeviceToken> agTokens = tokensByAgency.getOrDefault(n.getRecipientId(), Collections.emptyList());
            if (agTokens.isEmpty()) {
                n.setPushStatus(NotificationPushStatus.SKIPPED);
                withoutTokens.add(n);
            } else {
                withTokens.add(n);
                Map<String, Object> data = notificationService.buildPushData(n, deepLinkScreen);
                for (NotificationDeviceToken t : agTokens) {
                    pushBatch.add(new ExpoPushClient.PushMessage(t.getExpoPushToken(), n.getTitle(), n.getBody(), data));
                }
            }
        }

        int sentPush = 0;
        int failedPush = 0;
        if (!pushBatch.isEmpty()) {
            ExpoPushClient.BatchPushResult batchResult = expoPushClient.sendBatch(pushBatch);
            sentPush = batchResult.getSentCount();
            failedPush = batchResult.getFailedCount();
            NotificationPushStatus finalStatus = sentPush > 0
                    ? NotificationPushStatus.SENT
                    : NotificationPushStatus.FAILED;
            for (Notification n : withTokens) {
                n.setPushStatus(finalStatus);
                if (finalStatus == NotificationPushStatus.FAILED) {
                    n.setPushError(batchResult.getLastError());
                }
            }
        }

        if (!withoutTokens.isEmpty()) notificationRepository.saveAll(withoutTokens);
        if (!withTokens.isEmpty()) notificationRepository.saveAll(withTokens);

        campaign.setTotalRecipients(targetAgencies.size());
        campaign.setSentPushCount(sentPush);
        campaign.setFailedPushCount(failedPush);
        campaign.setSentAt(LocalDateTime.now());
        campaign.setStatus(NotificationCampaignStatus.SENT);
        campaign = campaignRepository.save(campaign);

        log.info("Campaign {} broadcast finished: recipients={}, sentPush={}, failedPush={}",
                campaign.getId(), targetAgencies.size(), sentPush, failedPush);
        return toCampaignDTO(campaign);
    }

    @Transactional(readOnly = true)
    public Page<AdminNotificationLogDTO> getAdminLogs(
            Long agencyId,
            String categoryStr,
            String pushStatusStr,
            Long campaignId,
            int page,
            int size
    ) {
        NotificationCategory category = notificationService.parseCategory(categoryStr);
        NotificationPushStatus pushStatus = parsePushStatus(pushStatusStr);

        Page<Notification> logs = notificationRepository.findAdminLogs(
                agencyId, category, pushStatus, campaignId,
                PageRequest.of(Math.max(0, page), Math.min(Math.max(1, size), 100))
        );

        Set<Long> agIds = logs.getContent().stream()
                .map(Notification::getAgencyId)
                .filter(Objects::nonNull)
                .collect(Collectors.toSet());
        Map<Long, String> agencyNameMap = agIds.isEmpty()
                ? Collections.emptyMap()
                : agencyRepository.findAllById(agIds).stream()
                        .collect(Collectors.toMap(Agency::getId, Agency::getName, (a, b) -> a));

        return logs.map(n -> {
            AdminNotificationLogDTO dto = new AdminNotificationLogDTO();
            dto.setId(n.getId());
            dto.setCampaignId(n.getCampaignId());
            dto.setRecipientType(n.getRecipientType().name());
            dto.setRecipientId(n.getRecipientId());
            dto.setAgencyId(n.getAgencyId());
            dto.setAgencyName(n.getAgencyId() != null ? agencyNameMap.get(n.getAgencyId()) : null);
            dto.setCategory(n.getCategory().name());
            dto.setEventCode(n.getEventCode());
            dto.setTitle(n.getTitle());
            dto.setBody(n.getBody());
            dto.setRead(n.isRead());
            dto.setReadAt(n.getReadAt());
            dto.setPushStatus(n.getPushStatus().name());
            dto.setPushError(n.getPushError());
            dto.setCreatedAt(n.getCreatedAt());
            return dto;
        });
    }

    @Transactional(readOnly = true)
    public NotificationOverviewStatsDTO getOverviewStats() {
        NotificationOverviewStatsDTO stats = new NotificationOverviewStatsDTO();
        long totalNotifs = notificationRepository.count();
        long totalRead = notificationRepository.countByReadTrue();
        stats.setTotalCampaigns(campaignRepository.count());
        stats.setTotalNotifications(totalNotifs);
        stats.setTotalPushSent(notificationRepository.countByPushStatus(NotificationPushStatus.SENT));
        stats.setTotalPushFailed(notificationRepository.countByPushStatus(NotificationPushStatus.FAILED));
        stats.setTotalRead(totalRead);
        stats.setAverageOpenRate(totalNotifs > 0 ? Math.round((totalRead * 1000.0) / totalNotifs) / 10.0 : 0.0);
        stats.setActiveDeviceTokens(tokenRepository.countByActiveTrue());
        return stats;
    }

    @Transactional(readOnly = true)
    public long estimateTargetRecipients(String targetType, String targetAgencyType, List<Long> targetAgencyIds) {
        NotificationCampaign dummy = new NotificationCampaign();
        dummy.setTargetType(targetType != null ? targetType : "ALL_AGENCIES");
        dummy.setTargetAgencyType(targetAgencyType);
        dummy.setTargetAgencyIdsJson(toJson(targetAgencyIds != null ? targetAgencyIds : Collections.emptyList()));
        return resolveTargetAgencies(dummy).size();
    }

    private List<Agency> resolveTargetAgencies(NotificationCampaign campaign) {
        String targetType = campaign.getTargetType() != null ? campaign.getTargetType().toUpperCase() : "ALL_AGENCIES";
        if ("SPECIFIC_AGENCIES".equals(targetType)) {
            List<Long> ids = notificationService.parseLongList(campaign.getTargetAgencyIdsJson());
            if (ids.isEmpty()) return Collections.emptyList();
            return agencyRepository.findAllById(ids);
        }

        List<Agency> activeAgencies = agencyRepository.findAll().stream()
                .filter(a -> a.getStatus() == AgencyStatus.APPROVED || a.isActive())
                .toList();

        if ("BY_AGENCY_TYPE".equals(targetType) && campaign.getTargetAgencyType() != null) {
            try {
                AgencyType wanted = AgencyType.valueOf(campaign.getTargetAgencyType().trim().toUpperCase());
                return activeAgencies.stream().filter(a -> a.getType() == wanted).toList();
            } catch (IllegalArgumentException ignored) {}
        }
        return activeAgencies;
    }

    private String resolveCampaignDeepLinkScreen(NotificationCampaign campaign, boolean hasRichContent) {
        if (hasRichContent) return "NotificationDetail";
        String act = campaign.getActionType() != null ? campaign.getActionType().toUpperCase() : "NONE";
        return switch (act) {
            case "PROMOTION" -> "REBATE".equalsIgnoreCase(campaign.getLinkedPromotionType()) ? "AgencyRebate" : "Promotions";
            case "SCREEN" -> (campaign.getActionTarget() != null && !campaign.getActionTarget().isBlank())
                    ? campaign.getActionTarget().trim() : "Notifications";
            default -> "Notifications";
        };
    }

    private void validateCampaignRequest(NotificationCampaignRequest req) {
        if (req == null || req.getTitle() == null || req.getTitle().isBlank()) {
            throw new RuntimeException("Tiêu đề thông báo không được để trống");
        }
        if (req.getBody() == null || req.getBody().isBlank()) {
            throw new RuntimeException("Nội dung ngắn (Push) không được để trống");
        }
        if ("SPECIFIC_AGENCIES".equalsIgnoreCase(req.getTargetType())
                && (req.getTargetAgencyIds() == null || req.getTargetAgencyIds().isEmpty())) {
            throw new RuntimeException("Vui lòng chọn ít nhất một đại lý nhận thông báo");
        }
    }

    private void applyRequest(NotificationCampaign c, NotificationCampaignRequest req) {
        c.setTitle(req.getTitle().trim());
        c.setBody(req.getBody().trim());
        c.setDetailContent(req.getDetailContent() != null && !req.getDetailContent().isBlank() ? req.getDetailContent().trim() : null);
        c.setImageUrl(req.getImageUrl() != null && !req.getImageUrl().isBlank() ? req.getImageUrl().trim() : null);

        NotificationCategory cat = notificationService.parseCategory(req.getCategory());
        c.setCategory(cat != null ? cat : NotificationCategory.PROMOTION);

        c.setTargetType(req.getTargetType() != null && !req.getTargetType().isBlank()
                ? req.getTargetType().trim().toUpperCase() : "ALL_AGENCIES");
        c.setTargetAgencyType(req.getTargetAgencyType() != null && !req.getTargetAgencyType().isBlank()
                ? req.getTargetAgencyType().trim().toUpperCase() : null);
        c.setTargetAgencyIdsJson(toJson(req.getTargetAgencyIds() != null ? req.getTargetAgencyIds() : Collections.emptyList()));

        c.setActionType(req.getActionType() != null && !req.getActionType().isBlank()
                ? req.getActionType().trim().toUpperCase() : "NONE");
        c.setActionTarget(req.getActionTarget() != null && !req.getActionTarget().isBlank()
                ? req.getActionTarget().trim() : null);
        c.setAttachedProductIdsJson(toJson(req.getAttachedProductIds() != null ? req.getAttachedProductIds() : Collections.emptyList()));
        c.setAttachedCategoryIdsJson(toJson(req.getAttachedCategoryIds() != null ? req.getAttachedCategoryIds() : Collections.emptyList()));
        c.setLinkedPromotionType(req.getLinkedPromotionType() != null && !req.getLinkedPromotionType().isBlank()
                ? req.getLinkedPromotionType().trim().toUpperCase() : null);
        c.setLinkedPromotionId(req.getLinkedPromotionId());
    }

    private NotificationCampaignDTO toCampaignDTO(NotificationCampaign c) {
        NotificationCampaignDTO dto = new NotificationCampaignDTO();
        dto.setId(c.getId());
        dto.setTitle(c.getTitle());
        dto.setBody(c.getBody());
        dto.setDetailContent(c.getDetailContent());
        dto.setImageUrl(c.getImageUrl());
        dto.setCategory(c.getCategory().name());
        dto.setTargetType(c.getTargetType());
        dto.setTargetAgencyType(c.getTargetAgencyType());
        dto.setTargetAgencyIds(notificationService.parseLongList(c.getTargetAgencyIdsJson()));
        dto.setActionType(c.getActionType());
        dto.setActionTarget(c.getActionTarget());
        dto.setAttachedProductIds(notificationService.parseLongList(c.getAttachedProductIdsJson()));
        dto.setAttachedCategoryIds(notificationService.parseLongList(c.getAttachedCategoryIdsJson()));
        dto.setLinkedPromotionType(c.getLinkedPromotionType());
        dto.setLinkedPromotionId(c.getLinkedPromotionId());
        if (c.getLinkedPromotionId() != null && c.getLinkedPromotionType() != null) {
            NotificationDetailDTO.LinkedPromotionDTO lp =
                    notificationService.resolveLinkedPromotion(c.getLinkedPromotionType(), c.getLinkedPromotionId());
            if (lp != null) dto.setLinkedPromotionName(lp.getName());
        }
        dto.setStatus(c.getStatus().name());
        dto.setScheduledAt(c.getScheduledAt());
        dto.setSentAt(c.getSentAt());
        dto.setTotalRecipients(c.getTotalRecipients() != null ? c.getTotalRecipients() : 0);
        dto.setSentPushCount(c.getSentPushCount() != null ? c.getSentPushCount() : 0);
        dto.setFailedPushCount(c.getFailedPushCount() != null ? c.getFailedPushCount() : 0);
        long readCount = notificationRepository.countByCampaignIdAndReadTrue(c.getId());
        dto.setReadCount(readCount);
        int totalRec = dto.getTotalRecipients();
        dto.setOpenRate(totalRec > 0 ? Math.round((readCount * 1000.0) / totalRec) / 10.0 : 0.0);
        dto.setCreatedBy(c.getCreatedBy());
        dto.setCreatedAt(c.getCreatedAt());
        dto.setUpdatedAt(c.getUpdatedAt());
        return dto;
    }

    private NotificationCampaignStatus parseCampaignStatus(String s) {
        if (s == null || s.isBlank() || "ALL".equalsIgnoreCase(s)) return null;
        try {
            return NotificationCampaignStatus.valueOf(s.trim().toUpperCase());
        } catch (IllegalArgumentException e) {
            return null;
        }
    }

    private NotificationPushStatus parsePushStatus(String s) {
        if (s == null || s.isBlank() || "ALL".equalsIgnoreCase(s)) return null;
        try {
            return NotificationPushStatus.valueOf(s.trim().toUpperCase());
        } catch (IllegalArgumentException e) {
            return null;
        }
    }

    private String toJson(Object obj) {
        try {
            return objectMapper.writeValueAsString(obj);
        } catch (Exception e) {
            return "[]";
        }
    }
}
