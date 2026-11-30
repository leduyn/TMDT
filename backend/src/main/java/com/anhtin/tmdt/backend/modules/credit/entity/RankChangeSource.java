package com.anhtin.tmdt.backend.modules.credit.entity;

public enum RankChangeSource {
    REACH_REVENUE,   // Đạt Doanh thu
    YEAR_END_RESET,  // Tính lại cuối năm
    INITIAL,         // Gốc: Lúc tạo tài khoản App
    TYPE_CHANGE      // Đổi loại Khách hàng (Sỉ <-> Lẻ)
}

