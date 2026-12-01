package com.anhtin.tmdt.backend.modules.credit.service;

import com.anhtin.tmdt.backend.modules.agency.entity.Agency;
import com.anhtin.tmdt.backend.modules.agency.entity.AgencyType;
import com.anhtin.tmdt.backend.modules.agency.repository.AgencyRepository;
import com.anhtin.tmdt.backend.modules.credit.dto.GuaranteeTransactionDTO;
import com.anhtin.tmdt.backend.modules.credit.dto.GuaranteeTransactionRequest;
import com.anhtin.tmdt.backend.modules.credit.entity.*;
import com.anhtin.tmdt.backend.modules.credit.repository.AgentCreditRepository;
import com.anhtin.tmdt.backend.modules.credit.repository.GuaranteeTransactionRepository;
import com.anhtin.tmdt.backend.modules.customer.entity.Customer;
import com.anhtin.tmdt.backend.modules.customer.repository.CustomerRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

@Service
@Transactional
public class GuaranteeDepositService {

    @Autowired
    private GuaranteeTransactionRepository guaranteeTransactionRepository;

    @Autowired
    private AgencyRepository agencyRepository;

    @Autowired
    private CustomerRepository customerRepository;

    @Autowired
    private AgentCreditRepository agentCreditRepository;

    @Autowired
    private DebtSettlementEngine settlementEngine;

    @Autowired
    private com.anhtin.tmdt.backend.modules.notification.service.NotificationService notificationService;

    @Transactional(readOnly = true)
    public List<GuaranteeTransactionDTO> getAllTransactions() {
        return guaranteeTransactionRepository.findAll().stream()
                .map(GuaranteeTransactionDTO::fromEntity)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<GuaranteeTransactionDTO> getTransactionsByAgency(Long agencyId) {
        return guaranteeTransactionRepository.findByAgencyId(agencyId).stream()
                .map(GuaranteeTransactionDTO::fromEntity)
                .collect(Collectors.toList());
    }

    /**
     * Tạo mới giao dịch Nộp Tiền bảo lãnh (TBL) [Mục 1.2 TBL]
     */
    public GuaranteeTransactionDTO createDepositTransaction(GuaranteeTransactionRequest req, String username) {
        req.setTransactionType(GuaranteeTransactionType.INCREASE_TBL);
        req.setJobCategory(GuaranteeJobCategory.DEPOSIT);
        return saveDraftGuaranteeTransaction(req, username);
    }

    /**
     * Tạo mới giao dịch Giảm Tiền bảo lãnh (Điều chỉnh giảm / Chi trả lại TBL)
     */
    public GuaranteeTransactionDTO createReductionTransaction(GuaranteeTransactionRequest req, String username) {
        req.setTransactionType(GuaranteeTransactionType.DECREASE_TBL);
        if (req.getJobCategory() == null) {
            req.setJobCategory(GuaranteeJobCategory.ADJUST_DECREASE);
        }
        return saveDraftGuaranteeTransaction(req, username);
    }

    /**
     * Lưu giao dịch TBL ở trạng thái DRAFT
     */
    public GuaranteeTransactionDTO saveDraftGuaranteeTransaction(GuaranteeTransactionRequest req, String username) {
        if (req.getAmount() == null || req.getAmount() <= 0) {
            throw new RuntimeException("Giá trị giao dịch phải > 0");
        }
        if (req.getAgencyId() == null) {
            throw new RuntimeException("Vui lòng chọn Khách hàng");
        }

        Agency agency = agencyRepository.findById(req.getAgencyId())
                .orElseThrow(() -> new RuntimeException("Không tìm thấy Khách hàng #" + req.getAgencyId()));

        if (agency.getType() != AgencyType.WHOLESALE) {
            throw new RuntimeException("Nghiệp vụ Tiền bảo lãnh chỉ áp dụng cho Khách bán Sỉ");
        }

        Customer customer = null;
        if (req.getCustomerId() != null) {
            customer = customerRepository.findById(req.getCustomerId()).orElse(null);
        }

        GuaranteeTransaction g = new GuaranteeTransaction();
        if (req.getTransactionCode() != null && !req.getTransactionCode().isBlank()) {
            g.setTransactionCode(req.getTransactionCode().trim());
        } else {
            Long nextId = guaranteeTransactionRepository.getMaxId();
            long seq = (nextId != null ? nextId : 0L) + 1;
            g.setTransactionCode("TBL" + seq);
        }

        g.setAgency(agency);
        g.setCustomer(customer);
        g.setAgencyCode(agency.getCode());
        g.setAgencyName(agency.getName());
        if (customer != null) {
            g.setCustomerCode(customer.getTaxCode());
            g.setCustomerName(customer.getOrganizationName());
        }

        g.setTransactionType(req.getTransactionType());
        g.setJobCategory(req.getJobCategory());
        g.setAmount(req.getAmount());
        g.setAffectsCashInflow(ImpactType.NONE); // Nộp/Rút TBL không ảnh hưởng trực tiếp đến tiền thu
        g.setContent(req.getContent());
        g.setStatus(TransactionStatus.DRAFT);
        g.setCreatedBy(username);

        GuaranteeTransaction saved = guaranteeTransactionRepository.save(g);
        return GuaranteeTransactionDTO.fromEntity(saved);
    }

    /**
     * Duyệt giao dịch TBL (từ DRAFT sang CONFIRMED) [BR-CN-TBGD-013]
     */
    public GuaranteeTransactionDTO approveGuaranteeTransaction(Long id, String username) {
        GuaranteeTransaction g = guaranteeTransactionRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy giao dịch TBL #" + id));

        if (g.getStatus() != TransactionStatus.DRAFT) {
            throw new RuntimeException("Chỉ có thể duyệt giao dịch ở trạng thái Nháp");
        }

        LocalDateTime now = LocalDateTime.now();
        g.setStatus(TransactionStatus.CONFIRMED);
        g.setConfirmedAt(now);
        g.setConfirmedBy(username);
        GuaranteeTransaction saved = guaranteeTransactionRepository.save(g);

        // Cập nhật số dư TBL trong AgentCredit
        AgentCredit credit = agentCreditRepository.findByAgencyId(g.getAgency().getId()).orElseGet(() -> {
            AgentCredit ac = new AgentCredit();
            ac.setAgency(g.getAgency());
            return ac;
        });

        double currentBal = credit.getGuaranteeBalance() != null ? credit.getGuaranteeBalance() : 0.0;
        if (g.getTransactionType() == GuaranteeTransactionType.INCREASE_TBL) {
            credit.setGuaranteeBalance(currentBal + g.getAmount());
            agentCreditRepository.save(credit);

            // Nộp thêm TBL: Tự động cấn trừ các khoản nợ quá hạn ngay khi có số dư TBL > 0 [BR-CN-CAN-005]
            settlementEngine.executeGuaranteeOffset(g.getAgency().getId(), false);
        } else if (g.getTransactionType() == GuaranteeTransactionType.DECREASE_TBL) {
            if (currentBal < g.getAmount()) {
                throw new RuntimeException("Số dư Tiền bảo lãnh hiện tại không đủ để giảm");
            }
            credit.setGuaranteeBalance(currentBal - g.getAmount());
            agentCreditRepository.save(credit);
        }

        if (saved.getAgency() != null) {
            String actionLabel = saved.getTransactionType() == GuaranteeTransactionType.INCREASE_TBL ? "Nạp" : "Giảm/Rút";
            notificationService.publish(
                    com.anhtin.tmdt.backend.modules.notification.event.NotificationTriggerEvent.forAgency(
                            saved.getAgency().getId(),
                            com.anhtin.tmdt.backend.modules.notification.entity.NotificationCategory.DEBT,
                            "GUARANTEE_APPROVED",
                            "Cập nhật Tiền bảo lãnh (TBL)",
                            String.format("Giao dịch %s Tiền bảo lãnh %,.0fđ (%s) đã được kế toán phê duyệt.",
                                    actionLabel, saved.getAmount() != null ? saved.getAmount() : 0.0, saved.getTransactionCode()),
                            "GUARANTEE",
                            saved.getId(),
                            "Debt"
                    )
            );
        }

        return GuaranteeTransactionDTO.fromEntity(saved);
    }

    /**
     * Từ chối giao dịch TBL [BR-CN-TBGD-012]
     */
    public GuaranteeTransactionDTO rejectGuaranteeTransaction(Long id, String reason, String username) {
        GuaranteeTransaction g = guaranteeTransactionRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy giao dịch TBL #" + id));

        if (g.getStatus() != TransactionStatus.DRAFT) {
            throw new RuntimeException("Chỉ có thể từ chối giao dịch ở trạng thái Nháp");
        }
        if (reason == null || reason.isBlank()) {
            throw new RuntimeException("Vui lòng nhập lý do từ chối");
        }

        g.setStatus(TransactionStatus.REJECTED);
        g.setRejectReason(reason.trim());
        g.setConfirmedAt(LocalDateTime.now());
        g.setConfirmedBy(username);
        GuaranteeTransaction saved = guaranteeTransactionRepository.save(g);
        if (saved.getAgency() != null) {
            notificationService.publish(
                    com.anhtin.tmdt.backend.modules.notification.event.NotificationTriggerEvent.forAgency(
                            saved.getAgency().getId(),
                            com.anhtin.tmdt.backend.modules.notification.entity.NotificationCategory.DEBT,
                            "GUARANTEE_REJECTED",
                            "Giao dịch Tiền bảo lãnh bị từ chối",
                            String.format("Giao dịch Tiền bảo lãnh %,.0fđ (%s) chưa được duyệt. Lý do: %s",
                                    saved.getAmount() != null ? saved.getAmount() : 0.0, saved.getTransactionCode(), reason.trim()),
                            "GUARANTEE",
                            saved.getId(),
                            "Debt"
                    )
            );
        }
        return GuaranteeTransactionDTO.fromEntity(saved);
    }
}

