package com.anhtin.tmdt.backend.modules.order.entity;

public enum OrderStatus {
    // Trạng thái theo đặc tả Tân Thịnh V10
    DRAFT("Nháp"),
    PENDING_APPROVAL("Chờ duyệt"),
    PENDING_CONFIRMATION("Chờ xác nhận"),
    CONFIRMED("Đã xác nhận"),
    PACKING("Soạn hàng"),
    DELIVERING("Đang giao hàng"),
    DELIVERED("Đã giao hàng"),
    CANCELLED("Hủy"),
    DELETED("Xóa"),

    // Các trạng thái tương thích ngược
    NEW("Mới"),
    PENDING("Chờ xử lý"),
    PENDING_PAYMENT("Chờ thanh toán"),
    PROCESSING("Đang xử lý"),
    SHIPPING("Đang giao"),
    COMPLETED("Hoàn thành"),
    RETURNED("Trả hàng");

    private final String displayName;

    OrderStatus(String displayName) {
        this.displayName = displayName;
    }

    public String getDisplayName() {
        return displayName;
    }

    public boolean canTransitionTo(OrderStatus nextStatus) {
        if (this == nextStatus) return true;

        switch (this) {
            case DRAFT:
                return nextStatus == PENDING_APPROVAL || nextStatus == CONFIRMED || nextStatus == DELETED;
            case PENDING_APPROVAL:
                return nextStatus == DRAFT || nextStatus == CONFIRMED || nextStatus == CANCELLED;
            case PENDING_CONFIRMATION:
                return nextStatus == CONFIRMED || nextStatus == CANCELLED;
            case CONFIRMED:
                return nextStatus == PACKING || nextStatus == CANCELLED;
            case PACKING:
                return nextStatus == DELIVERING || nextStatus == CANCELLED;
            case DELIVERING:
                return nextStatus == DELIVERED;
            case DELIVERED:
                return nextStatus == RETURNED;
            case NEW:
            case PENDING:
                return nextStatus == PROCESSING || nextStatus == CONFIRMED || nextStatus == CANCELLED;
            case PENDING_PAYMENT:
                return nextStatus == PENDING || nextStatus == CONFIRMED || nextStatus == CANCELLED;
            case PROCESSING:
                return nextStatus == SHIPPING || nextStatus == PACKING || nextStatus == COMPLETED || nextStatus == CANCELLED;
            case SHIPPING:
                return nextStatus == COMPLETED || nextStatus == DELIVERED || nextStatus == CANCELLED || nextStatus == RETURNED;
            case COMPLETED:
            case CANCELLED:
            case DELETED:
            case RETURNED:
            default:
                return false;
        }
    }
}
