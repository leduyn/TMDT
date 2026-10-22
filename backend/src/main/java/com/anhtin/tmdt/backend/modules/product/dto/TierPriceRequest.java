package com.anhtin.tmdt.backend.modules.product.dto;

public class TierPriceRequest {
    private Integer quantity;
    private Double price;

    public Integer getQuantity() { return quantity; }
    public void setQuantity(Integer quantity) { this.quantity = quantity; }
    public Double getPrice() { return price; }
    public void setPrice(Double price) { this.price = price; }
}
