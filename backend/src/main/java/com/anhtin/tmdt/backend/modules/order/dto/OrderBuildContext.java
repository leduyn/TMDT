package com.anhtin.tmdt.backend.modules.order.dto;

import com.anhtin.tmdt.backend.modules.agency.entity.Agency;
import com.anhtin.tmdt.backend.modules.customer.entity.Customer;
import com.anhtin.tmdt.backend.modules.user.entity.User;

public class OrderBuildContext {
    private User creator;
    private Agency agency;
    private Customer customer;
    private OrderRequest request;
    private String orderSource;
    private boolean isAgencyOrder;

    public OrderBuildContext() {}

    public OrderBuildContext(User creator, Agency agency, Customer customer, OrderRequest request, String orderSource, boolean isAgencyOrder) {
        this.creator = creator;
        this.agency = agency;
        this.customer = customer;
        this.request = request;
        this.orderSource = orderSource;
        this.isAgencyOrder = isAgencyOrder;
    }

    public User getCreator() { return creator; }
    public void setCreator(User creator) { this.creator = creator; }

    public Agency getAgency() { return agency; }
    public void setAgency(Agency agency) { this.agency = agency; }

    public Customer getCustomer() { return customer; }
    public void setCustomer(Customer customer) { this.customer = customer; }

    public OrderRequest getRequest() { return request; }
    public void setRequest(OrderRequest request) { this.request = request; }

    public String getOrderSource() { return orderSource; }
    public void setOrderSource(String orderSource) { this.orderSource = orderSource; }

    public boolean isAgencyOrder() { return isAgencyOrder; }
    public void setAgencyOrder(boolean agencyOrder) { isAgencyOrder = agencyOrder; }
}
