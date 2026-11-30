package com.anhtin.tmdt.backend.modules.inventory.dto;

import java.time.LocalDateTime;

public final class WarehouseDTO {

    private WarehouseDTO() {}

    public record Item(
            Long id,
            String code,
            String name,
            String address,
            String provinceName,
            String managerName,
            String phone,
            boolean isDefault,
            boolean active,
            String note,
            long skuCount,
            long totalOnHand,
            LocalDateTime createdAt,
            LocalDateTime updatedAt
    ) {}

    public static class Request {
        private String code;
        private String name;
        private String address;
        private String provinceName;
        private String managerName;
        private String phone;
        private Boolean isDefault;
        private Boolean active;
        private String note;

        public String getCode() { return code; }
        public void setCode(String code) { this.code = code; }
        public String getName() { return name; }
        public void setName(String name) { this.name = name; }
        public String getAddress() { return address; }
        public void setAddress(String address) { this.address = address; }
        public String getProvinceName() { return provinceName; }
        public void setProvinceName(String provinceName) { this.provinceName = provinceName; }
        public String getManagerName() { return managerName; }
        public void setManagerName(String managerName) { this.managerName = managerName; }
        public String getPhone() { return phone; }
        public void setPhone(String phone) { this.phone = phone; }
        public Boolean getIsDefault() { return isDefault; }
        public void setIsDefault(Boolean isDefault) { this.isDefault = isDefault; }
        public Boolean getActive() { return active; }
        public void setActive(Boolean active) { this.active = active; }
        public String getNote() { return note; }
        public void setNote(String note) { this.note = note; }
    }
}

