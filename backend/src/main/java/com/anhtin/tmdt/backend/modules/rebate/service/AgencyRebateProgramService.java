package com.anhtin.tmdt.backend.modules.rebate.service;

import com.anhtin.tmdt.backend.modules.agency.entity.Agency;
import com.anhtin.tmdt.backend.modules.agency.entity.AgencyRanking;
import com.anhtin.tmdt.backend.modules.agency.repository.AgencyRankingRepository;
import com.anhtin.tmdt.backend.modules.rebate.dto.*;
import com.anhtin.tmdt.backend.modules.rebate.entity.*;
import com.anhtin.tmdt.backend.modules.rebate.repository.*;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class AgencyRebateProgramService {

    private final AgencyRebateProgramRepository programRepository;
    private final AgencyRebateTierRepository tierRepository;
    private final AgencyRebateAudienceFilterRepository audienceFilterRepository;
    private final AgencyRebateProductExclusionRepository exclusionRepository;
    private final AgencyRebateParticipantRepository participantRepository;
    private final AgencyRebateLedgerEntryRepository ledgerEntryRepository;
    private final AgencyRebatePaymentRepository paymentRepository;
    private final AgencyRankingRepository agencyRankingRepository;
    private final AgencyRebateEvaluationService evaluationService;

    public List<AgencyRebateProgramDTO> getAllPrograms() {
        return programRepository.findAll().stream()
                .map(this::toSummaryDTO)
                .collect(Collectors.toList());
    }

    public AgencyRebateProgramDTO getProgramById(Long id) {
        AgencyRebateProgram program = programRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy chương trình chiết khấu #" + id));
        return toDetailDTO(program);
    }

    @Transactional
    public AgencyRebateProgramDTO createProgram(AgencyRebateProgramDTO dto) {
        AgencyRebateProgram program = new AgencyRebateProgram();
        program.setCode(dto.getCode() != null ? dto.getCode().trim().toUpperCase() : "CK-" + System.currentTimeMillis());
        program.setName(dto.getName());
        program.setDescription(dto.getDescription());
        program.setStartDate(dto.getStartDate());
        program.setEndDate(dto.getEndDate());
        program.setTargetMetric(dto.getTargetMetric() != null ? dto.getTargetMetric() : RebateTargetMetric.REVENUE);
        program.setCalculationMethod(dto.getCalculationMethod() != null ? dto.getCalculationMethod() : RebateCalculationMethod.HIGHEST_TIER_FULL);
        program.setRebateType(dto.getRebateType() != null ? dto.getRebateType() : RebateType.PERCENTAGE);
        program.setStatus(dto.getStatus() != null ? dto.getStatus() : RebateProgramStatus.ACTIVE);
        program.setActive(dto.isActive());
        program.setCreatedAt(LocalDateTime.now());
        program.setUpdatedAt(LocalDateTime.now());

        AgencyRebateProgram saved = programRepository.save(program);

        // 1. Tiers
        if (dto.getTiers() != null && !dto.getTiers().isEmpty()) {
            List<AgencyRebateTier> tiers = new ArrayList<>();
            int idx = 1;
            for (RebateTierDTO tDto : dto.getTiers()) {
                AgencyRebateTier tier = new AgencyRebateTier();
                tier.setProgram(saved);
                tier.setTierIndex(tDto.getTierIndex() != null ? tDto.getTierIndex() : idx++);
                tier.setMinThreshold(tDto.getMinThreshold() != null ? tDto.getMinThreshold() : 0.0);
                tier.setMaxThreshold(tDto.getMaxThreshold());
                tier.setRewardRate(tDto.getRewardRate() != null ? tDto.getRewardRate() : 0.0);
                tier.setBonusFixedAmount(tDto.getBonusFixedAmount() != null ? tDto.getBonusFixedAmount() : 0.0);
                tier.setTierLabel(tDto.getTierLabel());
                tiers.add(tier);
            }
            tierRepository.saveAll(tiers);
            saved.setTiers(tiers);
        }

        // 2. Audience filter
        if (dto.getAudienceFilter() != null) {
            AgencyRebateAudienceFilter filter = new AgencyRebateAudienceFilter();
            filter.setProgram(saved);
            filter.setAgencyTypes(dto.getAudienceFilter().getAgencyTypes() != null ? dto.getAudienceFilter().getAgencyTypes() : "ALL");
            filter.setRankLevels(dto.getAudienceFilter().getRankLevels() != null ? dto.getAudienceFilter().getRankLevels() : "ALL");
            filter.setProvinces(dto.getAudienceFilter().getProvinces() != null ? dto.getAudienceFilter().getProvinces() : "ALL");
            filter.setSpecificAgencyIds(dto.getAudienceFilter().getSpecificAgencyIds());
            filter.setExcludedAgencyIds(dto.getAudienceFilter().getExcludedAgencyIds());
            audienceFilterRepository.save(filter);
            saved.setAudienceFilter(filter);
        }

        // 3. Exclusions
        if (dto.getExclusions() != null && !dto.getExclusions().isEmpty()) {
            List<AgencyRebateProductExclusion> exclusions = new ArrayList<>();
            for (RebateProductExclusionDTO exDto : dto.getExclusions()) {
                AgencyRebateProductExclusion ex = new AgencyRebateProductExclusion();
                ex.setProgram(saved);
                ex.setExclusionType(exDto.getExclusionType() != null ? exDto.getExclusionType() : RebateExclusionType.PRODUCT);
                ex.setTargetId(exDto.getTargetId());
                ex.setTargetName(exDto.getTargetName());
                ex.setReason(exDto.getReason());
                exclusions.add(ex);
            }
            exclusionRepository.saveAll(exclusions);
            saved.setExclusions(exclusions);
        }

        programRepository.flush();
        if (saved.isActive() && saved.getStatus() == RebateProgramStatus.ACTIVE) {
            evaluationService.syncHistoricalOrdersForProgram(saved.getId());
        }

        return toDetailDTO(saved);
    }

    @Transactional
    public AgencyRebateProgramDTO updateProgram(Long id, AgencyRebateProgramDTO dto) {
        AgencyRebateProgram program = programRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy chương trình chiết khấu #" + id));

        program.setName(dto.getName());
        program.setDescription(dto.getDescription());
        program.setStartDate(dto.getStartDate());
        program.setEndDate(dto.getEndDate());
        program.setTargetMetric(dto.getTargetMetric());
        program.setCalculationMethod(dto.getCalculationMethod());
        program.setRebateType(dto.getRebateType());
        program.setStatus(dto.getStatus());
        program.setActive(dto.isActive());
        program.setUpdatedAt(LocalDateTime.now());

        // Update Tiers
        tierRepository.deleteAll(program.getTiers());
        program.getTiers().clear();
        if (dto.getTiers() != null) {
            int idx = 1;
            for (RebateTierDTO tDto : dto.getTiers()) {
                AgencyRebateTier tier = new AgencyRebateTier();
                tier.setProgram(program);
                tier.setTierIndex(tDto.getTierIndex() != null ? tDto.getTierIndex() : idx++);
                tier.setMinThreshold(tDto.getMinThreshold() != null ? tDto.getMinThreshold() : 0.0);
                tier.setMaxThreshold(tDto.getMaxThreshold());
                tier.setRewardRate(tDto.getRewardRate() != null ? tDto.getRewardRate() : 0.0);
                tier.setBonusFixedAmount(tDto.getBonusFixedAmount() != null ? tDto.getBonusFixedAmount() : 0.0);
                tier.setTierLabel(tDto.getTierLabel());
                program.getTiers().add(tier);
            }
        }

        // Update Audience Filter
        if (program.getAudienceFilter() != null && dto.getAudienceFilter() != null) {
            AgencyRebateAudienceFilter filter = program.getAudienceFilter();
            filter.setAgencyTypes(dto.getAudienceFilter().getAgencyTypes());
            filter.setRankLevels(dto.getAudienceFilter().getRankLevels());
            filter.setProvinces(dto.getAudienceFilter().getProvinces());
            filter.setSpecificAgencyIds(dto.getAudienceFilter().getSpecificAgencyIds());
            filter.setExcludedAgencyIds(dto.getAudienceFilter().getExcludedAgencyIds());
        }

        // Update Exclusions
        exclusionRepository.deleteAll(program.getExclusions());
        program.getExclusions().clear();
        if (dto.getExclusions() != null) {
            for (RebateProductExclusionDTO exDto : dto.getExclusions()) {
                AgencyRebateProductExclusion ex = new AgencyRebateProductExclusion();
                ex.setProgram(program);
                ex.setExclusionType(exDto.getExclusionType());
                ex.setTargetId(exDto.getTargetId());
                ex.setTargetName(exDto.getTargetName());
                ex.setReason(exDto.getReason());
                program.getExclusions().add(ex);
            }
        }

        AgencyRebateProgram saved = programRepository.save(program);
        programRepository.flush();
        if (saved.isActive() && saved.getStatus() == RebateProgramStatus.ACTIVE) {
            evaluationService.syncHistoricalOrdersForProgram(saved.getId());
        }

        return toDetailDTO(saved);
    }

    @Transactional
    public void deleteProgram(Long id) {
        programRepository.deleteById(id);
    }

    public List<RebateParticipantSummaryDTO> getParticipantsByProgramId(Long programId) {
        List<AgencyRebateParticipant> participants = participantRepository.findByProgramId(programId);
        return participants.stream().map(this::toParticipantSummaryDTO).collect(Collectors.toList());
    }

    public RebateParticipantDetailDTO getParticipantDetail(Long participantId) {
        AgencyRebateParticipant participant = participantRepository.findById(participantId)
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy kết quả tích lũy đại lý #" + participantId));

        RebateParticipantDetailDTO dto = new RebateParticipantDetailDTO();
        dto.setSummary(toParticipantSummaryDTO(participant));

        // Ledger
        List<AgencyRebateLedgerEntry> entries = ledgerEntryRepository.findByParticipantIdOrderByEntryDateDesc(participantId);
        dto.setLedger(entries.stream().map(e -> {
            RebateParticipantDetailDTO.LedgerItemDTO item = new RebateParticipantDetailDTO.LedgerItemDTO();
            item.setId(e.getId());
            item.setOrderId(e.getOrder() != null ? e.getOrder().getId() : null);
            item.setOrderCode(e.getOrderCode());
            item.setEntryDate(e.getEntryDate());
            item.setTransactionType(e.getTransactionType());
            item.setOrderGrossAmount(e.getOrderGrossAmount());
            item.setEligibleAmount(e.getEligibleAmount());
            item.setEligibleQuantity(e.getEligibleQuantity());
            item.setExcludedAmount(e.getExcludedAmount());
            item.setExcludedItemsDetail(e.getExcludedItemsDetail());
            item.setBuyerCode(e.getBuyerCode());
            item.setBuyerName(e.getBuyerName());
            item.setNote(e.getNote());
            return item;
        }).collect(Collectors.toList()));

        // Payments
        List<AgencyRebatePayment> payments = paymentRepository.findByParticipantIdOrderByApprovedAtDesc(participantId);
        dto.setPayments(payments.stream().map(p -> {
            RebateParticipantDetailDTO.PaymentItemDTO item = new RebateParticipantDetailDTO.PaymentItemDTO();
            item.setId(p.getId());
            item.setPaymentMethod(p.getPaymentMethod());
            item.setAmount(p.getAmount());
            item.setDebtTransactionId(p.getDebtTransactionId());
            item.setPaymentReference(p.getPaymentReference());
            item.setNote(p.getNote());
            item.setApprovedBy(p.getApprovedBy());
            item.setApprovedAt(p.getApprovedAt());
            item.setStatus(p.getStatus());
            return item;
        }).collect(Collectors.toList()));

        return dto;
    }

    public List<RebateParticipantSummaryDTO> getMyRebates(Long agencyId) {
        List<AgencyRebateParticipant> participants = participantRepository.findByAgencyId(agencyId);
        return participants.stream().map(this::toParticipantSummaryDTO).collect(Collectors.toList());
    }

    private AgencyRebateProgramDTO toSummaryDTO(AgencyRebateProgram program) {
        AgencyRebateProgramDTO dto = new AgencyRebateProgramDTO();
        dto.setId(program.getId());
        dto.setCode(program.getCode());
        dto.setName(program.getName());
        dto.setDescription(program.getDescription());
        dto.setStartDate(program.getStartDate());
        dto.setEndDate(program.getEndDate());
        dto.setTargetMetric(program.getTargetMetric());
        dto.setCalculationMethod(program.getCalculationMethod());
        dto.setRebateType(program.getRebateType());
        dto.setStatus(program.getStatus());
        dto.setActive(program.isActive());
        dto.setCreatedAt(program.getCreatedAt());
        dto.setUpdatedAt(program.getUpdatedAt());
        dto.setParticipantCount(participantRepository.findByProgramId(program.getId()).size());
        return dto;
    }

    private AgencyRebateProgramDTO toDetailDTO(AgencyRebateProgram program) {
        AgencyRebateProgramDTO dto = toSummaryDTO(program);

        dto.setTiers(program.getTiers().stream().map(t -> {
            RebateTierDTO tDto = new RebateTierDTO();
            tDto.setId(t.getId());
            tDto.setTierIndex(t.getTierIndex());
            tDto.setMinThreshold(t.getMinThreshold());
            tDto.setMaxThreshold(t.getMaxThreshold());
            tDto.setRewardRate(t.getRewardRate());
            tDto.setBonusFixedAmount(t.getBonusFixedAmount());
            tDto.setTierLabel(t.getTierLabel());
            return tDto;
        }).collect(Collectors.toList()));

        if (program.getAudienceFilter() != null) {
            AgencyRebateAudienceFilter f = program.getAudienceFilter();
            RebateAudienceFilterDTO fDto = new RebateAudienceFilterDTO();
            fDto.setId(f.getId());
            fDto.setAgencyTypes(f.getAgencyTypes());
            fDto.setRankLevels(f.getRankLevels());
            fDto.setProvinces(f.getProvinces());
            fDto.setSpecificAgencyIds(f.getSpecificAgencyIds());
            fDto.setExcludedAgencyIds(f.getExcludedAgencyIds());
            dto.setAudienceFilter(fDto);
        }

        dto.setExclusions(program.getExclusions().stream().map(ex -> {
            RebateProductExclusionDTO exDto = new RebateProductExclusionDTO();
            exDto.setId(ex.getId());
            exDto.setExclusionType(ex.getExclusionType());
            exDto.setTargetId(ex.getTargetId());
            exDto.setTargetName(ex.getTargetName());
            exDto.setReason(ex.getReason());
            return exDto;
        }).collect(Collectors.toList()));

        return dto;
    }

    private RebateParticipantSummaryDTO toParticipantSummaryDTO(AgencyRebateParticipant p) {
        RebateParticipantSummaryDTO dto = new RebateParticipantSummaryDTO();
        dto.setId(p.getId());
        AgencyRebateProgram program = p.getProgram();
        if (program != null) {
            dto.setProgramId(program.getId());
            dto.setProgramCode(program.getCode());
            dto.setProgramName(program.getName());
            dto.setProgramStartDate(program.getStartDate());
            dto.setProgramEndDate(program.getEndDate());
            dto.setTargetMetric(program.getTargetMetric());
            dto.setCalculationMethod(program.getCalculationMethod());
            dto.setRebateType(program.getRebateType());
        }

        Agency agency = p.getAgency();
        if (agency != null) {
            dto.setAgencyId(agency.getId());
            dto.setAgencyName(agency.getName());
            dto.setAgencyCode(agency.getCode());
            dto.setAgencyPhone(agency.getPhone());
            dto.setProvince(agency.getOldProvinceName());

            String rank = agencyRankingRepository.findFirstByAgencyIdOrderByYearDescMonthDesc(agency.getId())
                    .map(AgencyRanking::getRankLevel)
                    .orElse("BRONZE");
            dto.setRankLevel(rank);
        }

        dto.setEligibleRevenue(p.getEligibleRevenue());
        dto.setEligibleQuantity(p.getEligibleQuantity());
        dto.setOrderCount(p.getOrderCount());

        if (p.getCurrentTier() != null) {
            dto.setCurrentTierId(p.getCurrentTier().getId());
            dto.setCurrentTierLabel(p.getCurrentTier().getTierLabel());
        }
        dto.setCurrentRebateRate(p.getCurrentRebateRate());
        dto.setEstimatedRebateAmount(p.getEstimatedRebateAmount());
        dto.setFinalApprovedAmount(p.getFinalApprovedAmount());
        dto.setPaidAmount(p.getPaidAmount());

        double approvedOrEst = p.getFinalApprovedAmount() > 0 ? p.getFinalApprovedAmount() : p.getEstimatedRebateAmount();
        dto.setRemainingPayoutAmount(Math.max(0.0, approvedOrEst - p.getPaidAmount()));

        if (program != null) {
            List<AgencyRebateTier> sortedTiers = tierRepository.findByProgramIdOrderByTierIndexAsc(program.getId());
            List<RebateTierDTO> tierDTOs = sortedTiers.stream().map(t -> {
                RebateTierDTO tDto = new RebateTierDTO();
                tDto.setId(t.getId());
                tDto.setTierIndex(t.getTierIndex());
                tDto.setMinThreshold(t.getMinThreshold());
                tDto.setMaxThreshold(t.getMaxThreshold());
                tDto.setRewardRate(t.getRewardRate());
                tDto.setBonusFixedAmount(t.getBonusFixedAmount());
                tDto.setTierLabel(t.getTierLabel());
                return tDto;
            }).collect(Collectors.toList());
            dto.setTiers(tierDTOs);

            double metricValue = program.getTargetMetric() == RebateTargetMetric.QUANTITY
                    ? (double) p.getEligibleQuantity()
                    : p.getEligibleRevenue();

            for (AgencyRebateTier tier : sortedTiers) {
                if (tier.getMinThreshold() != null && metricValue < tier.getMinThreshold()) {
                    dto.setNextTierLabel(tier.getTierLabel());
                    dto.setNextTierThreshold(tier.getMinThreshold());
                    dto.setNextTierRate(tier.getRewardRate());
                    break;
                }
            }
        }

        dto.setStatus(p.getStatus());
        dto.setUpdatedAt(p.getUpdatedAt());
        return dto;
    }
}
