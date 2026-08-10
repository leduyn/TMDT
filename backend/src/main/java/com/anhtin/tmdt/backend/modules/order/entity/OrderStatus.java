package com.anhtin.tmdt.backend.modules.order.entity;

public enum OrderStatus {
    NEW,
    PENDING,
    PENDING_PAYMENT,
    PROCESSING,
    SHIPPING,
    COMPLETED,
    CANCELLED,
    RETURNED;

    public boolean canTransitionTo(OrderStatus nextStatus) {
        if (this == nextStatus) return true;

        switch (this) {
            case NEW:
            case PENDING:
                return nextStatus == PROCESSING || nextStatus == CANCELLED;
            case PENDING_PAYMENT:
                return nextStatus == PENDING || nextStatus == CANCELLED;
            case PROCESSING:
                return nextStatus == SHIPPING || nextStatus == COMPLETED || nextStatus == CANCELLED;
            case SHIPPING:
                return nextStatus == COMPLETED || nextStatus == CANCELLED || nextStatus == RETURNED;
            case COMPLETED:
                return nextStatus == RETURNED;
            case CANCELLED:
            case RETURNED:
            default:
                return false;
        }
    }
}
