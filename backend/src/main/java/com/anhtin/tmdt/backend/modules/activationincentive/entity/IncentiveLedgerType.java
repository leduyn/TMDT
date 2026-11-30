package com.anhtin.tmdt.backend.modules.activationincentive.entity;

public enum IncentiveLedgerType {
    ORDER,          // Đơn hàng
    RETURN,         // Trả hàng / hủy đơn sau khi ghi nhận công nợ
    DEBT_INCREASE,  // Tăng công nợ (ảnh hưởng tăng doanh thu)
    DEBT_DECREASE   // Giảm công nợ (ảnh hưởng giảm doanh thu)
}
