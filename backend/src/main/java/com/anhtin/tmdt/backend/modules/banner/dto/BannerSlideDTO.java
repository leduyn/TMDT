package com.anhtin.tmdt.backend.modules.banner.dto;

import com.anhtin.tmdt.backend.modules.banner.entity.BannerActionType;
import com.anhtin.tmdt.backend.modules.banner.entity.BannerMediaType;

public class BannerSlideDTO {
    private Long id;
    private Integer slideOrder = 0;
    private BannerMediaType mediaType = BannerMediaType.IMAGE;
    private String imageUrl;
    private String videoUrl;
    private String mobileImageUrl;
    private String title;
    private String subtitle;
    private String description;
    private String ctaLabel;
    private BannerActionType actionType = BannerActionType.NONE;
    private String actionTarget;
    private Boolean active = true;

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public Integer getSlideOrder() { return slideOrder; }
    public void setSlideOrder(Integer slideOrder) { this.slideOrder = slideOrder; }

    public BannerMediaType getMediaType() { return mediaType; }
    public void setMediaType(BannerMediaType mediaType) { this.mediaType = mediaType; }

    public String getImageUrl() { return imageUrl; }
    public void setImageUrl(String imageUrl) { this.imageUrl = imageUrl; }

    public String getVideoUrl() { return videoUrl; }
    public void setVideoUrl(String videoUrl) { this.videoUrl = videoUrl; }

    public String getMobileImageUrl() { return mobileImageUrl; }
    public void setMobileImageUrl(String mobileImageUrl) { this.mobileImageUrl = mobileImageUrl; }

    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }

    public String getSubtitle() { return subtitle; }
    public void setSubtitle(String subtitle) { this.subtitle = subtitle; }

    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }

    public String getCtaLabel() { return ctaLabel; }
    public void setCtaLabel(String ctaLabel) { this.ctaLabel = ctaLabel; }

    public BannerActionType getActionType() { return actionType; }
    public void setActionType(BannerActionType actionType) { this.actionType = actionType; }

    public String getActionTarget() { return actionTarget; }
    public void setActionTarget(String actionTarget) { this.actionTarget = actionTarget; }

    public Boolean getActive() { return active; }
    public void setActive(Boolean active) { this.active = active; }
}

