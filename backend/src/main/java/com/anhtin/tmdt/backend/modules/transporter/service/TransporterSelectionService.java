package com.anhtin.tmdt.backend.modules.transporter.service;

import com.anhtin.tmdt.backend.modules.order.dto.OrderRequest;
import com.anhtin.tmdt.backend.modules.order.entity.Order;
import com.anhtin.tmdt.backend.modules.transporter.dto.AgencyTransporterUsageDTO;
import com.anhtin.tmdt.backend.modules.transporter.dto.OrderTransporterDTO;
import com.anhtin.tmdt.backend.modules.transporter.entity.*;
import com.anhtin.tmdt.backend.modules.transporter.repository.*;
import com.anhtin.tmdt.backend.modules.user.entity.User;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
@SuppressWarnings("null")
public class TransporterSelectionService {

    @Autowired
    private TransporterRepository transporterRepository;

    @Autowired
    private TransporterContactRepository contactRepository;

    @Autowired
    private TransporterRouteRepository routeRepository;

    @Autowired
    private VehicleRepository vehicleRepository;

    @Autowired
    private DriverRepository driverRepository;

    @Autowired
    private OrderTransporterRepository orderTransporterRepository;

    @Autowired
    private CustomerTransporterUsageRepository usageRepository;

    @Autowired
    private TransporterSelectionLogRepository selectionLogRepository;

    @Autowired
    private TransporterRecommendationService recommendationService;

    @Transactional
    public void applyTransporterToOrder(Order order, OrderRequest request, User selectedBy, String source) {
        if (request.getTransporterId() == null) return;

        Transporter transporter = transporterRepository.findById(request.getTransporterId())
                .orElseThrow(() -> new RuntimeException("Không tìm thấy chành xe id " + request.getTransporterId()));

        TransporterRoute route = null;
        if (request.getTransporterRouteId() != null) {
            route = routeRepository.findById(request.getTransporterRouteId())
                    .filter(r -> r.getTransporter() != null && r.getTransporter().getId().equals(transporter.getId()))
                    .orElse(null);
        }
        final Long routeId = route != null ? route.getId() : null;

        Vehicle vehicle = null;
        if (request.getVehicleId() != null) {
            vehicle = vehicleRepository.findById(request.getVehicleId())
                    .filter(v -> v.getTransporter() != null && v.getTransporter().getId().equals(transporter.getId()))
                    .filter(v -> routeId == null || v.getRouteId() == null || v.getRouteId().equals(routeId))
                    .orElse(null);
        }

        Driver driver = null;
        if (request.getDriverId() != null) {
            driver = driverRepository.findById(request.getDriverId())
                    .filter(d -> d.getTransporter() != null && d.getTransporter().getId().equals(transporter.getId()))
                    .filter(d -> routeId == null || d.getRouteId() == null || d.getRouteId().equals(routeId))
                    .orElse(null);
        }

        TransporterContact primaryContact = contactRepository.findByTransporterId(transporter.getId()).stream()
                .filter(c -> Boolean.TRUE.equals(c.getIsPrimary()))
                .findFirst().orElse(null);

        OrderTransporter ot = new OrderTransporter();
        ot.setOrder(order);
        ot.setTransporterId(transporter.getId());
        ot.setTransporterCode(transporter.getCode());
        ot.setTransporterName(transporter.getName());
        ot.setTransporterPhone(transporter.getPhone());
        ot.setContactName(primaryContact != null ? primaryContact.getName() : transporter.getContactPerson());
        ot.setContactPhone(primaryContact != null ? primaryContact.getPhone() : transporter.getPhone());

        if (route != null) {
            ot.setRouteId(route.getId());
            ot.setRouteName(route.getRouteName());
            ot.setOriginProvinceCode(route.getOriginProvinceCode());
            ot.setOriginProvinceName(route.getOriginProvinceName());
            ot.setOriginWardCode(route.getOriginWardCode());
            ot.setOriginWardName(route.getOriginWardName());
            ot.setDestProvinceCode(route.getDestProvinceCode());
            ot.setDestProvinceName(route.getDestProvinceName());
            ot.setDestWardCode(route.getDestWardCode());
            ot.setDestWardName(route.getDestWardName());
        }

        if (vehicle != null) {
            ot.setPlateNumber(vehicle.getPlateNumber());
            if (driver == null && vehicle.getDriverId() != null) {
                driver = driverRepository.findById(vehicle.getDriverId()).orElse(null);
            }
        }

        if (driver != null) {
            ot.setDriverName(driver.getName());
            ot.setDriverPhone(driver.getPhone());
        }

        if (selectedBy != null) {
            ot.setSelectedById(selectedBy.getId());
        }
        ot.setStatus(OrderTransporterStatus.PENDING_PICKUP);
        orderTransporterRepository.save(ot);

        Long customerId = order.getCustomer() != null ? order.getCustomer().getId() : null;
        Long createdById = selectedBy != null ? selectedBy.getId() : null;

        if (customerId != null) {
            CustomerTransporterUsage usage = usageRepository
                    .findByCustomerIdAndTransporterIdAndCreatedById(customerId, transporter.getId(), createdById)
                    .orElseGet(() -> {
                        CustomerTransporterUsage u = new CustomerTransporterUsage();
                        u.setCustomerId(customerId);
                        u.setTransporterId(transporter.getId());
                        u.setCreatedById(createdById);
                        u.setUsageCount(0);
                        u.setCompletedCount(0);
                        return u;
                    });
            usage.setUsageCount(usage.getUsageCount() == null ? 1 : usage.getUsageCount() + 1);
            usage.setLastUsedAt(LocalDateTime.now());
            usageRepository.save(usage);
        }

        TransporterSelectionLog log = new TransporterSelectionLog();
        log.setOrderId(order.getId());
        log.setCustomerId(customerId);
        log.setTransporterId(transporter.getId());
        log.setAction(TransporterSelectionAction.SELECTED);
        log.setByUserId(createdById);
        log.setSource(source != null && !source.isBlank() ? source : "CMS");
        selectionLogRepository.save(log);

        recommendationService.evictAll();
    }

    @Transactional
    public void incrementCompletedCount(Order order) {
        OrderTransporter ot = orderTransporterRepository.findByOrderId(order.getId()).orElse(null);
        if (ot == null || ot.getTransporterId() == null) return;

        Long customerId = order.getCustomer() != null ? order.getCustomer().getId() : null;
        if (customerId == null) return;

        Long createdById = order.getCreatedBy() != null ? order.getCreatedBy().getId() : null;

        usageRepository.findByCustomerIdAndTransporterIdAndCreatedById(
                        customerId, ot.getTransporterId(), createdById)
                .ifPresent(u -> {
                    u.setCompletedCount(u.getCompletedCount() == null ? 1 : u.getCompletedCount() + 1);
                    usageRepository.save(u);
                    recommendationService.evictAll();
                });
    }

    @Transactional
    public OrderTransporterDTO updateTransporterStatus(Long orderId, String status, String notes, Long changedByUserId) {
        OrderTransporter ot = orderTransporterRepository.findByOrderId(orderId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Đơn hàng chưa có chành xe"));

        OrderTransporterStatus newStatus;
        try {
            newStatus = OrderTransporterStatus.valueOf(status.toUpperCase());
        } catch (IllegalArgumentException e) {
            throw new RuntimeException("Trạng thái vận chuyển không hợp lệ: " + status);
        }

        if (newStatus != ot.getStatus()) {
            TransporterSelectionLog log = new TransporterSelectionLog();
            log.setOrderId(orderId);
            log.setTransporterId(ot.getTransporterId());
            log.setAction(TransporterSelectionAction.STATUS_UPDATED);
            log.setByUserId(changedByUserId);
            log.setDetail((ot.getStatus() != null ? "fromStatus=" + ot.getStatus().name() + ", " : "") + "toStatus=" + newStatus.name());
            selectionLogRepository.save(log);
        }

        ot.setStatus(newStatus);
        if (notes != null) ot.setNotes(notes);
        return new OrderTransporterDTO(orderTransporterRepository.save(ot));
    }

    public OrderTransporterDTO getOrderTransporter(Long orderId) {
        return orderTransporterRepository.findByOrderId(orderId)
                .map(OrderTransporterDTO::new)
                .orElse(null);
    }

    public List<OrderTransporterDTO> getOrderTransportersByCustomer(Long customerId) {
        if (customerId == null) return List.of();
        return orderTransporterRepository.findByCustomerId(customerId).stream()
                .map(OrderTransporterDTO::new)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public AgencyTransporterUsageDTO getAgencyTransporterUsage(Long agencyId) {
        if (agencyId == null) return new AgencyTransporterUsageDTO(new ArrayList<>());
        List<OrderTransporter> list = orderTransporterRepository.findByAgencyId(agencyId);

        Map<Long, AgencyTransporterUsageDTO.TransporterUsageSummary> transporterMap = new LinkedHashMap<>();

        for (OrderTransporter ot : list) {
            Long tid = ot.getTransporterId();
            if (tid == null) continue;

            AgencyTransporterUsageDTO.TransporterUsageSummary tSum = transporterMap
                    .computeIfAbsent(tid, k -> new AgencyTransporterUsageDTO.TransporterUsageSummary(
                            tid, ot.getTransporterName(), ot.getTransporterCode(), ot.getTransporterPhone()));
            tSum.addUsage(ot.getCreatedAt());

            Order order = ot.getOrder();
            com.anhtin.tmdt.backend.modules.customer.entity.Customer customer =
                    order != null ? order.getCustomer() : null;
            if (customer != null) {
                tSum.customer(customer.getId(), customer.getOrganizationName(), customer.getTaxCode())
                        .addUsage(ot.getCreatedAt());
            }
        }

        return new AgencyTransporterUsageDTO(new ArrayList<>(transporterMap.values()));
    }
}