package com.anhtin.tmdt.backend.modules.rebate.service;

import com.anhtin.tmdt.backend.modules.agency.entity.Agency;
import com.anhtin.tmdt.backend.modules.credit.entity.AgencyDebt;
import com.anhtin.tmdt.backend.modules.credit.repository.AgencyDebtRepository;
import com.anhtin.tmdt.backend.modules.credit.service.AgencyDebtService;
import com.anhtin.tmdt.backend.modules.rebate.dto.RebatePayoutRequestDTO;
import com.anhtin.tmdt.backend.modules.rebate.entity.AgencyRebateParticipant;
import com.anhtin.tmdt.backend.modules.rebate.entity.AgencyRebatePayment;
import com.anhtin.tmdt.backend.modules.rebate.entity.RebateParticipantStatus;
import com.anhtin.tmdt.backend.modules.rebate.entity.RebatePaymentMethod;
import com.anhtin.tmdt.backend.modules.rebate.repository.AgencyRebateParticipantRepository;
import com.anhtin.tmdt.backend.modules.rebate.repository.AgencyRebatePaymentRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.Comparator;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class AgencyRebatePayoutService {

    private final AgencyRebateParticipantRepository participantRepository;
    private final AgencyRebatePaymentRepository paymentRepository;
    private final AgencyDebtRepository agencyDebtRepository;
    private final AgencyDebtService agencyDebtService;

    @Transactional
    public AgencyRebatePayment processPayout(RebatePayoutRequestDTO request, String approvedBy) {
        if (request == null || request.getParticipantId() == null) {
            throw new IllegalArgumentException("Yêu cầu chi trả chiết khấu không hợp lệ (thiếu participantId)");
        }

        AgencyRebateParticipant participant = participantRepository.findById(request.getParticipantId())
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy kết quả tích lũy đại lý #" + request.getParticipantId()));

        double totalPayable = participant.getFinalApprovedAmount() > 0 
                ? participant.getFinalApprovedAmount() 
                : participant.getEstimatedRebateAmount();

        double remainingToPay = Math.max(0.0, totalPayable - participant.getPaidAmount());
        if (remainingToPay <= 0) {
            throw new IllegalStateException("Đại lý này đã được chi trả đầy đủ chiết khấu (" + participant.getPaidAmount() + "đ)");
        }

        double payoutAmount = request.getAmount() != null && request.getAmount() > 0 
                ? Math.min(request.getAmount(), remainingToPay) 
                : remainingToPay;

        if (payoutAmount <= 0) {
            throw new IllegalArgumentException("Số tiền chi trả phải lớn hơn 0");
        }

        Agency agency = participant.getAgency();
        Long debtTxId = null;

        // 1. Nếu cấn trừ công nợ -> Thực hiện cấn trừ vào các khoản nợ quá hạn / đến hạn của đại lý
        if (request.getPaymentMethod() == RebatePaymentMethod.DEBT_DEDUCTION) {
            double amountToDeduct = payoutAmount;
            List<AgencyDebt> debts = agencyDebtRepository.findByAgencyIdOrderByRecordingDateDesc(agency.getId()).stream()
                    .filter(d -> d.getRemainingToCollect() != null && d.getRemainingToCollect() > 0)
                    .sorted(Comparator.comparing(AgencyDebt::getDueDate, Comparator.nullsLast(Comparator.naturalOrder())))
                    .collect(Collectors.toList());

            for (AgencyDebt debt : debts) {
                if (amountToDeduct <= 0) break;
                double payForThis = Math.min(debt.getRemainingToCollect(), amountToDeduct);
                try {
                    agencyDebtService.payDebt(debt.getId(), payForThis);
                    amountToDeduct -= payForThis;
                    debtTxId = debt.getId(); // Ghi nhận ID hóa đơn nợ được khấu trừ gần nhất
                } catch (Exception ex) {
                    log.error("Lỗi khi cấn trừ công nợ #{} cho đại lý #{}: {}", debt.getId(), agency.getId(), ex.getMessage());
                }
            }
        }

        // 2. Tạo bản ghi lịch sử chi trả
        AgencyRebatePayment payment = new AgencyRebatePayment();
        payment.setParticipant(participant);
        payment.setPaymentMethod(request.getPaymentMethod());
        payment.setAmount(payoutAmount);
        payment.setDebtTransactionId(debtTxId);
        payment.setPaymentReference(request.getPaymentReference() != null ? request.getPaymentReference() : "CK-PAY-" + System.currentTimeMillis());
        payment.setNote(request.getNote() != null ? request.getNote() : "Chi trả chiết khấu doanh số cho " + agency.getName());
        payment.setApprovedBy(approvedBy != null ? approvedBy : "admin");
        payment.setApprovedAt(LocalDateTime.now());
        payment.setStatus("COMPLETED");
        AgencyRebatePayment savedPayment = paymentRepository.save(payment);

        // 3. Cập nhật lũy kế chi trả của đại lý
        double newPaid = participant.getPaidAmount() + payoutAmount;
        participant.setPaidAmount(newPaid);
        if (newPaid >= totalPayable) {
            participant.setStatus(RebateParticipantStatus.PAID);
        } else {
            participant.setStatus(RebateParticipantStatus.PARTIALLY_PAID);
        }
        participant.setUpdatedAt(LocalDateTime.now());
        participantRepository.save(participant);

        log.info("Chi trả chiết khấu thành công: Participant #{} - Agency {} - Số tiền: {}đ - Hình thức: {}",
                participant.getId(), agency.getName(), payoutAmount, request.getPaymentMethod());

        return savedPayment;
    }
}
