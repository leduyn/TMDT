package com.anhtin.tmdt.backend.modules.banner.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;

@Entity
@Table(name = "banner_slides")
public class BannerSlide {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "banner_id", nullable = false)
    @JsonIgnore
    private Banner banner;

    @Column(name = "slide_order", nullable = false)
    private Integer slideOrder = 0;

    @Enumerated(EnumType.STRING)
    @Column(name = "media_type", columnDefinition = "varchar(20) not null default 'IMAGE'")
    private BannerMediaType mediaType = BannerMediaType.IMAGE;

    @Column(name = "image_url", length = 1000)
    private String imageUrl;

    @Column(name = "video_url", length = 1000)
    private String videoUrl;

    @Column(name = "mobile_image_url", length = 1000)
    private String mobileImageUrl;

    @Column(length = 255)
    private String title;

    @Column(length = 500)
    private String subtitle;

    @Column(columnDefinition = "TEXT")
    private String description;

    @Column(name = "cta_label", length = 100)
    private String ctaLabel;

    @Enumerated(EnumType.STRING)
    @Column(name = "action_type", columnDefinition = "varchar(30) not null default 'NONE'")
    private BannerActionType actionType = BannerActionType.NONE;

    @Column(name = "action_target", length = 500)
    private String actionTarget;

    @Column(columnDefinition = "boolean not null default true")
    private boolean active = true;

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public Banner getBanner() { return banner; }
    public void setBanner(Banner banner) { this.banner = banner; }

    public Integer getSlideOrder() { return slideOrder; }
    public void setSlideOrder(Integer slideOrder) { this.slideOrder = slideOrder; }

    public BannerMediaType getMediaType() { return mediaType != null ? mediaType : BannerMediaType.IMAGE; }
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

    public BannerActionType getActionType() { return actionType != null ? actionType : BannerActionType.NONE; }
    public void setActionType(BannerActionType actionType) { this.actionType = actionType; }

    public String getActionTarget() { return actionTarget; }
    public void setActionTarget(String actionTarget) { this.actionTarget = actionTarget; }

    public boolean isActive() { return active; }
    public void setActive(boolean active) { this.active = active; }
}

