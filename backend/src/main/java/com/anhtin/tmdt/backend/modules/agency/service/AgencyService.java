package com.anhtin.tmdt.backend.modules.agency.service;

import com.anhtin.tmdt.backend.modules.activationincentive.service.ActivationIncentiveEvaluationService;
import com.anhtin.tmdt.backend.modules.agency.dto.*;
import com.anhtin.tmdt.backend.modules.agency.entity.*;
import com.anhtin.tmdt.backend.modules.agency.repository.*;
import com.anhtin.tmdt.backend.modules.common.dto.CategoryDTO;
import com.anhtin.tmdt.backend.modules.customer.entity.Customer;
import com.anhtin.tmdt.backend.modules.customer.repository.CustomerRepository;
import com.anhtin.tmdt.backend.modules.credit.service.CreditService;
import com.anhtin.tmdt.backend.modules.credit.service.DebtSettlementEngine;
import com.anhtin.tmdt.backend.modules.credit.entity.DepositContract;
import com.anhtin.tmdt.backend.modules.credit.repository.DepositContractRepository;
import com.anhtin.tmdt.backend.modules.credit.dto.CreditTermsRequest;
import com.anhtin.tmdt.backend.modules.order.entity.Order;
import com.anhtin.tmdt.backend.modules.order.repository.OrderRepository;
import com.anhtin.tmdt.backend.modules.rebate.repository.AgencyRebateParticipantRepository;
import com.anhtin.tmdt.backend.modules.product.entity.Category;
import com.anhtin.tmdt.backend.modules.product.repository.CategoryRepository;
import com.anhtin.tmdt.backend.security.services.AgencyUserDetails;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

@Service
@SuppressWarnings("null")
public class AgencyService {

    @Autowired
    private AgencyRepository agencyRepository;

    @Autowired
    private CustomerRepository customerRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private CreditService creditService;

    @Autowired
    private DepositContractRepository depositContractRepository;

    @Autowired
    private AgencyCustomerAssignmentRepository agencyCustomerAssignmentRepository;

    @Autowired
    private ActivationIncentiveEvaluationService activationIncentiveEvaluationService;

    @Autowired
    private CategoryRepository categoryRepository;

    @Autowired
    private AgencyCategorySelectionRepository categorySelectionRepository;

    @Autowired
    private AgencyTypeChangeHistoryRepository typeChangeHistoryRepository;

    @Autowired
    private AgencyCategoryOpenHistoryRepository openHistoryRepository;

    @Autowired
    private DebtSettlementEngine debtSettlementEngine;

    @Autowired
    private OrderRepository orderRepository;

    @Autowired
    private AgencyRebateParticipantRepository rebateParticipantRepository;

    @Autowired
    private com.anhtin.tmdt.backend.modules.notification.service.NotificationService notificationService;


    private java.util.concurrent.atomic.AtomicLong contractSeq = new java.util.concurrent.atomic.AtomicLong(0);

    public List<AgencyDTO> getAllAgencies() {
        return agencyRepository.findAll().stream()
                .map(AgencyDTO::new)
                .collect(Collectors.toList());
    }

    public AgencyDTO getAgencyById(Long id) {
        Agency agency = agencyRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Agency not found"));
        return new AgencyDTO(agency);
    }

    @Transactional
    public AgencyDTO register(AgencyRegisterRequest request) {
        if (agencyRepository.existsByPhone(request.getPhone())) {
            throw new RuntimeException("Số điện thoại đã được đăng ký!");
        }
        if (agencyRepository.existsByCode(request.getCode())) {
            throw new RuntimeException("Mã đại lý đã tồn tại!");
        }
        if (request.getTaxCode() != null && !request.getTaxCode().isBlank()
                && agencyRepository.existsByTaxCode(request.getTaxCode())) {
            throw new RuntimeException("Mã số thuế đã tồn tại!");
        }

        Agency agency = new Agency();
        agency.setCode(request.getCode());
        agency.setName(request.getName());
        agency.setRepresentativeName(request.getRepresentativeName());
        agency.setTaxCode(request.getTaxCode());
        agency.setOldProvinceName(request.getOldProvinceName());
        agency.setOldDistrictName(request.getOldDistrictName());
        agency.setOldWardName(request.getOldWardName());
        agency.setOldAddressDetail(request.getOldAddressDetail());

        // Auto-generate billingAddress from structured fields if not explicitly provided
        if (request.getBillingAddress() != null && !request.getBillingAddress().isBlank()) {
            agency.setBillingAddress(request.getBillingAddress());
        } else {
            StringBuilder sb = new StringBuilder();
            if (request.getOldAddressDetail() != null && !request.getOldAddressDetail().isBlank()) {
                sb.append(request.getOldAddressDetail());
            }
            if (request.getOldWardName() != null && !request.getOldWardName().isBlank()) {
                if (sb.length() > 0) sb.append(", ");
                sb.append(request.getOldWardName());
            }
            if (request.getOldDistrictName() != null && !request.getOldDistrictName().isBlank()) {
                if (sb.length() > 0) sb.append(", ");
                sb.append(request.getOldDistrictName());
            }
            if (request.getOldProvinceName() != null && !request.getOldProvinceName().isBlank()) {
                if (sb.length() > 0) sb.append(", ");
                sb.append(request.getOldProvinceName());
            }
            agency.setBillingAddress(sb.toString());
        }

        agency.setShippingAddress(request.getShippingAddress());
        agency.setReceiverName(request.getReceiverName());
        agency.setReceiverPhone(request.getReceiverPhone());
        agency.setNickname(request.getNickname());
        agency.setPhone(request.getPhone());
        agency.setEmail(request.getEmail());
        agency.setPassword(passwordEncoder.encode(request.getPassword()));
        agency.setStatus(com.anhtin.tmdt.backend.modules.agency.entity.AgencyStatus.PENDING);
        agency.setActive(false);

        Agency savedAgency = agencyRepository.save(agency);
        creditService.initializeCredit(savedAgency);
        notificationService.publish(
                com.anhtin.tmdt.backend.modules.notification.event.NotificationTriggerEvent.forAgency(
                        savedAgency.getId(),
                        com.anhtin.tmdt.backend.modules.notification.entity.NotificationCategory.REGISTRATION,
                        "AGENCY_REGISTERED",
                        "Đăng ký đại lý thành công",
                        "Hồ sơ đại lý " + savedAgency.getName() + " đã được tiếp nhận và đang chờ quản trị viên phê duyệt.",
                        "AGENCY",
                        savedAgency.getId(),
                        "Profile"
                )
        );
        return new AgencyDTO(savedAgency);
    }

    @Transactional
    public AgencyDTO createAgency(AgencyRequest request) {
        if (request.getCode() != null && agencyRepository.existsByCode(request.getCode())) {
            throw new RuntimeException("Mã đại lý đã tồn tại!");
        }
        if (request.getPhone() != null && agencyRepository.existsByPhone(request.getPhone())) {
            throw new RuntimeException("Số điện thoại đã được đăng ký!");
        }
        if (request.getTaxCode() != null && !request.getTaxCode().isBlank()
                && agencyRepository.existsByTaxCode(request.getTaxCode())) {
            throw new RuntimeException("Mã số thuế đã tồn tại!");
        }

        Agency agency = new Agency();
        agency.setCode(request.getCode());
        agency.setName(request.getName());
        agency.setRepresentativeName(request.getRepresentativeName());
        agency.setTaxCode(request.getTaxCode());
        agency.setBillingAddress(request.getBillingAddress());
        agency.setShippingAddress(request.getShippingAddress());
        agency.setReceiverName(request.getReceiverName());
        agency.setReceiverPhone(request.getReceiverPhone());
        agency.setNickname(request.getNickname());
        agency.setPhone(request.getPhone());
        agency.setEmail(request.getEmail());
        if (request.getPassword() != null) {
            agency.setPassword(passwordEncoder.encode(request.getPassword()));
        }
        agency.setStatus(com.anhtin.tmdt.backend.modules.agency.entity.AgencyStatus.APPROVED);
        agency.setActive(true);
        if (request.getType() != null) {
            try {
                agency.setType(AgencyType.valueOf(request.getType().toUpperCase()));
            } catch (IllegalArgumentException e) {
                throw new RuntimeException("Loại đại lý không hợp lệ");
            }
        }

        Agency savedAgency = agencyRepository.save(agency);
        autoCreateCustomer(savedAgency);
        creditService.initializeCredit(savedAgency);
        if (savedAgency.getType() == AgencyType.WHOLESALE) {
            try {
                activationIncentiveEvaluationService.evaluateAndEnrollAgency(savedAgency.getId());
            } catch (Exception ignored) {}
        }
        return new AgencyDTO(savedAgency);
    }

    @Transactional
    public AgencyDTO approveAgency(Long id, AgencyApproveRequest request) {
        Agency agency = agencyRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Agency not found"));

        if (agency.getStatus() != com.anhtin.tmdt.backend.modules.agency.entity.AgencyStatus.PENDING) {
            throw new RuntimeException("Đại lý không ở trạng thái chờ duyệt");
        }

        String typeStr = request.getType() != null ? request.getType().toUpperCase() : "RETAIL";
        AgencyType agencyType;
        try {
            agencyType = AgencyType.valueOf(typeStr);
        } catch (IllegalArgumentException e) {
            throw new RuntimeException("Loại đại lý không hợp lệ: " + typeStr);
        }

        agency.setType(agencyType);

        if (agencyType == AgencyType.RETAIL) {
            agency.setHasHmn(false);
            agency.setHmnAmount(0.0);
            agency.setStatus(com.anhtin.tmdt.backend.modules.agency.entity.AgencyStatus.APPROVED);
            agency.setActive(true);
        } else if (agencyType == AgencyType.WHOLESALE) {
            if (request.getDepositAmount() == null || request.getDepositAmount() <= 0) {
                throw new RuntimeException("Vui lòng nhập giá trị đặt cọc cho đại lý bán sỉ");
            }
            agency.setHasHmn(true);
            agency.setHmnAmount(request.getDepositAmount());
            agency.setStatus(com.anhtin.tmdt.backend.modules.agency.entity.AgencyStatus.PENDING_DEPOSIT);
            agency.setActive(false); // Kích hoạt sau khi đóng đủ tiền cọc
        }

        Agency savedAgency = agencyRepository.save(agency);

        // Cập nhật KHN và HMKD
        if (agencyType == AgencyType.RETAIL) {
            creditService.updateCreditTerms(id, createTermsRequest(0.0, 0, 0.0));
        } else {
            int debtTermDays = request.getDebtTermDays() != null ? request.getDebtTermDays() : 30;
            Double initialVtc = request.getInitialVtc() != null ? request.getInitialVtc() : 0.0;
            creditService.updateCreditTerms(id, createTermsRequest(0.0, debtTermDays, initialVtc));
        }

        // Tạo hợp đồng đặt cọc cho WHOLESALE
        if (agencyType == AgencyType.WHOLESALE) {
            createDepositContract(savedAgency, request);
        }

        autoCreateCustomer(savedAgency);
        if (agencyType == AgencyType.RETAIL) {
            notificationService.publish(
                    com.anhtin.tmdt.backend.modules.notification.event.NotificationTriggerEvent.forAgency(
                            savedAgency.getId(),
                            com.anhtin.tmdt.backend.modules.notification.entity.NotificationCategory.REGISTRATION,
                            "AGENCY_APPROVED",
                            "Tài khoản đại lý đã được duyệt",
                            "Chúc mừng " + savedAgency.getName() + "! Tài khoản của bạn đã được kích hoạt thành công. Bạn có thể bắt đầu đặt hàng ngay.",
                            "AGENCY",
                            savedAgency.getId(),
                            "Home"
                    )
            );
        } else {
            notificationService.publish(
                    com.anhtin.tmdt.backend.modules.notification.event.NotificationTriggerEvent.forAgency(
                            savedAgency.getId(),
                            com.anhtin.tmdt.backend.modules.notification.entity.NotificationCategory.REGISTRATION,
                            "AGENCY_PENDING_DEPOSIT",
                            "Yêu cầu hoàn tất tiền bảo lãnh",
                            String.format("Hồ sơ đại lý sỉ %s đã qua thẩm định. Vui lòng hoàn tất tiền bảo lãnh %,.0fđ để kích hoạt đầy đủ quyền đặt hàng sỉ.",
                                    savedAgency.getName(), savedAgency.getHmnAmount() != null ? savedAgency.getHmnAmount() : 0.0),
                            "AGENCY",
                            savedAgency.getId(),
                            "Debt"
                    )
            );
        }
        return new AgencyDTO(savedAgency);
    }

    private CreditTermsRequest createTermsRequest(Double creditLimit, Integer debtTermDays, Double initialVtc) {
        CreditTermsRequest req = new CreditTermsRequest();
        req.setCreditLimit(creditLimit);
        req.setDebtTermDays(debtTermDays);
        req.setInitialVtc(initialVtc);
        return req;
    }

    private void createDepositContract(Agency agency, AgencyApproveRequest request) {
        String contractNumber = "HDC-" + String.format("%05d", contractSeq.incrementAndGet())
            + "-" + java.time.LocalDate.now().toString().replace("-", "");
        while (depositContractRepository.existsByContractNumber(contractNumber)) {
            contractNumber = "HDC-" + String.format("%05d", contractSeq.incrementAndGet())
                + "-" + java.time.LocalDate.now().toString().replace("-", "");
        }

        DepositContract contract = new DepositContract();
        contract.setContractNumber(contractNumber);
        contract.setAgencyId(agency.getId());
        contract.setDepositAmount(request.getDepositAmount());
        contract.setContractDate(java.time.LocalDateTime.now());
        contract.setTerms(request.getContractTerms());
        contract.setStatus(DepositContract.DepositContractStatus.ACTIVE);
        depositContractRepository.save(contract);
    }

    private void autoCreateCustomer(Agency agency) {
        if (customerRepository.findByAgencyId(agency.getId()).isEmpty()) {
            Customer customer = new Customer();
            customer.setAgencyId(agency.getId());
            customer.setUserId(agency.getId());
            customer.setOrganizationName(agency.getName());
            customer.setTaxCode(agency.getTaxCode());
            customer.setShippingAddress(agency.getShippingAddress());
            customer.setBillingAddress(agency.getBillingAddress());
            customer.setReceiverName(agency.getReceiverName());
            customer.setReceiverPhone(agency.getReceiverPhone());
            customerRepository.save(customer);

            AgencyCustomerAssignment assignment = new AgencyCustomerAssignment();
            assignment.setCustomer(customer);
            assignment.setAgency(agency);
            assignment.setCustomName(agency.getName());
            assignment.setCustomShippingAddress(agency.getShippingAddress());
            assignment.setCustomPhone(agency.getReceiverPhone());
            assignment.setApproved(true);
            agencyCustomerAssignmentRepository.save(assignment);
        }
    }

    @Transactional
    public AgencyDTO updateAgency(Long id, AgencyRequest request) {
        Agency agency = agencyRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Agency not found"));

        org.springframework.security.core.Authentication auth = org.springframework.security.core.context.SecurityContextHolder.getContext().getAuthentication();
        boolean isCompany = auth.getAuthorities().stream().anyMatch(a -> a.getAuthority().equals("ROLE_COMPANY"));

        if (!isCompany) {
            Object principal = auth.getPrincipal();
            if (!(principal instanceof AgencyUserDetails)) {
                throw new RuntimeException("Bạn không có quyền thực hiện hành động này");
            }
            AgencyUserDetails agencyUser = (AgencyUserDetails) principal;
            if (!agency.getId().equals(agencyUser.getId())) {
                throw new RuntimeException("Bạn không có quyền thực hiện hành động này");
            }
            if (request.getName() != null) agency.setName(request.getName());
            if (request.getPhone() != null) agency.setPhone(request.getPhone());
            if (request.getEmail() != null) agency.setEmail(request.getEmail());
            if (request.getRepresentativeName() != null) agency.setRepresentativeName(request.getRepresentativeName());
            if (request.getShippingAddress() != null) agency.setShippingAddress(request.getShippingAddress());
            if (request.getBillingAddress() != null) agency.setBillingAddress(request.getBillingAddress());
            if (request.getReceiverName() != null) agency.setReceiverName(request.getReceiverName());
            if (request.getReceiverPhone() != null) agency.setReceiverPhone(request.getReceiverPhone());
            if (request.getNickname() != null) agency.setNickname(request.getNickname());
            if (request.getAvatarUrl() != null) agency.setAvatarUrl(request.getAvatarUrl());
        } else {
            if (request.getCode() != null) agency.setCode(request.getCode());
            if (request.getName() != null) agency.setName(request.getName());
            if (request.getRepresentativeName() != null) agency.setRepresentativeName(request.getRepresentativeName());
            if (request.getTaxCode() != null) agency.setTaxCode(request.getTaxCode());
            if (request.getBillingAddress() != null) agency.setBillingAddress(request.getBillingAddress());
            if (request.getShippingAddress() != null) agency.setShippingAddress(request.getShippingAddress());
            if (request.getReceiverName() != null) agency.setReceiverName(request.getReceiverName());
            if (request.getReceiverPhone() != null) agency.setReceiverPhone(request.getReceiverPhone());
            if (request.getNickname() != null) agency.setNickname(request.getNickname());
            if (request.getPhone() != null) agency.setPhone(request.getPhone());
            if (request.getEmail() != null) agency.setEmail(request.getEmail());
            if (request.getAvatarUrl() != null) agency.setAvatarUrl(request.getAvatarUrl());
            if (request.getPassword() != null && !request.getPassword().isBlank()) {
                agency.setPassword(passwordEncoder.encode(request.getPassword()));
            }
            if (request.getActive() != null) {
                agency.setActive(request.getActive());
            }
            if (request.getType() != null) {
                try {
                    agency.setType(AgencyType.valueOf(request.getType().toUpperCase()));
                } catch (IllegalArgumentException e) {
                    throw new RuntimeException("Loại đại lý không hợp lệ");
                }
            }
        }

        return new AgencyDTO(agencyRepository.save(agency));
    }

    @Transactional
    public AgencyDTO updateStatus(Long id, String action) {
        Agency agency = agencyRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Agency not found"));

        switch (action.toLowerCase()) {
            case "suspend":
                if (agency.getStatus() != AgencyStatus.APPROVED) {
                    throw new RuntimeException("Chỉ có thể tạm ngưng đại lý đã được duyệt");
                }
                agency.setActive(false);
                break;
            case "activate":
                if (agency.getStatus() == AgencyStatus.REJECTED) {
                    agency.setStatus(AgencyStatus.APPROVED);
                }
                agency.setActive(true);
                break;
            case "reject":
                if (agency.getStatus() == AgencyStatus.REJECTED) {
                    throw new RuntimeException("Đại lý đã bị từ chối trước đó");
                }
                if (agency.getStatus() == AgencyStatus.APPROVED && agency.isActive()) {
                    throw new RuntimeException("Không thể từ chối đại lý đang hoạt động. Hãy tạm ngưng trước.");
                }
                agency.setStatus(AgencyStatus.REJECTED);
                agency.setActive(false);
                break;
            default:
                throw new RuntimeException("Hành động không hợp lệ: " + action);
        }

        Agency saved = agencyRepository.save(agency);
        if ("activate".equalsIgnoreCase(action)) {
            notificationService.publish(
                    com.anhtin.tmdt.backend.modules.notification.event.NotificationTriggerEvent.forAgency(
                            saved.getId(),
                            com.anhtin.tmdt.backend.modules.notification.entity.NotificationCategory.REGISTRATION,
                            "AGENCY_APPROVED",
                            "Tài khoản đại lý đã được kích hoạt",
                            "Tài khoản đại lý " + saved.getName() + " đã được kích hoạt và sẵn sàng giao dịch.",
                            "AGENCY",
                            saved.getId(),
                            "Home"
                    )
            );
        } else if ("reject".equalsIgnoreCase(action)) {
            notificationService.publish(
                    com.anhtin.tmdt.backend.modules.notification.event.NotificationTriggerEvent.forAgency(
                            saved.getId(),
                            com.anhtin.tmdt.backend.modules.notification.entity.NotificationCategory.REGISTRATION,
                            "AGENCY_REJECTED",
                            "Hồ sơ đăng ký chưa được duyệt",
                            "Hồ sơ đại lý " + saved.getName() + " chưa được phê duyệt. Vui lòng liên hệ quản trị viên để biết thêm chi tiết.",
                            "AGENCY",
                            saved.getId(),
                            "Profile"
                    )
            );
        }
        return new AgencyDTO(saved);
    }

    public List<Map<String, Object>> getCategoryStats() {
        List<AgencyCategorySelection> allSelections = categorySelectionRepository.findAll();
        Map<Long, Long> countByCategory = allSelections.stream()
                .collect(Collectors.groupingBy(AgencyCategorySelection::getCategoryId, Collectors.counting()));

        List<Map<String, Object>> result = new ArrayList<>();
        for (Map.Entry<Long, Long> entry : countByCategory.entrySet()) {
            Category category = categoryRepository.findById(entry.getKey()).orElse(null);
            Map<String, Object> item = new HashMap<>();
            item.put("categoryId", entry.getKey());
            item.put("categoryName", category != null ? category.getName() : "Unknown");
            item.put("count", entry.getValue());
            result.add(item);
        }
        result.sort((a, b) -> Long.compare((Long) b.get("count"), (Long) a.get("count")));
        return result;
    }

    public List<CategoryDTO> getAgencyCategories(Long agencyId) {
        return categorySelectionRepository.findByAgencyId(agencyId).stream()
                .map(sel -> categoryRepository.findById(sel.getCategoryId()).orElse(null))
                .filter(c -> c != null)
                .map(CategoryDTO::new)
                .collect(Collectors.toList());
    }

    public List<Map<String, Object>> getAgenciesByCategory(Long categoryId) {
        return categorySelectionRepository.findByCategoryId(categoryId).stream()
                .map(sel -> agencyRepository.findById(sel.getAgencyId()).orElse(null))
                .filter(a -> a != null)
                .map(a -> {
                    Map<String, Object> item = new HashMap<>();
                    item.put("id", a.getId());
                    item.put("name", a.getName());
                    item.put("code", a.getCode());
                    item.put("phone", a.getPhone());
                    item.put("active", a.isActive());
                    item.put("status", a.getStatus());
                    item.put("type", a.getType());
                    return item;
                })
                .collect(Collectors.toList());
    }

    public List<Long> getOpenedCategoryIds(Long agencyId) {
        Set<Long> ids = categorySelectionRepository.findByAgencyId(agencyId).stream()
                .map(AgencyCategorySelection::getCategoryId)
                .collect(Collectors.toSet());

        Set<Long> expanded = new HashSet<>(ids);
        for (Long catId : ids) {
            expanded.addAll(getAllDescendantIds(catId));
            expanded.addAll(getAllAncestorIds(catId));
        }
        return new ArrayList<>(expanded);
    }

    private List<Long> getAllDescendantIds(Long categoryId) {
        List<Long> allIds = new ArrayList<>();
        List<Long> currentLevel = List.of(categoryId);
        while (!currentLevel.isEmpty()) {
            allIds.addAll(currentLevel);
            List<Long> nextLevel = new ArrayList<>();
            for (Long id : currentLevel) {
                List<Category> children = categoryRepository.findByParentId(id);
                for (Category child : children) {
                    nextLevel.add(child.getId());
                }
            }
            currentLevel = nextLevel;
        }
        return allIds;
    }

    private Set<Long> getAllAncestorIds(Long categoryId) {
        Set<Long> ancestors = new HashSet<>();
        Long currentId = categoryId;
        while (currentId != null) {
            Category cat = categoryRepository.findById(currentId).orElse(null);
            if (cat == null || cat.getParent() == null) break;
            Long parentId = cat.getParent().getId();
            ancestors.add(parentId);
            currentId = parentId;
        }
        return ancestors;
    }

    @Transactional
    public void saveCategoriesWithHistory(Long agencyId, String source, List<Long> categoryIds,
                                           String performedBy, String note) {
        Set<Long> oldIds = categorySelectionRepository.findByAgencyId(agencyId).stream()
                .map(AgencyCategorySelection::getCategoryId)
                .collect(Collectors.toSet());

        categorySelectionRepository.deleteByAgencyId(agencyId);

        Set<Long> newIds = new HashSet<>(categoryIds);

        for (Long catId : categoryIds) {
            AgencyCategorySelection sel = new AgencyCategorySelection();
            sel.setAgencyId(agencyId);
            sel.setCategoryId(catId);
            sel.setSource(source);
            categorySelectionRepository.save(sel);
        }

        if ("OPEN".equals(source)) {
            Set<Long> toOpen = new HashSet<>(newIds);
            toOpen.removeAll(oldIds);

            Set<Long> toClose = new HashSet<>(oldIds);
            toClose.removeAll(newIds);

            LocalDateTime now = LocalDateTime.now();

            for (Long catId : toOpen) {
                AgencyCategoryOpenHistory h = new AgencyCategoryOpenHistory();
                h.setAgencyId(agencyId);
                h.setCategoryId(catId);
                h.setAction("OPEN");
                h.setPerformedBy(performedBy);
                h.setNote(note);
                h.setCreatedAt(now);
                openHistoryRepository.save(h);
            }

            for (Long catId : toClose) {
                AgencyCategoryOpenHistory h = new AgencyCategoryOpenHistory();
                h.setAgencyId(agencyId);
                h.setCategoryId(catId);
                h.setAction("CLOSE");
                h.setPerformedBy(performedBy);
                h.setNote(note);
                h.setCreatedAt(now);
                openHistoryRepository.save(h);
            }
        }
    }

    public AgencyDTO getAgencyByPhone(String phone) {
        return agencyRepository.findByPhone(phone)
                .map(AgencyDTO::new)
                .orElseThrow(() -> new RuntimeException("Agency not found"));
    }

    public List<AgencyCustomerDTO> getAgencyCustomers(Long agencyId) {
        List<AgencyCustomerDTO> result = new ArrayList<>();
        Set<Long> addedIds = new HashSet<>();

        agencyCustomerAssignmentRepository.findByAgencyId(agencyId).forEach(a -> {
            result.add(new AgencyCustomerDTO(a, a.getCustomer()));
            addedIds.add(a.getCustomer().getId());
        });

        customerRepository.findByAgencyId(agencyId).forEach(c -> {
            if (!addedIds.contains(c.getId())) {
                result.add(new AgencyCustomerDTO(null, c));
            }
        });

        return result;
    }

    private static final Set<String> ACTIVE_ORDER_STATUSES = Set.of(
            "NEW", "PENDING", "PENDING_PAYMENT", "PENDING_CONFIRMATION", "PENDING_APPROVAL",
            "CONFIRMED", "PACKING", "PROCESSING", "DELIVERING", "SHIPPING"
    );

    private String resolveEffectiveStatus(AgencyTypeChangeHistory h) {
        if (h.getStatus() != null && !h.getStatus().isBlank()) {
            return h.getStatus().trim().toUpperCase();
        }
        String legacy = h.getReason() != null ? h.getReason().trim().toUpperCase() : "";
        if ("PENDING".equals(legacy) || "APPROVED".equals(legacy) || "REJECTED".equals(legacy) || "CANCELLED".equals(legacy)) {
            return legacy;
        }
        return "APPROVED";
    }

    private String resolveDirection(AgencyTypeChangeHistory h) {
        if (h.getDirection() != null && !h.getDirection().isBlank()) {
            return h.getDirection().trim().toUpperCase();
        }
        if ("WHOLESALE".equalsIgnoreCase(h.getNewType())) return "UPGRADE";
        if ("RETAIL".equalsIgnoreCase(h.getNewType())) return "DOWNGRADE";
        return "UPGRADE";
    }

    private AgencyTypeChangeHistoryDTO toTypeHistoryDTO(AgencyTypeChangeHistory h) {
        String effectiveStatus = resolveEffectiveStatus(h);
        String direction = resolveDirection(h);
        AgencyTypeChangeHistoryDTO dto = new AgencyTypeChangeHistoryDTO(
                h.getId(),
                h.getAgencyId(),
                h.getOldType(),
                h.getNewType(),
                h.getChangedByName(),
                effectiveStatus,
                h.getCreatedAt()
        );
        dto.setStatus(effectiveStatus);
        dto.setDirection(direction);
        dto.setRequestReason(h.getRequestReason());
        dto.setRejectReason(h.getRejectReason());
        dto.setRequestedByName(h.getRequestedByName());
        dto.setReviewedByName(h.getReviewedByName());
        dto.setReviewedAt(h.getReviewedAt());
        dto.setTermsVersion(h.getTermsVersion());
        dto.setDebtSnapshot(h.getDebtSnapshot());
        dto.setGuaranteeSnapshot(h.getGuaranteeSnapshot());
        return dto;
    }

    public Map<String, Object> getTypeSwitchStatus(Long agencyId) {
        Agency agency = agencyRepository.findById(agencyId)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy đại lý"));

        List<AgencyTypeChangeHistoryDTO> history = getTypeHistory(agencyId);
        AgencyTypeChangeHistoryDTO pendingRequest = history.stream()
                .filter(h -> "PENDING".equals(h.getStatus()))
                .findFirst()
                .orElse(null);

        AgencyTypeChangeHistoryDTO lastRejectedRequest = null;
        String latestStatus = "NONE";
        if (pendingRequest != null) {
            latestStatus = "PENDING";
        } else if (!history.isEmpty()) {
            latestStatus = history.get(0).getStatus();
            if ("REJECTED".equals(latestStatus)) {
                lastRejectedRequest = history.get(0);
            }
        }

        // Thống kê tác động (công nợ, TBL, đơn đang xử lý, CT chiết khấu)
        Map<String, Double> financial = debtSettlementEngine.getAgencyDebtAndGuaranteeSnapshot(agencyId);
        List<Order> agencyOrders = orderRepository.findByAgencyId(agencyId);
        long activeOrderCount = agencyOrders.stream()
                .filter(o -> o.getStatus() != null && ACTIVE_ORDER_STATUSES.contains(o.getStatus().toUpperCase()))
                .count();
        long activeRebateCount = rebateParticipantRepository.findActiveByAgencyId(agencyId).size();

        Map<String, Object> impactSummary = new java.util.LinkedHashMap<>();
        impactSummary.put("totalDebt", financial.getOrDefault("totalDebt", 0.0));
        impactSummary.put("guaranteeBalance", financial.getOrDefault("guaranteeBalance", 0.0));
        impactSummary.put("estimatedOffsetAmount", financial.getOrDefault("estimatedOffsetAmount", 0.0));
        impactSummary.put("remainingDebtAfterOffset", financial.getOrDefault("remainingDebtAfterOffset", 0.0));
        impactSummary.put("activeOrderCount", activeOrderCount);
        impactSummary.put("activeRebateProgramCount", activeRebateCount);

        Map<String, Object> result = new java.util.LinkedHashMap<>();
        result.put("type", agency.getType() != null ? agency.getType().name() : "RETAIL");
        result.put("upgradeStatus", latestStatus);
        result.put("pendingRequest", pendingRequest);
        result.put("lastRejectedRequest", lastRejectedRequest);
        result.put("canRequest", pendingRequest == null);
        result.put("impactSummary", impactSummary);
        result.put("history", history);
        return result;
    }

    @Transactional
    public void requestUpgrade(Long agencyId) {
        UpgradeRequest req = new UpgradeRequest();
        req.setTargetType(AgencyType.WHOLESALE.name());
        req.setAgreedToTerms(true);
        req.setTermsVersion("1");
        requestTypeChange(agencyId, null, req);
    }

    @Transactional
    public AgencyTypeChangeHistoryDTO requestTypeChange(Long agencyId, String requesterName, UpgradeRequest req) {
        Agency agency = agencyRepository.findById(agencyId)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy đại lý"));

        String rawTarget = (req != null && req.getTargetType() != null && !req.getTargetType().isBlank())
                ? req.getTargetType().trim().toUpperCase()
                : AgencyType.WHOLESALE.name();

        AgencyType targetType;
        try {
            targetType = AgencyType.valueOf(rawTarget);
        } catch (IllegalArgumentException ex) {
            throw new RuntimeException("Loại tài khoản mục tiêu không hợp lệ: " + rawTarget);
        }

        if (agency.getType() == targetType) {
            throw new RuntimeException(targetType == AgencyType.WHOLESALE
                    ? "Tài khoản của bạn hiện đã là Khách sỉ (WHOLESALE)"
                    : "Tài khoản của bạn hiện đã là Khách lẻ (RETAIL)");
        }

        if (req != null && !req.isAgreedToTerms()) {
            throw new RuntimeException("Vui lòng đọc và đồng ý với điều khoản trước khi gửi yêu cầu");
        }

        boolean hasPending = typeChangeHistoryRepository
                .findByAgencyIdOrderByCreatedAtDesc(agencyId)
                .stream()
                .anyMatch(h -> "PENDING".equals(resolveEffectiveStatus(h)));
        if (hasPending) {
            throw new RuntimeException("Bạn đang có một yêu cầu chuyển đổi chờ xét duyệt");
        }

        Map<String, Double> financial = debtSettlementEngine.getAgencyDebtAndGuaranteeSnapshot(agencyId);

        AgencyTypeChangeHistory history = new AgencyTypeChangeHistory();
        history.setAgencyId(agencyId);
        history.setOldType(agency.getType().name());
        history.setNewType(targetType.name());
        history.setDirection(targetType == AgencyType.WHOLESALE ? "UPGRADE" : "DOWNGRADE");
        history.setStatus("PENDING");
        history.setReason("PENDING");
        history.setRequestReason(req != null && req.getRequestReason() != null ? req.getRequestReason().trim() : null);
        history.setRequestedByName(requesterName != null && !requesterName.isBlank() ? requesterName : agency.getName());
        history.setChangedByName(requesterName != null && !requesterName.isBlank() ? requesterName : agency.getName());
        if (req != null && req.getTermsVersion() != null && !req.getTermsVersion().isBlank()) {
            try {
                history.setTermsVersion(Integer.parseInt(req.getTermsVersion().trim()));
            } catch (NumberFormatException ignored) {}
        }
        history.setDebtSnapshot(financial.getOrDefault("totalDebt", 0.0));
        history.setGuaranteeSnapshot(financial.getOrDefault("guaranteeBalance", 0.0));
        history.setCreatedAt(LocalDateTime.now());
        AgencyTypeChangeHistory saved = typeChangeHistoryRepository.save(history);
        return toTypeHistoryDTO(saved);
    }

    @Transactional
    public void cancelTypeChangeRequest(Long agencyId, Long historyId) {
        AgencyTypeChangeHistory history = typeChangeHistoryRepository.findById(historyId)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy yêu cầu chuyển đổi"));

        if (!agencyId.equals(history.getAgencyId())) {
            throw new RuntimeException("Bạn không có quyền hủy yêu cầu này");
        }
        if (!"PENDING".equals(resolveEffectiveStatus(history))) {
            throw new RuntimeException("Chỉ có thể hủy yêu cầu đang ở trạng thái chờ duyệt");
        }

        history.setStatus("CANCELLED");
        history.setReason("CANCELLED");
        typeChangeHistoryRepository.save(history);
    }

    public List<Map<String, Object>> getUpgradeRequests() {
        List<AgencyTypeChangeHistory> histories = typeChangeHistoryRepository.findAll();
        return histories.stream()
                .map(h -> {
                    String status = resolveEffectiveStatus(h);
                    String direction = resolveDirection(h);
                    Map<String, Object> m = new HashMap<>();
                    m.put("id", h.getId());
                    m.put("agencyId", h.getAgencyId());
                    m.put("oldType", h.getOldType());
                    m.put("newType", h.getNewType());
                    m.put("direction", direction);
                    m.put("status", status);
                    m.put("requestReason", h.getRequestReason());
                    m.put("rejectReason", h.getRejectReason());
                    m.put("changedByName", h.getChangedByName());
                    m.put("requestedByName", h.getRequestedByName() != null ? h.getRequestedByName() : h.getChangedByName());
                    m.put("reviewedByName", h.getReviewedByName());
                    m.put("reviewedAt", h.getReviewedAt());
                    m.put("termsVersion", h.getTermsVersion());
                    m.put("debtSnapshot", h.getDebtSnapshot());
                    m.put("guaranteeSnapshot", h.getGuaranteeSnapshot());
                    m.put("createdAt", h.getCreatedAt());
                    try {
                        Agency a = agencyRepository.findById(h.getAgencyId()).orElse(null);
                        m.put("agencyName", a != null ? a.getName() : "Unknown");
                        m.put("agencyCode", a != null ? a.getCode() : "");
                        m.put("agencyPhone", a != null ? a.getPhone() : "");
                        if ("PENDING".equals(status) && "DOWNGRADE".equals(direction)) {
                            Map<String, Double> liveFin = debtSettlementEngine.getAgencyDebtAndGuaranteeSnapshot(h.getAgencyId());
                            m.put("currentDebt", liveFin.getOrDefault("totalDebt", 0.0));
                            m.put("currentGuaranteeBalance", liveFin.getOrDefault("guaranteeBalance", 0.0));
                            m.put("estimatedOffsetAmount", liveFin.getOrDefault("estimatedOffsetAmount", 0.0));
                            m.put("remainingDebtAfterOffset", liveFin.getOrDefault("remainingDebtAfterOffset", 0.0));
                        }
                    } catch (Exception ignored) {}
                    return m;
                })
                .collect(Collectors.toList());
    }

    @Transactional
    public Map<String, Object> approveUpgrade(Long historyId, ApproveUpgradeRequest request, Long adminId, String adminName) {
        AgencyTypeChangeHistory history = typeChangeHistoryRepository.findById(historyId)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy yêu cầu #" + historyId));

        if (!"PENDING".equals(resolveEffectiveStatus(history))) {
            throw new RuntimeException("Yêu cầu này không ở trạng thái chờ duyệt");
        }

        Agency agency = agencyRepository.findById(history.getAgencyId())
                .orElseThrow(() -> new RuntimeException("Không tìm thấy đại lý"));

        AgencyType targetType = "RETAIL".equalsIgnoreCase(history.getNewType())
                ? AgencyType.RETAIL
                : AgencyType.WHOLESALE;

        Map<String, Object> response = new java.util.LinkedHashMap<>();

        if (request.isApproved()) {
            double offsetDone = 0.0;
            // Khi chuyển từ Khách sỉ -> Khách lẻ: Bắt buộc dùng Tiền bảo lãnh (TBL) cấn trừ hết nợ;
            // Admin CHỈ được xác nhận khi cấn trừ xong dư nợ = 0!
            if (targetType == AgencyType.RETAIL) {
                Map<String, Double> offsetRes = debtSettlementEngine.executeFullGuaranteeOffsetForDowngrade(agency.getId(), adminName);
                offsetDone = offsetRes.getOrDefault("totalOffsetAmount", 0.0);
                double remainingDebt = offsetRes.getOrDefault("remainingDebtAfterOffset", 0.0);
                if (remainingDebt > 0.01) {
                    throw new RuntimeException(String.format(
                            "Chưa thể duyệt chuyển về Khách lẻ: Sau khi cấn trừ Tiền bảo lãnh (%s đ), đại lý vẫn còn dư nợ %s đ. Vui lòng tất toán hết công nợ trước khi xác nhận.",
                            String.format("%,.0f", offsetDone),
                            String.format("%,.0f", remainingDebt)
                    ));
                }
            }

            history.setOldType(agency.getType().name());
            agency.setType(targetType);
            history.setNewType(targetType.name());
            history.setDirection(targetType == AgencyType.WHOLESALE ? "UPGRADE" : "DOWNGRADE");
            history.setStatus("APPROVED");
            history.setReason("APPROVED");
            history.setChangedBy(adminId);
            history.setChangedByName(adminName);
            history.setReviewedBy(adminId);
            history.setReviewedByName(adminName);
            history.setReviewedAt(LocalDateTime.now());
            Agency savedAgency = agencyRepository.save(agency);

            if (targetType == AgencyType.WHOLESALE) {
                try {
                    activationIncentiveEvaluationService.evaluateAndEnrollAgency(savedAgency.getId());
                } catch (Exception ignored) {}
            }

            String msg = targetType == AgencyType.WHOLESALE
                    ? "Đã duyệt nâng cấp tài khoản lên Khách sỉ"
                    : (offsetDone > 0
                        ? String.format("Đã cấn trừ %,.0f đ Tiền bảo lãnh và duyệt chuyển về Khách lẻ", offsetDone)
                        : "Đã duyệt chuyển tài khoản về Khách lẻ");
            response.put("message", msg);
            response.put("offsetAmount", offsetDone);
        } else {
            history.setStatus("REJECTED");
            history.setReason("REJECTED");
            history.setRejectReason(request.getRejectReason() != null ? request.getRejectReason().trim() : null);
            history.setChangedBy(adminId);
            history.setChangedByName(adminName);
            history.setReviewedBy(adminId);
            history.setReviewedByName(adminName);
            history.setReviewedAt(LocalDateTime.now());
            response.put("message", targetType == AgencyType.WHOLESALE
                    ? "Đã từ chối yêu cầu nâng cấp lên Khách sỉ"
                    : "Đã từ chối yêu cầu chuyển về Khách lẻ");
        }
        typeChangeHistoryRepository.save(history);
        String targetLabel = targetType == AgencyType.WHOLESALE ? "Khách sỉ (Đại lý)" : "Khách lẻ";
        if (request.isApproved()) {
            notificationService.publish(
                    com.anhtin.tmdt.backend.modules.notification.event.NotificationTriggerEvent.forAgency(
                            agency.getId(),
                            com.anhtin.tmdt.backend.modules.notification.entity.NotificationCategory.REGISTRATION,
                            "AGENCY_TYPE_SWITCH_APPROVED",
                            "Chuyển đổi loại hình tài khoản thành công",
                            "Yêu cầu chuyển đổi tài khoản của bạn sang " + targetLabel + " đã được phê duyệt.",
                            "TYPE_SWITCH",
                            history.getId(),
                            "AccountTypeSwitch"
                    )
            );
        } else {
            String rejNote = history.getRejectReason() != null && !history.getRejectReason().isBlank()
                    ? " Lý do: " + history.getRejectReason()
                    : "";
            notificationService.publish(
                    com.anhtin.tmdt.backend.modules.notification.event.NotificationTriggerEvent.forAgency(
                            agency.getId(),
                            com.anhtin.tmdt.backend.modules.notification.entity.NotificationCategory.REGISTRATION,
                            "AGENCY_TYPE_SWITCH_REJECTED",
                            "Yêu cầu chuyển đổi loại hình bị từ chối",
                            "Yêu cầu chuyển sang " + targetLabel + " chưa được phê duyệt." + rejNote,
                            "TYPE_SWITCH",
                            history.getId(),
                            "AccountTypeSwitch"
                    )
            );
        }
        return response;
    }

    @Transactional
    public Map<String, Object> offsetGuaranteeForAgency(Long agencyId, String adminName) {
        Map<String, Double> res = debtSettlementEngine.executeFullGuaranteeOffsetForDowngrade(agencyId, adminName);
        double offset = res.getOrDefault("totalOffsetAmount", 0.0);
        double remaining = res.getOrDefault("remainingDebtAfterOffset", 0.0);
        Map<String, Object> out = new java.util.LinkedHashMap<>();
        out.putAll(res);
        out.put("message", offset > 0
                ? String.format("Đã cấn trừ %,.0f đ từ Tiền bảo lãnh. Dư nợ còn lại: %,.0f đ", offset, remaining)
                : String.format("Không có số dư Tiền bảo lãnh hoặc nợ để cấn trừ. Dư nợ hiện tại: %,.0f đ", remaining));
        return out;
    }

    public List<AgencyTypeChangeHistoryDTO> getTypeHistory(Long agencyId) {
        return typeChangeHistoryRepository.findByAgencyIdOrderByCreatedAtDesc(agencyId)
                .stream()
                .map(this::toTypeHistoryDTO)
                .collect(Collectors.toList());
    }

    public List<AgencyDTO> getRetailAgencies() {
        return agencyRepository.findByType(AgencyType.RETAIL).stream()
                .filter(agency -> agency.getStatus() == com.anhtin.tmdt.backend.modules.agency.entity.AgencyStatus.APPROVED)
                .map(AgencyDTO::new)
                .collect(Collectors.toList());
    }

    @Transactional
    public void directUpgrade(Long agencyId, Long adminId, String adminName) {
        Agency agency = agencyRepository.findById(agencyId)
                .orElseThrow(() -> new RuntimeException("Agency not found"));

        if (agency.getType() == AgencyType.WHOLESALE) {
            throw new RuntimeException("Agency is already WHOLESALE");
        }

        AgencyTypeChangeHistory history = new AgencyTypeChangeHistory();
        history.setAgencyId(agencyId);
        history.setOldType(agency.getType().name());
        history.setNewType(AgencyType.WHOLESALE.name());
        history.setDirection("UPGRADE");
        history.setStatus("APPROVED");
        history.setReason("APPROVED");
        history.setChangedBy(adminId);
        history.setChangedByName(adminName);
        history.setReviewedBy(adminId);
        history.setReviewedByName(adminName);
        history.setReviewedAt(LocalDateTime.now());
        history.setCreatedAt(LocalDateTime.now());
        typeChangeHistoryRepository.save(history);

        agency.setType(AgencyType.WHOLESALE);
        Agency savedAgency = agencyRepository.save(agency);
        try {
            activationIncentiveEvaluationService.evaluateAndEnrollAgency(savedAgency.getId());
        } catch (Exception ignored) {}
    }

    public List<AgencyDTO> getWholesaleAgencies() {
        return agencyRepository.findByType(AgencyType.WHOLESALE).stream()
                .filter(agency -> agency.getStatus() == com.anhtin.tmdt.backend.modules.agency.entity.AgencyStatus.APPROVED)
                .map(AgencyDTO::new)
                .collect(Collectors.toList());
    }

    @Transactional
    public void directDowngrade(Long agencyId, Long adminId, String adminName) {
        Agency agency = agencyRepository.findById(agencyId)
                .orElseThrow(() -> new RuntimeException("Agency not found"));

        if (agency.getType() != AgencyType.WHOLESALE) {
            throw new RuntimeException("Agency is not WHOLESALE");
        }

        Map<String, Double> offsetRes = debtSettlementEngine.executeFullGuaranteeOffsetForDowngrade(agencyId, adminName);
        double offsetDone = offsetRes.getOrDefault("totalOffsetAmount", 0.0);
        double remainingDebt = offsetRes.getOrDefault("remainingDebtAfterOffset", 0.0);
        if (remainingDebt > 0.01) {
            throw new RuntimeException(String.format(
                    "Không thể chuyển về Khách lẻ: Sau khi cấn trừ Tiền bảo lãnh (%s đ), đại lý vẫn còn dư nợ %s đ.",
                    String.format("%,.0f", offsetDone),
                    String.format("%,.0f", remainingDebt)
            ));
        }

        AgencyTypeChangeHistory history = new AgencyTypeChangeHistory();
        history.setAgencyId(agencyId);
        history.setOldType(agency.getType().name());
        history.setNewType(AgencyType.RETAIL.name());
        history.setDirection("DOWNGRADE");
        history.setStatus("APPROVED");
        history.setReason("APPROVED");
        history.setChangedBy(adminId);
        history.setChangedByName(adminName);
        history.setReviewedBy(adminId);
        history.setReviewedByName(adminName);
        history.setReviewedAt(LocalDateTime.now());
        history.setCreatedAt(LocalDateTime.now());
        typeChangeHistoryRepository.save(history);

        agency.setType(AgencyType.RETAIL);
        agencyRepository.save(agency);
    }
}
