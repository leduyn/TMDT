package com.anhtin.tmdt.backend.modules.banner.dto;

import com.anhtin.tmdt.backend.modules.banner.entity.BannerAudienceMode;
import com.anhtin.tmdt.backend.modules.banner.entity.BannerMatchMode;
import com.anhtin.tmdt.backend.modules.banner.entity.BannerPlacementType;

public class AudiencePreviewRequest {
    private BannerPlacementType placementType = BannerPlacementType.HOME;
    private BannerAudienceMode audienceMode = BannerAudienceMode.FILTERED;
    private BannerMatchMode conditionMatchMode = BannerMatchMode.ALL;
    private BannerAudienceRuleDTO audienceRule;

    public BannerPlacementType getPlacementType() { return placementType; }
    public void setPlacementType(BannerPlacementType placementType) { this.placementType = placementType; }

    public BannerAudienceMode getAudienceMode() { return audienceMode; }
    public void setAudienceMode(BannerAudienceMode audienceMode) { this.audienceMode = audienceMode; }

    public BannerMatchMode getConditionMatchMode() { return conditionMatchMode; }
    public void setConditionMatchMode(BannerMatchMode conditionMatchMode) { this.conditionMatchMode = conditionMatchMode; }

    public BannerAudienceRuleDTO getAudienceRule() { return audienceRule; }
    public void setAudienceRule(BannerAudienceRuleDTO audienceRule) { this.audienceRule = audienceRule; }
}

