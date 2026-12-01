package com.anhtin.tmdt.backend.modules.order.service;

import com.anhtin.tmdt.backend.modules.activationincentive.entity.IncentiveLedgerType;
import com.anhtin.tmdt.backend.modules.activationincentive.service.ActivationIncentiveEvaluationService;
import com.anhtin.tmdt.backend.modules.agency.dto.AgencyDTO;
import com.anhtin.tmdt.backend.modules.agency.entity.Agency;
import com.anhtin.tmdt.backend.modules.agency.entity.AgencyCustomerAssignment;
import com.anhtin.tmdt.backend.modules.agency.entity.AgencyType;
import com.anhtin.tmdt.backend.modules.agency.repository.AgencyCustomerAssignmentRepository;
import com.anhtin.tmdt.backend.modules.agency.repository.AgencyRepository;
import com.anhtin.tmdt.backend.modules.agency.service.AgencyService;
import com.anhtin.tmdt.backend.modules.credit.service.AgencyDebtService;
import com.anhtin.tmdt.backend.modules.credit.service.CreditService;
import com.anhtin.tmdt.backend.modules.customer.entity.Customer;
import com.anhtin.tmdt.backend.modules.customer.entity.CustomerStatus;
import com.anhtin.tmdt.backend.modules.customer.repository.CustomerRepository;
import com.anhtin.tmdt.backend.modules.inventory.entity.Warehouse;
import com.anhtin.tmdt.backend.modules.inventory.repository.WarehouseRepository;
import com.anhtin.tmdt.backend.modules.inventory.service.InventoryDocumentService;
import com.anhtin.tmdt.backend.modules.inventory.service.WarehouseService;
import com.anhtin.tmdt.backend.modules.loyalty.service.LoyaltyService;
import com.anhtin.tmdt.backend.modules.order.dto.*;
import com.anhtin.tmdt.backend.modules.order.entity.*;
import com.anhtin.tmdt.backend.modules.order.repository.OrderRepository;
import com.anhtin.tmdt.backend.modules.order.repository.OrderStatusHistoryRepository;
import com.anhtin.tmdt.backend.modules.price.service.CommissionService;
import com.anhtin.tmdt.backend.modules.price.service.PriceListService;
import com.anhtin.tmdt.backend.modules.product.entity.Product;
import com.anhtin.tmdt.backend.modules.product.repository.ProductRepository;
import com.anhtin.tmdt.backend.modules.promotion.service.PromotionService;
import com.anhtin.tmdt.backend.modules.salespolicy.entity.SalesPolicyTier;
import com.anhtin.tmdt.backend.modules.salespolicy.service.SalesPolicyService;
import com.anhtin.tmdt.backend.modules.transporter.service.TransporterSelectionService;
import com.anhtin.tmdt.backend.modules.user.entity.User;
import com.anhtin.tmdt.backend.modules.user.repository.UserRepository;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

@Service
@Slf4j
@SuppressWarnings("null")
public class OrderService {

    @Autowired
    private OrderRepository orderRepository;

    @Autowired
    private OrderStatusHistoryRepository orderStatusHistoryRepository;

    @Autowired
    private OrderStatusMachine orderStatusMachine;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private SalesPolicyService salesPolicyService;

    @Autowired
    private ProductRepository productRepository;

    @Autowired
    private AgencyRepository agencyRepository;

    @Autowired
    private AgencyCustomerAssignmentRepository agencyCustomerAssignmentRepository;

    @Autowired
    private CustomerRepository customerRepository;

    @Autowired
    private com.anhtin.tmdt.backend.modules.visibility.service.ProductVisibilityService productVisibilityService;

    @Autowired
    private PromotionService promotionService;

    @Autowired
    private LoyaltyService loyaltyService;

    @Autowired
    private ActivationIncentiveEvaluationService activationIncentiveEvaluationService;

    @Autowired
    private com.anhtin.tmdt.backend.modules.rebate.service.AgencyRebateEvaluationService agencyRebateEvaluationService;

    @Autowired
    private CommissionService commissionService;

    @Autowired
    private PriceListService priceListService;

    @Autowired
    private AgencyService agencyService;

    @Autowired
    private com.anhtin.tmdt.backend.modules.notification.service.NotificationService notificationService;

    @Autowired
    private CreditService creditService;

    @Autowired
    private com.anhtin.tmdt.backend.modules.credit.service.CreditPolicyService creditPolicyService;

    @Autowired
    private AgencyDebtService agencyDebtService;

    @Autowired
    private TransporterSelectionService transporterSelectionService;

    @Autowired
    private WarehouseService warehouseService;

    @Autowired
    private WarehouseRepository warehouseRepository;

    @Autowired
    private InventoryDocumentService inventoryDocumentService;

    @Autowired
    private com.anhtin.tmdt.backend.modules.order.engine.OrderValidationEngine orderValidationEngine;

    @Autowired
    private com.anhtin.tmdt.backend.modules.order.engine.ShippingFeeEngine shippingFeeEngine;

    @Autowired
    private com.anhtin.tmdt.backend.modules.order.engine.OrderCreditCheckEngine orderCreditCheckEngine;

    @Autowired
    private com.anhtin.tmdt.backend.modules.credit.service.DebtSettlementEngine debtSettlementEngine;

    /**
     * Common core method to build and process an order context.
     * Eliminates code duplication across Customer, Employee, and Agency creation
     * flows.
     */
    @Transactional
    public Order buildOrder(OrderBuildContext ctx) {
        User creator = ctx.getCreator();
        Agency agency = ctx.getAgency();
        OrderRequest request = ctx.getRequest();
        Long agencyId = agency.getId();

        Long customerIdSelected = request.getCustomerId();
        User receiver = null;
        Customer orderCustomer = null;
        Long priceListId = null;
        String receiverType = "AGENCY";

        // Agency Type Validation
        // Wholesale requires selecting/creating a customer.
        // Retail can automatically resolve to the Agency itself or its default retail
        // customer.
        if (agency.getType() == AgencyType.WHOLESALE) {
            if (customerIdSelected == null && request.getNewCustomerInfo() == null && ctx.getCustomer() != null) {
                customerIdSelected = ctx.getCustomer().getId();
            }
            if (customerIdSelected == null && request.getNewCustomerInfo() == null) {
                throw new RuntimeException("Khách hàng sỉ bắt buộc phải chọn hoặc tạo mới người mua.");
            }
        }

        if (customerIdSelected != null) {
            Customer selectedCustomer = customerRepository.findById(customerIdSelected)
                    .orElseThrow(() -> new RuntimeException("Customer not found"));
            if (!agencyCustomerAssignmentRepository.existsByAgencyIdAndCustomerId(agencyId, customerIdSelected)) {
                AgencyCustomerAssignment assignment = new AgencyCustomerAssignment();
                assignment.setCustomer(selectedCustomer);
                assignment.setAgency(agency);
                assignment.setCustomName(
                        selectedCustomer.getOrganizationName() != null ? selectedCustomer.getOrganizationName()
                                : selectedCustomer.getReceiverName());
                assignment.setCustomShippingAddress(selectedCustomer.getShippingAddress());
                assignment.setCustomPhone(selectedCustomer.getReceiverPhone());
                assignment.setApproved(true);
                agencyCustomerAssignmentRepository.save(assignment);
            }
            Long userId = selectedCustomer.getUserId();
            receiver = userId != null ? userRepository.findById(userId).orElse(null) : null;
            receiverType = "CUSTOMER";
            priceListId = priceListService.resolveForCustomer(userId != null ? userId : agencyId, agencyId).getId();
            orderCustomer = selectedCustomer;
        } else if (request.getNewCustomerInfo() != null) {
            orderCustomer = createNewCustomer(request.getNewCustomerInfo(), agencyId);
            receiverType = "CUSTOMER";
            priceListId = priceListService.resolveForCustomer(agencyId, agencyId).getId();
        } else {
            // RETAIL Agency auto-resolve customer
            orderCustomer = resolveOrCreateRetailCustomer(agency);
            receiverType = "AGENCY";
            priceListId = priceListService.resolveForCustomer(agencyId, agencyId).getId();
        }

        Order order = new Order();
        order.setCustomer(orderCustomer);
        order.setAgency(agency);
        order.setCreatedBy(creator);
        order.setUpdatedDate(LocalDateTime.now());
        order.setStatus("PENDING");
        order.setShippingAddress(request.getShippingAddress() != null ? request.getShippingAddress()
                : (orderCustomer != null ? orderCustomer.getShippingAddress() : ""));
        order.setPriceListId(priceListId);
        order.setReceiverType(receiverType);
        order.setDebtTermDays(request.getDebtTermDays());
        order.setPaymentMethod(request.getPaymentMethod());
        order.setOrderSource(ctx.getOrderSource());
        order.setInvoiceName(request.getInvoiceName());
        order.setInvoiceTaxCode(request.getInvoiceTaxCode());
        order.setInvoiceAddress(request.getInvoiceAddress());
        order.setInvoiceEmail(request.getInvoiceEmail());
        order.setWarehouseId(warehouseService.resolveWarehouseId(request.getWarehouseId()));
        if (request.getDesiredDeliveryDate() != null) {
            order.setDesiredDeliveryDate(LocalDateTime.parse(request.getDesiredDeliveryDate().replace("Z", "")));
        }

        OrderType orderType = request.getOrderType() != null
                ? OrderType.valueOf(request.getOrderType())
                : OrderType.DROPSHIP;
        if (order.getDesiredDeliveryDate() != null && order.getDesiredDeliveryDate().isAfter(LocalDateTime.now())) {
            orderType = OrderType.HEN_GIAO;
        }
        order.setOrderType(orderType);

        double totalAmount = 0.0;
        Set<Long> appliedPromotionIds = new HashSet<>();
        Map<Long, Integer> requestedQtyByProduct = new HashMap<>();

        double preTotal = 0;
        for (OrderItemRequest preItem : request.getItems()) {
            if (preItem.getProductId() == null)
                continue;
            Product preProduct = productRepository.findById(preItem.getProductId()).orElse(null);
            if (preProduct == null)
                continue;
            Double bp = priceListService.getResolvedPrice(preItem.getProductId(), agencyId, customerIdSelected);
            if (bp == null || bp < 0)
                bp = preProduct.getBasePrice();
            preTotal += bp * preItem.getQuantity();
        }

        for (OrderItemRequest itemReq : request.getItems()) {
            Long productId = itemReq.getProductId();
            if (productId == null)
                throw new RuntimeException("Product ID is required");
            Product product = productRepository.findById(productId)
                    .orElseThrow(() -> new RuntimeException("Product not found"));
            if ((agencyId != null || customerIdSelected != null)
                    && !productVisibilityService.isProductVisible(product, null, agencyId, customerIdSelected)) {
                throw new RuntimeException(
                        "Sản phẩm '" + product.getName() + "' hiện không khả dụng cho đối tượng đặt hàng");
            }

            Double baseResolvedPrice = priceListService.getResolvedPrice(productId, agencyId, customerIdSelected);
            if (baseResolvedPrice == null || baseResolvedPrice < 0) {
                baseResolvedPrice = product.getBasePrice();
            }

            Double price = salesPolicyService.applySalesPolicy(product, agency, itemReq.getQuantity(),
                    baseResolvedPrice,
                    preTotal, request.getPaymentMethod(), request.getOrderSource(),
                    receiver != null ? receiver.getId() : null, null, appliedPromotionIds);

            OrderItem orderItem = new OrderItem();
            orderItem.setOrder(order);
            orderItem.setProduct(product);
            orderItem.setQuantity(itemReq.getQuantity());
            orderItem.setPrice(price);
            if (itemReq.getAdjustedPrice() != null) {
                orderItem.setAdjustedPrice(itemReq.getAdjustedPrice());
            }
            orderItem.setPriceListId(priceListId);
            order.getItems().add(orderItem);

            totalAmount += price * itemReq.getQuantity();

            int pendingInCurrentOrder = requestedQtyByProduct.getOrDefault(product.getId(), 0);
            int availableForProduct = inventoryDocumentService.getAvailableQuantityForProduct(product.getId());
            if (availableForProduct - pendingInCurrentOrder < itemReq.getQuantity()) {
                throw new RuntimeException("Không đủ tồn kho khả dụng cho sản phẩm: " + product.getName()
                        + " (khả dụng " + Math.max(0, availableForProduct - pendingInCurrentOrder) + ")");
            }
            requestedQtyByProduct.put(product.getId(), pendingInCurrentOrder + itemReq.getQuantity());

            // Tier gift items check
            SalesPolicyTier matchedTier = salesPolicyService.getMatchedTierForOrder(product, agency,
                    itemReq.getQuantity(), baseResolvedPrice);
            if (matchedTier != null && matchedTier.getGiftProduct() != null && matchedTier.getGiftQuantity() != null
                    && matchedTier.getGiftQuantity() > 0) {
                Product giftProduct = matchedTier.getGiftProduct();
                int giftQty = matchedTier.getGiftQuantity();

                int giftPending = requestedQtyByProduct.getOrDefault(giftProduct.getId(), 0);
                int giftAvailable = inventoryDocumentService.getAvailableQuantityForProduct(giftProduct.getId());
                if (giftAvailable - giftPending < giftQty) {
                    throw new RuntimeException(
                            "Không đủ tồn kho khả dụng cho sản phẩm quà tặng: " + giftProduct.getName());
                }
                requestedQtyByProduct.put(giftProduct.getId(), giftPending + giftQty);

                OrderItem giftOrderItem = new OrderItem();
                giftOrderItem.setOrder(order);
                giftOrderItem.setProduct(giftProduct);
                giftOrderItem.setQuantity(giftQty);
                giftOrderItem.setPrice(0.0);
                giftOrderItem.setPriceListId(priceListId);
                order.getItems().add(giftOrderItem);
            }
        }

        double discountAmount = 0.0;

        if (request.getPromotionCode() != null && !request.getPromotionCode().isBlank()) {
            discountAmount = promotionService.validateAndCalculateDiscount(
                    request.getPromotionCode(), totalAmount);
            order.setPromotionCode(request.getPromotionCode().toUpperCase());
            promotionService.incrementUsage(request.getPromotionCode());
        }

        if (request.getPointsToRedeem() != null && request.getPointsToRedeem() > 0 && receiver != null) {
            double pointDiscount = loyaltyService.redeemPoints(receiver.getId(), request.getPointsToRedeem(), order);
            discountAmount += pointDiscount;
            order.setPointsRedeemed(request.getPointsToRedeem());
        }

        order.setDiscountAmount(discountAmount);

        // Tính Phí giao hàng & Hoàn phí theo ShippingFeeEngine
        double qualifyingValue = Math.max(0, totalAmount - discountAmount);
        com.anhtin.tmdt.backend.modules.order.engine.ShippingFeeEngine.ShippingCalculationResult shippingCalc = shippingFeeEngine
                .calculateShippingAndRefund(
                        agencyId, qualifyingValue, ctx.getOrderSource(), request.getIsShippingFeeSupported());

        order.setShippingFee(shippingCalc.getShippingFee());
        order.setShippingRefundAmount(shippingCalc.getRefundAmount());
        order.setShippingRefundPolicyId(shippingCalc.getRefundPolicyId());
        order.setShippingRefundNote(shippingCalc.getRefundNote());
        order.setDeliveryFee(shippingCalc.getShippingFee());
        order.setIsShippingFeeSupported(request.getIsShippingFeeSupported());

        double grandTotal = Math.max(0,
                qualifyingValue + shippingCalc.getShippingFee() - shippingCalc.getRefundAmount());
        order.setTotalAmount(grandTotal);

        // Kiểm tra Công nợ bằng OrderCreditCheckEngine
        boolean isCms = !"APP".equalsIgnoreCase(ctx.getOrderSource());
        com.anhtin.tmdt.backend.modules.order.engine.OrderCreditCheckEngine.CreditCheckResult creditResult = orderCreditCheckEngine
                .checkCreditForOrder(
                        agencyId, customerIdSelected, grandTotal, isCms,
                        Boolean.TRUE.equals(request.getIsShippingFeeSupported()));

        order.setOverdueAmountSnapshot(creditResult.getNqh());
        order.setOverLimitAmountSnapshot(creditResult.getOverLimitAmount());
        order.setDebtTermDaysSnapshot(creditResult.getKhn());
        order.setDebtTermDays(creditResult.getKhn());
        order.setPrimaryCase(creditResult.getPrimaryCase());
        order.setBlockingReasons(creditResult.getBlockingReasons());

        LocalDateTime now = LocalDateTime.now();
        if (isCms) {
            order.setStatus(com.anhtin.tmdt.backend.modules.order.entity.OrderStatus.DRAFT.name());
        } else {
            if (creditResult
                    .getSuggestedStatus() == com.anhtin.tmdt.backend.modules.order.entity.OrderStatus.PENDING_CONFIRMATION) {
                order.setStatus(com.anhtin.tmdt.backend.modules.order.entity.OrderStatus.PENDING_CONFIRMATION.name());
                int timeoutHours = 2;
                try {
                    Integer policyHours = creditPolicyService.getEffectivePolicy().getPendingOrderHoldTimeoutHours();
                    if (policyHours != null && policyHours > 0)
                        timeoutHours = policyHours;
                } catch (Exception ignored) {
                }
                order.setAutoCancelAt(now.plusHours(timeoutHours)); // Giữ kho & HMKD theo cấu hình policy
            } else {
                order.setStatus(com.anhtin.tmdt.backend.modules.order.entity.OrderStatus.CONFIRMED.name());
            }
            order.setAppCancellableUntil(now.plusMinutes(30)); // 30 phút tự hủy/đặt lại
        }

        // Lưu thông tin người mua và địa chỉ giao hàng
        if (request.getBuyerName() != null)
            order.setBuyerName(request.getBuyerName());
        if (request.getBuyerTaxCode() != null)
            order.setBuyerTaxCode(request.getBuyerTaxCode());
        if (request.getBuyerAddress() != null)
            order.setBuyerAddress(request.getBuyerAddress());
        if (request.getBuyerEmail() != null) {
            order.setBuyerEmail(request.getBuyerEmail());
        } else if (request.getInvoiceEmail() != null) {
            order.setBuyerEmail(request.getInvoiceEmail());
        }

        if (request.getDeliveryAddressName() != null)
            order.setDeliveryAddressName(request.getDeliveryAddressName());
        if (request.getDeliveryContactName() != null)
            order.setDeliveryContactName(request.getDeliveryContactName());
        if (request.getDeliveryPhone() != null)
            order.setDeliveryPhone(request.getDeliveryPhone());
        if (request.getDeliveryType() != null)
            order.setDeliveryType(request.getDeliveryType());
        if (request.getDeliveryNote() != null)
            order.setDeliveryNote(request.getDeliveryNote());
        if (request.getInternalNote() != null)
            order.setInternalNote(request.getInternalNote());
        if (request.getAppNote() != null)
            order.setAppNote(request.getAppNote());

        Order savedOrder = orderRepository.saveAndFlush(order);

        transporterSelectionService.applyTransporterToOrder(savedOrder, request, creator, ctx.getOrderSource());

        for (Long promoId : appliedPromotionIds) {
            salesPolicyService.recordPromotionUsage(promoId, receiver != null ? receiver.getId() : null,
                    savedOrder.getId());
        }

        commissionService.createTransaction(savedOrder);

        // Theo đặc tả V10: KHÔNG ghi nhận công nợ tại thời điểm tạo đơn.
        // Công nợ chỉ được ghi nhận khi đơn chuyển sang DELIVERING.
        recordStatusHistory(savedOrder, null, savedOrder.getStatus(), creator,
                "Tạo đơn hàng mới ("
                        + (savedOrder.getPrimaryCase() != null ? savedOrder.getPrimaryCase() : "Thỏa điều kiện") + ")");

        inventoryDocumentService.syncProductAvailableStock(requestedQtyByProduct.keySet());

        // Lưu ý theo nghiệp vụ V10 & CT Ưu đãi: KHÔNG tích lũy điểm Loyalty hoặc Doanh số Ưu đãi kích hoạt tại thời điểm tạo đơn.
        // Chỉ tích lũy khi đơn hàng ĐÃ GHI NHẬN CÔNG NỢ (khi chuyển sang DELIVERING).

        publishOrderNotification(
                savedOrder,
                "ORDER_CREATED",
                "Đặt hàng thành công " + formatOrderCode(savedOrder),
                String.format("Đơn hàng %s trị giá %,.0fđ đã được tiếp nhận (%s).",
                        formatOrderCode(savedOrder),
                        savedOrder.getTotalAmount() != null ? savedOrder.getTotalAmount() : 0.0,
                        resolveOrderStatusLabel(savedOrder.getStatus()))
        );

        return savedOrder;
    }

    @Transactional
    public Order createOrder(Long customerId, Long createdByUserId, OrderRequest request) {
        if (createdByUserId == null)
            throw new RuntimeException("Creator ID is required");
        User creator = userRepository.findById(createdByUserId).orElse(null);
        if (creator == null) {
            if (agencyRepository.existsById(createdByUserId)) {
                return createOrderByAgency(createdByUserId, createdByUserId, request);
            }
            throw new RuntimeException("Creator user not found");
        }

        Customer customer = customerRepository.findById(customerId).orElse(null);

        Long agencyId = request.getAgencyId();
        if (agencyId == null && customerId != null) {
            agencyId = agencyCustomerAssignmentRepository.findByCustomerId(customerId).stream()
                    .findFirst()
                    .map(a -> a.getAgency().getId())
                    .orElse(null);
        }
        if (agencyId == null) {
            throw new RuntimeException("Agency ID is required. Please select an agency.");
        }
        Agency agency = agencyRepository.findById(agencyId)
                .orElseThrow(() -> new RuntimeException("Agency not found"));

        OrderBuildContext ctx = new OrderBuildContext(creator, agency, customer, request,
                request.getOrderSource() != null ? request.getOrderSource() : "CMS", false);
        return buildOrder(ctx);
    }

    @Transactional
    public Order createOrderByEmployee(Long createdByUserId, OrderRequest request) {
        Long agencyId = request.getAgencyId();
        if (agencyId == null)
            throw new RuntimeException("Agency ID is required");
        Agency agency = agencyRepository.findById(agencyId)
                .orElseThrow(() -> new RuntimeException("Agency not found"));

        User createdByUser = userRepository.findById(createdByUserId)
                .orElseThrow(() -> new RuntimeException("User not found"));

        OrderBuildContext ctx = new OrderBuildContext(createdByUser, agency, null, request,
                request.getOrderSource() != null ? request.getOrderSource() : "CMS", false);
        return buildOrder(ctx);
    }

    @Transactional
    public Order createOrderByAgency(Long userId, Long authAgencyId, OrderRequest request) {
        Long agencyId = authAgencyId;
        if (agencyId == null) {
            if (request.getAgencyId() != null) {
                agencyId = request.getAgencyId();
            } else {
                AgencyDTO agencyDTO = agencyService.getAgencyById(userId);
                agencyId = agencyDTO.getId();
            }
        }
        if (agencyId == null) {
            throw new RuntimeException("Agency ID is required");
        }
        if (request.getAgencyId() != null && !request.getAgencyId().equals(agencyId)) {
            throw new RuntimeException("You can only create orders for your own agency");
        }
        request.setAgencyId(agencyId);
        Agency agency = agencyRepository.findById(agencyId)
                .orElseThrow(() -> new RuntimeException("Agency not found"));

        User creator = authAgencyId == null ? userRepository.findById(userId).orElse(null) : null;

        OrderBuildContext ctx = new OrderBuildContext(creator, agency, null, request,
                request.getOrderSource() != null ? request.getOrderSource() : "CMS", true);
        return buildOrder(ctx);
    }

    private Customer createNewCustomer(OrderRequest.NewCustomerInfo newCustomerInfo, Long agencyId) {
        Customer customer = new Customer();
        customer.setOrganizationName(newCustomerInfo.getName());
        customer.setShippingAddress(newCustomerInfo.getShippingAddress());
        customer.setReceiverName(newCustomerInfo.getReceiverName() != null ? newCustomerInfo.getReceiverName()
                : newCustomerInfo.getName());
        customer.setReceiverPhone(newCustomerInfo.getReceiverPhone() != null ? newCustomerInfo.getReceiverPhone()
                : newCustomerInfo.getPhone());
        customer.setBillingAddress(newCustomerInfo.getInvoiceAddress());
        customer.setTaxCode(newCustomerInfo.getInvoiceTaxCode());
        if (newCustomerInfo.getInvoiceEmail() != null) {
            customer.setEmail(newCustomerInfo.getInvoiceEmail());
        }
        Customer savedCustomer = customerRepository.save(customer);

        AgencyCustomerAssignment assignment = new AgencyCustomerAssignment();
        assignment.setCustomer(savedCustomer);
        assignment.setAgency(agencyRepository.getReferenceById(agencyId));
        assignment.setCustomName(newCustomerInfo.getName());
        assignment.setCustomShippingAddress(newCustomerInfo.getShippingAddress());
        assignment.setCustomPhone(newCustomerInfo.getPhone());
        assignment.setApproved(false);
        agencyCustomerAssignmentRepository.save(assignment);

        return savedCustomer;
    }

    private Customer resolveOrCreateRetailCustomer(Agency agency) {
        List<AgencyCustomerAssignment> assignments = agencyCustomerAssignmentRepository.findByAgencyId(agency.getId());
        if (!assignments.isEmpty()) {
            return assignments.get(0).getCustomer();
        }
        Customer defaultRetail = new Customer();
        defaultRetail.setOrganizationName(agency.getName());
        String agencyAddress = agency.getShippingAddress() != null ? agency.getShippingAddress()
                : agency.getBillingAddress();
        defaultRetail.setShippingAddress(agencyAddress != null ? agencyAddress : "");
        defaultRetail.setReceiverName(agency.getName());
        defaultRetail.setReceiverPhone(agency.getPhone());
        Customer saved = customerRepository.save(defaultRetail);

        AgencyCustomerAssignment assignment = new AgencyCustomerAssignment();
        assignment.setCustomer(saved);
        assignment.setAgency(agency);
        assignment.setCustomName(agency.getName());
        assignment.setApproved(true);
        agencyCustomerAssignmentRepository.save(assignment);
        return saved;
    }

    public Long resolveLoyaltyCustomerId(Order order) {
        if (order == null)
            return null;
        // 1. Ưu tiên số 1: Tích điểm cho Đại lý đặt hàng (Agency)
        if (order.getAgency() != null && order.getAgency().getId() != null) {
            return order.getAgency().getId();
        }
        // 2. Tiếp theo: Người mua (Customer) nếu có
        if (order.getCustomer() != null && order.getCustomer().getId() != null) {
            return order.getCustomer().getId();
        }
        // 3. Cuối cùng: Người tạo đơn
        if (order.getCreatedBy() != null && order.getCreatedBy().getId() != null) {
            return order.getCreatedBy().getId();
        }
        return 1L;
    }

    @Transactional(readOnly = true)
    public List<OrderDTO> getAllOrders() {
        return orderRepository.findAll().stream()
                .map(this::convertToDTO)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<OrderDTO> getOrdersByAgency(Long agencyId) {
        return orderRepository.findByAgencyIdOrderByOrderDateDesc(agencyId).stream()
                .map(this::convertToDTO)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<OrderDTO> getOrdersByCustomer(Long customerId) {
        return orderRepository.findByCustomerIdOrderByOrderDateDesc(customerId).stream()
                .map(this::convertToDTO)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public OrderDTO getOrderById(Long id) {
        Order order = orderRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Order not found"));
        return convertToDTO(order);
    }

    @Transactional
    public OrderDTO updateOrderStatus(Long id, String status) {
        return updateOrderStatus(id, status, null, null);
    }

    @Transactional
    public OrderDTO updateOrderStatus(Long id, String status, User changedBy, String note) {
        Order order = orderRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Order not found"));

        String oldStatus = order.getStatus();

        // Validate state machine transition
        orderStatusMachine.validateTransition(oldStatus, status);

        // Validate customer status when confirming order (PENDING -> PROCESSING)
        if ("PROCESSING".equalsIgnoreCase(status)
                && ("PENDING".equalsIgnoreCase(oldStatus) || "NEW".equalsIgnoreCase(oldStatus))
                && order.getCustomer() != null) {
            CustomerStatus custStatus = order.getCustomer().getStatus();
            if (custStatus != CustomerStatus.ACTIVE) {
                throw new RuntimeException(
                        "Không thể xác nhận đơn hàng. Khách hàng đang ở trạng thái: "
                                + getCustomerStatusLabel(custStatus));
            }
        }

        order.setStatus(status);
        order.setUpdatedDate(LocalDateTime.now());
        if (("CANCELLED".equalsIgnoreCase(status) || "RETURNED".equalsIgnoreCase(status))
                && !"CANCELLED".equalsIgnoreCase(oldStatus) && !"RETURNED".equalsIgnoreCase(oldStatus)) {
            order.setCancelledAt(LocalDateTime.now());
            if (note != null) {
                order.setCancelReason(note);
            }
        }

        Order savedOrder = orderRepository.saveAndFlush(order);
        String actorName = changedBy != null
                ? (changedBy.getOrganizationName() != null ? changedBy.getOrganizationName() : changedBy.getUsername())
                : "Hệ thống";
        Long actorId = changedBy != null ? changedBy.getId() : null;

        // Side-effects on status changes
        if (("DELIVERING".equalsIgnoreCase(status) || "SHIPPING".equalsIgnoreCase(status))
                && !"DELIVERING".equalsIgnoreCase(oldStatus) && !"SHIPPING".equalsIgnoreCase(oldStatus)) {
            // Kiểm tra trạng thái Người mua
            if (savedOrder.getCustomer() != null) {
                CustomerStatus cStatus = savedOrder.getCustomer().getStatus();
                if (cStatus == CustomerStatus.REJECTED || cStatus == CustomerStatus.INACTIVE) {
                    throw new RuntimeException(
                            "Trạng thái người mua không hợp lệ (" + getCustomerStatusLabel(cStatus) + ")");
                }
            }
            // 1. Ghi nhận công nợ đơn hàng
            agencyDebtService.createDebtsForOrder(savedOrder);

            // 2. Nếu Kỳ hạn nợ KHN = 0: Tự động kích hoạt cấn trừ Tiền bảo lãnh (TBL) ngay lập tức
            if (savedOrder.getDebtTermDays() == null || savedOrder.getDebtTermDays() == 0) {
                if (savedOrder.getAgency() != null) {
                    debtSettlementEngine.executeGuaranteeOffset(savedOrder.getAgency().getId(), true);
                }
            }

            // 3. Trừ tồn kho thực tế, ghi nhận Doanh thu thuần
            inventoryDocumentService.autoCompleteSaleExportForOrder(savedOrder, actorName, actorId);

            // 4. Đấu nối Chương trình Ưu đãi kích hoạt (Activation Incentive) khi đơn hàng ĐÃ GHI NHẬN CÔNG NỢ
            try {
                if (savedOrder.getAgency() != null) {
                    activationIncentiveEvaluationService.recordTransaction(
                            savedOrder.getAgency().getId(),
                            IncentiveLedgerType.ORDER,
                            savedOrder.getTotalAmount() != null ? savedOrder.getTotalAmount() : 0.0,
                            savedOrder.getId(),
                            savedOrder.getOrderCode() != null ? savedOrder.getOrderCode() : String.valueOf(savedOrder.getId()),
                            null,
                            null,
                            savedOrder.getCustomer() != null ? savedOrder.getCustomer().getCustomerCode() : null,
                            savedOrder.getCustomer() != null ? (savedOrder.getCustomer().getOrganizationName() != null ? savedOrder.getCustomer().getOrganizationName() : savedOrder.getCustomer().getReceiverName()) : null,
                            "Đơn hàng #" + savedOrder.getId() + " đã ghi nhận công nợ"
                    );
                }
            } catch (Exception e) {
                log.error("Lỗi khi ghi nhận ưu đãi kích hoạt cho đơn hàng {}: {}", savedOrder.getId(), e.getMessage());
            }

            // 4.b. Tích lũy Chiết khấu / Hoa hồng theo doanh số bán hàng (Agency Rebate)
            try {
                if (savedOrder.getAgency() != null) {
                    agencyRebateEvaluationService.recordOrderDelivering(savedOrder);
                }
            } catch (Exception e) {
                log.error("Lỗi khi ghi nhận chiết khấu doanh số cho đơn hàng {}: {}", savedOrder.getId(), e.getMessage());
            }

            // 5. Tích lũy Loyalty & Gamification khi đơn hàng ĐÃ GHI NHẬN CÔNG NỢ
            try {
                Long loyaltyCustomerId = resolveLoyaltyCustomerId(savedOrder);
                if (loyaltyCustomerId != null) {
                    loyaltyService.onOrderCreated(loyaltyCustomerId);
                    loyaltyService.earnPoints(loyaltyCustomerId, savedOrder);
                    loyaltyService.onOrderCompleted(loyaltyCustomerId);
                }
            } catch (Exception e) {
                log.warn("Không thể tích điểm loyalty cho đơn #{}: {}", savedOrder.getId(), e.getMessage());
            }
        } else if ("PACKING".equalsIgnoreCase(status) && !"PACKING".equalsIgnoreCase(oldStatus)) {
            // Khi bấm Xác nhận soạn hàng: nếu Người mua chưa có mã NM, tự động cấp mã NM
            if (savedOrder.getCustomer() != null) {
                Customer cust = savedOrder.getCustomer();
                if (cust.getCustomerCode() == null || cust.getCustomerCode().trim().isEmpty()) {
                    cust.setCustomerCode("NM_" + String.format("%06d", cust.getId()));
                    customerRepository.save(cust);
                }
            }
        } else if ("COMPLETED".equalsIgnoreCase(status) || "DELIVERED".equalsIgnoreCase(status)) {
            transporterSelectionService.incrementCompletedCount(savedOrder);
        } else if (("CANCELLED".equalsIgnoreCase(status) || "RETURNED".equalsIgnoreCase(status))
                && !"CANCELLED".equalsIgnoreCase(oldStatus) && !"RETURNED".equalsIgnoreCase(oldStatus)) {
            // Nếu đơn đã từng ghi nhận công nợ (DELIVERING/DELIVERED/COMPLETED) mà bị hủy hoặc trả hàng -> hoàn tác tích lũy ưu đãi kích hoạt
            if ("DELIVERING".equalsIgnoreCase(oldStatus) || "DELIVERED".equalsIgnoreCase(oldStatus) || "COMPLETED".equalsIgnoreCase(oldStatus)) {
                try {
                    if (savedOrder.getAgency() != null) {
                        activationIncentiveEvaluationService.recordTransaction(
                                savedOrder.getAgency().getId(),
                                IncentiveLedgerType.RETURN,
                                -(savedOrder.getTotalAmount() != null ? savedOrder.getTotalAmount() : 0.0),
                                savedOrder.getId(),
                                savedOrder.getOrderCode() != null ? savedOrder.getOrderCode() : String.valueOf(savedOrder.getId()),
                                null,
                                null,
                                savedOrder.getCustomer() != null ? savedOrder.getCustomer().getCustomerCode() : null,
                                savedOrder.getCustomer() != null ? (savedOrder.getCustomer().getOrganizationName() != null ? savedOrder.getCustomer().getOrganizationName() : savedOrder.getCustomer().getReceiverName()) : null,
                                "Hủy/trả đơn hàng #" + savedOrder.getId() + " đã ghi nhận công nợ"
                        );
                    }
                } catch (Exception e) {
                    log.error("Lỗi khi hoàn tác ưu đãi kích hoạt cho đơn hàng {}: {}", savedOrder.getId(), e.getMessage());
                }

                // Hoàn tác chiết khấu doanh số (Agency Rebate) nếu đơn bị hủy/trả
                try {
                    if (savedOrder.getAgency() != null) {
                        agencyRebateEvaluationService.revertOrderCancellation(savedOrder);
                    }
                } catch (Exception e) {
                    log.error("Lỗi khi hoàn tác chiết khấu doanh số cho đơn hàng {}: {}", savedOrder.getId(), e.getMessage());
                }
            }
            inventoryDocumentService.autoImportReturnForOrder(savedOrder, actorName, actorId);
            Set<Long> productIds = savedOrder.getItems().stream()
                    .map(i -> i.getProduct() != null ? i.getProduct().getId() : null)
                    .filter(java.util.Objects::nonNull)
                    .collect(Collectors.toSet());
            inventoryDocumentService.syncProductAvailableStock(productIds);
        }

        recordStatusHistory(savedOrder, oldStatus, status, changedBy, note);
        publishOrderStatusTransitionNotification(savedOrder, oldStatus, status, note);

        return convertToDTO(savedOrder);
    }

    /**
     * Xác nhận đơn Nháp trên CMS (xacnhan_nhap): Chuyển từ DRAFT sang CONFIRMED
     */
    @Transactional
    public OrderDTO confirmDraftOrder(Long id, User user) {
        Order order = orderRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy đơn hàng #" + id));
        if (!"DRAFT".equalsIgnoreCase(order.getStatus())) {
            throw new RuntimeException("Chỉ đơn hàng ở trạng thái Nháp mới có thể Xác nhận");
        }
        if (order.getOrderDate() != null && order.getOrderDate().plusMinutes(30).isBefore(LocalDateTime.now())) {
            throw new RuntimeException("Đơn hàng đã quá 30 phút. Vui lòng chỉnh sửa lại đơn hàng!");
        }
        com.anhtin.tmdt.backend.modules.order.engine.OrderCreditCheckEngine.CreditCheckResult creditResult = orderCreditCheckEngine
                .checkCreditForOrder(
                        order.getAgency() != null ? order.getAgency().getId() : null,
                        order.getCustomer() != null ? order.getCustomer().getId() : null,
                        order.getTotalAmount(),
                        true,
                        Boolean.TRUE.equals(order.getIsShippingFeeSupported()));
        if (!creditResult.isCanConfirmDirectlyFromDraft()) {
            throw new RuntimeException("Không thể xác nhận đơn hàng do vướng điều kiện: "
                    + creditResult.getBlockingReasons() + ". Vui lòng thực hiện Yêu cầu duyệt!");
        }
        return updateOrderStatus(id, com.anhtin.tmdt.backend.modules.order.entity.OrderStatus.CONFIRMED.name(), user,
                "Xác nhận đơn hàng Nháp");
    }

    /**
     * Yêu cầu duyệt đơn Nháp trên CMS (yc_duyet): Chuyển từ DRAFT sang
     * PENDING_APPROVAL, giữ kho 2h
     */
    @Transactional
    public OrderDTO requestApproval(Long id, User user, String note) {
        Order order = orderRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy đơn hàng #" + id));
        if (!"DRAFT".equalsIgnoreCase(order.getStatus())) {
            throw new RuntimeException("Chỉ đơn hàng ở trạng thái Nháp mới có thể Yêu cầu duyệt");
        }
        int timeoutHours = 2;
        try {
            Integer policyHours = creditPolicyService.getEffectivePolicy().getPendingOrderHoldTimeoutHours();
            if (policyHours != null && policyHours > 0)
                timeoutHours = policyHours;
        } catch (Exception ignored) {
        }
        order.setAutoCancelAt(LocalDateTime.now().plusHours(timeoutHours));
        orderRepository.save(order);
        return updateOrderStatus(id, com.anhtin.tmdt.backend.modules.order.entity.OrderStatus.PENDING_APPROVAL.name(),
                user, note != null ? note : "Yêu cầu duyệt đơn hàng");
    }

    /**
     * Duyệt đơn Chờ duyệt (duyet): Chuyển từ PENDING_APPROVAL sang CONFIRMED
     */
    @Transactional
    public OrderDTO approveOrder(Long id, User user, String note) {
        Order order = orderRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy đơn hàng #" + id));
        if (!"PENDING_APPROVAL".equalsIgnoreCase(order.getStatus())) {
            throw new RuntimeException("Chỉ đơn hàng Chờ duyệt mới có thể Duyệt");
        }
        return updateOrderStatus(id, com.anhtin.tmdt.backend.modules.order.entity.OrderStatus.CONFIRMED.name(), user,
                note != null ? note : "Duyệt đơn hàng");
    }

    /**
     * Từ chối duyệt (tc_duyet): Chuyển từ PENDING_APPROVAL về DRAFT
     */
    @Transactional
    public OrderDTO rejectApproval(Long id, User user, String reason) {
        Order order = orderRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy đơn hàng #" + id));
        if (!"PENDING_APPROVAL".equalsIgnoreCase(order.getStatus())) {
            throw new RuntimeException("Chỉ đơn hàng Chờ duyệt mới có thể Từ chối duyệt");
        }
        return updateOrderStatus(id, com.anhtin.tmdt.backend.modules.order.entity.OrderStatus.DRAFT.name(), user,
                reason != null ? reason : "Từ chối duyệt");
    }

    /**
     * Xác nhận đơn App đang Chờ xác nhận (xacnhan): Chuyển từ PENDING_CONFIRMATION
     * sang CONFIRMED khi đã thanh toán nợ
     */
    @Transactional
    public OrderDTO confirmAppPendingOrder(Long id, User user) {
        Order order = orderRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy đơn hàng #" + id));
        if (!"PENDING_CONFIRMATION".equalsIgnoreCase(order.getStatus())) {
            throw new RuntimeException("Chỉ đơn hàng Chờ xác nhận mới có thể thao tác");
        }
        com.anhtin.tmdt.backend.modules.order.engine.OrderCreditCheckEngine.CreditCheckResult creditResult = orderCreditCheckEngine
                .checkCreditForOrder(
                        order.getAgency() != null ? order.getAgency().getId() : null,
                        order.getCustomer() != null ? order.getCustomer().getId() : null,
                        order.getTotalAmount(),
                        false,
                        false,
                        id);
        if (creditResult.getNqh() > 0 || creditResult.getOverLimitAmount() > 0) {
            throw new RuntimeException("Khách hàng vẫn còn nợ quá hạn (" + String.format("%,.0f", creditResult.getNqh())
                    + "đ) hoặc vượt HMKD (" + String.format("%,.0f", creditResult.getOverLimitAmount())
                    + "đ). Chưa thể xác nhận!");
        }
        return updateOrderStatus(id, com.anhtin.tmdt.backend.modules.order.entity.OrderStatus.CONFIRMED.name(), user,
                "Xác nhận đơn hàng sau khi đối soát nợ");
    }

    @Transactional
    public OrderDTO notifyTransfer(Long orderId, Double amount, String note) {
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy đơn hàng #" + orderId));
        order.setPaymentNotified(true);
        order.setPaymentNotifiedAmount(amount != null && amount > 0 ? amount : order.getTotalAmount());
        order.setPaymentNotifiedAt(LocalDateTime.now());
        if (note != null && !note.trim().isEmpty()) {
            order.setPaymentNoticeNote(note.trim());
        }
        orderRepository.save(order);
        return convertToDTO(order);
    }

    @Transactional
    public OrderDTO recordOrderPayment(Long orderId, Double amount, String note, User user) {
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy đơn hàng #" + orderId));
        if (order.getAgency() == null) {
            throw new RuntimeException("Đơn hàng không thuộc đại lý nào");
        }
        double payAmount = (amount != null && amount > 0)
                ? amount
                : (order.getPaymentNotifiedAmount() != null ? order.getPaymentNotifiedAmount()
                        : order.getTotalAmount());

        creditService.processPayment(order.getAgency().getId(), payAmount, order.getId());

        order.setPaymentNotified(false);
        String currentInternalNote = order.getInternalNote() != null ? order.getInternalNote() : "";
        String userName = user != null
                ? (user.getOrganizationName() != null ? user.getOrganizationName() : user.getUsername())
                : "Admin";
        String paymentLog = String.format("[Kế toán %s xác nhận thanh toán %,.0fđ vào %s. Ghi chú: %s]",
                userName,
                payAmount,
                LocalDateTime.now().toString(),
                note != null ? note : (order.getPaymentNoticeNote() != null ? order.getPaymentNoticeNote() : ""));
        order.setInternalNote((currentInternalNote.isEmpty() ? "" : currentInternalNote + "\n") + paymentLog);
        orderRepository.save(order);

        publishOrderNotification(
                order,
                "ORDER_PAYMENT_CONFIRMED",
                "Xác nhận thanh toán đơn " + formatOrderCode(order),
                String.format("Kế toán đã xác nhận khoản thanh toán %,.0fđ cho đơn hàng %s.", payAmount, formatOrderCode(order))
        );
        return convertToDTO(order);
    }

    /**
     * Hủy đơn hàng từ Mobile App trong vòng 30 phút theo đặc tả V10
     */
    @Transactional
    public OrderDTO cancelOrderByApp(Long id, String reason, User user) {
        Order order = orderRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy đơn hàng #" + id));

        String currentStatus = order.getStatus();
        if ("PACKING".equalsIgnoreCase(currentStatus) || "DELIVERING".equalsIgnoreCase(currentStatus)
                || "DELIVERED".equalsIgnoreCase(currentStatus) || "COMPLETED".equalsIgnoreCase(currentStatus)) {
            throw new RuntimeException(
                    "Đơn hàng đang ở trạng thái " + currentStatus + ", đã được kho xử lý và không thể hủy.");
        }
        if ("CANCELLED".equalsIgnoreCase(currentStatus)) {
            throw new RuntimeException("Đơn hàng này đã bị hủy trước đó.");
        }

        LocalDateTime cancellableUntil = order.getAppCancellableUntil() != null ? order.getAppCancellableUntil()
                : (order.getOrderDate() != null ? order.getOrderDate().plusMinutes(30) : null);
        if (cancellableUntil != null && LocalDateTime.now().isAfter(cancellableUntil)) {
            throw new RuntimeException("Đơn hàng đã quá thời hạn 30 phút cho phép hủy trên ứng dụng.");
        }

        order.setCancelReason(reason != null && !reason.trim().isEmpty() ? reason : "Người mua hủy đơn trên ứng dụng");
        return updateOrderStatus(id, "CANCELLED", user, "Hủy đơn hàng từ App: " + (reason != null ? reason : ""));
    }

    @Transactional
    public OrderDTO shipOrder(Long id, User user, String note) {
        return updateOrderStatus(id, "SHIPPING", user, note != null ? note : "Đơn hàng đang được giao");
    }

    @Transactional
    public OrderDTO returnOrder(Long id, User user, String reason) {
        return updateOrderStatus(id, "RETURNED", user, reason != null ? reason : "Khách hàng trả hàng");
    }

    @Transactional
    public OrderDTO cancelOrder(Long id, User user, String reason) {
        return updateOrderStatus(id, "CANCELLED", user, reason != null ? reason : "Hủy đơn hàng");
    }

    @Transactional
    public OrderDTO reorderOrder(Long id, User user, Long authAgencyId) {
        Order order = orderRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Order not found"));

        if (authAgencyId != null && order.getAgency() != null) {
            if (!order.getAgency().getId().equals(authAgencyId)) {
                throw new RuntimeException("Không có quyền đặt lại đơn hàng của đại lý khác");
            }
        }

        if (order.getOrderDate() == null
                || order.getOrderDate().plusMinutes(30).isBefore(LocalDateTime.now())) {
            throw new RuntimeException("Chỉ được đặt lại đơn hàng trong vòng 30 phút kể từ khi đặt");
        }

        String status = order.getStatus();
        if (status == null
                || !(status.equals("NEW") || status.equals("PENDING") || status.equals("PENDING_PAYMENT"))) {
            throw new RuntimeException("Đơn hàng đã được xử lý, không thể đặt lại");
        }

        return cancelOrder(id, user, "Đặt lại đơn hàng");
    }

    private void restockOrderItems(Order order) {
        for (OrderItem item : order.getItems()) {
            Product product = item.getProduct();
            if (product != null) {
                product.setStockQuantity(product.getStockQuantity() + item.getQuantity());
                productRepository.save(product);
            }
        }
    }

    private void recordStatusHistory(Order order, String fromStatus, String toStatus, User changedBy, String note) {
        OrderStatusHistory history = new OrderStatusHistory(order, fromStatus, toStatus, changedBy, note);
        orderStatusHistoryRepository.save(history);
    }

    public List<OrderStatusHistoryDTO> getOrderStatusHistory(Long orderId) {
        return orderStatusHistoryRepository.findByOrderIdOrderByChangedAtDesc(orderId).stream()
                .map(h -> {
                    OrderStatusHistoryDTO dto = new OrderStatusHistoryDTO();
                    dto.setId(h.getId());
                    dto.setOrderId(h.getOrder().getId());
                    dto.setFromStatus(h.getFromStatus());
                    dto.setToStatus(h.getToStatus());
                    dto.setChangedByName(h.getChangedBy() != null
                            ? (h.getChangedBy().getOrganizationName() != null ? h.getChangedBy().getOrganizationName()
                                    : h.getChangedBy().getUsername())
                            : "Hệ thống");
                    dto.setNote(h.getNote());
                    dto.setChangedAt(h.getChangedAt());
                    return dto;
                })
                .collect(Collectors.toList());
    }

    @Transactional
    public void confirmPayment(Long orderId) {
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new RuntimeException("Order not found"));

        if (!"PENDING_PAYMENT".equals(order.getStatus())) {
            throw new RuntimeException("Order is not in PENDING_PAYMENT status");
        }

        boolean creditConsumed = creditService.tryConsumeCredit(
                order.getAgency().getId(), orderId, order.getTotalAmount());

        if (!creditConsumed) {
            throw new RuntimeException("Hạn mức tín dụng không đủ");
        }

        agencyDebtService.createDebtsForOrder(order);
        updateOrderStatus(orderId, "PENDING", null, "Xác nhận thanh toán thành công - Chuyển sang PENDING");
        publishOrderNotification(
                order,
                "ORDER_PAYMENT_CONFIRMED",
                "Xác nhận thanh toán đơn " + formatOrderCode(order),
                "Hệ thống đã xác nhận thanh toán thành công cho đơn hàng " + formatOrderCode(order) + "."
        );
    }

    private String formatOrderCode(Order order) {
        return (order.getOrderCode() != null && !order.getOrderCode().isBlank())
                ? "#" + order.getOrderCode()
                : "#" + order.getId();
    }

    private String resolveOrderStatusLabel(String status) {
        if (status == null) return "";
        try {
            return com.anhtin.tmdt.backend.modules.order.entity.OrderStatus.valueOf(status.toUpperCase()).getDisplayName();
        } catch (IllegalArgumentException e) {
            return status;
        }
    }

    private void publishOrderNotification(Order order, String eventCode, String title, String body) {
        if (order == null || order.getAgency() == null) return;
        notificationService.publish(
                com.anhtin.tmdt.backend.modules.notification.event.NotificationTriggerEvent.forAgency(
                        order.getAgency().getId(),
                        com.anhtin.tmdt.backend.modules.notification.entity.NotificationCategory.ORDER,
                        eventCode,
                        title,
                        body,
                        "ORDER",
                        order.getId(),
                        "OrderDetail"
                ).withMetadata(java.util.Map.of(
                        "orderCode", formatOrderCode(order),
                        "status", order.getStatus() != null ? order.getStatus() : ""
                ))
        );
    }

    private void publishOrderStatusTransitionNotification(Order order, String oldStatus, String newStatus, String note) {
        if (order == null || order.getAgency() == null || newStatus == null || newStatus.equalsIgnoreCase(oldStatus)) {
            return;
        }
        String code = formatOrderCode(order);
        String upper = newStatus.toUpperCase();
        switch (upper) {
            case "CONFIRMED" -> publishOrderNotification(
                    order, "ORDER_CONFIRMED",
                    "Đơn hàng " + code + " đã được xác nhận",
                    "Đơn hàng " + code + " của bạn đã được xác nhận và chuẩn bị chuyển sang kho soạn hàng."
            );
            case "PACKING" -> publishOrderNotification(
                    order, "ORDER_PACKING",
                    "Đang soạn hàng đơn " + code,
                    "Kho hàng đang đóng gói sản phẩm cho đơn hàng " + code + " của bạn."
            );
            case "DELIVERING", "SHIPPING" -> publishOrderNotification(
                    order, "ORDER_DELIVERING",
                    "Đơn hàng " + code + " đang được giao",
                    "Đơn hàng " + code + " đang trên đường vận chuyển đến địa chỉ nhận hàng của bạn."
            );
            case "DELIVERED", "COMPLETED" -> publishOrderNotification(
                    order, "ORDER_DELIVERED",
                    "Giao hàng thành công đơn " + code,
                    String.format("Đơn hàng %s (%,.0fđ) đã được giao thành công. Cảm ơn bạn đã đồng hành!",
                            code, order.getTotalAmount() != null ? order.getTotalAmount() : 0.0)
            );
            case "CANCELLED" -> {
                String reasonText = (note != null && !note.isBlank()) ? " Lý do: " + note : "";
                publishOrderNotification(
                        order, "ORDER_CANCELLED",
                        "Đơn hàng " + code + " đã bị hủy",
                        "Đơn hàng " + code + " đã bị hủy." + reasonText
                );
            }
            case "DRAFT" -> {
                if ("PENDING_APPROVAL".equalsIgnoreCase(oldStatus)) {
                    String reasonText = (note != null && !note.isBlank()) ? " Lý do: " + note : "";
                    publishOrderNotification(
                            order, "ORDER_APPROVAL_REJECTED",
                            "Đơn hàng " + code + " cần điều chỉnh",
                            "Đơn hàng " + code + " chưa được phê duyệt." + reasonText
                    );
                }
            }
            default -> {}
        }
    }

    @Transactional
    public void cancelPendingPaymentOrder(Long orderId) {
        cancelOrder(orderId, null, "Tự động hủy do quá hạn thanh toán 60 phút");
    }

    @Transactional
    public void autoCancelExpiredPendingPayments() {
        LocalDateTime expiryTime = LocalDateTime.now().minusMinutes(60);
        List<Order> expiredOrders = orderRepository.findPendingPaymentOrdersBefore(expiryTime);

        for (Order order : expiredOrders) {
            cancelPendingPaymentOrder(order.getId());
        }
    }

    private OrderDTO convertToDTO(Order order) {
        OrderDTO dto = new OrderDTO();
        dto.setId(order.getId());
        dto.setOrderCode(order.getOrderCode());
        dto.setCustomerId(order.getCustomer() != null ? order.getCustomer().getId() : null);
        Customer c = order.getCustomer();
        dto.setCustomerCode(c != null ? c.getCustomerCode() : null);
        dto.setCustomerName(
                c != null ? (c.getOrganizationName() != null ? c.getOrganizationName() : c.getReceiverName()) : "");

        if (order.getAgency() != null) {
            dto.setAgencyId(order.getAgency().getId());
            dto.setAgencyName(order.getAgency().getName());
        }

        dto.setTotalAmount(order.getTotalAmount());
        dto.setDiscountAmount(order.getDiscountAmount());
        dto.setDeliveryFee(order.getDeliveryFee());
        dto.setStatus(order.getStatus());
        dto.setOrderType(order.getOrderType() != null ? order.getOrderType().name() : null);
        dto.setShippingAddress(order.getShippingAddress());
        dto.setPromotionCode(order.getPromotionCode());
        dto.setPointsRedeemed(order.getPointsRedeemed());
        dto.setOrderDate(order.getOrderDate());
        dto.setPriceListId(order.getPriceListId());
        dto.setReceiverType(order.getReceiverType());
        dto.setPaymentMethod(order.getPaymentMethod());
        dto.setOrderSource(order.getOrderSource());
        dto.setDebtTermDays(order.getDebtTermDays());

        // V10 Fields
        dto.setBlockingReasons(order.getBlockingReasons());
        dto.setPrimaryCase(order.getPrimaryCase());
        dto.setOverdueAmountSnapshot(order.getOverdueAmountSnapshot());
        dto.setOverLimitAmountSnapshot(order.getOverLimitAmountSnapshot());
        dto.setDebtTermDaysSnapshot(order.getDebtTermDaysSnapshot());
        dto.setIsShippingFeeSupported(order.getIsShippingFeeSupported());
        dto.setShippingFee(order.getShippingFee());
        dto.setShippingRefundAmount(order.getShippingRefundAmount());
        dto.setShippingRefundPolicyId(order.getShippingRefundPolicyId());
        dto.setShippingRefundNote(order.getShippingRefundNote());
        dto.setAutoCancelAt(order.getAutoCancelAt());
        dto.setAppCancellableUntil(order.getAppCancellableUntil());

        dto.setBuyerName(
                order.getBuyerName() != null ? order.getBuyerName() : (c != null ? c.getOrganizationName() : null));
        dto.setBuyerTaxCode(
                order.getBuyerTaxCode() != null ? order.getBuyerTaxCode() : (c != null ? c.getTaxCode() : null));
        dto.setBuyerAddress(
                order.getBuyerAddress() != null ? order.getBuyerAddress() : (c != null ? c.getBillingAddress() : null));
        dto.setBuyerEmail(order.getBuyerEmail());

        dto.setDeliveryAddressName(order.getDeliveryAddressName());
        dto.setDeliveryContactName(order.getDeliveryContactName() != null ? order.getDeliveryContactName()
                : (c != null ? c.getReceiverName() : null));
        dto.setDeliveryPhone(order.getDeliveryPhone() != null ? order.getDeliveryPhone()
                : (c != null ? c.getReceiverPhone() : null));
        dto.setDeliveryType(order.getDeliveryType());
        dto.setDeliveryNote(order.getDeliveryNote());
        dto.setInternalNote(order.getInternalNote());
        dto.setAppNote(order.getAppNote());
        dto.setCancelReason(order.getCancelReason());

        dto.setPaymentNotified(order.getPaymentNotified());
        dto.setPaymentNotifiedAmount(order.getPaymentNotifiedAmount());
        dto.setPaymentNotifiedAt(order.getPaymentNotifiedAt());
        dto.setPaymentNoticeNote(order.getPaymentNoticeNote());

        if (order.getAgency() != null) {
            try {
                if (debtSettlementEngine != null) {
                    double hmkd = debtSettlementEngine.calculateHMKD(order.getAgency().getId(), order.getId());
                    dto.setCurrentAvailableLimit(hmkd);
                    dto.setCurrentOverLimitAmount(
                            Math.max(0.0, (order.getTotalAmount() != null ? order.getTotalAmount() : 0.0) - hmkd));
                }
            } catch (Exception ex) {
                dto.setCurrentAvailableLimit(0.0);
                dto.setCurrentOverLimitAmount(order.getTotalAmount() != null ? order.getTotalAmount() : 0.0);
            }
        }

        if (order.getCreatedBy() != null) {
            dto.setCreatedByName(
                    order.getCreatedBy().getOrganizationName() != null ? order.getCreatedBy().getOrganizationName()
                            : order.getCreatedBy().getUsername());
        } else if (order.getAgency() != null) {
            dto.setCreatedByName(order.getAgency().getName());
        }
        dto.setUpdatedDate(order.getUpdatedDate());
        dto.setInvoiceName(order.getInvoiceName());
        dto.setInvoiceTaxCode(order.getInvoiceTaxCode());
        dto.setInvoiceAddress(order.getInvoiceAddress());
        dto.setInvoiceEmail(order.getInvoiceEmail());
        dto.setDesiredDeliveryDate(order.getDesiredDeliveryDate());

        dto.setCustomerStatus(order.getCustomer() != null && order.getCustomer().getStatus() != null
                ? order.getCustomer().getStatus().name()
                : null);

        dto.setItems(order.getItems().stream()
                .map(this::convertToItemDTO)
                .collect(Collectors.toList()));

        dto.setTransporter(transporterSelectionService.getOrderTransporter(order.getId()));
        dto.setWarehouseId(order.getWarehouseId());
        if (order.getWarehouseId() != null) {
            warehouseRepository.findById(order.getWarehouseId())
                    .ifPresent(wh -> dto.setWarehouseName(wh.getName()));
        } else {
            warehouseRepository.findFirstByIsDefaultTrue()
                    .ifPresent(wh -> {
                        dto.setWarehouseId(wh.getId());
                        dto.setWarehouseName(wh.getName());
                    });
        }

        return dto;
    }

    private OrderItemDTO convertToItemDTO(OrderItem item) {
        OrderItemDTO dto = new OrderItemDTO();
        dto.setId(item.getId());
        if (item.getProduct() != null) {
            dto.setProductId(item.getProduct().getId());
            dto.setProductName(item.getProduct().getName());
            dto.setProductImageUrl(item.getProduct().getImageUrl());
        }
        dto.setQuantity(item.getQuantity());
        dto.setPrice(item.getPrice());
        dto.setAdjustedPrice(item.getAdjustedPrice());
        return dto;
    }

    private String getCustomerStatusLabel(CustomerStatus status) {
        if (status == null)
            return "Không xác định";
        switch (status) {
            case ACTIVE:
                return "Hoạt động";
            case INACTIVE:
                return "Ngừng hoạt động";
            case PENDING:
                return "Chờ duyệt";
            case REJECTED:
                return "Từ chối";
            default:
                return status.name();
        }
    }
}
