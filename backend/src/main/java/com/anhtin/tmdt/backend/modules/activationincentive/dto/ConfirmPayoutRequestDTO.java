package com.anhtin.tmdt.backend.modules.activationincentive.dto;

import java.util.List;

public class ConfirmPayoutRequestDTO {
    private List<Long> participantIds;

    public ConfirmPayoutRequestDTO() {}

    public List<Long> getParticipantIds() { return participantIds; }
    public void setParticipantIds(List<Long> participantIds) { this.participantIds = participantIds; }
}
