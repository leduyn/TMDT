package com.anhtin.tmdt.backend.modules.credit.service;

import com.anhtin.tmdt.backend.modules.agency.entity.Agency;
import com.anhtin.tmdt.backend.modules.credit.entity.AgencyDebt;
import com.anhtin.tmdt.backend.modules.credit.entity.DebtPaymentAllocation;
import com.anhtin.tmdt.backend.modules.credit.entity.DebtTransaction;
import com.anhtin.tmdt.backend.modules.credit.entity.FinancialAuditLedger;
import com.anhtin.tmdt.backend.modules.credit.repository.AgencyDebtRepository;
import com.anhtin.tmdt.backend.modules.credit.repository.DebtPaymentAllocationRepository;
import com.anhtin.tmdt.backend.modules.credit.repository.DebtTransactionRepository;
import com.anhtin.tmdt.backend.modules.credit.repository.FinancialAuditLedgerRepository;
import com.anhtin.tmdt.backend.modules.customer.entity.Customer;
import com.anhtin.tmdt.backend.modules.order.entity.Order;
import com.anhtin.tmdt.backend.modules.order.repository.OrderRepository;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import jakarta.persistence.criteria.CriteriaBuilder;
import jakarta.persistence.criteria.CriteriaQuery;
import jakarta.persistence.criteria.Predicate;
import jakarta.persistence.criteria.Root;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.*;

@Service
@RequiredArgsConstructor
@Slf4j
public class FinancialAuditLedgerService {

    private final FinancialAuditLedgerRepository ledgerRepository;
    private final DebtPaymentAllocationRepository allocationRepository;
    private final AgencyDebtRepository agencyDebtRepository;
    private final DebtTransactionRepository debtTransactionRepository;
    private final OrderRepository orderRepository;

    @PersistenceContext
    private EntityManager entityManager;

    private static final DateTimeFormatter MONTH_FMT = DateTimeFormatter.ofPattern("yyyy-MM");

    /**
     * Ghi sổ một biến động tài chính vào Ledger
     */
    @Transactional
    public FinancialAuditLedger recordEntry(
            LocalDateTime postingDate,
            Agency agency,
            Customer customer,
            String refType,
            Long refId,
            String refCode,
            String jobCategory,
            double debtDelta,
            double netRevenueDelta,
            double cashInflowDelta,
            double nonCashOffsetDelta,
            String notes,
            String createdBy
    ) {
        if (postingDate == null) postingDate = LocalDateTime.now();
        String periodMonth = postingDate.format(MONTH_FMT);

        // Tính số dư công nợ lũy kế hiện tại của Agency
        Double currentDebt = agencyDebtRepository.sumTotalRemainingByAgency(agency.getId());
        double accumulatedBalance = (currentDebt != null ? currentDebt : 0.0);

        FinancialAuditLedger ledger = FinancialAuditLedger.builder()
                .postingDate(postingDate)
                .periodMonth(periodMonth)
                .agency(agency)
                .agencyCode(agency.getCode())
                .agencyName(agency.getName())
                .customer(customer)
                .customerCode(customer != null ? (customer.getTaxCode() != null ? customer.getTaxCode() : String.valueOf(customer.getId())) : null)
                .customerName(customer != null ? customer.getOrganizationName() : null)
                .refType(refType)
                .refId(refId)
                .refCode(refCode)
                .jobCategory(jobCategory)
                .debtDelta(debtDelta)
                .netRevenueDelta(netRevenueDelta)
                .cashInflowDelta(cashInflowDelta)
                .nonCashOffsetDelta(nonCashOffsetDelta)
                .accumulatedDebtBalance(accumulatedBalance)
                .notes(notes)
                .createdBy(createdBy != null ? createdBy : "SYSTEM")
                .createdAt(LocalDateTime.now())
                .build();

        return ledgerRepository.save(ledger);
    }

    /**
     * Lấy danh sách sổ cái có phân trang & lọc (dynamic Specification tránh lỗi PostgreSQL untyped null parameters)
     */
    public Page<FinancialAuditLedger> getLedger(Long agencyId, Long customerId, LocalDateTime from, LocalDateTime to, Pageable pageable) {
        Specification<FinancialAuditLedger> spec = (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            if (agencyId != null) {
                predicates.add(cb.equal(root.get("agency").get("id"), agencyId));
            }
            if (customerId != null) {
                predicates.add(cb.and(
                        cb.isNotNull(root.get("customer")),
                        cb.equal(root.get("customer").get("id"), customerId)
                ));
            }
            if (from != null) {
                predicates.add(cb.greaterThanOrEqualTo(root.get("postingDate"), from));
            }
            if (to != null) {
                predicates.add(cb.lessThanOrEqualTo(root.get("postingDate"), to));
            }
            return predicates.isEmpty() ? cb.conjunction() : cb.and(predicates.toArray(new Predicate[0]));
        };

        Pageable sortedPageable = PageRequest.of(
                pageable.getPageNumber(),
                pageable.getPageSize(),
                Sort.by(Sort.Direction.DESC, "postingDate").and(Sort.by(Sort.Direction.DESC, "id"))
        );

        return ledgerRepository.findAll(spec, sortedPageable);
    }

    /**
     * Lấy các chỉ số KPI đối soát tổng hợp (dùng CriteriaBuilder tránh lỗi PostgreSQL untyped null parameters)
     */
    public Map<String, Object> getReconciliationSummary(Long agencyId, Long customerId, LocalDateTime from, LocalDateTime to) {
        CriteriaBuilder cb = entityManager.getCriteriaBuilder();
        CriteriaQuery<Object[]> query = cb.createQuery(Object[].class);
        Root<FinancialAuditLedger> root = query.from(FinancialAuditLedger.class);

        List<Predicate> predicates = new ArrayList<>();
        if (agencyId != null) {
            predicates.add(cb.equal(root.get("agency").get("id"), agencyId));
        }
        if (customerId != null) {
            predicates.add(cb.and(
                    cb.isNotNull(root.get("customer")),
                    cb.equal(root.get("customer").get("id"), customerId)
            ));
        }
        if (from != null) {
            predicates.add(cb.greaterThanOrEqualTo(root.get("postingDate"), from));
        }
        if (to != null) {
            predicates.add(cb.lessThanOrEqualTo(root.get("postingDate"), to));
        }

        query.multiselect(
                cb.coalesce(cb.sum(root.get("netRevenueDelta")), 0.0),
                cb.coalesce(cb.sum(root.get("cashInflowDelta")), 0.0),
                cb.coalesce(cb.sum(root.get("nonCashOffsetDelta")), 0.0),
                cb.coalesce(cb.sum(root.get("debtDelta")), 0.0)
        );

        if (!predicates.isEmpty()) {
            query.where(predicates.toArray(new Predicate[0]));
        }

        List<Object[]> rows = entityManager.createQuery(query).getResultList();
        double netRevenue = 0.0;
        double cashInflow = 0.0;
        double nonCashOffset = 0.0;
        double debtChange = 0.0;

        if (rows != null && !rows.isEmpty()) {
            Object[] r = rows.get(0);
            netRevenue = r[0] != null ? ((Number) r[0]).doubleValue() : 0.0;
            cashInflow = r[1] != null ? ((Number) r[1]).doubleValue() : 0.0;
            nonCashOffset = r[2] != null ? ((Number) r[2]).doubleValue() : 0.0;
            debtChange = r[3] != null ? ((Number) r[3]).doubleValue() : 0.0;
        }

        Map<String, Object> summary = new LinkedHashMap<>();
        summary.put("netRevenue", netRevenue);           // Doanh thu thuần dồn tích
        summary.put("cashInflow", cashInflow);           // Dòng tiền thực thu
        summary.put("nonCashOffset", nonCashOffset);     // Cấn trừ phi tiền mặt (TBL / Dư có)
        summary.put("debtChange", debtChange);           // Biến động công nợ thuần trong kỳ
        summary.put("uncollectedGap", netRevenue - (cashInflow + nonCashOffset)); // Chênh lệch chưa thu
        return summary;
    }

    /**
     * Đối soát 3 bên: Đơn hàng <-> Công nợ <-> Phân bổ thanh toán
     */
    public List<Map<String, Object>> getThreeWayCheck(Long agencyId, LocalDateTime from, LocalDateTime to) {
        List<AgencyDebt> debts = agencyDebtRepository.findAll();
        List<Map<String, Object>> results = new ArrayList<>();

        for (AgencyDebt d : debts) {
            if (agencyId != null && (d.getAgency() == null || !d.getAgency().getId().equals(agencyId))) {
                continue;
            }
            if (from != null && d.getRecordingDate() != null && d.getRecordingDate().isBefore(from)) {
                continue;
            }
            if (to != null && d.getRecordingDate() != null && d.getRecordingDate().isAfter(to)) {
                continue;
            }

            double val = d.getValue() != null ? d.getValue() : 0.0;
            double paid = d.getPaidValue() != null ? d.getPaidValue() : 0.0;
            double offset = d.getGuaranteeOffsetValue() != null ? d.getGuaranteeOffsetValue() : 0.0;
            double remaining = d.getRemainingToCollect() != null ? d.getRemainingToCollect() : (val - paid - offset);

            // Tìm các phân bổ thanh toán gắn với khoản nợ này
            List<DebtPaymentAllocation> allocs = allocationRepository.findByDebtId(d.getId());

            Map<String, Object> item = new LinkedHashMap<>();
            item.put("debtId", d.getId());
            item.put("debtCode", d.getDebtCode());
            item.put("orderId", d.getOrderId());
            item.put("agencyId", d.getAgency() != null ? d.getAgency().getId() : null);
            item.put("agencyName", d.getAgencyName());
            item.put("customerId", d.getCustomer() != null ? d.getCustomer().getId() : null);
            item.put("customerName", d.getCustomerName());
            item.put("recordingDate", d.getRecordingDate());
            item.put("debtValue", val);
            item.put("paidValue", paid);
            item.put("guaranteeOffsetValue", offset);
            item.put("remainingToCollect", remaining);
            item.put("isSettled", remaining <= 0);
            item.put("allocationsCount", allocs.size());

            // Tỷ lệ khớp
            double totalSettled = paid + offset;
            String status = "UNPAID";
            if (totalSettled >= val && val > 0) {
                status = "MATCHED";
            } else if (totalSettled > 0) {
                status = "PARTIAL";
            }
            item.put("reconciliationStatus", status);
            item.put("allocations", allocs);

            results.add(item);
        }

        return results;
    }

    /**
     * Hồi tố (Retroactive sync) dữ liệu lịch sử nếu sổ cái còn trống hoặc bổ sung các bản ghi chưa có
     */
    @Transactional
    public Map<String, Object> syncHistoricalData() {
        int syncedDebts = 0;
        int syncedTransactions = 0;

        // 1. Quét các khoản nợ đơn hàng và phí lịch sử
        List<AgencyDebt> allDebts = agencyDebtRepository.findAll();
        for (AgencyDebt d : allDebts) {
            if (d.getAgency() == null) continue;
            LocalDateTime recDate = d.getRecordingDate() != null ? d.getRecordingDate() : LocalDateTime.now();
            double val = d.getValue() != null ? d.getValue() : 0.0;
            if (val == 0.0) continue;

            String refType = d.getOrderId() != null ? "ORDER" : "DEBT";
            if (ledgerRepository.existsByRefTypeAndRefId(refType, d.getId())) {
                continue;
            }

            boolean isProduct = d.getDebtType() == AgencyDebt.DebtType.ORDER_VALUE;
            recordEntry(
                    recDate,
                    d.getAgency(),
                    d.getCustomer(),
                    refType,
                    d.getId(),
                    d.getDebtCode(),
                    d.getJobCategory() != null ? d.getJobCategory() : (isProduct ? "Công nợ đơn hàng" : "Phí phát sinh"),
                    val,                              // + Tăng nợ
                    isProduct ? val : 0.0,            // + Doanh thu nếu là bán hàng
                    0.0,                              // Chưa thu tiền
                    0.0,
                    "Đồng bộ hồi tố công nợ lịch sử",
                    "SYSTEM"
            );
            syncedDebts++;
        }

        // 2. Quét các giao dịch thanh toán đã xác nhận
        List<DebtTransaction> confirmedTxs = debtTransactionRepository.findAll().stream()
                .filter(t -> t.getStatus() == com.anhtin.tmdt.backend.modules.credit.entity.TransactionStatus.CONFIRMED)
                .toList();

        for (DebtTransaction t : confirmedTxs) {
            if (t.getAgency() == null) continue;
            if (ledgerRepository.existsByRefTypeAndRefId("DEBT_TRANSACTION", t.getId())) {
                continue;
            }
            LocalDateTime confDate = t.getConfirmedAt() != null ? t.getConfirmedAt() : t.getCreatedAt();
            double amt = t.getAmount() != null ? t.getAmount() : 0.0;

            double debtDelta = t.getDebtType() == com.anhtin.tmdt.backend.modules.credit.entity.DebtTypeCategory.DECREASE_DEBT ? -amt : amt;
            double revDelta = 0.0;
            if (t.getAffectsRevenue() == com.anhtin.tmdt.backend.modules.credit.entity.ImpactType.INCREASE) revDelta = amt;
            else if (t.getAffectsRevenue() == com.anhtin.tmdt.backend.modules.credit.entity.ImpactType.DECREASE) revDelta = -amt;

            double cashDelta = 0.0;
            if (t.getAffectsCashInflow() == com.anhtin.tmdt.backend.modules.credit.entity.ImpactType.INCREASE) cashDelta = amt;
            else if (t.getAffectsCashInflow() == com.anhtin.tmdt.backend.modules.credit.entity.ImpactType.DECREASE) cashDelta = -amt;

            double nonCash = 0.0;
            if ("CẤN_TRỪ_TBL".equalsIgnoreCase(t.getPaymentSourceType()) || "GUARANTEE_OFFSET".equalsIgnoreCase(t.getPaymentSourceType())) {
                nonCash = amt;
            }

            recordEntry(
                    confDate,
                    t.getAgency(),
                    t.getCustomer(),
                    "DEBT_TRANSACTION",
                    t.getId(),
                    t.getTransactionCode(),
                    t.getJobCategory(),
                    debtDelta,
                    revDelta,
                    cashDelta,
                    nonCash,
                    t.getContent(),
                    t.getConfirmedBy()
            );
            syncedTransactions++;
        }

        Map<String, Object> res = new HashMap<>();
        res.put("status", "SUCCESS");
        res.put("syncedDebts", syncedDebts);
        res.put("syncedTransactions", syncedTransactions);
        return res;
    }
}
