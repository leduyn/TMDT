package com.anhtin.tmdt.backend.modules.credit.service;

import com.anhtin.tmdt.backend.modules.agency.entity.Agency;
import com.anhtin.tmdt.backend.modules.agency.entity.AgencyType;
import com.anhtin.tmdt.backend.modules.agency.repository.AgencyRepository;
import com.anhtin.tmdt.backend.modules.credit.dto.DebtTransactionDTO;
import com.anhtin.tmdt.backend.modules.credit.dto.DebtTransactionRequest;
import com.anhtin.tmdt.backend.modules.credit.dto.MobilePaymentReportRequest;
import com.anhtin.tmdt.backend.modules.credit.entity.*;
import com.anhtin.tmdt.backend.modules.credit.repository.AgencyDebtRepository;
import com.anhtin.tmdt.backend.modules.credit.repository.DebtTransactionRepository;
import com.anhtin.tmdt.backend.modules.customer.entity.Customer;
import com.anhtin.tmdt.backend.modules.customer.repository.CustomerRepository;
import com.anhtin.tmdt.backend.modules.order.entity.Order;
import com.anhtin.tmdt.backend.modules.order.repository.OrderRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

@Service
@Transactional
public class DebtTransactionService {

    @Autowired
    private DebtTransactionRepository transactionRepository;

    @Autowired
    private AgencyRepository agencyRepository;

    @Autowired
    private CustomerRepository customerRepository;

    @Autowired
    private AgencyDebtRepository agencyDebtRepository;

    @Autowired
    private OrderRepository orderRepository;

    @Autowired
    private DebtSettlementEngine settlementEngine;

    @Autowired
    private FinancialAuditLedgerService ledgerService;

    @Autowired
    private com.anhtin.tmdt.backend.modules.notification.service.NotificationService notificationService;

    @Transactional(readOnly = true)
    public List<DebtTransactionDTO> getAllTransactions() {
        return transactionRepository.findAll().stream()
                .map(DebtTransactionDTO::fromEntity)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<DebtTransactionDTO> getTransactionsByAgency(Long agencyId) {
        return transactionRepository.findByAgencyId(agencyId).stream()
                .map(DebtTransactionDTO::fromEntity)
                .collect(Collectors.toList());
    }

    /**
     * Tạo mới giao dịch Thanh toán [Mục 2.2]
     */
    public DebtTransactionDTO createPaymentTransaction(DebtTransactionRequest req, String username) {
        req.setTransactionType(DebtTransactionType.PAYMENT);
        req.setDebtType(DebtTypeCategory.DECREASE_DEBT);
        req.setJobCategory("Khoản thanh toán của người mua");
        req.setAffectsRevenue(ImpactType.NONE);
        req.setAffectsCashInflow(ImpactType.INCREASE);
        return saveDraftTransaction(req, username);
    }

    /**
     * Tạo mới giao dịch Tăng / Giảm công nợ [Mục 2.3]
     */
    public DebtTransactionDTO createAdjustmentTransaction(DebtTransactionRequest req, String username) {
        req.setTransactionType(DebtTransactionType.ADJUSTMENT);
        applyMatrixImpactDefaults(req);
        return saveDraftTransaction(req, username);
    }

    /**
     * Tạo mới giao dịch Phí phát sinh [Mục 2.4]
     */
    public DebtTransactionDTO createSurchargeTransaction(DebtTransactionRequest req, String username) {
        req.setTransactionType(DebtTransactionType.SURCHARGE);
        req.setDebtType(DebtTypeCategory.INCREASE_DEBT);
        req.setAffectsRevenue(ImpactType.NONE);
        req.setAffectsCashInflow(ImpactType.NONE);
        return saveDraftTransaction(req, username);
    }

    /**
     * Lưu giao dịch ở trạng thái DRAFT
     */
    public DebtTransactionDTO saveDraftTransaction(DebtTransactionRequest req, String username) {
        if (req.getAmount() == null || req.getAmount() <= 0) {
            throw new RuntimeException("Giá trị giao dịch phải > 0");
        }
        if (req.getAgencyId() == null) {
            throw new RuntimeException("Vui lòng chọn Khách hàng");
        }

        Agency agency = agencyRepository.findById(req.getAgencyId())
                .orElseThrow(() -> new RuntimeException("Không tìm thấy Khách hàng #" + req.getAgencyId()));

        Customer customer = null;
        if (req.getCustomerId() != null) {
            customer = customerRepository.findById(req.getCustomerId())
                    .orElseThrow(() -> new RuntimeException("Không tìm thấy Người mua #" + req.getCustomerId()));
        }

        DebtTransaction t = new DebtTransaction();
        if (req.getTransactionCode() != null && !req.getTransactionCode().isBlank()) {
            t.setTransactionCode(req.getTransactionCode().trim());
        } else {
            Long nextId = transactionRepository.getMaxId();
            long seq = (nextId != null ? nextId : 0L) + 1;
            t.setTransactionCode("CNO" + seq);
        }

        t.setAgency(agency);
        t.setCustomer(customer);
        t.setAgencyCode(agency.getCode());
        t.setAgencyName(agency.getName());
        if (customer != null) {
            t.setCustomerCode(customer.getTaxCode() != null ? customer.getTaxCode() : String.valueOf(customer.getId()));
            t.setCustomerName(customer.getOrganizationName());
        } else {
            // NM là chính KH
            t.setCustomerCode(agency.getCode());
            t.setCustomerName(agency.getName());
        }

        t.setTransactionType(req.getTransactionType());
        t.setDebtType(req.getDebtType());
        t.setJobCategory(req.getJobCategory());
        t.setAmount(req.getAmount());
        t.setAffectsRevenue(req.getAffectsRevenue() != null ? req.getAffectsRevenue() : ImpactType.NONE);
        t.setAffectsCashInflow(req.getAffectsCashInflow() != null ? req.getAffectsCashInflow() : ImpactType.NONE);

        // Loại KH tại thời điểm ghi nhận công nợ [BR-CN-GD-005..007]
        if (customer != null && !customer.getId().equals(agency.getId())) {
            t.setAgencyTypeSnapshot("WHOLESALE"); // Nếu NM khác KH: Mặc định là Sỉ
        } else {
            t.setAgencyTypeSnapshot(agency.getType() != null ? agency.getType().name() : "RETAIL");
        }

        t.setStatus(TransactionStatus.DRAFT);
        t.setContent(req.getContent());
        t.setCreatedBy(username);

        t.setPaymentSourceType(req.getPaymentSourceType() != null ? req.getPaymentSourceType() : "BANK_TRANSFER");
        t.setBankName(req.getBankName());
        t.setBankAccountNumber(req.getBankAccountNumber());
        t.setBankReferenceCode(req.getBankReferenceCode());
        t.setReceiptAttachmentUrl(req.getReceiptAttachmentUrl());
        t.setAllocationMode(req.getAllocationMode() != null ? req.getAllocationMode() : "FIFO");

        DebtTransaction saved = transactionRepository.save(t);
        return DebtTransactionDTO.fromEntity(saved);
    }

    /**
     * Duyệt giao dịch tăng/giảm công nợ (từ DRAFT sang CONFIRMED) [BR-CN-GD-011]
     */
    public DebtTransactionDTO approveTransaction(Long id, String username) {
        DebtTransaction t = transactionRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy giao dịch #" + id));

        if (t.getStatus() != TransactionStatus.DRAFT) {
            throw new RuntimeException("Chỉ có thể duyệt giao dịch ở trạng thái Nháp");
        }

        LocalDateTime now = LocalDateTime.now();
        t.setStatus(TransactionStatus.CONFIRMED);
        t.setConfirmedAt(now);
        t.setConfirmedBy(username);
        DebtTransaction saved = transactionRepository.save(t);

        // Kích hoạt engine cấn trừ nợ hoặc ghi nhận nợ
        if (t.getDebtType() == DebtTypeCategory.DECREASE_DEBT) {
            // Thanh toán hoặc Giảm công nợ -> Trừ nợ cuốn chiếu & Khôi phục TBL & Lưu vết Allocation + Ledger
            Long customerId = t.getCustomer() != null ? t.getCustomer().getId() : null;
            settlementEngine.processPaymentOrDecreaseWithTransaction(
                    t.getAgency().getId(),
                    customerId,
                    t.getAmount(),
                    t.getTransactionCode(),
                    t.getJobCategory(),
                    t
            );
        } else if (t.getDebtType() == DebtTypeCategory.INCREASE_DEBT) {
            // Tăng công nợ -> Sinh khoản nợ mới trên AgencyDebt
            AgencyDebt newDebt = new AgencyDebt();
            newDebt.setAgency(t.getAgency());
            newDebt.setCustomer(t.getCustomer());
            newDebt.setAgencyCode(t.getAgencyCode());
            newDebt.setAgencyName(t.getAgencyName());
            newDebt.setCustomerCode(t.getCustomerCode());
            newDebt.setCustomerName(t.getCustomerName());
            newDebt.setDebtCode(t.getTransactionCode());
            newDebt.setDebtType(AgencyDebt.DebtType.INCREASE);
            newDebt.setJobCategory(t.getJobCategory());
            newDebt.setDebtTermDays(30); // Theo kỳ hạn chuẩn
            newDebt.setValue(t.getAmount());
            newDebt.setPaidValue(0.0);
            newDebt.setGuaranteeOffsetValue(0.0);
            newDebt.setGuaranteeRestoredValue(0.0);
            newDebt.setBuyerDebtToCustomer(0.0);
            newDebt.setAgencyTypeSnapshot(t.getAgencyTypeSnapshot());
            newDebt.setRecordingDate(now);
            newDebt.setDueDate(now.plusDays(30));
            newDebt.setRemainingToCollect(t.getAmount());
            agencyDebtRepository.save(newDebt);

            // Ghi sổ biến động tài chính vào Ledger
            double revDelta = 0.0;
            if (t.getAffectsRevenue() == ImpactType.INCREASE) revDelta = t.getAmount();
            else if (t.getAffectsRevenue() == ImpactType.DECREASE) revDelta = -t.getAmount();

            double cashDelta = 0.0;
            if (t.getAffectsCashInflow() == ImpactType.INCREASE) cashDelta = t.getAmount();
            else if (t.getAffectsCashInflow() == ImpactType.DECREASE) cashDelta = -t.getAmount();

            ledgerService.recordEntry(
                    now,
                    t.getAgency(),
                    t.getCustomer(),
                    "DEBT_TRANSACTION",
                    t.getId(),
                    t.getTransactionCode(),
                    t.getJobCategory(),
                    t.getAmount(), // + Tăng nợ
                    revDelta,
                    cashDelta,
                    0.0,
                    t.getContent(),
                    username
            );
        }

        // Xử lý cập nhật đơn hàng nếu giao dịch thanh toán gắn với đơn hàng
        if (t.getOrderId() != null) {
            orderRepository.findById(t.getOrderId()).ifPresent(ord -> {
                ord.setPaymentNotified(false);
                String currentInternalNote = ord.getInternalNote() != null ? ord.getInternalNote() : "";
                String paymentLog = String.format("[Kế toán %s xác nhận thanh toán VietQR %,.0fđ vào %s]",
                        username,
                        t.getAmount(),
                        now.toString()
                );
                ord.setInternalNote((currentInternalNote.isEmpty() ? "" : currentInternalNote + "\n") + paymentLog);
                orderRepository.save(ord);
            });
        }

        if (saved.getAgency() != null) {
            notificationService.publish(
                    com.anhtin.tmdt.backend.modules.notification.event.NotificationTriggerEvent.forAgency(
                            saved.getAgency().getId(),
                            com.anhtin.tmdt.backend.modules.notification.entity.NotificationCategory.DEBT,
                            "DEBT_PAYMENT_APPROVED",
                            "Thanh toán công nợ đã được duyệt",
                            String.format("Giao dịch %s (%,.0fđ) đã được kế toán xác nhận và ghi nhận vào công nợ của bạn.",
                                    saved.getTransactionCode(), saved.getAmount() != null ? saved.getAmount() : 0.0),
                            "DEBT_TRANSACTION",
                            saved.getId(),
                            "Debt"
                    )
            );
        }

        return DebtTransactionDTO.fromEntity(saved);
    }

    /**
     * Từ chối giao dịch (từ DRAFT sang REJECTED) [BR-CN-GD-010]
     */
    public DebtTransactionDTO rejectTransaction(Long id, String reason, String username) {
        DebtTransaction t = transactionRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy giao dịch #" + id));

        if (t.getStatus() != TransactionStatus.DRAFT) {
            throw new RuntimeException("Chỉ có thể từ chối giao dịch ở trạng thái Nháp");
        }
        if (reason == null || reason.isBlank()) {
            throw new RuntimeException("Vui lòng nhập lý do từ chối");
        }

        t.setStatus(TransactionStatus.REJECTED);
        t.setRejectReason(reason.trim());
        t.setConfirmedBy(username);
        t.setConfirmedAt(LocalDateTime.now());
        DebtTransaction saved = transactionRepository.save(t);

        // Xử lý đơn hàng liên quan nếu có
        if (t.getOrderId() != null) {
            orderRepository.findById(t.getOrderId()).ifPresent(ord -> {
                ord.setPaymentNotified(false);
                String currentInternalNote = ord.getInternalNote() != null ? ord.getInternalNote() : "";
                String rejectLog = String.format("[Kế toán %s từ chối thanh toán VietQR: %s vào %s]",
                        username,
                        reason,
                        LocalDateTime.now().toString()
                );
                ord.setInternalNote((currentInternalNote.isEmpty() ? "" : currentInternalNote + "\n") + rejectLog);
                orderRepository.save(ord);
            });
        }

        if (saved.getAgency() != null) {
            notificationService.publish(
                    com.anhtin.tmdt.backend.modules.notification.event.NotificationTriggerEvent.forAgency(
                            saved.getAgency().getId(),
                            com.anhtin.tmdt.backend.modules.notification.entity.NotificationCategory.DEBT,
                            "DEBT_PAYMENT_REJECTED",
                            "Giao dịch thanh toán công nợ bị từ chối",
                            String.format("Giao dịch %s (%,.0fđ) chưa được xác nhận. Lý do: %s",
                                    saved.getTransactionCode(), saved.getAmount() != null ? saved.getAmount() : 0.0, reason.trim()),
                            "DEBT_TRANSACTION",
                            saved.getId(),
                            "Debt"
                    )
            );
        }

        return DebtTransactionDTO.fromEntity(saved);
    }

    /**
     * Tạo giao dịch thanh toán từ App Mobile (quét VietQR) ở trạng thái DRAFT chờ duyệt
     */
    public DebtTransactionDTO reportMobilePayment(MobilePaymentReportRequest req, String username) {
        if (req.getAmount() == null || req.getAmount() <= 0) {
            throw new RuntimeException("Số tiền thanh toán phải > 0");
        }

        Agency agency = null;
        Customer customer = null;
        Order order = null;
        AgencyDebt targetDebt = null;

        if (req.getOrderId() != null) {
            order = orderRepository.findById(req.getOrderId()).orElse(null);
            if (order != null) {
                agency = order.getAgency();
                customer = order.getCustomer();
                order.setPaymentNotified(true);
                order.setPaymentNotifiedAmount(req.getAmount());
                order.setPaymentNotifiedAt(LocalDateTime.now());
                if (req.getNote() != null && !req.getNote().isBlank()) {
                    order.setPaymentNoticeNote(req.getNote().trim());
                }
                orderRepository.save(order);
            }
        }

        if (req.getDebtId() != null) {
            targetDebt = agencyDebtRepository.findById(req.getDebtId()).orElse(null);
            if (targetDebt != null) {
                if (agency == null) agency = targetDebt.getAgency();
                if (customer == null) customer = targetDebt.getCustomer();
            }
        }

        if (agency == null && username != null) {
            Optional<Agency> byCode = agencyRepository.findByCode(username);
            if (byCode.isPresent()) {
                agency = byCode.get();
            }
        }

        if (agency == null) {
            throw new RuntimeException("Không xác định được Đại lý / Khách hàng cho giao dịch thanh toán");
        }

        DebtTransaction t = new DebtTransaction();
        Long nextId = transactionRepository.getMaxId();
        long seq = (nextId != null ? nextId : 0L) + 1;
        t.setTransactionCode("CNO" + seq);

        t.setAgency(agency);
        t.setAgencyCode(agency.getCode());
        t.setAgencyName(agency.getName());
        t.setCustomer(customer);
        if (customer != null) {
            t.setCustomerCode(customer.getTaxCode() != null ? customer.getTaxCode() : "NM" + customer.getId());
            t.setCustomerName(customer.getOrganizationName() != null ? customer.getOrganizationName() : customer.getReceiverName());
        }

        t.setTransactionType(DebtTransactionType.PAYMENT);
        t.setDebtType(DebtTypeCategory.DECREASE_DEBT);
        t.setJobCategory(req.getOrderId() != null 
                ? "Thanh toán giải tỏa đơn hàng (VietQR App)" 
                : "Khoản thanh toán của người mua (VietQR App)");
        t.setAmount(req.getAmount());
        t.setAffectsRevenue(ImpactType.NONE);
        t.setAffectsCashInflow(ImpactType.INCREASE);
        t.setStatus(TransactionStatus.DRAFT);

        t.setPaymentSourceType("BANK_TRANSFER");
        t.setBankName(req.getBankName() != null && !req.getBankName().isBlank() ? req.getBankName() : "MBBank");
        t.setBankAccountNumber(req.getBankAccountNumber() != null && !req.getBankAccountNumber().isBlank() ? req.getBankAccountNumber() : "0888999888");
        t.setBankReferenceCode(req.getTransferSyntax());
        t.setAllocationMode(req.getDebtId() != null ? "SPECIFIC" : "FIFO");

        t.setOrderId(req.getOrderId());
        t.setTargetDebtId(req.getDebtId());
        t.setIsFromMobile(true);

        String note = req.getNote() != null ? req.getNote().trim() : "";
        t.setContent("Khách hàng báo chuyển khoản VietQR từ App Mobile: " + (req.getTransferSyntax() != null ? req.getTransferSyntax() : "") + (note.isEmpty() ? "" : " - " + note));
        t.setCreatedBy(username != null ? username : "MOBILE_USER");

        DebtTransaction saved = transactionRepository.save(t);
        notificationService.publish(
                com.anhtin.tmdt.backend.modules.notification.event.NotificationTriggerEvent.forAgency(
                        agency.getId(),
                        com.anhtin.tmdt.backend.modules.notification.entity.NotificationCategory.DEBT,
                        "DEBT_PAYMENT_REPORTED",
                        "Đã tiếp nhận báo thanh toán công nợ",
                        String.format("Khoản báo chuyển khoản %,.0fđ (%s) đã được ghi nhận và đang chờ kế toán đối soát.",
                                saved.getAmount() != null ? saved.getAmount() : 0.0, saved.getTransactionCode()),
                        "DEBT_TRANSACTION",
                        saved.getId(),
                        "Debt"
                )
        );
        return DebtTransactionDTO.fromEntity(saved);
    }

    /**
     * Tự động áp dụng ma trận 15 hạng mục công việc
     */
    private void applyMatrixImpactDefaults(DebtTransactionRequest req) {
        String job = req.getJobCategory() != null ? req.getJobCategory().trim() : "";

        switch (job) {
            case "Khoản thanh toán của người mua":
                req.setDebtType(DebtTypeCategory.DECREASE_DEBT);
                req.setAffectsRevenue(ImpactType.NONE);
                req.setAffectsCashInflow(ImpactType.INCREASE);
                break;
            case "Chi lại tiền":
            case "Điều chỉnh khoản thanh toán":
                req.setDebtType(DebtTypeCategory.INCREASE_DEBT);
                req.setAffectsRevenue(ImpactType.NONE);
                req.setAffectsCashInflow(ImpactType.DECREASE);
                break;
            case "Công nợ đơn hàng":
            case "Khoản chênh lệch đổi trả":
                req.setDebtType(DebtTypeCategory.INCREASE_DEBT);
                req.setAffectsRevenue(ImpactType.INCREASE);
                req.setAffectsCashInflow(ImpactType.NONE);
                break;
            case "Phí sửa chữa liên quan hàng hóa":
            case "Phí định kỳ":
            case "Phí sửa chữa":
            case "Phí khác":
                req.setDebtType(DebtTypeCategory.INCREASE_DEBT);
                req.setAffectsRevenue(ImpactType.NONE);
                req.setAffectsCashInflow(ImpactType.NONE);
                break;
            case "Cấn trừ công nợ đối tác":
                req.setDebtType(DebtTypeCategory.DECREASE_DEBT);
                req.setAffectsRevenue(ImpactType.NONE);
                req.setAffectsCashInflow(ImpactType.INCREASE);
                break;
            case "Chiết khấu sau":
            case "Hàng trả":
                req.setDebtType(DebtTypeCategory.DECREASE_DEBT);
                req.setAffectsRevenue(ImpactType.DECREASE);
                req.setAffectsCashInflow(ImpactType.NONE);
                break;
            case "Hỗ trợ chi phí":
                req.setDebtType(DebtTypeCategory.DECREASE_DEBT);
                req.setAffectsRevenue(ImpactType.NONE);
                req.setAffectsCashInflow(ImpactType.NONE);
                break;
            default:
                // "Loại khác" -> giữ giá trị người dùng tùy chỉnh
                break;
        }
    }
}

