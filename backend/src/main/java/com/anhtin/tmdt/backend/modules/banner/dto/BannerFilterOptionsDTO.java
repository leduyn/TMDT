package com.anhtin.tmdt.backend.modules.banner.dto;

import java.util.ArrayList;
import java.util.List;

public class BannerFilterOptionsDTO {
    private List<OptionItem> customerGroups = new ArrayList<>();
    private List<String> provinces = new ArrayList<>();
    private List<String> rankLevels = new ArrayList<>();
    private List<OptionItem> agencies = new ArrayList<>();
    private List<OptionItem> users = new ArrayList<>();

    public static class OptionItem {
        private Long id;
        private String label;
        private String extra;

        public OptionItem() {}
        public OptionItem(Long id, String label, String extra) {
            this.id = id;
            this.label = label;
            this.extra = extra;
        }

        public Long getId() { return id; }
        public void setId(Long id) { this.id = id; }
        public String getLabel() { return label; }
        public void setLabel(String label) { this.label = label; }
        public String getExtra() { return extra; }
        public void setExtra(String extra) { this.extra = extra; }
    }

    public List<OptionItem> getCustomerGroups() { return customerGroups; }
    public void setCustomerGroups(List<OptionItem> customerGroups) { this.customerGroups = customerGroups; }

    public List<String> getProvinces() { return provinces; }
    public void setProvinces(List<String> provinces) { this.provinces = provinces; }

    public List<String> getRankLevels() { return rankLevels; }
    public void setRankLevels(List<String> rankLevels) { this.rankLevels = rankLevels; }

    public List<OptionItem> getAgencies() { return agencies; }
    public void setAgencies(List<OptionItem> agencies) { this.agencies = agencies; }

    public List<OptionItem> getUsers() { return users; }
    public void setUsers(List<OptionItem> users) { this.users = users; }
}

