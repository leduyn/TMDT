package com.anhtin.tmdt.backend.modules.activationincentive.entity;

public enum ProgramStatus {
    DRAFT,          // Nháp
    ACTIVATED,      // Đã kích hoạt (chờ đến thời gian bắt đầu)
    RUNNING,        // Đang chạy
    STOPPED,        // Ngưng chạy (dừng hoặc hết thời gian tham gia đến)
    CANCELLED       // Đã hủy
}
