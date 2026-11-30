package com.anhtin.tmdt.backend.modules.banner.dto;

import com.anhtin.tmdt.backend.modules.banner.entity.*;
import java.util.ArrayList;
import java.util.List;

public class BannerRuntimeDTO {
    private Long id;
    private String title;
    private String subtitle;
    private String description;
    private String imageUrl;
    private String mobileImageUrl;
    private String ctaLabel;
    private BannerActionType actionType;
    private String actionTarget;
    private BannerPlacementType placementType;
    private String slotCode;
    private String pageKey;
    private String contextTargetId;
    private BannerDisplayMode displayMode;
    private BannerSizeMode sizeMode;
    private Integer bannerWidth;
    private Integer bannerHeight;
    private String aspectRatio;
    private Integer widthPercent;
    private Integer priority;
    private BannerFrequencyType frequencyType;
    private Integer cooldownHours;
    private Integer delaySeconds;
    private boolean dismissible;
    private boolean autoPlay;
    private Integer slideIntervalSeconds;
    private List<BannerSlideDTO> slides = new ArrayList<>();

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

    public Integer getPriority() { return priority; }
    public void setPriority(Integer priority) { this.priority = priority; }

    public BannerFrequencyType getFrequencyType() { return frequencyType; }
    public void setFrequencyType(BannerFrequencyType frequencyType) { this.frequencyType = frequencyType; }

    public Integer getCooldownHours() { return cooldownHours; }
    public void setCooldownHours(Integer cooldownHours) { this.cooldownHours = cooldownHours; }

    public Integer getDelaySeconds() { return delaySeconds; }
    public void setDelaySeconds(Integer delaySeconds) { this.delaySeconds = delaySeconds; }

    public boolean isDismissible() { return dismissible; }
    public void setDismissible(boolean dismissible) { this.dismissible = dismissible; }

    public boolean isAutoPlay() { return autoPlay; }
    public void setAutoPlay(boolean autoPlay) { this.autoPlay = autoPlay; }

    public Integer getSlideIntervalSeconds() { return slideIntervalSeconds; }
    public void setSlideIntervalSeconds(Integer slideIntervalSeconds) { this.slideIntervalSeconds = slideIntervalSeconds; }

    public List<BannerSlideDTO> getSlides() { return slides; }
    public void setSlides(List<BannerSlideDTO> slides) { this.slides = slides; }
}

