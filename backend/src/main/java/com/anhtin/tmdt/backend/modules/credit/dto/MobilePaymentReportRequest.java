package com.anhtin.tmdt.backend.modules.credit.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class MobilePaymentReportRequest {
    private Long orderId;             // ID đơn hàng nếu thanh toán giải tỏa đơn hàng
    private Long debtId;              // ID khoản nợ nếu thanh toán khoản nợ cụ thể
    private Double amount;            // Số tiền đã chuyển khoản (> 0)
    private String transferSyntax;    // Cú pháp chuyển khoản VietQR (VD: TTDH 123 hoặc TTNO CNO456)
    private String bankName;          // Tên ngân hàng nhận (VD: MBBank)
    private String bankAccountNumber; // Số TK nhận (VD: 0888999888)
    private String note;              // Ghi chú của khách hàng
}
