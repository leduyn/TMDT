package com.anhtin.tmdt.backend.modules.activationincentive.entity;

public enum ProcessingStatus {
    ACCUMULATING,   // Đang tích lũy (trong khoảng xét n ngày)
    PENDING_PAYOUT, // Chờ chi (thỏa điều kiện đạt ưu đãi, chưa chi)
    PAID,           // Đã chi (thỏa điều kiện, đã xác nhận chi)
    FAILED          // Không đạt (kết thúc lượt xét nhưng không đủ điều kiện)
}
