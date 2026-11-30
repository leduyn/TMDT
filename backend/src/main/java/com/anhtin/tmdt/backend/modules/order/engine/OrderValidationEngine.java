package com.anhtin.tmdt.backend.modules.order.engine;

import com.anhtin.tmdt.backend.modules.agency.entity.Agency;
import com.anhtin.tmdt.backend.modules.agency.entity.AgencyType;
import com.anhtin.tmdt.backend.modules.agency.repository.AgencyRepository;
import com.anhtin.tmdt.backend.modules.customer.entity.Customer;
import com.anhtin.tmdt.backend.modules.customer.entity.CustomerStatus;
import com.anhtin.tmdt.backend.modules.customer.repository.CustomerRepository;
import com.anhtin.tmdt.backend.modules.inventory.entity.WarehouseStock;
import com.anhtin.tmdt.backend.modules.inventory.repository.WarehouseStockRepository;
import com.anhtin.tmdt.backend.modules.order.dto.OrderItemRequest;
import com.anhtin.tmdt.backend.modules.product.entity.Product;
import com.anhtin.tmdt.backend.modules.product.repository.ProductRepository;
import com.anhtin.tmdt.backend.modules.visibility.service.ProductVisibilityService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.List;

@Component
public class OrderValidationEngine {

    @Autowired
    private ProductRepository productRepository;

    @Autowired
    private ProductVisibilityService productVisibilityService;

    @Autowired
    private WarehouseStockRepository warehouseStockRepository;

    @Autowired
    private AgencyRepository agencyRepository;

    @Autowired
    private CustomerRepository customerRepository;

    public static class ValidationResult {
        private boolean valid = true;
        private List<String> warnings = new ArrayList<>();
        private List<String> removedProductNames = new ArrayList<>();
        private boolean priceChanged = false;
        private boolean buyerInvalid = false;

        public boolean isValid() { return valid; }
        public void setValid(boolean valid) { this.valid = valid; }
        public List<String> getWarnings() { return warnings; }
        public void setWarnings(List<String> warnings) { this.warnings = warnings; }
        public List<String> getRemovedProductNames() { return removedProductNames; }
        public void setRemovedProductNames(List<String> removedProductNames) { this.removedProductNames = removedProductNames; }
        public boolean isPriceChanged() { return priceChanged; }
        public void setPriceChanged(boolean priceChanged) { this.priceChanged = priceChanged; }
        public boolean isBuyerInvalid() { return buyerInvalid; }
        public void setBuyerInvalid(boolean buyerInvalid) { this.buyerInvalid = buyerInvalid; }
    }

    /**
     * Kiểm tra Bộ điều kiện (1) & (2.1)
     */
    public ValidationResult validateCart(Long agencyId, Long customerId, List<OrderItemRequest> items, Long warehouseId) {
        ValidationResult result = new ValidationResult();

        // 1. Kiểm tra Người mua (Customer)
        if (customerId != null) {
            Customer customer = customerRepository.findById(customerId).orElse(null);
            if (customer != null) {
                if (customer.getStatus() == CustomerStatus.REJECTED || customer.getStatus() == CustomerStatus.INACTIVE) {
                    result.setValid(false);
                    result.setBuyerInvalid(true);
                    result.getWarnings().add("Thông tin Người mua không hợp lệ hoặc đã ngưng giao dịch.");
                }

                // Nếu Agency là Wholesale thì customer không được thuộc Wholesale khác
                if (agencyId != null && customer.getAgencyId() != null && !customer.getAgencyId().equals(agencyId)) {
                    Agency currentAgency = agencyRepository.findById(agencyId).orElse(null);
                    if (currentAgency != null && currentAgency.getType() == AgencyType.WHOLESALE) {
                        result.setValid(false);
                        result.setBuyerInvalid(true);
                        result.getWarnings().add("Người mua đang liên kết với Khách bán sỉ khác.");
                    }
                }
            }
        }

        if (items == null || items.isEmpty()) {
            return result;
        }

        // 2. Kiểm tra từng sản phẩm
        for (OrderItemRequest item : items) {
            if (item.getProductId() == null) continue;
            Product product = productRepository.findById(item.getProductId()).orElse(null);
            if (product == null) {
                result.setValid(false);
                result.getWarnings().add("Sản phẩm ID #" + item.getProductId() + " không tồn tại.");
                continue;
            }

            // 1.1 Kiểm tra Ẩn/Hiện SP (theo ProductVisibilityService)
            if (agencyId != null) {
                boolean isVisible = productVisibilityService.isProductVisible(product, null, agencyId, customerId);
                if (!isVisible) {
                    result.setValid(false);
                    result.getRemovedProductNames().add(product.getName());
                    result.getWarnings().add("Sản phẩm '" + product.getName() + "' tạm ẩn do không thỏa điều kiện kinh doanh.");
                    continue;
                }
            }

            // 1.2 Kiểm tra Giá liên hệ (Giá = 0 hoặc null)
            if (product.getBasePrice() == null || product.getBasePrice() <= 0) {
                result.setValid(false);
                result.getRemovedProductNames().add(product.getName());
                result.getWarnings().add("Sản phẩm '" + product.getName() + "' có giá liên hệ/tạm ngưng.");
                continue;
            }

            // 3.1 & 3.2 Kiểm tra Tồn kho khả dụng
            int requestedQty = item.getQuantity() != null ? item.getQuantity() : 0;
            if (warehouseId != null && requestedQty > 0) {
                WarehouseStock stock = warehouseStockRepository.findByWarehouseIdAndProductId(warehouseId, product.getId()).orElse(null);
                int availableStock = stock != null && stock.getOnHandQuantity() != null ? stock.getOnHandQuantity() : 0;
                if (availableStock <= 0) {
                    result.setValid(false);
                    result.getWarnings().add("Sản phẩm '" + product.getName() + "' đã hết hàng trong kho.");
                } else if (availableStock < requestedQty) {
                    result.setValid(false);
                    result.getWarnings().add("Sản phẩm '" + product.getName() + "' chỉ còn " + availableStock + " " + (product.getUnit() != null ? product.getUnit() : "cái") + ".");
                }
            }
        }

        return result;
    }
}
