package com.anhtin.tmdt.backend.modules.order.entity;

public enum ShippingRefundPolicyStatus {
    DRAFT("Nháp"),
    PENDING("Chờ áp dụng"),
    ACTIVE("Đang áp dụng"),
    INACTIVE("Ngưng áp dụng"),
    CANCELLED("Hủy");

    private final String displayName;

    ShippingRefundPolicyStatus(String displayName) {
        this.displayName = displayName;
    }

    public String getDisplayName() {
        return displayName;
    }
}

