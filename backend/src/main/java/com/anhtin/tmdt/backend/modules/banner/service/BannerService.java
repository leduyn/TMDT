package com.anhtin.tmdt.backend.modules.banner.service;

import com.anhtin.tmdt.backend.modules.agency.entity.Agency;
import com.anhtin.tmdt.backend.modules.agency.entity.AgencyRanking;
import com.anhtin.tmdt.backend.modules.agency.repository.AgencyRankingRepository;
import com.anhtin.tmdt.backend.modules.agency.repository.AgencyRepository;
import com.anhtin.tmdt.backend.modules.banner.dto.*;
import com.anhtin.tmdt.backend.modules.banner.entity.*;
import com.anhtin.tmdt.backend.modules.banner.repository.BannerRepository;
import com.anhtin.tmdt.backend.modules.banner.repository.BannerUserLogRepository;
import com.anhtin.tmdt.backend.modules.customer.entity.CustomerGroup;
import com.anhtin.tmdt.backend.modules.customer.repository.CustomerGroupRepository;
import com.anhtin.tmdt.backend.modules.user.entity.User;
import com.anhtin.tmdt.backend.modules.user.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

@Service
@SuppressWarnings("null")
public class BannerService {

    @Autowired
    private BannerRepository bannerRepository;

    @Autowired
    private BannerUserLogRepository logRepository;

    @Autowired
    private AudienceEvaluatorService audienceEvaluatorService;

    @Autowired
    private CustomerGroupRepository customerGroupRepository;

    @Autowired
    private AgencyRepository agencyRepository;

    @Autowired
    private AgencyRankingRepository agencyRankingRepository;

    @Autowired
    private UserRepository userRepository;

    public List<BannerDTO> getAllBanners(BannerPlacementType placementType, Boolean active) {
        return bannerRepository.findAllByOrderByPriorityDescCreatedAtDesc().stream()
                .filter(b -> placementType == null || b.getPlacementType() == placementType)
                .filter(b -> active == null || b.isActive() == active)
                .map(b -> toAdminDTO(b, true))
                .collect(Collectors.toList());
    }

    public BannerDTO getBannerById(Long id) {
        Banner banner = bannerRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy banner với ID: " + id));
        return toAdminDTO(banner, true);
    }

    @Transactional
    public BannerDTO createBanner(BannerRequest req) {
        Banner banner = new Banner();
        applyRequest(banner, req);
        Banner saved = bannerRepository.save(banner);
        return toAdminDTO(saved, false);
    }

    @Transactional
    public BannerDTO updateBanner(Long id, BannerRequest req) {
        Banner banner = bannerRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy banner với ID: " + id));
        applyRequest(banner, req);
        Banner saved = bannerRepository.save(banner);
        return toAdminDTO(saved, true);
    }

    @Transactional
    public BannerDTO toggleActive(Long id) {
        Banner banner = bannerRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy banner với ID: " + id));
        banner.setActive(!banner.isActive());
        return toAdminDTO(bannerRepository.save(banner), true);
    }

    @Transactional
    public void deleteBanner(Long id) {
        if (!bannerRepository.existsById(id)) {
            throw new RuntimeException("Không tìm thấy banner với ID: " + id);
        }
        logRepository.deleteByBannerId(id);
        bannerRepository.deleteById(id);
    }

    public BannerFilterOptionsDTO getFilterOptions() {
        BannerFilterOptionsDTO options = new BannerFilterOptionsDTO();

        for (CustomerGroup g : customerGroupRepository.findAll()) {
            options.getCustomerGroups().add(new BannerFilterOptionsDTO.OptionItem(
                    g.getId(), g.getName(), g.getDescription()));
        }

        Set<String> provinces = new TreeSet<>(String.CASE_INSENSITIVE_ORDER);
        for (Agency a : agencyRepository.findAll()) {
            if (a.getOldProvinceName() != null && !a.getOldProvinceName().isBlank()) {
                provinces.add(a.getOldProvinceName().trim());
            }
            options.getAgencies().add(new BannerFilterOptionsDTO.OptionItem(
                    a.getId(),
                    a.getName() + (a.getCode() != null ? " (" + a.getCode() + ")" : ""),
                    a.getType() != null ? a.getType().name() : ""));
        }
        options.setProvinces(new ArrayList<>(provinces));

        Set<String> ranks = new LinkedHashSet<>(List.of("BRONZE", "SILVER", "GOLD", "PLATINUM", "DIAMOND"));
        for (AgencyRanking r : agencyRankingRepository.findAll()) {
            if (r.getRankLevel() != null && !r.getRankLevel().isBlank()) {
                ranks.add(r.getRankLevel().trim().toUpperCase());
            }
        }
        options.setRankLevels(new ArrayList<>(ranks));

        for (User u : userRepository.findAll()) {
            String display = u.getOrganizationName() != null && !u.getOrganizationName().isBlank()
                    ? u.getOrganizationName() + " (" + u.getUsername() + ")"
                    : u.getUsername();
            options.getUsers().add(new BannerFilterOptionsDTO.OptionItem(
                    u.getId(), display, u.getRole() != null ? u.getRole().name() : ""));
        }

        return options;
    }

    public List<BannerRuntimeDTO> getRuntimeBanners(
            BannerPlacementType placement,
            String pageKey,
            String targetId,
            BannerPlatform platform,
            String deviceId,
            String sessionId,
            Authentication authentication
    ) {
        if (placement == null) {
            return Collections.emptyList();
        }

        LocalDateTime now = LocalDateTime.now();
        BannerPlatform effectivePlatform = platform != null ? platform : BannerPlatform.MOBILE;
        AudienceContext ctx = audienceEvaluatorService.resolveContext(authentication);

        // Pre-auth launch banners are only served when not authenticated (or explicitly requested before login)
        List<Banner> candidates = bannerRepository.findByActiveTrueAndPlacementTypeOrderByPriorityDescIdDesc(placement)
                .stream()
                .filter(b -> b.getStartDate() == null || !now.isBefore(b.getStartDate()))
                .filter(b -> b.getEndDate() == null || !now.isAfter(b.getEndDate()))
                .filter(b -> b.getPlatform() == BannerPlatform.ALL || b.getPlatform() == effectivePlatform)
                .filter(b -> placement != BannerPlacementType.PAGE_OPEN || matchesPageKey(b.getPageKey(), pageKey))
                .filter(b -> b.getContextTargetId() == null || b.getContextTargetId().isBlank()
                        || (targetId != null && b.getContextTargetId().trim().equalsIgnoreCase(targetId.trim())))
                .filter(b -> audienceEvaluatorService.matches(b, ctx))
                .collect(Collectors.toList());

        if (candidates.isEmpty()) {
            return Collections.emptyList();
        }

        Map<Long, BannerUserLog> logMap = loadUserLogs(candidates, ctx, deviceId);

        return candidates.stream()
                .filter(b -> allowsFrequency(b, logMap.get(b.getId()), sessionId, now))
                .filter(b -> !buildRuntimeSlides(b).isEmpty())
                .map(this::toRuntimeDTO)
                .collect(Collectors.toList());
    }

    @Transactional
    public void trackEvent(Long bannerId, BannerTrackRequest req, Authentication authentication) {
        if (!bannerRepository.existsById(bannerId)) {
            return;
        }
        AudienceContext ctx = audienceEvaluatorService.resolveContext(authentication);
        String principalType = ctx.isAuthenticated() ? ctx.getPrincipalType() : "GUEST";
        Long principalId = ctx.isAuthenticated() ? ctx.getPrincipalId() : null;
        String deviceId = req.getDeviceId();

        if (!ctx.isAuthenticated() && (deviceId == null || deviceId.isBlank())) {
            return;
        }

        BannerUserLog log;
        if (principalId != null) {
            log = logRepository.findFirstByBannerIdAndPrincipalTypeAndPrincipalId(bannerId, principalType, principalId)
                    .orElseGet(BannerUserLog::new);
        } else {
            log = logRepository.findFirstByBannerIdAndPrincipalTypeAndDeviceId(bannerId, "GUEST", deviceId)
                    .orElseGet(BannerUserLog::new);
        }

        log.setBannerId(bannerId);
        log.setPrincipalType(principalType);
        log.setPrincipalId(principalId);
        if (deviceId != null && !deviceId.isBlank()) {
            log.setDeviceId(deviceId);
        }
        if (req.getSessionId() != null && !req.getSessionId().isBlank()) {
            log.setLastSessionId(req.getSessionId());
        }

        LocalDateTime now = LocalDateTime.now();
        String eventType = req.getEventType() != null ? req.getEventType().trim().toUpperCase() : "IMPRESSION";
        switch (eventType) {
            case "CLICK" -> {
                log.setClickCount((log.getClickCount() != null ? log.getClickCount() : 0) + 1);
                log.setLastClickedAt(now);
            }
            case "DISMISS" -> {
                log.setDismissCount((log.getDismissCount() != null ? log.getDismissCount() : 0) + 1);
                log.setLastDismissedAt(now);
                if (log.getLastShownAt() == null) {
                    log.setLastShownAt(now);
                }
            }
            default -> {
                log.setImpressionCount((log.getImpressionCount() != null ? log.getImpressionCount() : 0) + 1);
                if (log.getFirstShownAt() == null) {
                    log.setFirstShownAt(now);
                }
                log.setLastShownAt(now);
            }
        }

        logRepository.save(log);
    }

    private Map<Long, BannerUserLog> loadUserLogs(List<Banner> candidates, AudienceContext ctx, String deviceId) {
        List<Long> bannerIds = candidates.stream().map(Banner::getId).collect(Collectors.toList());
        List<BannerUserLog> logs = Collections.emptyList();
        if (ctx.isAuthenticated() && ctx.getPrincipalId() != null) {
            logs = logRepository.findByBannerIdInAndPrincipalTypeAndPrincipalId(
                    bannerIds, ctx.getPrincipalType(), ctx.getPrincipalId());
        } else if (deviceId != null && !deviceId.isBlank()) {
            logs = logRepository.findByBannerIdInAndPrincipalTypeAndDeviceId(
                    bannerIds, "GUEST", deviceId);
        }
        Map<Long, BannerUserLog> map = new HashMap<>();
        for (BannerUserLog log : logs) {
            map.putIfAbsent(log.getBannerId(), log);
        }
        return map;
    }

    private boolean allowsFrequency(Banner banner, BannerUserLog log, String sessionId, LocalDateTime now) {
        if (log == null) {
            return true;
        }
        Integer maxImp = banner.getMaxImpressionsPerUser();
        if (maxImp != null && maxImp > 0 && log.getImpressionCount() >= maxImp) {
            return false;
        }

        BannerFrequencyType freq = banner.getFrequencyType() != null
                ? banner.getFrequencyType()
                : BannerFrequencyType.ALWAYS;

        return switch (freq) {
            case ALWAYS -> true;
            case ONCE_EVER -> log.getImpressionCount() == 0;
            case ONCE_PER_DAY -> log.getLastShownAt() == null
                    || !log.getLastShownAt().toLocalDate().equals(now.toLocalDate());
            case ONCE_PER_SESSION -> sessionId == null || sessionId.isBlank()
                    || !sessionId.equals(log.getLastSessionId());
            case COOLDOWN_HOURS -> {
                int hours = banner.getCooldownHours() != null && banner.getCooldownHours() > 0
                        ? banner.getCooldownHours()
                        : 24;
                yield log.getLastShownAt() == null
                        || !log.getLastShownAt().plusHours(hours).isAfter(now);
            }
        };
    }

    private boolean matchesPageKey(String configuredPageKeys, String requestedPageKey) {
        if (requestedPageKey == null || requestedPageKey.isBlank()) {
            return false;
        }
        if (configuredPageKeys == null || configuredPageKeys.isBlank()) {
            return false;
        }
        String reqNorm = requestedPageKey.trim();
        for (String part : configuredPageKeys.split(",")) {
            String key = part.trim();
            if ("*".equals(key) || key.equalsIgnoreCase(reqNorm)) {
                return true;
            }
        }
        return false;
    }

    private void applyRequest(Banner banner, BannerRequest req) {
        banner.setTitle(req.getTitle().trim());
        banner.setSubtitle(req.getSubtitle());
        banner.setDescription(req.getDescription());

        BannerPlacementType placement = req.getPlacementType() != null ? req.getPlacementType() : BannerPlacementType.HOME;
        banner.setPlacementType(placement);
        banner.setSlotCode(req.getSlotCode());
        banner.setPageKey(req.getPageKey());
        banner.setContextTargetId(req.getContextTargetId());

        BannerDisplayMode defaultDisplayMode = (placement == BannerPlacementType.HOME)
                ? BannerDisplayMode.CAROUSEL
                : BannerDisplayMode.POPUP_MODAL;
        banner.setDisplayMode(req.getDisplayMode() != null ? req.getDisplayMode() : defaultDisplayMode);
        banner.setSizeMode(req.getSizeMode() != null ? req.getSizeMode() : BannerSizeMode.DEFAULT);
        banner.setBannerWidth(req.getBannerWidth());
        banner.setBannerHeight(req.getBannerHeight());
        banner.setAspectRatio(req.getAspectRatio());
        banner.setWidthPercent(req.getWidthPercent());
        banner.setPlatform(req.getPlatform() != null ? req.getPlatform() : BannerPlatform.MOBILE);

        banner.setPriority(req.getPriority() != null ? req.getPriority() : 0);
        banner.setActive(req.getActive() != null ? req.getActive() : true);
        banner.setStartDate(req.getStartDate());
        banner.setEndDate(req.getEndDate());

        banner.setFrequencyType(req.getFrequencyType() != null ? req.getFrequencyType() : BannerFrequencyType.ALWAYS);
        banner.setCooldownHours(req.getCooldownHours());
        banner.setMaxImpressionsPerUser(req.getMaxImpressionsPerUser());
        banner.setDelaySeconds(req.getDelaySeconds() != null ? req.getDelaySeconds() : 0);
        banner.setDismissible(req.getDismissible() != null ? req.getDismissible() : true);
        banner.setAutoPlay(Boolean.TRUE.equals(req.getAutoPlay()));
        int interval = req.getSlideIntervalSeconds() != null && req.getSlideIntervalSeconds() >= 1
                ? req.getSlideIntervalSeconds()
                : 4;
        banner.setSlideIntervalSeconds(interval);

        applySlides(banner, req, placement);

        BannerAudienceMode audienceMode = req.getAudienceMode() != null
                ? req.getAudienceMode()
                : (placement == BannerPlacementType.APP_LAUNCH_PRE_AUTH ? BannerAudienceMode.GUEST_ONLY : BannerAudienceMode.ALL);
        banner.setAudienceMode(audienceMode);
        banner.setConditionMatchMode(req.getConditionMatchMode() != null ? req.getConditionMatchMode() : BannerMatchMode.ALL);

        BannerAudienceRule rule = banner.getAudienceRule();
        if (rule == null) {
            rule = new BannerAudienceRule();
        }
        AudienceEvaluatorService.applyRuleDTO(req.getAudienceRule(), rule);
        banner.setAudienceRule(rule);
    }

    private void applySlides(Banner banner, BannerRequest req, BannerPlacementType placement) {
        List<BannerSlideDTO> reqSlides = req.getSlides();
        List<BannerSlide> nextSlides = new ArrayList<>();

        if (reqSlides != null && !reqSlides.isEmpty()) {
            if (placement == BannerPlacementType.HOME && reqSlides.size() > 1) {
                throw new IllegalArgumentException("Banner Trang chủ (HOME) chỉ cho phép tối đa 1 slide (1 hình ảnh hoặc 1 video).");
            }
            for (int i = 0; i < reqSlides.size(); i++) {
                BannerSlideDTO sDto = reqSlides.get(i);
                BannerMediaType mediaType = sDto.getMediaType() != null ? sDto.getMediaType() : BannerMediaType.IMAGE;
                String img = trimOrNull(sDto.getImageUrl());
                String mobileImg = trimOrNull(sDto.getMobileImageUrl());
                String video = trimOrNull(sDto.getVideoUrl());

                if (mediaType == BannerMediaType.VIDEO && video == null) {
                    throw new IllegalArgumentException("Slide #" + (i + 1) + " chọn loại VIDEO nên cần URL video.");
                }
                if (mediaType == BannerMediaType.IMAGE && img == null && mobileImg == null) {
                    throw new IllegalArgumentException("Slide #" + (i + 1) + " chọn loại IMAGE nên cần URL hình ảnh.");
                }

                BannerSlide slide = new BannerSlide();
                slide.setSlideOrder(sDto.getSlideOrder() != null ? sDto.getSlideOrder() : i);
                slide.setMediaType(mediaType);
                slide.setImageUrl(img);
                slide.setMobileImageUrl(mobileImg);
                slide.setVideoUrl(video);
                slide.setTitle(trimOrNull(sDto.getTitle()));
                slide.setSubtitle(trimOrNull(sDto.getSubtitle()));
                slide.setDescription(trimOrNull(sDto.getDescription()));
                slide.setCtaLabel(trimOrNull(sDto.getCtaLabel()));
                slide.setActionType(sDto.getActionType() != null ? sDto.getActionType() : BannerActionType.NONE);
                slide.setActionTarget(trimOrNull(sDto.getActionTarget()));
                slide.setActive(sDto.getActive() != null ? sDto.getActive() : true);
                nextSlides.add(slide);
            }
            banner.setSlides(nextSlides);

            // Sync top-level legacy fallback fields from slide #1
            BannerSlideDTO first = reqSlides.get(0);
            String firstImg = trimOrNull(first.getImageUrl());
            if (firstImg == null) {
                firstImg = trimOrNull(req.getImageUrl());
            }
            banner.setImageUrl(firstImg != null ? firstImg : trimOrNull(first.getVideoUrl()));
            banner.setMobileImageUrl(trimOrNull(first.getMobileImageUrl()));
            banner.setCtaLabel(trimOrNull(first.getCtaLabel()) != null ? trimOrNull(first.getCtaLabel()) : req.getCtaLabel());
            banner.setActionType(first.getActionType() != null ? first.getActionType()
                    : (req.getActionType() != null ? req.getActionType() : BannerActionType.NONE));
            banner.setActionTarget(trimOrNull(first.getActionTarget()) != null
                    ? trimOrNull(first.getActionTarget()) : req.getActionTarget());
        } else {
            String legacyImg = trimOrNull(req.getImageUrl());
            if (legacyImg == null) {
                throw new IllegalArgumentException("Cần ít nhất 1 slide (hình ảnh hoặc video) cho banner.");
            }
            banner.setImageUrl(legacyImg);
            banner.setMobileImageUrl(trimOrNull(req.getMobileImageUrl()));
            banner.setCtaLabel(trimOrNull(req.getCtaLabel()));
            banner.setActionType(req.getActionType() != null ? req.getActionType() : BannerActionType.NONE);
            banner.setActionTarget(trimOrNull(req.getActionTarget()));

            BannerSlide slide = new BannerSlide();
            slide.setSlideOrder(0);
            slide.setMediaType(BannerMediaType.IMAGE);
            slide.setImageUrl(legacyImg);
            slide.setMobileImageUrl(trimOrNull(req.getMobileImageUrl()));
            slide.setTitle(banner.getTitle());
            slide.setSubtitle(banner.getSubtitle());
            slide.setDescription(banner.getDescription());
            slide.setCtaLabel(banner.getCtaLabel());
            slide.setActionType(banner.getActionType());
            slide.setActionTarget(banner.getActionTarget());
            slide.setActive(true);
            nextSlides.add(slide);
            banner.setSlides(nextSlides);
        }
    }

    private String trimOrNull(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }

    private List<BannerSlideDTO> buildAdminSlides(Banner b) {
        if (b.getSlides() != null && !b.getSlides().isEmpty()) {
            return b.getSlides().stream().map(this::toSlideDTO).collect(Collectors.toList());
        }
        return synthesizeFallbackSlideList(b);
    }

    private List<BannerSlideDTO> buildRuntimeSlides(Banner b) {
        if (b.getSlides() != null && !b.getSlides().isEmpty()) {
            return b.getSlides().stream()
                    .filter(BannerSlide::isActive)
                    .map(this::toSlideDTO)
                    .collect(Collectors.toList());
        }
        return synthesizeFallbackSlideList(b);
    }

    private List<BannerSlideDTO> synthesizeFallbackSlideList(Banner b) {
        String img = trimOrNull(b.getImageUrl());
        String mobileImg = trimOrNull(b.getMobileImageUrl());
        if (img == null && mobileImg == null) {
            return Collections.emptyList();
        }
        BannerSlideDTO fallback = new BannerSlideDTO();
        fallback.setSlideOrder(0);
        fallback.setMediaType(BannerMediaType.IMAGE);
        fallback.setImageUrl(img);
        fallback.setMobileImageUrl(mobileImg);
        fallback.setTitle(b.getTitle());
        fallback.setSubtitle(b.getSubtitle());
        fallback.setDescription(b.getDescription());
        fallback.setCtaLabel(b.getCtaLabel());
        fallback.setActionType(b.getActionType() != null ? b.getActionType() : BannerActionType.NONE);
        fallback.setActionTarget(b.getActionTarget());
        fallback.setActive(true);
        return List.of(fallback);
    }

    private BannerSlideDTO toSlideDTO(BannerSlide slide) {
        BannerSlideDTO dto = new BannerSlideDTO();
        dto.setId(slide.getId());
        dto.setSlideOrder(slide.getSlideOrder());
        dto.setMediaType(slide.getMediaType() != null ? slide.getMediaType() : BannerMediaType.IMAGE);
        dto.setImageUrl(slide.getImageUrl());
        dto.setMobileImageUrl(slide.getMobileImageUrl());
        dto.setVideoUrl(slide.getVideoUrl());
        dto.setTitle(slide.getTitle());
        dto.setSubtitle(slide.getSubtitle());
        dto.setDescription(slide.getDescription());
        dto.setCtaLabel(slide.getCtaLabel());
        dto.setActionType(slide.getActionType() != null ? slide.getActionType() : BannerActionType.NONE);
        dto.setActionTarget(slide.getActionTarget());
        dto.setActive(slide.isActive());
        return dto;
    }

    private BannerDTO toAdminDTO(Banner b, boolean includeStats) {
        BannerDTO dto = new BannerDTO();
        dto.setId(b.getId());
        dto.setTitle(b.getTitle());
        dto.setSubtitle(b.getSubtitle());
        dto.setDescription(b.getDescription());
        dto.setImageUrl(b.getImageUrl());
        dto.setMobileImageUrl(b.getMobileImageUrl());
        dto.setCtaLabel(b.getCtaLabel());
        dto.setActionType(b.getActionType());
        dto.setActionTarget(b.getActionTarget());
        dto.setPlacementType(b.getPlacementType());
        dto.setSlotCode(b.getSlotCode());
        dto.setPageKey(b.getPageKey());
        dto.setContextTargetId(b.getContextTargetId());
        dto.setDisplayMode(b.getDisplayMode());
        dto.setSizeMode(b.getSizeMode() != null ? b.getSizeMode() : BannerSizeMode.DEFAULT);
        dto.setBannerWidth(b.getBannerWidth());
        dto.setBannerHeight(b.getBannerHeight());
        dto.setAspectRatio(b.getAspectRatio());
        dto.setWidthPercent(b.getWidthPercent());
        dto.setPlatform(b.getPlatform());
        dto.setPriority(b.getPriority());
        dto.setActive(b.isActive());
        dto.setStartDate(b.getStartDate());
        dto.setEndDate(b.getEndDate());
        dto.setFrequencyType(b.getFrequencyType());
        dto.setCooldownHours(b.getCooldownHours());
        dto.setMaxImpressionsPerUser(b.getMaxImpressionsPerUser());
        dto.setDelaySeconds(b.getDelaySeconds());
        dto.setDismissible(b.isDismissible());
        dto.setAutoPlay(b.isAutoPlay());
        dto.setSlideIntervalSeconds(b.getSlideIntervalSeconds() != null ? b.getSlideIntervalSeconds() : 4);
        dto.setSlides(buildAdminSlides(b));
        dto.setAudienceMode(b.getAudienceMode());
        dto.setConditionMatchMode(b.getConditionMatchMode());
        dto.setAudienceRule(AudienceEvaluatorService.toRuleDTO(b.getAudienceRule()));
        dto.setCreatedAt(b.getCreatedAt());
        dto.setUpdatedAt(b.getUpdatedAt());

        if (includeStats && b.getId() != null) {
            dto.setTotalImpressions(logRepository.sumImpressionsByBannerId(b.getId()));
            dto.setTotalClicks(logRepository.sumClicksByBannerId(b.getId()));
            dto.setTotalDismisses(logRepository.sumDismissesByBannerId(b.getId()));
        }
        return dto;
    }

    private BannerRuntimeDTO toRuntimeDTO(Banner b) {
        BannerRuntimeDTO dto = new BannerRuntimeDTO();
        dto.setId(b.getId());
        dto.setTitle(b.getTitle());
        dto.setSubtitle(b.getSubtitle());
        dto.setDescription(b.getDescription());
        dto.setImageUrl(b.getImageUrl());
        dto.setMobileImageUrl(b.getMobileImageUrl());
        dto.setCtaLabel(b.getCtaLabel());
        dto.setActionType(b.getActionType());
        dto.setActionTarget(b.getActionTarget());
        dto.setPlacementType(b.getPlacementType());
        dto.setSlotCode(b.getSlotCode());
        dto.setPageKey(b.getPageKey());
        dto.setContextTargetId(b.getContextTargetId());
        dto.setDisplayMode(b.getDisplayMode());
        dto.setSizeMode(b.getSizeMode() != null ? b.getSizeMode() : BannerSizeMode.DEFAULT);
        dto.setBannerWidth(b.getBannerWidth());
        dto.setBannerHeight(b.getBannerHeight());
        dto.setAspectRatio(b.getAspectRatio());
        dto.setWidthPercent(b.getWidthPercent());
        dto.setPriority(b.getPriority());
        dto.setFrequencyType(b.getFrequencyType());
        dto.setCooldownHours(b.getCooldownHours());
        dto.setDelaySeconds(b.getDelaySeconds());
        dto.setDismissible(b.isDismissible());
        dto.setAutoPlay(b.isAutoPlay());
        dto.setSlideIntervalSeconds(b.getSlideIntervalSeconds() != null ? b.getSlideIntervalSeconds() : 4);
        dto.setSlides(buildRuntimeSlides(b));
        return dto;
    }
}

