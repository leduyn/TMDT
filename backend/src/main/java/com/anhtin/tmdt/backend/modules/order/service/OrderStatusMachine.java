package com.anhtin.tmdt.backend.modules.order.service;

import com.anhtin.tmdt.backend.modules.order.entity.OrderStatus;
import org.springframework.stereotype.Component;

@Component
public class OrderStatusMachine {

    public void validateTransition(String currentStatusStr, String targetStatusStr) {
        if (currentStatusStr == null || targetStatusStr == null) {
            return;
        }

        OrderStatus currentStatus;
        OrderStatus targetStatus;

        try {
            currentStatus = OrderStatus.valueOf(currentStatusStr.toUpperCase());
        } catch (IllegalArgumentException e) {
            // Unrecognized current status, skip strict machine validation for legacy status strings
            return;
        }

        try {
            targetStatus = OrderStatus.valueOf(targetStatusStr.toUpperCase());
        } catch (IllegalArgumentException e) {
            throw new RuntimeException("Trạng thái mục tiêu không hợp lệ: " + targetStatusStr);
        }

        if (!currentStatus.canTransitionTo(targetStatus)) {
            throw new RuntimeException(String.format(
                "Không thể chuyển trạng thái đơn hàng từ '%s' sang '%s'",
                currentStatusStr, targetStatusStr
            ));
        }
    }
}
