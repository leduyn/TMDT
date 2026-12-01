package com.anhtin.tmdt.backend.modules.credit.service;

import com.anhtin.tmdt.backend.modules.agency.entity.Agency;
import com.anhtin.tmdt.backend.modules.agency.repository.AgencyRepository;
import com.anhtin.tmdt.backend.modules.credit.dto.CustomerCreditSettingDTO;
import com.anhtin.tmdt.backend.modules.credit.dto.CustomerCreditSettingRequest;
import com.anhtin.tmdt.backend.modules.credit.entity.AgentCredit;
import com.anhtin.tmdt.backend.modules.credit.entity.CreditSettingStatus;
import com.anhtin.tmdt.backend.modules.credit.entity.CustomerCreditSetting;
import com.anhtin.tmdt.backend.modules.credit.repository.AgentCreditRepository;
import com.anhtin.tmdt.backend.modules.credit.repository.CustomerCreditSettingRepository;
import org.apache.poi.ss.usermodel.*;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.InputStream;
import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

@Service
@Transactional
public class CustomerCreditSettingService {

    @Autowired
    private CustomerCreditSettingRepository settingRepository;

    @Autowired
    private AgencyRepository agencyRepository;

    @Autowired
    private AgentCreditRepository agentCreditRepository;

    @Autowired
    private com.anhtin.tmdt.backend.modules.notification.service.NotificationService notificationService;

    @Transactional(readOnly = true)
    public List<CustomerCreditSettingDTO> getAllSettings() {
        return settingRepository.findAll().stream()
                .map(CustomerCreditSettingDTO::fromEntity)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<CustomerCreditSettingDTO> getSettingsByAgency(Long agencyId) {
        return settingRepository.findByAgencyId(agencyId).stream()
                .map(CustomerCreditSettingDTO::fromEntity)
                .collect(Collectors.toList());
    }

    /**
     * Tạo mới một thiết lập công nợ ở trạng thái DRAFT
     */
    public CustomerCreditSettingDTO createDraftSetting(CustomerCreditSettingRequest req, String username) {
        validateSettingRequest(req);

        Agency agency = agencyRepository.findById(req.getAgencyId())
                .orElseThrow(() -> new RuntimeException("Không tìm thấy Khách hàng #" + req.getAgencyId()));

        CustomerCreditSetting s = new CustomerCreditSetting();
        s.setAgency(agency);
        s.setAgencyCode(agency.getCode());
        s.setAgencyName(agency.getName());
        s.setCreditLimit(req.getCreditLimit() != null ? req.getCreditLimit() : 0.0);
        s.setDebtTermDays(req.getDebtTermDays() != null ? req.getDebtTermDays() : 0);
        s.setEffectiveFrom(req.getEffectiveFrom() != null ? req.getEffectiveFrom() : LocalDateTime.now());
        s.setStatus(CreditSettingStatus.DRAFT);
        s.setNote(req.getNote());
        s.setCreatedBy(username);
        s.setUpdatedBy(username);

        CustomerCreditSetting saved = settingRepository.save(s);
        return CustomerCreditSettingDTO.fromEntity(saved);
    }

    /**
     * Tạo thiết lập công nợ hàng loạt cho nhiều khách hàng
     */
    public List<CustomerCreditSettingDTO> createBatchDraftSettings(List<CustomerCreditSettingRequest> requests, String username) {
        List<CustomerCreditSettingDTO> results = new ArrayList<>();
        for (CustomerCreditSettingRequest req : requests) {
            results.add(createDraftSetting(req, username));
        }
        return results;
    }

    /**
     * Import thiết lập công nợ từ file Excel (.xlsx) [STT | Mã KH* | Tên KH* | HMN | KHN]
     */
    public List<CustomerCreditSettingDTO> importSettingsFromExcel(
            MultipartFile file,
            LocalDateTime effectiveFrom,
            String note,
            String username
    ) {
        if (file == null || file.isEmpty()) {
            throw new RuntimeException("File Excel không được để trống");
        }

        List<CustomerCreditSettingRequest> parsedRequests = new ArrayList<>();
        Map<String, Agency> agencyCodeMap = agencyRepository.findAll().stream()
                .filter(a -> a.getCode() != null)
                .collect(Collectors.toMap(a -> a.getCode().trim().toUpperCase(), a -> a, (k1, k2) -> k1));

        Set<String> seenCodesInFile = new HashSet<>();

        try (InputStream is = file.getInputStream(); Workbook workbook = new XSSFWorkbook(is)) {
            Sheet sheet = workbook.getSheetAt(0);
            int rows = sheet.getPhysicalNumberOfRows();

            for (int r = 1; r < rows; r++) { // Bỏ qua header
                Row row = sheet.getRow(r);
                if (row == null) continue;

                Cell codeCell = row.getCell(1);
                if (codeCell == null) continue;
                String code = getCellValueAsString(codeCell).trim();
                if (code.isEmpty()) continue;

                if (!seenCodesInFile.add(code.toUpperCase())) {
                    throw new RuntimeException("Trùng mã KH trong file Excel: " + code);
                }

                Agency agency = agencyCodeMap.get(code.toUpperCase());
                if (agency == null) {
                    throw new RuntimeException("Mã KH không tồn tại trong hệ thống: " + code);
                }

                Cell nameCell = row.getCell(2);
                String name = nameCell != null ? getCellValueAsString(nameCell).trim() : "";
                if (!name.isEmpty() && !agency.getName().equalsIgnoreCase(name)) {
                    // Cảnh báo tên KH không khớp
                    // Tùy chọn chấp nhận nhưng ưu tiên tên chuẩn trên DB
                }

                Cell hmnCell = row.getCell(3);
                double hmn = hmnCell != null ? getCellValueAsDouble(hmnCell) : 0.0;

                Cell khnCell = row.getCell(4);
                int khn = khnCell != null ? (int) getCellValueAsDouble(khnCell) : 0;

                CustomerCreditSettingRequest req = new CustomerCreditSettingRequest();
                req.setAgencyId(agency.getId());
                req.setAgencyCode(agency.getCode());
                req.setAgencyName(agency.getName());
                req.setCreditLimit(hmn);
                req.setDebtTermDays(khn);
                req.setEffectiveFrom(effectiveFrom != null ? effectiveFrom : LocalDateTime.now());
                req.setNote(note);

                parsedRequests.add(req);
            }
        } catch (Exception e) {
            throw new RuntimeException("Lỗi đọc file Excel: " + e.getMessage(), e);
        }

        return createBatchDraftSettings(parsedRequests, username);
    }

    /**
     * Cập nhật thiết lập ở trạng thái DRAFT
     */
    public CustomerCreditSettingDTO updateDraftSetting(Long id, CustomerCreditSettingRequest req, String username) {
        CustomerCreditSetting s = settingRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy thiết lập #" + id));

        if (s.getStatus() != CreditSettingStatus.DRAFT) {
            throw new RuntimeException("Chỉ được điều chỉnh thiết lập ở trạng thái Nháp");
        }

        validateSettingRequest(req);

        s.setCreditLimit(req.getCreditLimit() != null ? req.getCreditLimit() : 0.0);
        s.setDebtTermDays(req.getDebtTermDays() != null ? req.getDebtTermDays() : 0);
        if (req.getEffectiveFrom() != null) s.setEffectiveFrom(req.getEffectiveFrom());
        if (req.getNote() != null) s.setNote(req.getNote());
        s.setUpdatedBy(username);

        CustomerCreditSetting saved = settingRepository.save(s);
        return CustomerCreditSettingDTO.fromEntity(saved);
    }

    /**
     * Xóa thiết lập (chỉ khi ở trạng thái DRAFT)
     */
    public void deleteDraftSettings(List<Long> ids) {
        for (Long id : ids) {
            CustomerCreditSetting s = settingRepository.findById(id).orElse(null);
            if (s != null && s.getStatus() == CreditSettingStatus.DRAFT) {
                settingRepository.delete(s);
            }
        }
    }

    /**
     * Hủy thiết lập (chỉ khi ở trạng thái PENDING_EFFECTIVE)
     */
    public void cancelPendingSettings(List<Long> ids) {
        for (Long id : ids) {
            CustomerCreditSetting s = settingRepository.findById(id).orElse(null);
            if (s != null && s.getStatus() == CreditSettingStatus.PENDING_EFFECTIVE) {
                s.setStatus(CreditSettingStatus.CANCELLED);
                settingRepository.save(s);
            }
        }
    }

    /**
     * Duyệt thiết lập công nợ (từ DRAFT -> ACTIVE hoặc PENDING_EFFECTIVE) [BR-CN-TL-013]
     */
    public void approveSettings(List<Long> ids, String username) {
        LocalDateTime now = LocalDateTime.now();

        for (Long id : ids) {
            CustomerCreditSetting s = settingRepository.findById(id)
                    .orElseThrow(() -> new RuntimeException("Không tìm thấy thiết lập #" + id));

            if (s.getStatus() != CreditSettingStatus.DRAFT) {
                continue;
            }

            // Kiểm tra trùng ngày áp dụng với thiết lập ở trạng thái Chờ áp dụng
            List<CustomerCreditSetting> duplicates = settingRepository.findDuplicateEffectiveDate(
                    s.getAgency().getId(), CreditSettingStatus.PENDING_EFFECTIVE, s.getEffectiveFrom()
            );
            if (!duplicates.isEmpty()) {
                throw new RuntimeException(String.format("Khách hàng [%s] có thiết lập trùng ngày áp dụng (%s)",
                        s.getAgencyCode(), s.getEffectiveFrom()));
            }

            if (!s.getEffectiveFrom().isAfter(now)) {
                // Ngày áp dụng <= thời điểm xác nhận: Chuyển sang Đang áp dụng ngay [BR-CN-TL-015]
                activateSetting(s, now, username);
            } else {
                // Ngày áp dụng > thời điểm xác nhận: Chuyển sang Chờ áp dụng [BR-CN-TL-016]
                s.setStatus(CreditSettingStatus.PENDING_EFFECTIVE);
                s.setUpdatedBy(username);
                settingRepository.save(s);
            }
        }
    }

    /**
     * Kích hoạt thiết lập công nợ sang ACTIVE và chuyển bản cũ sang INACTIVE
     */
    public void activateSetting(CustomerCreditSetting s, LocalDateTime now, String username) {
        // Tìm thiết lập Đang áp dụng trước đó của Khách hàng (nếu có)
        settingRepository.findFirstByAgencyIdAndStatusOrderByEffectiveFromDesc(s.getAgency().getId(), CreditSettingStatus.ACTIVE)
                .ifPresent(oldActive -> {
                    oldActive.setStatus(CreditSettingStatus.INACTIVE);
                    oldActive.setEffectiveTo(now);
                    oldActive.setUpdatedBy(username);
                    settingRepository.save(oldActive);
                });

        s.setStatus(CreditSettingStatus.ACTIVE);
        s.setEffectiveFrom(now); // Cập nhật theo thời điểm xác nhận [BR-CN-TL-015]
        s.setUpdatedBy(username);
        settingRepository.save(s);

        // Cập nhật thông tin vào AgentCredit
        AgentCredit credit = agentCreditRepository.findByAgencyId(s.getAgency().getId()).orElseGet(() -> {
            AgentCredit ac = new AgentCredit();
            ac.setAgency(s.getAgency());
            return ac;
        });
        credit.setCreditLimit(s.getCreditLimit());
        credit.setDebtTermDays(s.getDebtTermDays());
        agentCreditRepository.save(credit);

        if (s.getAgency() != null) {
            notificationService.publish(
                    com.anhtin.tmdt.backend.modules.notification.event.NotificationTriggerEvent.forAgency(
                            s.getAgency().getId(),
                            com.anhtin.tmdt.backend.modules.notification.entity.NotificationCategory.DEBT,
                            "CREDIT_LIMIT_UPDATED",
                            "Cập nhật hạn mức công nợ",
                            String.format("Hạn mức tín dụng mới của bạn là %,.0fđ với kỳ hạn thanh toán %d ngày.",
                                    s.getCreditLimit() != null ? s.getCreditLimit() : 0.0,
                                    s.getDebtTermDays() != null ? s.getDebtTermDays() : 0),
                            "CREDIT_LIMIT",
                            s.getId(),
                            "Debt"
                    )
            );
        }
    }

    /**
     * Scheduler chạy kích hoạt các thiết lập PENDING_EFFECTIVE khi đến ngày áp dụng
     */
    public void processScheduledActivations() {
        LocalDateTime now = LocalDateTime.now();
        List<CustomerCreditSetting> pendingToActivate = settingRepository.findPendingSettingsToActivate(now);
        for (CustomerCreditSetting s : pendingToActivate) {
            activateSetting(s, now, "SYSTEM_SCHEDULER");
        }
    }

    private void validateSettingRequest(CustomerCreditSettingRequest req) {
        if (req.getDebtTermDays() != null && req.getDebtTermDays() < 0) {
            throw new RuntimeException("Kỳ hạn nợ phải >= 0");
        }
        if (req.getCreditLimit() != null && req.getCreditLimit() < 0) {
            throw new RuntimeException("Hạn mức nợ phải >= 0");
        }
        // Nếu KHN = 0 thì mặc định HMN = 0. Nhập HMN > 0 thì cảnh báo không hợp lệ [BR-CN-TL-003]
        if (req.getDebtTermDays() != null && req.getDebtTermDays() == 0) {
            if (req.getCreditLimit() != null && req.getCreditLimit() > 0) {
                throw new RuntimeException("Kỳ hạn nợ = 0 thì Hạn mức nợ bắt buộc phải bằng 0");
            }
            req.setCreditLimit(0.0);
        }
    }

    private String getCellValueAsString(Cell cell) {
        if (cell == null) return "";
        return switch (cell.getCellType()) {
            case STRING -> cell.getStringCellValue();
            case NUMERIC -> String.valueOf((long) cell.getNumericCellValue());
            case BOOLEAN -> String.valueOf(cell.getBooleanCellValue());
            default -> "";
        };
    }

    private double getCellValueAsDouble(Cell cell) {
        if (cell == null) return 0.0;
        return switch (cell.getCellType()) {
            case NUMERIC -> cell.getNumericCellValue();
            case STRING -> {
                try {
                    yield Double.parseDouble(cell.getStringCellValue().trim().replace(",", ""));
                } catch (Exception e) {
                    yield 0.0;
                }
            }
            default -> 0.0;
        };
    }
}

