package com.anhtin.tmdt.backend.modules.agency.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.NoArgsConstructor;
import java.time.LocalDateTime;

@Entity
@Table(name = "agencies")
@NoArgsConstructor
@AllArgsConstructor
public class Agency {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(unique = true, nullable = false)
    private String code;

    @Column(nullable = false)
    private String name;

    private String representativeName;
    private String email;
    private String referralCode;

    @Column(unique = true)
    private String taxCode;

    private String billingAddress;
    private String shippingAddress;

    @Column(name = "old_province_name")
    private String oldProvinceName;

    @Column(name = "old_district_name")
    private String oldDistrictName;

    @Column(name = "old_ward_name")
    private String oldWardName;

    @Column(name = "old_address_detail")
    private String oldAddressDetail;
    private String receiverName;
    private String receiverPhone;
    private String nickname;

    @Column(unique = true, nullable = false)
    private String phone;

    @Column(nullable = false)
    private String password;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, columnDefinition = "varchar(255) default 'PENDING'")
    private AgencyStatus status = AgencyStatus.PENDING;

    @Enumerated(EnumType.STRING)
    @Column(columnDefinition = "varchar(20) default 'RETAIL'")
    private AgencyType type = AgencyType.RETAIL;

    @Column(name = "has_hmn")
    private boolean hasHmn = false;

    @Column(name = "hmn_amount")
    private Double hmnAmount = 0.0;

    private String avatarUrl;

    private boolean active = false;

    @Column(name = "created_at")
    private LocalDateTime createdAt = LocalDateTime.now();

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getCode() { return code; }
    public void setCode(String code) { this.code = code; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public String getRepresentativeName() { return representativeName; }
    public void setRepresentativeName(String representativeName) { this.representativeName = representativeName; }
    public String getTaxCode() { return taxCode; }
    public void setTaxCode(String taxCode) { this.taxCode = taxCode; }
    public String getBillingAddress() { return billingAddress; }
    public void setBillingAddress(String billingAddress) { this.billingAddress = billingAddress; }
    public String getOldProvinceName() { return oldProvinceName; }
    public void setOldProvinceName(String oldProvinceName) { this.oldProvinceName = oldProvinceName; }
    public String getOldDistrictName() { return oldDistrictName; }
    public void setOldDistrictName(String oldDistrictName) { this.oldDistrictName = oldDistrictName; }
    public String getOldWardName() { return oldWardName; }
    public void setOldWardName(String oldWardName) { this.oldWardName = oldWardName; }
    public String getOldAddressDetail() { return oldAddressDetail; }
    public void setOldAddressDetail(String oldAddressDetail) { this.oldAddressDetail = oldAddressDetail; }
    public String getShippingAddress() { return shippingAddress; }
    public void setShippingAddress(String shippingAddress) { this.shippingAddress = shippingAddress; }
    public String getReceiverName() { return receiverName; }
    public void setReceiverName(String receiverName) { this.receiverName = receiverName; }
    public String getReceiverPhone() { return receiverPhone; }
    public void setReceiverPhone(String receiverPhone) { this.receiverPhone = receiverPhone; }
    public String getNickname() { return nickname; }
    public void setNickname(String nickname) { this.nickname = nickname; }
    public String getPhone() { return phone; }
    public void setPhone(String phone) { this.phone = phone; }
    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }
    public String getReferralCode() { return referralCode; }
    public void setReferralCode(String referralCode) { this.referralCode = referralCode; }
    public String getPassword() { return password; }
    public void setPassword(String password) { this.password = password; }
    public AgencyStatus getStatus() { return status; }
    public void setStatus(AgencyStatus status) { this.status = status; }
    public AgencyType getType() { return type; }
    public void setType(AgencyType type) { this.type = type; }
    public boolean isHasHmn() { return hasHmn; }
    public void setHasHmn(boolean hasHmn) { this.hasHmn = hasHmn; }
    public Double getHmnAmount() { return hmnAmount; }
    public void setHmnAmount(Double hmnAmount) { this.hmnAmount = hmnAmount; }
    public String getAvatarUrl() { return avatarUrl; }
    public void setAvatarUrl(String avatarUrl) { this.avatarUrl = avatarUrl; }
    public boolean isActive() { return active; }
    public void setActive(boolean active) { this.active = active; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
}
