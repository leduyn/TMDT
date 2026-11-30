package com.anhtin.tmdt.backend.modules.product.dto;

import jakarta.validation.constraints.NotBlank;

public class ReviewReplyRequest {
    @NotBlank(message = "Nội dung phản hồi không được để trống")
    private String adminReply;

    public String getAdminReply() { return adminReply; }
    public void setAdminReply(String adminReply) { this.adminReply = adminReply; }
}
