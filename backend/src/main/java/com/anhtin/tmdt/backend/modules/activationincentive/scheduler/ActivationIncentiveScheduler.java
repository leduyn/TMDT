package com.anhtin.tmdt.backend.modules.activationincentive.scheduler;

import com.anhtin.tmdt.backend.modules.activationincentive.entity.ActivationIncentiveParticipant;
import com.anhtin.tmdt.backend.modules.activationincentive.entity.ActivationIncentiveProgram;
import com.anhtin.tmdt.backend.modules.activationincentive.entity.ProcessingStatus;
import com.anhtin.tmdt.backend.modules.activationincentive.entity.ProgramStatus;
import com.anhtin.tmdt.backend.modules.activationincentive.entity.ValidityStatus;
import com.anhtin.tmdt.backend.modules.activationincentive.repository.ActivationIncentiveParticipantRepository;
import com.anhtin.tmdt.backend.modules.activationincentive.repository.ActivationIncentiveProgramRepository;
import com.anhtin.tmdt.backend.modules.activationincentive.service.ActivationIncentiveEvaluationService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

@Component
@SuppressWarnings("null")
public class ActivationIncentiveScheduler {

    private static final Logger log = LoggerFactory.getLogger(ActivationIncentiveScheduler.class);

    @Autowired
    private ActivationIncentiveProgramRepository programRepository;

    @Autowired
    private ActivationIncentiveParticipantRepository participantRepository;

    @Autowired
    private ActivationIncentiveEvaluationService evaluationService;

    /**
     * Chạy hàng ngày vào lúc 00:05 (nửa đêm):
     * 1. Tự động chuyển trạng thái Chương trình:
     *    - Đã kích hoạt (ACTIVATED) -> Đang chạy (RUNNING) nếu đến ngày bắt đầu.
     *    - Đang chạy (RUNNING) -> Ngưng chạy (STOPPED) nếu đã qua ngày kết thúc.
     * 2. Quyết toán kỳ tích lũy cho các Đại lý tham gia:
     *    - Tìm các Đại lý có processingStatus = ACCUMULATING và endDate < today.
     *    - Nếu participatingOrders >= minOrders:
     *        -> processingStatus = PENDING_PAYOUT (Chờ chi)
     *        -> validityStatus = ACTIVE (Còn hiệu lực)
     *        -> eligibleReward = tính theo công thức & làm tròn 0.5.
     *    - Nếu participatingOrders < minOrders:
     *        -> processingStatus = FAILED (Không đạt)
     *        -> validityStatus = EXPIRED (Hết hiệu lực)
     *        -> eligibleReward = 0.0.
     */
    @Scheduled(cron = "0 5 0 * * *")
    @Transactional
    public void processDailyStatusAndSettlement() {
        LocalDateTime now = LocalDateTime.now();
        LocalDate today = LocalDate.now();

        log.info("[ActivationIncentiveScheduler] Bắt đầu quét chuyển trạng thái và quyết toán định kỳ lúc {}", now);

        // 1. Chuyển trạng thái Chương trình
        List<ActivationIncentiveProgram> toActivate = programRepository.findProgramsToActivate(now);
        for (ActivationIncentiveProgram p : toActivate) {
            p.setStatus(ProgramStatus.RUNNING);
            programRepository.save(p);
            log.info("Chương trình {} ({}) đã tự động chuyển sang ĐANG CHẠY (RUNNING)", p.getCode(), p.getName());
        }

        List<ActivationIncentiveProgram> toStop = programRepository.findProgramsToStop(now);
        for (ActivationIncentiveProgram p : toStop) {
            p.setStatus(ProgramStatus.STOPPED);
            programRepository.save(p);
            log.info("Chương trình {} ({}) đã tự động chuyển sang NGƯNG CHẠY (STOPPED) do hết hạn", p.getCode(), p.getName());
        }

        // 2. Quyết toán các Đại lý hết thời gian tích lũy [n] ngày
        List<ActivationIncentiveParticipant> expiredParticipants = participantRepository.findExpiredAccumulatingParticipants(today);
        for (ActivationIncentiveParticipant participant : expiredParticipants) {
            ActivationIncentiveProgram prog = participant.getProgram();
            int minOrders = prog.getMinOrders();
            int actualOrders = participant.getParticipatingOrders();

            if (actualOrders >= minOrders) {
                double reward = evaluationService.calculateReward(
                        participant.getAccumulatedRevenue(),
                        prog.getRewardRate(),
                        prog.getMaxRewardAmount()
                );
                participant.setEligibleReward(reward);
                participant.setProcessingStatus(ProcessingStatus.PENDING_PAYOUT);
                participant.setValidityStatus(ValidityStatus.ACTIVE);
                log.info("Đại lý {} đạt điều kiện ưu đãi chương trình {}. Đơn: {}/{}, Doanh thu: {}, Thưởng: {}",
                        participant.getAgency().getName(), prog.getCode(), actualOrders, minOrders,
                        participant.getAccumulatedRevenue(), reward);
            } else {
                participant.setEligibleReward(0.0);
                participant.setProcessingStatus(ProcessingStatus.FAILED);
                participant.setValidityStatus(ValidityStatus.EXPIRED);
                log.info("Đại lý {} KHÔNG đạt điều kiện ưu đãi chương trình {}. Đơn: {}/{}",
                        participant.getAgency().getName(), prog.getCode(), actualOrders, minOrders);
            }
            participantRepository.save(participant);
        }

        log.info("[ActivationIncentiveScheduler] Hoàn tất quyết toán. Kích hoạt: {}, Ngưng: {}, Quyết toán đại lý: {}",
                toActivate.size(), toStop.size(), expiredParticipants.size());
    }

    /**
     * Chạy lúc 06:00 sáng mỗi ngày:
     * Gửi nhắc nhở ngày cuối cùng cho các đại lý có endDate == today.
     */
    @Scheduled(cron = "0 0 6 * * *")
    @Transactional(readOnly = true)
    public void dispatchLastDayReminders() {
        LocalDate today = LocalDate.now();
        List<ActivationIncentiveParticipant> endingToday = participantRepository.findEndingTodayParticipants(today);
        for (ActivationIncentiveParticipant p : endingToday) {
            int remainingOrders = Math.max(0, p.getProgram().getMinOrders() - p.getParticipatingOrders());
            log.info("Hôm nay là ngày cuối cùng ưu đãi kích hoạt của Đại lý {}. Cần thêm {} đơn để đạt thưởng.",
                    p.getAgency().getName(), remainingOrders);
            // Ghi log / bắn notification thông báo loại 2
        }
    }
}
