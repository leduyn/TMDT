package com.anhtin.tmdt.backend.modules.order.controller;

import com.anhtin.tmdt.backend.modules.common.dto.MessageResponse;
import com.anhtin.tmdt.backend.modules.order.dto.OrderDTO;
import com.anhtin.tmdt.backend.modules.order.dto.OrderRequest;
import com.anhtin.tmdt.backend.modules.order.dto.OrderStatusHistoryDTO;
import com.anhtin.tmdt.backend.modules.order.dto.StatusUpdateRequest;
import com.anhtin.tmdt.backend.modules.order.service.OrderService;
import com.anhtin.tmdt.backend.modules.transporter.dto.TransporterRecommendationDTO;
import com.anhtin.tmdt.backend.modules.transporter.dto.TransporterStatusUpdateRequest;
import com.anhtin.tmdt.backend.modules.transporter.service.TransporterRecommendationService;
import com.anhtin.tmdt.backend.modules.transporter.service.TransporterSelectionService;
import com.anhtin.tmdt.backend.modules.user.entity.User;
import com.anhtin.tmdt.backend.modules.user.repository.UserRepository;
import com.anhtin.tmdt.backend.security.services.AgencyUserDetails;
import com.anhtin.tmdt.backend.security.services.UserDetailsImpl;
import com.anhtin.tmdt.backend.security.services.AgencyAccessUtils;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@CrossOrigin(origins = "*", maxAge = 3600)
@RestController
@RequestMapping("/api/orders")
public class OrderController {

    @Autowired
    private OrderService orderService;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private TransporterRecommendationService transporterRecommendationService;

    @Autowired
    private TransporterSelectionService transporterSelectionService;

    private Long resolveUserId(Authentication authentication) {
        if (authentication == null) return null;
        Object principal = authentication.getPrincipal();
        if (principal instanceof UserDetailsImpl) {
            return ((UserDetailsImpl) principal).getId();
        } else if (principal instanceof AgencyUserDetails) {
            return ((AgencyUserDetails) principal).getId();
        }
        return null;
    }

    private Long resolveAgencyId(Authentication authentication) {
        return AgencyAccessUtils.resolveAgencyId(authentication);
    }

    private User resolveUser(Authentication authentication) {
        Long userId = resolveUserId(authentication);
        return userId != null ? userRepository.findById(userId).orElse(null) : null;
    }

    @PostMapping
    public ResponseEntity<?> createOrder(@RequestBody OrderRequest request, Authentication authentication) {
        try {
            Long userId = resolveUserId(authentication);
            if (userId == null) throw new RuntimeException("User ID not found");
            orderService.createOrder(request.getCustomerId(), userId, request);
            return ResponseEntity.ok(new MessageResponse("Order placed successfully"));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(new MessageResponse(e.getMessage()));
        }
    }

    @PostMapping("/by-employee")
    @PreAuthorize("hasRole('COMPANY') or hasRole('ADMIN')")
    public ResponseEntity<?> createOrderByEmployee(@RequestBody OrderRequest request, Authentication authentication) {
        try {
            Long userId = resolveUserId(authentication);
            if (userId == null) throw new RuntimeException("User ID not found");
            orderService.createOrderByEmployee(userId, request);
            return ResponseEntity.ok(new MessageResponse("Order placed successfully by employee"));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(new MessageResponse(e.getMessage()));
        }
    }

    @PostMapping("/by-agency")
    @PreAuthorize("hasRole('AGENCY') or hasRole('COMPANY') or hasRole('ADMIN')")
    public ResponseEntity<?> createOrderByAgency(@RequestBody OrderRequest request, Authentication authentication) {
        try {
            if (!AgencyAccessUtils.canCreateOrder(authentication)) {
                throw new RuntimeException("Không có quyền tạo đơn hàng");
            }
            Long userId = resolveUserId(authentication);
            Long authAgencyId = resolveAgencyId(authentication);
            if (authAgencyId == null && userId == null) {
                throw new RuntimeException("User ID not found");
            }
            orderService.createOrderByAgency(userId, authAgencyId, request);
            return ResponseEntity.ok(new MessageResponse("Order placed successfully"));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(new MessageResponse(e.getMessage()));
        }
    }

    @GetMapping
    @PreAuthorize("hasRole('COMPANY') or hasRole('ADMIN')")
    public ResponseEntity<List<OrderDTO>> getAllOrders() {
        return ResponseEntity.ok(orderService.getAllOrders());
    }

    @GetMapping("/my-orders")
    @PreAuthorize("hasRole('CUSTOMER') or hasRole('AGENCY') or hasRole('COMPANY') or hasRole('ADMIN')")
    public ResponseEntity<List<OrderDTO>> getMyOrders(Authentication authentication) {
        Long userId = resolveUserId(authentication);
        Long agencyId = resolveAgencyId(authentication);

        if (agencyId != null) {
            return ResponseEntity.ok(orderService.getOrdersByAgency(agencyId));
        }

        return ResponseEntity.ok(orderService.getOrdersByCustomer(userId));
    }

    @GetMapping("/customer/{customerId}")
    @PreAuthorize("hasRole('COMPANY') or hasRole('ADMIN') or hasRole('AGENCY')")
    public ResponseEntity<List<OrderDTO>> getOrdersByCustomer(@PathVariable Long customerId) {
        return ResponseEntity.ok(orderService.getOrdersByCustomer(customerId));
    }

    @GetMapping("/agency/{agencyId}")
    @PreAuthorize("hasRole('COMPANY') or hasRole('ADMIN')")
    public ResponseEntity<List<OrderDTO>> getOrdersByAgency(@PathVariable Long agencyId) {
        return ResponseEntity.ok(orderService.getOrdersByAgency(agencyId));
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasRole('CUSTOMER') or hasRole('AGENCY') or hasRole('COMPANY') or hasRole('ADMIN')")
    public ResponseEntity<OrderDTO> getOrderById(@PathVariable Long id) {
        return ResponseEntity.ok(orderService.getOrderById(id));
    }

    @PutMapping("/{id}/status")
    @PreAuthorize("hasRole('COMPANY') or hasRole('ADMIN') or hasRole('AGENCY')")
    public ResponseEntity<?> updateStatus(@PathVariable Long id, @RequestBody(required = false) StatusUpdateRequest req, Authentication authentication) {
        try {
            User user = resolveUser(authentication);
            String status = req != null && req.getStatus() != null ? req.getStatus() : "";
            String note = req != null ? req.getNote() : null;
            return ResponseEntity.ok(orderService.updateOrderStatus(id, status, user, note));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(new MessageResponse(e.getMessage()));
        }
    }

    @PutMapping("/{id}/shipping")
    @PreAuthorize("hasRole('COMPANY') or hasRole('ADMIN') or hasRole('AGENCY')")
    public ResponseEntity<?> shipOrder(@PathVariable Long id, @RequestBody(required = false) StatusUpdateRequest req, Authentication authentication) {
        try {
            User user = resolveUser(authentication);
            String note = req != null ? req.getNote() : "Giao hàng";
            return ResponseEntity.ok(orderService.shipOrder(id, user, note));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(new MessageResponse(e.getMessage()));
        }
    }

    @PutMapping("/{id}/return")
    @PreAuthorize("hasRole('COMPANY') or hasRole('ADMIN') or hasRole('AGENCY')")
    public ResponseEntity<?> returnOrder(@PathVariable Long id, @RequestBody(required = false) StatusUpdateRequest req, Authentication authentication) {
        try {
            User user = resolveUser(authentication);
            String reason = req != null ? (req.getReason() != null ? req.getReason() : req.getNote()) : "Khách hàng trả hàng";
            return ResponseEntity.ok(orderService.returnOrder(id, user, reason));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(new MessageResponse(e.getMessage()));
        }
    }

    @PutMapping("/{id}/cancel")
    @PreAuthorize("hasRole('COMPANY') or hasRole('ADMIN') or hasRole('AGENCY') or hasRole('CUSTOMER')")
    public ResponseEntity<?> cancelOrder(@PathVariable Long id, @RequestBody(required = false) StatusUpdateRequest req, Authentication authentication) {
        try {
            User user = resolveUser(authentication);
            String reason = req != null ? (req.getReason() != null ? req.getReason() : req.getNote()) : "Hủy đơn hàng";
            return ResponseEntity.ok(orderService.cancelOrder(id, user, reason));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(new MessageResponse(e.getMessage()));
        }
    }

    @PostMapping("/{id}/reorder")
    @PreAuthorize("hasRole('COMPANY') or hasRole('ADMIN') or hasRole('AGENCY') or hasRole('CUSTOMER')")
    public ResponseEntity<?> reorderOrder(@PathVariable Long id, Authentication authentication) {
        try {
            User user = resolveUser(authentication);
            Long agencyId = resolveAgencyId(authentication);
            return ResponseEntity.ok(orderService.reorderOrder(id, user, agencyId));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(new MessageResponse(e.getMessage()));
        }
    }

    @GetMapping("/{id}/history")
    @PreAuthorize("hasRole('CUSTOMER') or hasRole('AGENCY') or hasRole('COMPANY') or hasRole('ADMIN')")
    public ResponseEntity<List<OrderStatusHistoryDTO>> getOrderHistory(@PathVariable Long id) {
        return ResponseEntity.ok(orderService.getOrderStatusHistory(id));
    }

    @GetMapping("/transporter-recommendations")
    @PreAuthorize("hasRole('COMPANY') or hasRole('ADMIN') or hasRole('AGENCY')")
    public ResponseEntity<List<TransporterRecommendationDTO>> getTransporterRecommendations(
            @RequestParam Long customerId, Authentication authentication) {
        Long employeeId = resolveUserId(authentication);
        return ResponseEntity.ok(transporterRecommendationService.recommend(customerId, employeeId));
    }

    @GetMapping("/{id}/transporter")
    @PreAuthorize("hasRole('COMPANY') or hasRole('ADMIN') or hasRole('AGENCY')")
    public ResponseEntity<?> getOrderTransporter(@PathVariable Long id) {
        return ResponseEntity.ok(transporterSelectionService.getOrderTransporter(id));
    }

    @PutMapping("/{id}/transporter-status")
    @PreAuthorize("hasRole('COMPANY') or hasRole('ADMIN') or hasRole('AGENCY')")
    public ResponseEntity<?> updateTransporterStatus(@PathVariable Long id,
            @RequestBody(required = false) TransporterStatusUpdateRequest req, Authentication authentication) {
        try {
            String status = req != null && req.getStatus() != null ? req.getStatus() : "";
            String notes = req != null ? req.getNotes() : null;
            Long changedByUserId = resolveUserId(authentication);
            return ResponseEntity.ok(transporterSelectionService.updateTransporterStatus(id, status, notes, changedByUserId));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(new MessageResponse(e.getMessage()));
        }
    }

    @PostMapping("/{id}/confirm-payment")
    @PreAuthorize("hasRole('COMPANY') or hasRole('ADMIN') or hasRole('AGENCY')")
    public ResponseEntity<?> confirmPayment(@PathVariable Long id) {
        try {
            orderService.confirmPayment(id);
            return ResponseEntity.ok(new MessageResponse("Xác nhận thanh toán thành công"));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(new MessageResponse(e.getMessage()));
        }
    }
}
