package com.anhtin.tmdt.backend.modules.banner.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "banners")
public class Banner {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 255)
    private String title;

    @Column(length = 500)
    private String subtitle;

    @Column(columnDefinition = "TEXT")
    private String description;

    @Column(name = "image_url", length = 1000)
    private String imageUrl;

    @Column(name = "mobile_image_url", length = 1000)
    private String mobileImageUrl;

    @Column(name = "cta_label", length = 100)
    private String ctaLabel;

    @Enumerated(EnumType.STRING)
    @Column(name = "action_type", nullable = false, length = 30)
    private BannerActionType actionType = BannerActionType.NONE;

    @Column(name = "action_target", length = 500)
    private String actionTarget;

    @Enumerated(EnumType.STRING)
    @Column(name = "placement_type", nullable = false, length = 40)
    private BannerPlacementType placementType = BannerPlacementType.HOME;

    @Column(name = "slot_code", length = 60)
    private String slotCode;

    @Column(name = "page_key", length = 120)
    private String pageKey;

    @Column(name = "context_target_id", length = 100)
    private String contextTargetId;

    @Enumerated(EnumType.STRING)
    @Column(name = "display_mode", nullable = false, length = 30)
    private BannerDisplayMode displayMode = BannerDisplayMode.CAROUSEL;

    @Enumerated(EnumType.STRING)
    @Column(name = "size_mode", columnDefinition = "varchar(30) not null default 'DEFAULT'")
    private BannerSizeMode sizeMode = BannerSizeMode.DEFAULT;

    @Column(name = "banner_width")
    private Integer bannerWidth;

    @Column(name = "banner_height")
    private Integer bannerHeight;

    @Column(name = "aspect_ratio", length = 30)
    private String aspectRatio;

    @Column(name = "width_percent")
    private Integer widthPercent;

    @Enumerated(EnumType.STRING)
    @Column(name = "platform", nullable = false, length = 20)
    private BannerPlatform platform = BannerPlatform.MOBILE;

    @Column(nullable = false)
    private Integer priority = 0;

    @Column(nullable = false)
    private boolean active = true;

    @Column(name = "start_date")
    private LocalDateTime startDate;

    @Column(name = "end_date")
    private LocalDateTime endDate;

    @Enumerated(EnumType.STRING)
    @Column(name = "frequency_type", nullable = false, length = 30)
    private BannerFrequencyType frequencyType = BannerFrequencyType.ALWAYS;

    @Column(name = "cooldown_hours")
    private Integer cooldownHours;

    @Column(name = "max_impressions_per_user")
    private Integer maxImpressionsPerUser;

    @Column(name = "delay_seconds")
    private Integer delaySeconds = 0;

    @Column(nullable = false)
    private boolean dismissible = true;

    @Enumerated(EnumType.STRING)
    @Column(name = "audience_mode", nullable = false, length = 30)
    private BannerAudienceMode audienceMode = BannerAudienceMode.ALL;

    @Enumerated(EnumType.STRING)
    @Column(name = "condition_match_mode", nullable = false, length = 10)
    private BannerMatchMode conditionMatchMode = BannerMatchMode.ALL;

    @Column(name = "auto_play", columnDefinition = "boolean not null default false")
    private boolean autoPlay = false;

    @Column(name = "slide_interval_seconds")
    private Integer slideIntervalSeconds = 4;

    @OneToOne(mappedBy = "banner", cascade = CascadeType.ALL, orphanRemoval = true, fetch = FetchType.EAGER)
    private BannerAudienceRule audienceRule;

    @OneToMany(mappedBy = "banner", cascade = CascadeType.ALL, orphanRemoval = true, fetch = FetchType.EAGER)
    @OrderBy("slideOrder ASC, id ASC")
    private List<BannerSlide> slides = new ArrayList<>();

    @Column(name = "created_at")
    private LocalDateTime createdAt = LocalDateTime.now();

    @Column(name = "updated_at")
    private LocalDateTime updatedAt = LocalDateTime.now();

    @PreUpdate
    protected void onUpdate() {
        updatedAt = LocalDateTime.now();
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }

    public String getSubtitle() { return subtitle; }
    public void setSubtitle(String subtitle) { this.subtitle = subtitle; }

    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }

    public String getImageUrl() { return imageUrl; }
    public void setImageUrl(String imageUrl) { this.imageUrl = imageUrl; }

    public String getMobileImageUrl() { return mobileImageUrl; }
    public void setMobileImageUrl(String mobileImageUrl) { this.mobileImageUrl = mobileImageUrl; }

    public String getCtaLabel() { return ctaLabel; }
    public void setCtaLabel(String ctaLabel) { this.ctaLabel = ctaLabel; }

    public BannerActionType getActionType() { return actionType; }
    public void setActionType(BannerActionType actionType) { this.actionType = actionType; }

    public String getActionTarget() { return actionTarget; }
    public void setActionTarget(String actionTarget) { this.actionTarget = actionTarget; }

    public BannerPlacementType getPlacementType() { return placementType; }
    public void setPlacementType(BannerPlacementType placementType) { this.placementType = placementType; }

    public String getSlotCode() { return slotCode; }
    public void setSlotCode(String slotCode) { this.slotCode = slotCode; }

    public String getPageKey() { return pageKey; }
    public void setPageKey(String pageKey) { this.pageKey = pageKey; }

    public String getContextTargetId() { return contextTargetId; }
    public void setContextTargetId(String contextTargetId) { this.contextTargetId = contextTargetId; }

    public BannerDisplayMode getDisplayMode() { return displayMode; }
    public void setDisplayMode(BannerDisplayMode displayMode) { this.displayMode = displayMode; }

    public BannerSizeMode getSizeMode() { return sizeMode; }
    public void setSizeMode(BannerSizeMode sizeMode) { this.sizeMode = sizeMode; }

    public Integer getBannerWidth() { return bannerWidth; }
    public void setBannerWidth(Integer bannerWidth) { this.bannerWidth = bannerWidth; }

    public Integer getBannerHeight() { return bannerHeight; }
    public void setBannerHeight(Integer bannerHeight) { this.bannerHeight = bannerHeight; }

    public String getAspectRatio() { return aspectRatio; }
    public void setAspectRatio(String aspectRatio) { this.aspectRatio = aspectRatio; }

    public Integer getWidthPercent() { return widthPercent; }
    public void setWidthPercent(Integer widthPercent) { this.widthPercent = widthPercent; }

    public BannerPlatform getPlatform() { return platform; }
    public void setPlatform(BannerPlatform platform) { this.platform = platform; }

    public Integer getPriority() { return priority; }
    public void setPriority(Integer priority) { this.priority = priority; }

    public boolean isActive() { return active; }
    public void setActive(boolean active) { this.active = active; }

    public LocalDateTime getStartDate() { return startDate; }
    public void setStartDate(LocalDateTime startDate) { this.startDate = startDate; }

    public LocalDateTime getEndDate() { return endDate; }
    public void setEndDate(LocalDateTime endDate) { this.endDate = endDate; }

    public BannerFrequencyType getFrequencyType() { return frequencyType; }
    public void setFrequencyType(BannerFrequencyType frequencyType) { this.frequencyType = frequencyType; }

    public Integer getCooldownHours() { return cooldownHours; }
    public void setCooldownHours(Integer cooldownHours) { this.cooldownHours = cooldownHours; }

    public Integer getMaxImpressionsPerUser() { return maxImpressionsPerUser; }
    public void setMaxImpressionsPerUser(Integer maxImpressionsPerUser) { this.maxImpressionsPerUser = maxImpressionsPerUser; }

    public Integer getDelaySeconds() { return delaySeconds; }
    public void setDelaySeconds(Integer delaySeconds) { this.delaySeconds = delaySeconds; }

    public boolean isDismissible() { return dismissible; }
    public void setDismissible(boolean dismissible) { this.dismissible = dismissible; }

    public BannerAudienceMode getAudienceMode() { return audienceMode; }
    public void setAudienceMode(BannerAudienceMode audienceMode) { this.audienceMode = audienceMode; }

    public BannerMatchMode getConditionMatchMode() { return conditionMatchMode; }
    public void setConditionMatchMode(BannerMatchMode conditionMatchMode) { this.conditionMatchMode = conditionMatchMode; }

    public BannerAudienceRule getAudienceRule() { return audienceRule; }
    public void setAudienceRule(BannerAudienceRule audienceRule) {
        this.audienceRule = audienceRule;
        if (audienceRule != null) {
            audienceRule.setBanner(this);
        }
    }

    public boolean isAutoPlay() { return autoPlay; }
    public void setAutoPlay(boolean autoPlay) { this.autoPlay = autoPlay; }

    public Integer getSlideIntervalSeconds() { return slideIntervalSeconds; }
    public void setSlideIntervalSeconds(Integer slideIntervalSeconds) { this.slideIntervalSeconds = slideIntervalSeconds; }

    public List<BannerSlide> getSlides() { return slides; }
    public void setSlides(List<BannerSlide> slides) {
        this.slides.clear();
        if (slides != null) {
            for (BannerSlide slide : slides) {
                addSlide(slide);
            }
        }
    }

    public void addSlide(BannerSlide slide) {
        if (slide != null) {
            slide.setBanner(this);
            this.slides.add(slide);
        }
    }

    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }

    public LocalDateTime getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(LocalDateTime updatedAt) { this.updatedAt = updatedAt; }
}

