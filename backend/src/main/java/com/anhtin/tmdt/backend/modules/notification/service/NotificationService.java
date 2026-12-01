package com.anhtin.tmdt.backend.modules.notification.service;

import com.anhtin.tmdt.backend.modules.activationincentive.entity.ActivationIncentiveProgram;
import com.anhtin.tmdt.backend.modules.activationincentive.repository.ActivationIncentiveProgramRepository;
import com.anhtin.tmdt.backend.modules.common.dto.ProductDTO;
import com.anhtin.tmdt.backend.modules.notification.dto.*;
import com.anhtin.tmdt.backend.modules.notification.entity.*;
import com.anhtin.tmdt.backend.modules.notification.event.NotificationTriggerEvent;
import com.anhtin.tmdt.backend.modules.notification.repository.NotificationCampaignRepository;
import com.anhtin.tmdt.backend.modules.notification.repository.NotificationDeviceTokenRepository;
import com.anhtin.tmdt.backend.modules.notification.repository.NotificationRepository;
import com.anhtin.tmdt.backend.modules.product.entity.Category;
import com.anhtin.tmdt.backend.modules.product.repository.CategoryRepository;
import com.anhtin.tmdt.backend.modules.product.service.ProductService;
import com.anhtin.tmdt.backend.modules.promotion.entity.Promotion;
import com.anhtin.tmdt.backend.modules.promotion.repository.PromotionRepository;
import com.anhtin.tmdt.backend.modules.rebate.entity.AgencyRebateProgram;
import com.anhtin.tmdt.backend.modules.rebate.repository.AgencyRebateProgramRepository;
import com.anhtin.tmdt.backend.security.services.AgencyAccessUtils;
import com.anhtin.tmdt.backend.security.services.AgencyStaffUserDetails;
import com.anhtin.tmdt.backend.security.services.AgencyUserDetails;
import com.anhtin.tmdt.backend.security.services.UserDetailsImpl;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.*;

@Service
public class NotificationService {

    private static final Logger log = LoggerFactory.getLogger(NotificationService.class);

    private final NotificationRepository notificationRepository;
    private final NotificationDeviceTokenRepository tokenRepository;
    private final NotificationCampaignRepository campaignRepository;
    private final ExpoPushClient expoPushClient;
    private final ApplicationEventPublisher eventPublisher;
    private final ObjectMapper objectMapper;
    private final ProductService productService;
    private final CategoryRepository categoryRepository;
    private final PromotionRepository promotionRepository;
    private final AgencyRebateProgramRepository rebateProgramRepository;
    private final ActivationIncentiveProgramRepository activationIncentiveProgramRepository;

    public NotificationService(
            NotificationRepository notificationRepository,
            NotificationDeviceTokenRepository tokenRepository,
            NotificationCampaignRepository campaignRepository,
            ExpoPushClient expoPushClient,
            ApplicationEventPublisher eventPublisher,
            ObjectMapper objectMapper,
            ProductService productService,
            CategoryRepository categoryRepository,
            PromotionRepository promotionRepository,
            AgencyRebateProgramRepository rebateProgramRepository,
            ActivationIncentiveProgramRepository activationIncentiveProgramRepository
    ) {
        this.notificationRepository = notificationRepository;
        this.tokenRepository = tokenRepository;
        this.campaignRepository = campaignRepository;
        this.expoPushClient = expoPushClient;
        this.eventPublisher = eventPublisher;
        this.objectMapper = objectMapper;
        this.productService = productService;
        this.categoryRepository = categoryRepository;
        this.promotionRepository = promotionRepository;
        this.rebateProgramRepository = rebateProgramRepository;
        this.activationIncentiveProgramRepository = activationIncentiveProgramRepository;
    }

    public record RecipientKey(NotificationRecipientType type, Long recipientId, Long agencyId) {}

    public RecipientKey resolveRecipient(Authentication auth) {
        if (auth == null || auth.getPrincipal() == null) {
            throw new RuntimeException("Unauthorized");
        }
        Object principal = auth.getPrincipal();
        if (principal instanceof AgencyStaffUserDetails staff) {
            return new RecipientKey(NotificationRecipientType.AGENCY_STAFF, staff.getId(), staff.getAgencyId());
        }
        if (principal instanceof AgencyUserDetails agency) {
            return new RecipientKey(NotificationRecipientType.AGENCY, agency.getId(), agency.getId());
        }
        if (principal instanceof UserDetailsImpl user) {
            return new RecipientKey(NotificationRecipientType.USER, user.getId(), null);
        }
        throw new RuntimeException("Unsupported principal type");
    }

    /**
     * Publish domain notification event (processed asynchronously after DB commit).
     */
    public void publish(NotificationTriggerEvent event) {
        if (event == null || event.getRecipientType() == null || event.getRecipientId() == null) {
            return;
        }
        try {
            eventPublisher.publishEvent(event);
        } catch (Exception e) {
            log.warn("Failed publishing notification event {}: {}", event.getEventCode(), e.getMessage());
        }
    }

    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public Notification saveAndDispatch(NotificationTriggerEvent event) {
        if (event.getDedupKey() != null && !event.getDedupKey().isBlank()) {
            if (notificationRepository.existsByDedupKey(event.getDedupKey())) {
                log.debug("Skipping duplicated notification with dedupKey={}", event.getDedupKey());
                return null;
            }
        }

        Notification n = new Notification();
        n.setRecipientType(event.getRecipientType());
        n.setRecipientId(event.getRecipientId());
        n.setAgencyId(event.getAgencyId());
        n.setCategory(event.getCategory() != null ? event.getCategory() : NotificationCategory.SYSTEM);
        n.setEventCode(event.getEventCode() != null ? event.getEventCode() : "GENERAL");
        n.setTitle(event.getTitle());
        n.setBody(event.getBody());
        n.setImageUrl(event.getImageUrl());
        n.setHasRichContent(event.isHasRichContent());
        n.setReferenceType(event.getReferenceType());
        n.setReferenceId(event.getReferenceId());
        n.setDedupKey(event.getDedupKey());

        Map<String, Object> meta = new LinkedHashMap<>();
        if (event.getMetadata() != null) {
            meta.putAll(event.getMetadata());
        }
        if (event.getDeepLinkScreen() != null) {
            meta.put("deepLinkScreen", event.getDeepLinkScreen());
        }
        if (!meta.isEmpty()) {
            try {
                n.setMetadataJson(objectMapper.writeValueAsString(meta));
            } catch (Exception ignored) {}
        }

        n.setPushStatus(NotificationPushStatus.PENDING);
        final Notification savedNotification = notificationRepository.save(n);

        // Dispatch Push via Expo Push API
        List<NotificationDeviceToken> tokens = tokenRepository.findByRecipientTypeAndRecipientIdAndActiveTrue(
                event.getRecipientType(), event.getRecipientId()
        );

        if (tokens.isEmpty()) {
            savedNotification.setPushStatus(NotificationPushStatus.SKIPPED);
            return notificationRepository.save(savedNotification);
        }

        Map<String, Object> pushData = buildPushData(savedNotification, event.getDeepLinkScreen());
        List<ExpoPushClient.PushMessage> messages = tokens.stream()
                .map(t -> new ExpoPushClient.PushMessage(
                        t.getExpoPushToken(),
                        savedNotification.getTitle(),
                        savedNotification.getBody(),
                        pushData
                ))
                .toList();

        ExpoPushClient.BatchPushResult result = expoPushClient.sendBatch(messages);
        if (result.getSentCount() > 0) {
            savedNotification.setPushStatus(NotificationPushStatus.SENT);
        } else {
            savedNotification.setPushStatus(NotificationPushStatus.FAILED);
            savedNotification.setPushError(result.getLastError());
        }
        return notificationRepository.save(savedNotification);
    }

    public Map<String, Object> buildPushData(Notification n, String deepLinkScreen) {
        Map<String, Object> data = new LinkedHashMap<>();
        data.put("notificationId", n.getId());
        if (n.getCampaignId() != null) data.put("campaignId", n.getCampaignId());
        data.put("category", n.getCategory().name());
        data.put("eventCode", n.getEventCode());
        data.put("hasRichContent", n.isHasRichContent());
        if (n.getReferenceType() != null) data.put("referenceType", n.getReferenceType());
        if (n.getReferenceId() != null) data.put("referenceId", n.getReferenceId());
        if (deepLinkScreen != null) data.put("deepLinkScreen", deepLinkScreen);
        return data;
    }

    @Transactional(readOnly = true)
    public NotificationPageResponse getMyNotifications(
            Authentication auth,
            String categoryStr,
            boolean unreadOnly,
            int page,
            int size
    ) {
        RecipientKey key = resolveRecipient(auth);
        NotificationCategory category = parseCategory(categoryStr);
        Page<Notification> resultPage = notificationRepository.findForRecipient(
                key.type(),
                key.recipientId(),
                category,
                unreadOnly,
                PageRequest.of(Math.max(0, page), Math.min(Math.max(1, size), 100))
        );
        long unreadCount = notificationRepository.countByRecipientTypeAndRecipientIdAndReadFalse(
                key.type(), key.recipientId()
        );

        NotificationPageResponse response = new NotificationPageResponse();
        response.setContent(resultPage.getContent().stream().map(this::toDTO).toList());
        response.setUnreadCount(unreadCount);
        response.setTotalElements(resultPage.getTotalElements());
        response.setPage(resultPage.getNumber());
        response.setSize(resultPage.getSize());
        response.setHasMore(resultPage.hasNext());
        return response;
    }

    @Transactional(readOnly = true)
    public long getUnreadCount(Authentication auth) {
        RecipientKey key = resolveRecipient(auth);
        return notificationRepository.countByRecipientTypeAndRecipientIdAndReadFalse(
                key.type(), key.recipientId()
        );
    }

    @Transactional
    public NotificationDTO markAsRead(Long id, Authentication auth) {
        RecipientKey key = resolveRecipient(auth);
        Notification n = notificationRepository
                .findByIdAndRecipientTypeAndRecipientId(id, key.type(), key.recipientId())
                .orElseThrow(() -> new RuntimeException("Không tìm thấy thông báo"));
        if (!n.isRead()) {
            n.setRead(true);
            n.setReadAt(LocalDateTime.now());
            n = notificationRepository.save(n);
        }
        return toDTO(n);
    }

    @Transactional
    public int markAllAsRead(String categoryStr, Authentication auth) {
        RecipientKey key = resolveRecipient(auth);
        NotificationCategory category = parseCategory(categoryStr);
        return notificationRepository.markAllAsRead(key.type(), key.recipientId(), category, LocalDateTime.now());
    }

    @Transactional
    public NotificationDetailDTO getNotificationDetail(Long id, Authentication auth) {
        RecipientKey key = resolveRecipient(auth);
        Notification n = notificationRepository
                .findByIdAndRecipientTypeAndRecipientId(id, key.type(), key.recipientId())
                .orElseThrow(() -> new RuntimeException("Không tìm thấy thông báo"));

        if (!n.isRead()) {
            n.setRead(true);
            n.setReadAt(LocalDateTime.now());
            notificationRepository.save(n);
        }

        NotificationDetailDTO dto = new NotificationDetailDTO();
        dto.setId(n.getId());
        dto.setCampaignId(n.getCampaignId());
        dto.setCategory(n.getCategory().name());
        dto.setEventCode(n.getEventCode());
        dto.setTitle(n.getTitle());
        dto.setBody(n.getBody());
        dto.setImageUrl(n.getImageUrl());
        dto.setReferenceType(n.getReferenceType());
        dto.setReferenceId(n.getReferenceId());
        dto.setRead(n.isRead());
        dto.setCreatedAt(n.getCreatedAt());

        Map<String, Object> meta = parseJsonMap(n.getMetadataJson());
        if (meta.get("deepLinkScreen") != null) {
            dto.setDeepLinkScreen(String.valueOf(meta.get("deepLinkScreen")));
        }

        if (n.getCampaignId() != null) {
            campaignRepository.findById(n.getCampaignId()).ifPresent(campaign -> {
                dto.setDetailContent(campaign.getDetailContent());
                if (dto.getImageUrl() == null) dto.setImageUrl(campaign.getImageUrl());
                dto.setActionType(campaign.getActionType());
                dto.setActionTarget(campaign.getActionTarget());

                // Hydrate attached products with live agency pricing
                List<Long> productIds = parseLongList(campaign.getAttachedProductIdsJson());
                if (!productIds.isEmpty()) {
                    List<ProductDTO> products = new ArrayList<>();
                    boolean canViewPrices = AgencyAccessUtils.canViewPrices(auth);
                    for (Long pid : productIds) {
                        try {
                            ProductDTO p = productService.getProductById(pid, key.agencyId(), null);
                            if (p != null) {
                                if (!canViewPrices) {
                                    AgencyAccessUtils.maskProductPrices(p);
                                }
                                products.add(p);
                            }
                        } catch (Exception ex) {
                            log.debug("Skipping unavailable product {} in notification detail: {}", pid, ex.getMessage());
                        }
                    }
                    dto.setAttachedProducts(products);
                }

                // Hydrate attached categories
                List<Long> categoryIds = parseLongList(campaign.getAttachedCategoryIdsJson());
                if (!categoryIds.isEmpty()) {
                    List<Category> cats = categoryRepository.findAllById(categoryIds);
                    Map<Long, Category> catMap = new HashMap<>();
                    for (Category c : cats) catMap.put(c.getId(), c);
                    List<NotificationDetailDTO.AttachedCategoryDTO> orderedCats = new ArrayList<>();
                    for (Long cid : categoryIds) {
                        Category c = catMap.get(cid);
                        if (c != null) {
                            orderedCats.add(new NotificationDetailDTO.AttachedCategoryDTO(
                                    c.getId(), c.getName(), c.getImageUrl()
                            ));
                        }
                    }
                    dto.setAttachedCategories(orderedCats);
                }

                // Hydrate linked promotion / rebate / activation incentive
                if (campaign.getLinkedPromotionId() != null && campaign.getLinkedPromotionType() != null) {
                    dto.setLinkedPromotion(resolveLinkedPromotion(
                            campaign.getLinkedPromotionType(),
                            campaign.getLinkedPromotionId()
                    ));
                }
            });
        }

        return dto;
    }

    public NotificationDetailDTO.LinkedPromotionDTO resolveLinkedPromotion(String type, Long id) {
        if (type == null || id == null) return null;
        try {
            switch (type.toUpperCase()) {
                case "PROMOTION" -> {
                    Promotion p = promotionRepository.findById(id).orElse(null);
                    if (p == null) return null;
                    NotificationDetailDTO.LinkedPromotionDTO dto = new NotificationDetailDTO.LinkedPromotionDTO();
                    dto.setType("PROMOTION");
                    dto.setId(p.getId());
                    dto.setCode(p.getCode());
                    dto.setName("Mã khuyến mãi: " + p.getCode());
                    dto.setDescription(p.getDescription());
                    dto.setStartDate(p.getStartDate());
                    dto.setEndDate(p.getEndDate());
                    dto.setDeepLinkScreen("Promotions");
                    return dto;
                }
                case "REBATE" -> {
                    AgencyRebateProgram r = rebateProgramRepository.findById(id).orElse(null);
                    if (r == null) return null;
                    NotificationDetailDTO.LinkedPromotionDTO dto = new NotificationDetailDTO.LinkedPromotionDTO();
                    dto.setType("REBATE");
                    dto.setId(r.getId());
                    dto.setCode(r.getCode());
                    dto.setName(r.getName());
                    dto.setDescription(r.getDescription());
                    dto.setStartDate(r.getStartDate());
                    dto.setEndDate(r.getEndDate());
                    dto.setDeepLinkScreen("AgencyRebate");
                    return dto;
                }
                case "ACTIVATION_INCENTIVE" -> {
                    ActivationIncentiveProgram a = activationIncentiveProgramRepository.findById(id).orElse(null);
                    if (a == null) return null;
                    NotificationDetailDTO.LinkedPromotionDTO dto = new NotificationDetailDTO.LinkedPromotionDTO();
                    dto.setType("ACTIVATION_INCENTIVE");
                    dto.setId(a.getId());
                    dto.setCode(a.getCode());
                    dto.setName(a.getAppDisplayName() != null ? a.getAppDisplayName() : a.getName());
                    dto.setDescription(a.getDescription());
                    dto.setStartDate(a.getStartDate());
                    dto.setEndDate(a.getEndDate());
                    dto.setDeepLinkScreen("Promotions");
                    return dto;
                }
                default -> {
                    return null;
                }
            }
        } catch (Exception e) {
            log.warn("Error resolving linked promotion {}:{}: {}", type, id, e.getMessage());
            return null;
        }
    }

    @Transactional
    public void registerDeviceToken(RegisterDeviceTokenRequest request, Authentication auth) {
        if (request == null || request.getExpoPushToken() == null || request.getExpoPushToken().isBlank()) {
            throw new RuntimeException("expoPushToken không được để trống");
        }
        RecipientKey key = resolveRecipient(auth);
        String tokenStr = request.getExpoPushToken().trim();

        NotificationDeviceToken token = tokenRepository.findByExpoPushToken(tokenStr)
                .orElseGet(NotificationDeviceToken::new);

        token.setExpoPushToken(tokenStr);
        token.setRecipientType(key.type());
        token.setRecipientId(key.recipientId());
        token.setPlatform(request.getPlatform() != null && !request.getPlatform().isBlank()
                ? request.getPlatform().toUpperCase() : "ANDROID");
        token.setDeviceName(request.getDeviceName());
        token.setActive(true);
        token.setLastSeenAt(LocalDateTime.now());
        tokenRepository.save(token);
    }

    @Transactional
    public void unregisterDeviceToken(String expoPushToken, Authentication auth) {
        if (expoPushToken == null || expoPushToken.isBlank()) return;
        tokenRepository.findByExpoPushToken(expoPushToken.trim()).ifPresent(token -> {
            token.setActive(false);
            token.setLastSeenAt(LocalDateTime.now());
            tokenRepository.save(token);
        });
    }

    public NotificationDTO toDTO(Notification n) {
        NotificationDTO dto = new NotificationDTO();
        dto.setId(n.getId());
        dto.setCampaignId(n.getCampaignId());
        dto.setCategory(n.getCategory().name());
        dto.setType(n.getCategory().name());
        dto.setEventCode(n.getEventCode());
        dto.setTitle(n.getTitle());
        dto.setBody(n.getBody());
        dto.setImageUrl(n.getImageUrl());
        dto.setHasRichContent(n.isHasRichContent());
        dto.setReferenceType(n.getReferenceType());
        dto.setReferenceId(n.getReferenceId());
        dto.setRead(n.isRead());
        dto.setReadAt(n.getReadAt());
        dto.setCreatedAt(n.getCreatedAt());

        Map<String, Object> meta = parseJsonMap(n.getMetadataJson());
        if (!meta.isEmpty()) {
            dto.setMetadata(meta);
            if (meta.get("deepLinkScreen") != null) {
                dto.setDeepLinkScreen(String.valueOf(meta.get("deepLinkScreen")));
            }
        }
        return dto;
    }

    public NotificationCategory parseCategory(String categoryStr) {
        if (categoryStr == null || categoryStr.isBlank() || "ALL".equalsIgnoreCase(categoryStr)) {
            return null;
        }
        try {
            return NotificationCategory.valueOf(categoryStr.trim().toUpperCase());
        } catch (IllegalArgumentException e) {
            return null;
        }
    }

    public List<Long> parseLongList(String json) {
        if (json == null || json.isBlank()) return new ArrayList<>();
        try {
            return objectMapper.readValue(json, new TypeReference<List<Long>>() {});
        } catch (Exception e) {
            return new ArrayList<>();
        }
    }

    public Map<String, Object> parseJsonMap(String json) {
        if (json == null || json.isBlank()) return Collections.emptyMap();
        try {
            return objectMapper.readValue(json, new TypeReference<Map<String, Object>>() {});
        } catch (Exception e) {
            return Collections.emptyMap();
        }
    }
}
