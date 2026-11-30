package com.anhtin.tmdt.backend.modules.credit.entity;

public enum CreditSettingStatus {
    DRAFT,              // Nháp
    PENDING_EFFECTIVE,  // Chờ áp dụng
    ACTIVE,             // Đang áp dụng
    INACTIVE,           // Ngưng áp dụng
    CANCELLED           // Hủy
}

