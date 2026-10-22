package com.anhtin.tmdt.backend.modules.order.service;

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
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

@Service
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
    private PromotionService promotionService;

    @Autowired
    private LoyaltyService loyaltyService;

    @Autowired
    private CommissionService commissionService;

    @Autowired
    private PriceListService priceListService;

    @Autowired
    private AgencyService agencyService;

    @Autowired
    private CreditService creditService;

    @Autowired
    private AgencyDebtService agencyDebtService;

    @Autowired
    private TransporterSelectionService transporterSelectionService;

    /**
     * Common core method to build and process an order context.
     * Eliminates code duplication across Customer, Employee, and Agency creation flows.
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
        // Retail can automatically resolve to the Agency itself or its default retail customer.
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
                assignment.setCustomName(selectedCustomer.getOrganizationName() != null ?
                        selectedCustomer.getOrganizationName() : selectedCustomer.getReceiverName());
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
        order.setShippingAddress(request.getShippingAddress() != null ? request.getShippingAddress() : (orderCustomer != null ? orderCustomer.getShippingAddress() : ""));
        order.setPriceListId(priceListId);
        order.setReceiverType(receiverType);
        order.setDebtTermDays(request.getDebtTermDays());
        order.setPaymentMethod(request.getPaymentMethod());
        order.setOrderSource(ctx.getOrderSource());
        order.setInvoiceName(request.getInvoiceName());
        order.setInvoiceTaxCode(request.getInvoiceTaxCode());
        order.setInvoiceAddress(request.getInvoiceAddress());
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

        double preTotal = 0;
        for (OrderItemRequest preItem : request.getItems()) {
            if (preItem.getProductId() == null) continue;
            Product preProduct = productRepository.findById(preItem.getProductId()).orElse(null);
            if (preProduct == null) continue;
            Double bp = priceListService.getResolvedPrice(preItem.getProductId(), agencyId, customerIdSelected);
            if (bp == null || bp < 0) bp = preProduct.getBasePrice();
            preTotal += bp * preItem.getQuantity();
        }

        for (OrderItemRequest itemReq : request.getItems()) {
            Long productId = itemReq.getProductId();
            if (productId == null) throw new RuntimeException("Product ID is required");
            Product product = productRepository.findById(productId)
                    .orElseThrow(() -> new RuntimeException("Product not found"));

            Double baseResolvedPrice = priceListService.getResolvedPrice(productId, agencyId, customerIdSelected);
            if (baseResolvedPrice == null || baseResolvedPrice < 0) {
                baseResolvedPrice = product.getBasePrice();
            }

            Double price = salesPolicyService.applySalesPolicy(product, agency, itemReq.getQuantity(), baseResolvedPrice,
                    preTotal, request.getPaymentMethod(), request.getOrderSource(), receiver != null ? receiver.getId() : null, null, appliedPromotionIds);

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

            if (product.getStockQuantity() < itemReq.getQuantity()) {
                throw new RuntimeException("Not enough stock for product: " + product.getName());
            }
            product.setStockQuantity(product.getStockQuantity() - itemReq.getQuantity());
            productRepository.save(product);

            // Tier gift items check
            SalesPolicyTier matchedTier = salesPolicyService.getMatchedTierForOrder(product, agency, itemReq.getQuantity(), baseResolvedPrice);
            if (matchedTier != null && matchedTier.getGiftProduct() != null && matchedTier.getGiftQuantity() != null && matchedTier.getGiftQuantity() > 0) {
                Product giftProduct = matchedTier.getGiftProduct();
                int giftQty = matchedTier.getGiftQuantity();

                if (giftProduct.getStockQuantity() < giftQty) {
                    throw new RuntimeException("Không đủ tồn kho cho sản phẩm quà tặng: " + giftProduct.getName());
                }
                giftProduct.setStockQuantity(giftProduct.getStockQuantity() - giftQty);
                productRepository.save(giftProduct);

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
        order.setDeliveryFee(request.getDeliveryFee() != null ? request.getDeliveryFee() : 0.0);
        order.setTotalAmount(Math.max(0, totalAmount - discountAmount) + order.getDeliveryFee());

        Order savedOrder = orderRepository.save(order);

        transporterSelectionService.applyTransporterToOrder(savedOrder, request, creator, ctx.getOrderSource());

        for (Long promoId : appliedPromotionIds) {
            salesPolicyService.recordPromotionUsage(promoId, receiver != null ? receiver.getId() : null, savedOrder.getId());
        }

        commissionService.createTransaction(savedOrder);

        boolean creditConsumed = creditService.tryConsumeCredit(agencyId, savedOrder.getId(), savedOrder.getTotalAmount());

        if (!creditConsumed) {
            savedOrder.setStatus("PENDING_PAYMENT");
            orderRepository.save(savedOrder);
            recordStatusHistory(savedOrder, null, "PENDING_PAYMENT", creator, "Tạo đơn hàng - Chờ thanh toán do không đủ HMTD");
        } else {
            agencyDebtService.createDebtsForOrder(savedOrder);
            recordStatusHistory(savedOrder, null, "PENDING", creator, "Tạo đơn hàng mới thành công");
        }

        return savedOrder;
    }

    @Transactional
    public Order createOrder(Long customerId, Long createdByUserId, OrderRequest request) {
        if (createdByUserId == null) throw new RuntimeException("Creator ID is required");
        User creator = userRepository.findById(createdByUserId)
                .orElseThrow(() -> new RuntimeException("Creator user not found"));
        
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
        if (agencyId == null) throw new RuntimeException("Agency ID is required");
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
        customer.setReceiverName(newCustomerInfo.getReceiverName() != null ? newCustomerInfo.getReceiverName() : newCustomerInfo.getName());
        customer.setReceiverPhone(newCustomerInfo.getReceiverPhone() != null ? newCustomerInfo.getReceiverPhone() : newCustomerInfo.getPhone());
        customer.setBillingAddress(newCustomerInfo.getInvoiceAddress());
        customer.setTaxCode(newCustomerInfo.getInvoiceTaxCode());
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
        String agencyAddress = agency.getShippingAddress() != null ? agency.getShippingAddress() : agency.getBillingAddress();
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

    public List<OrderDTO> getAllOrders() {
        return orderRepository.findAll().stream()
                .map(this::convertToDTO)
                .collect(Collectors.toList());
    }

    public List<OrderDTO> getOrdersByAgency(Long agencyId) {
        return orderRepository.findByAgencyId(agencyId).stream()
                .map(this::convertToDTO)
                .collect(Collectors.toList());
    }

    public List<OrderDTO> getOrdersByCustomer(Long customerId) {
        return orderRepository.findByCustomerId(customerId).stream()
                .map(this::convertToDTO)
                .collect(Collectors.toList());
    }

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
                    "Không thể xác nhận đơn hàng. Khách hàng đang ở trạng thái: " + getCustomerStatusLabel(custStatus)
                );
            }
        }

        order.setStatus(status);
        order.setUpdatedDate(LocalDateTime.now());

        // Side-effects on status changes
        if ("COMPLETED".equalsIgnoreCase(status) && !"COMPLETED".equalsIgnoreCase(oldStatus)) {
            if (order.getCustomer() != null && order.getAgency() != null) {
                agencyCustomerAssignmentRepository.findByAgencyIdAndCustomerId(
                        order.getAgency().getId(), order.getCustomer().getId())
                    .ifPresent(assignment -> {
                        assignment.setTotalDebt(assignment.getTotalDebt() + order.getTotalAmount());
                        agencyCustomerAssignmentRepository.save(assignment);
                    });
            }
            transporterSelectionService.incrementCompletedCount(order);
        } else if (("CANCELLED".equalsIgnoreCase(status) || "RETURNED".equalsIgnoreCase(status))
                && !"CANCELLED".equalsIgnoreCase(oldStatus) && !"RETURNED".equalsIgnoreCase(oldStatus)) {
            // Restock items
            restockOrderItems(order);
            order.setCancelledAt(LocalDateTime.now());
            if (note != null) {
                order.setCancelReason(note);
            }
        }

        Order savedOrder = orderRepository.save(order);
        recordStatusHistory(savedOrder, oldStatus, status, changedBy, note);

        return convertToDTO(savedOrder);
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
                    dto.setChangedByName(h.getChangedBy() != null ? 
                            (h.getChangedBy().getOrganizationName() != null ? h.getChangedBy().getOrganizationName() : h.getChangedBy().getUsername()) 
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
        dto.setCustomerId(order.getCustomer() != null ? order.getCustomer().getId() : null);
        Customer c = order.getCustomer();
        dto.setCustomerName(c != null ? (c.getOrganizationName() != null ? c.getOrganizationName() : c.getReceiverName()) : "");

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

        if (order.getCreatedBy() != null) {
            dto.setCreatedByName(order.getCreatedBy().getOrganizationName() != null ?
                    order.getCreatedBy().getOrganizationName() : order.getCreatedBy().getUsername());
        } else if (order.getAgency() != null) {
            dto.setCreatedByName(order.getAgency().getName());
        }
        dto.setUpdatedDate(order.getUpdatedDate());
        dto.setInvoiceName(order.getInvoiceName());
        dto.setInvoiceTaxCode(order.getInvoiceTaxCode());
        dto.setInvoiceAddress(order.getInvoiceAddress());
        dto.setDesiredDeliveryDate(order.getDesiredDeliveryDate());

        dto.setCustomerStatus(order.getCustomer() != null && order.getCustomer().getStatus() != null
                ? order.getCustomer().getStatus().name() : null);

        dto.setItems(order.getItems().stream()
                .map(this::convertToItemDTO)
                .collect(Collectors.toList()));

        dto.setTransporter(transporterSelectionService.getOrderTransporter(order.getId()));

        return dto;
    }

    private OrderItemDTO convertToItemDTO(OrderItem item) {
        OrderItemDTO dto = new OrderItemDTO();
        dto.setId(item.getId());
        dto.setProductId(item.getProduct().getId());
        dto.setProductName(item.getProduct().getName());
        dto.setProductImageUrl(item.getProduct().getImageUrl());
        dto.setQuantity(item.getQuantity());
        dto.setPrice(item.getPrice());
        dto.setAdjustedPrice(item.getAdjustedPrice());
        return dto;
    }

    private String getCustomerStatusLabel(CustomerStatus status) {
        if (status == null) return "Không xác định";
        switch (status) {
            case ACTIVE: return "Hoạt động";
            case INACTIVE: return "Ngừng hoạt động";
            case PENDING: return "Chờ duyệt";
            case REJECTED: return "Từ chối";
            default: return status.name();
        }
    }
}
