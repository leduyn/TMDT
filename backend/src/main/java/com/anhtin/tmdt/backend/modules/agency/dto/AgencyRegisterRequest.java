package com.anhtin.tmdt.backend.modules.agency.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public class AgencyRegisterRequest {
    @NotBlank
    private String code;

    @NotBlank
    private String name;

    private String representativeName;
    private String taxCode;
    private String billingAddress;
    private String shippingAddress;
    private String oldProvinceName;
    private String oldDistrictName;
    private String oldWardName;
    private String oldAddressDetail;
    private String receiverName;
    private String receiverPhone;
    private String nickname;

    @NotBlank
    private String phone;

    @NotBlank
    @Size(max = 50)
    @Email
    private String email;

    private String referralCode;

    @NotBlank
    @Size(min = 6)
    private String password;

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
}
