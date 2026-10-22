package com.anhtin.tmdt.backend.modules.transporter.dto;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

public class AgencyTransporterUsageDTO {
    private List<TransporterUsageSummary> transporters;

    public AgencyTransporterUsageDTO() {}

    public AgencyTransporterUsageDTO(List<TransporterUsageSummary> transporters) {
        this.transporters = transporters;
    }

    public List<TransporterUsageSummary> getTransporters() { return transporters; }
    public void setTransporters(List<TransporterUsageSummary> transporters) {
        this.transporters = transporters;
    }

    public static class TransporterUsageSummary {
        private Long transporterId;
        private String transporterName;
        private String transporterCode;
        private String transporterPhone;
        private int usageCount;
        private LocalDateTime lastUsedAt;
        private List<CustomerUsageSummary> customers = new ArrayList<>();

        private transient Map<Long, CustomerUsageSummary> customerIndex = new LinkedHashMap<>();

        public TransporterUsageSummary(Long transporterId, String transporterName, String transporterCode, String transporterPhone) {
            this.transporterId = transporterId;
            this.transporterName = transporterName;
            this.transporterCode = transporterCode;
            this.transporterPhone = transporterPhone;
            this.usageCount = 0;
        }

        public void addUsage(LocalDateTime at) {
            this.usageCount++;
            if (at != null && (this.lastUsedAt == null || at.isAfter(this.lastUsedAt))) {
                this.lastUsedAt = at;
            }
        }

        public CustomerUsageSummary customer(Long customerId, String customerName, String taxCode) {
            return customerIndex.computeIfAbsent(customerId, k -> {
                CustomerUsageSummary s = new CustomerUsageSummary(customerId, customerName, taxCode);
                customers.add(s);
                return s;
            });
        }

        public Long getTransporterId() { return transporterId; }
        public void setTransporterId(Long transporterId) { this.transporterId = transporterId; }
        public String getTransporterName() { return transporterName; }
        public void setTransporterName(String transporterName) { this.transporterName = transporterName; }
        public String getTransporterCode() { return transporterCode; }
        public void setTransporterCode(String transporterCode) { this.transporterCode = transporterCode; }
        public String getTransporterPhone() { return transporterPhone; }
        public void setTransporterPhone(String transporterPhone) { this.transporterPhone = transporterPhone; }
        public int getUsageCount() { return usageCount; }
        public void setUsageCount(int usageCount) { this.usageCount = usageCount; }
        public LocalDateTime getLastUsedAt() { return lastUsedAt; }
        public void setLastUsedAt(LocalDateTime lastUsedAt) { this.lastUsedAt = lastUsedAt; }
        public List<CustomerUsageSummary> getCustomers() { return customers; }
        public void setCustomers(List<CustomerUsageSummary> customers) { this.customers = customers; }
    }

    public static class CustomerUsageSummary {
        private Long customerId;
        private String customerName;
        private String taxCode;
        private int usageCount;
        private LocalDateTime lastUsedAt;

        public CustomerUsageSummary(Long customerId, String customerName, String taxCode) {
            this.customerId = customerId;
            this.customerName = customerName;
            this.taxCode = taxCode;
            this.usageCount = 0;
        }

        public void addUsage(LocalDateTime at) {
            this.usageCount++;
            if (at != null && (this.lastUsedAt == null || at.isAfter(this.lastUsedAt))) {
                this.lastUsedAt = at;
            }
        }

        public Long getCustomerId() { return customerId; }
        public void setCustomerId(Long customerId) { this.customerId = customerId; }
        public String getCustomerName() { return customerName; }
        public void setCustomerName(String customerName) { this.customerName = customerName; }
        public String getTaxCode() { return taxCode; }
        public void setTaxCode(String taxCode) { this.taxCode = taxCode; }
        public int getUsageCount() { return usageCount; }
        public void setUsageCount(int usageCount) { this.usageCount = usageCount; }
        public LocalDateTime getLastUsedAt() { return lastUsedAt; }
        public void setLastUsedAt(LocalDateTime lastUsedAt) { this.lastUsedAt = lastUsedAt; }
    }
}
