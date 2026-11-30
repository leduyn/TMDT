package com.anhtin.tmdt.backend.modules.activationincentive.service;

import com.anhtin.tmdt.backend.modules.activationincentive.dto.ProgramRequestDTO;
import com.anhtin.tmdt.backend.modules.activationincentive.dto.ProgramResponseDTO;
import com.anhtin.tmdt.backend.modules.activationincentive.entity.ActivationIncentiveHistory;
import com.anhtin.tmdt.backend.modules.activationincentive.entity.ActivationIncentiveProgram;
import com.anhtin.tmdt.backend.modules.activationincentive.entity.ProgramStatus;
import com.anhtin.tmdt.backend.modules.activationincentive.repository.ActivationIncentiveHistoryRepository;
import com.anhtin.tmdt.backend.modules.activationincentive.repository.ActivationIncentiveParticipantRepository;
import com.anhtin.tmdt.backend.modules.activationincentive.repository.ActivationIncentiveProgramRepository;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

@Service
@SuppressWarnings("null")
public class ActivationIncentiveProgramService {

    @Autowired
    private ActivationIncentiveProgramRepository programRepository;

    @Autowired
    private ActivationIncentiveHistoryRepository historyRepository;

    @Autowired
    private ActivationIncentiveParticipantRepository participantRepository;

    @Autowired
    private ObjectMapper objectMapper;

    /**
     * Tự động sinh mã chương trình KICHHOAT_xxxx
     */
    public synchronized String generateNextCode() {
        long count = programRepository.countTotalPrograms() + 1;
        String code = String.format("KICHHOAT_%04d", count);
        while (programRepository.findByCode(code).isPresent()) {
            count++;
            code = String.format("KICHHOAT_%04d", count);
        }
        return code;
    }

    public List<ProgramResponseDTO> getAllPrograms() {
        return programRepository.findAll().stream()
                .map(this::toResponseDTO)
                .collect(Collectors.toList());
    }

    public ProgramResponseDTO getProgramById(Long id) {
        ActivationIncentiveProgram p = programRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy chương trình ưu đãi kích hoạt ID: " + id));
        return toResponseDTO(p);
    }

    @Transactional
    public ProgramResponseDTO createProgram(ProgramRequestDTO req, Long userId) {
        validateProgramRequest(req, true);

        ActivationIncentiveProgram p = new ActivationIncentiveProgram();
        p.setCode(generateNextCode());
        p.setName(req.getName().trim());
        p.setAppDisplayName(req.getAppDisplayName().trim());
        p.setCustomerType("WHOLESALE");
        p.setStartDate(req.getStartDate());
        p.setEndDate(req.getEndDate());
        p.setDescription(req.getDescription());
        p.setEvaluationDays(req.getEvaluationDays());
        p.setMinOrders(req.getMinOrders());
        p.setRewardRate(req.getRewardRate());
        p.setMaxRewardAmount(req.getMaxRewardAmount());
        p.setStatus(ProgramStatus.DRAFT);
        p.setCreatedBy(userId);

        if (req.getRegionIds() != null) p.setRegionIds(req.getRegionIds());
        if (req.getProvinceNames() != null) p.setProvinceNames(req.getProvinceNames());
        if (req.getExcludedAgencyIds() != null) p.setExcludedAgencyIds(req.getExcludedAgencyIds());

        ActivationIncentiveProgram saved = programRepository.save(p);
        saveHistorySnapshot(saved, 1, req.getNotes(), "Tạo mới chương trình ở trạng thái Nháp");

        return toResponseDTO(saved);
    }

    @Transactional
    public ProgramResponseDTO updateProgram(Long id, ProgramRequestDTO req, Long userId) {
        ActivationIncentiveProgram p = programRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy chương trình: " + id));

        validateProgramRequest(req, false);

        LocalDateTime now = LocalDateTime.now();
        int nextVersion = historyRepository.findByProgramIdOrderByVersionNumberDesc(id).size() + 1;

        if (p.getStatus() == ProgramStatus.DRAFT) {
            // Nháp: Cho phép sửa tất cả
            applyRequestToEntity(p, req);
            saveHistorySnapshot(p, nextVersion, req.getNotes(), "Điều chỉnh khi ở trạng thái Nháp");
        } else if (p.getStatus() == ProgramStatus.ACTIVATED) {
            // Đã kích hoạt:
            applyRequestToEntity(p, req);
            if (req.getStartDate() != null && !req.getStartDate().isAfter(now)) {
                p.setStartDate(now);
                p.setStatus(ProgramStatus.RUNNING);
            }
            saveHistorySnapshot(p, nextVersion, req.getNotes(), "Điều chỉnh khi ở trạng thái Đã kích hoạt");
        } else if (p.getStatus() == ProgramStatus.RUNNING) {
            // Đang chạy:
            applyRequestToEntity(p, req);
            if (req.getStartDate() == null || !req.getStartDate().isAfter(now)) {
                p.setStartDate(now);
            }
            saveHistorySnapshot(p, nextVersion, req.getNotes(), "Điều chỉnh khi ở trạng thái Đang chạy");
        } else {
            throw new RuntimeException("Không thể điều chỉnh chương trình ở trạng thái: " + p.getStatus());
        }

        p.setUpdatedAt(now);
        ActivationIncentiveProgram updated = programRepository.save(p);
        return toResponseDTO(updated);
    }

    @Transactional
    public ProgramResponseDTO activateProgram(Long id) {
        ActivationIncentiveProgram p = programRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy chương trình: " + id));

        if (p.getStatus() != ProgramStatus.DRAFT) {
            throw new RuntimeException("Chỉ có thể kích hoạt chương trình ở trạng thái Nháp");
        }

        LocalDateTime now = LocalDateTime.now();
        if (p.getEndDate() != null && !p.getEndDate().isAfter(now)) {
            throw new RuntimeException("Thời gian tham gia không hợp lệ: Thời gian đến phải lớn hơn thời điểm kích hoạt");
        }

        if (!p.getStartDate().isAfter(now)) {
            p.setStartDate(now);
            p.setStatus(ProgramStatus.RUNNING);
        } else {
            p.setStatus(ProgramStatus.ACTIVATED);
        }

        p.setUpdatedAt(now);
        return toResponseDTO(programRepository.save(p));
    }

    @Transactional
    public ProgramResponseDTO cancelProgram(Long id) {
        ActivationIncentiveProgram p = programRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy chương trình: " + id));

        if (p.getStatus() != ProgramStatus.ACTIVATED) {
            throw new RuntimeException("Chỉ có thể hủy chương trình ở trạng thái Đã kích hoạt");
        }

        p.setStatus(ProgramStatus.CANCELLED);
        p.setUpdatedAt(LocalDateTime.now());
        return toResponseDTO(programRepository.save(p));
    }

    @Transactional
    public ProgramResponseDTO stopProgram(Long id) {
        ActivationIncentiveProgram p = programRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy chương trình: " + id));

        if (p.getStatus() != ProgramStatus.RUNNING) {
            throw new RuntimeException("Chỉ có thể dừng chương trình ở trạng thái Đang chạy");
        }

        LocalDateTime now = LocalDateTime.now();
        p.setStatus(ProgramStatus.STOPPED);
        p.setEndDate(now);
        p.setUpdatedAt(now);
        return toResponseDTO(programRepository.save(p));
    }

    @Transactional
    public ProgramResponseDTO duplicateProgram(Long id, Long userId) {
        ActivationIncentiveProgram source = programRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy chương trình: " + id));

        ActivationIncentiveProgram copy = new ActivationIncentiveProgram();
        copy.setCode(generateNextCode());
        copy.setName("Bản sao - " + source.getName());
        copy.setAppDisplayName(source.getAppDisplayName());
        copy.setCustomerType(source.getCustomerType());
        copy.setStartDate(LocalDateTime.now());
        copy.setEndDate(source.getEndDate());
        copy.setDescription(source.getDescription());
        copy.setEvaluationDays(source.getEvaluationDays());
        copy.setMinOrders(source.getMinOrders());
        copy.setRewardRate(source.getRewardRate());
        copy.setMaxRewardAmount(source.getMaxRewardAmount());
        copy.setStatus(ProgramStatus.DRAFT);
        copy.setCreatedBy(userId);

        copy.setRegionIds(new java.util.ArrayList<>(source.getRegionIds()));
        copy.setProvinceNames(new java.util.ArrayList<>(source.getProvinceNames()));
        copy.setExcludedAgencyIds(new java.util.ArrayList<>(source.getExcludedAgencyIds()));

        ActivationIncentiveProgram saved = programRepository.save(copy);
        saveHistorySnapshot(saved, 1, "Nhân bản từ chương trình: " + source.getCode(), "Tạo mới từ nhân bản");

        return toResponseDTO(saved);
    }

    @Transactional
    public void deleteProgram(Long id) {
        ActivationIncentiveProgram p = programRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy chương trình: " + id));

        if (p.getStatus() != ProgramStatus.DRAFT) {
            throw new RuntimeException("Chỉ có thể xóa chương trình ở trạng thái Nháp");
        }

        programRepository.delete(p);
    }

    public List<ActivationIncentiveHistory> getProgramHistories(Long id) {
        return historyRepository.findByProgramIdOrderByVersionNumberDesc(id);
    }

    private void applyRequestToEntity(ActivationIncentiveProgram p, ProgramRequestDTO req) {
        p.setName(req.getName().trim());
        p.setAppDisplayName(req.getAppDisplayName().trim());
        p.setDescription(req.getDescription());
        p.setEvaluationDays(req.getEvaluationDays());
        p.setMinOrders(req.getMinOrders());
        p.setRewardRate(req.getRewardRate());
        p.setMaxRewardAmount(req.getMaxRewardAmount());
        if (req.getStartDate() != null) p.setStartDate(req.getStartDate());
        p.setEndDate(req.getEndDate());

        if (req.getRegionIds() != null) p.setRegionIds(req.getRegionIds());
        if (req.getProvinceNames() != null) p.setProvinceNames(req.getProvinceNames());
        if (req.getExcludedAgencyIds() != null) p.setExcludedAgencyIds(req.getExcludedAgencyIds());
    }

    private void validateProgramRequest(ProgramRequestDTO req, boolean isNew) {
        if (req.getName() == null || req.getName().trim().isEmpty()) {
            throw new RuntimeException("Tên chương trình không được để trống");
        }
        if (req.getAppDisplayName() == null || req.getAppDisplayName().trim().isEmpty()) {
            throw new RuntimeException("Tên hiển thị App không được để trống");
        }
        if (req.getStartDate() == null) {
            throw new RuntimeException("Thời gian tham gia từ ngày không được để trống");
        }
        if (req.getEndDate() != null && !req.getEndDate().isAfter(req.getStartDate())) {
            throw new RuntimeException("Thời gian đến phải lớn hơn thời gian từ");
        }
        if (req.getEvaluationDays() == null || req.getEvaluationDays() <= 0) {
            throw new RuntimeException("Số ngày xét [n] phải là số nguyên dương");
        }
        if (req.getMinOrders() == null || req.getMinOrders() <= 0) {
            throw new RuntimeException("Số đơn tối thiểu [m] phải là số nguyên dương");
        }
        if (req.getRewardRate() == null || req.getRewardRate() <= 0) {
            throw new RuntimeException("Tỷ lệ ưu đãi (%) phải lớn hơn 0");
        }
    }

    private void saveHistorySnapshot(ActivationIncentiveProgram p, int version, String notes, String statusDesc) {
        try {
            ActivationIncentiveHistory h = new ActivationIncentiveHistory();
            h.setProgram(p);
            h.setVersionNumber(version);
            h.setEffectiveFrom(p.getStartDate());
            h.setEffectiveTo(p.getEndDate());
            h.setNotes(notes != null ? notes : statusDesc);
            h.setProgramStatus(p.getStatus().name());
            h.setSnapshotJson(objectMapper.writeValueAsString(toResponseDTO(p)));
            historyRepository.save(h);
        } catch (Exception e) {
            // Ignored if JSON serialization fails
        }
    }

    public ProgramResponseDTO toResponseDTO(ActivationIncentiveProgram p) {
        ProgramResponseDTO dto = new ProgramResponseDTO();
        dto.setId(p.getId());
        dto.setCode(p.getCode());
        dto.setName(p.getName());
        dto.setAppDisplayName(p.getAppDisplayName());
        dto.setCustomerType(p.getCustomerType());
        dto.setStartDate(p.getStartDate());
        dto.setEndDate(p.getEndDate());
        dto.setDescription(p.getDescription());
        dto.setStatus(p.getStatus());
        dto.setEvaluationDays(p.getEvaluationDays());
        dto.setMinOrders(p.getMinOrders());
        dto.setRewardRate(p.getRewardRate());
        dto.setMaxRewardAmount(p.getMaxRewardAmount());
        dto.setRegionIds(p.getRegionIds());
        dto.setProvinceNames(p.getProvinceNames());
        dto.setExcludedAgencyIds(p.getExcludedAgencyIds());
        dto.setCreatedAt(p.getCreatedAt());
        dto.setUpdatedAt(p.getUpdatedAt());

        dto.setActiveParticipantsCount(participantRepository.countActiveByProgramId(p.getId()));
        dto.setExpiredParticipantsCount(participantRepository.countExpiredByProgramId(p.getId()));
        return dto;
    }
}
