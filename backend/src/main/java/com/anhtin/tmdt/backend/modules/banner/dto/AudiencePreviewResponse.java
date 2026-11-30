package com.anhtin.tmdt.backend.modules.banner.dto;

import java.util.ArrayList;
import java.util.List;

public class AudiencePreviewResponse {
    private long matchedAgencies;
    private long matchedUsers;
    private long totalMatched;
    private boolean includesGuests;
    private List<SampleRecipient> samples = new ArrayList<>();

    public static class SampleRecipient {
        private String type; // AGENCY or USER
        private Long id;
        private String name;
        private String detail;

        public SampleRecipient() {}
        public SampleRecipient(String type, Long id, String name, String detail) {
            this.type = type;
            this.id = id;
            this.name = name;
            this.detail = detail;
        }

        public String getType() { return type; }
        public void setType(String type) { this.type = type; }
        public Long getId() { return id; }
        public void setId(Long id) { this.id = id; }
        public String getName() { return name; }
        public void setName(String name) { this.name = name; }
        public String getDetail() { return detail; }
        public void setDetail(String detail) { this.detail = detail; }
    }

    public long getMatchedAgencies() { return matchedAgencies; }
    public void setMatchedAgencies(long matchedAgencies) { this.matchedAgencies = matchedAgencies; }

    public long getMatchedUsers() { return matchedUsers; }
    public void setMatchedUsers(long matchedUsers) { this.matchedUsers = matchedUsers; }

    public long getTotalMatched() { return totalMatched; }
    public void setTotalMatched(long totalMatched) { this.totalMatched = totalMatched; }

    public boolean isIncludesGuests() { return includesGuests; }
    public void setIncludesGuests(boolean includesGuests) { this.includesGuests = includesGuests; }

    public List<SampleRecipient> getSamples() { return samples; }
    public void setSamples(List<SampleRecipient> samples) { this.samples = samples; }
}

