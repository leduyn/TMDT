package com.anhtin.tmdt.backend.modules.region.dto;

import java.util.List;

public class OsmSyncRequest {
    private List<Long> provinceCodes;

    public List<Long> getProvinceCodes() { return provinceCodes; }
    public void setProvinceCodes(List<Long> provinceCodes) { this.provinceCodes = provinceCodes; }
}
