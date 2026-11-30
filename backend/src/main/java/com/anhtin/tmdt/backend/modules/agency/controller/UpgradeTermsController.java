package com.anhtin.tmdt.backend.modules.agency.controller;

import com.anhtin.tmdt.backend.modules.common.entity.SystemConfig;
import com.anhtin.tmdt.backend.modules.common.repository.SystemConfigRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api")
@CrossOrigin(origins = "*")
public class UpgradeTermsController {

    private static final String TERMS_KEY = "customer_upgrade_terms";
    private static final String TERMS_VERSION_KEY = "customer_upgrade_terms_version";
    private static final String DOWNGRADE_TERMS_KEY = "customer_downgrade_terms";
    private static final String DOWNGRADE_TERMS_VERSION_KEY = "customer_downgrade_terms_version";

    private static final String DEFAULT_UPGRADE_TERMS =
            "ĐIỀU KHOẢN NÂNG CẤP TÀI KHOẢN LÊN KHÁCH SỈ (WHOLESALE)\n\n" +
            "1. Đối tượng áp dụng: Đại lý / Khách hàng có nhu cầu mua sỉ, phân phối sản phẩm hoặc đặt hàng thay cho Người mua.\n" +
            "2. Quyền lợi: Được áp dụng bảng giá sỉ theo chính sách hiện hành, xét hạn mức công nợ / Tiền bảo lãnh (TBL), tham gia chương trình Chiết khấu doanh số & Ưu đãi kích hoạt dành cho Khách sỉ.\n" +
            "3. Trách nhiệm: Tuân thủ chính sách giá bán, thanh toán công nợ đúng hạn và cung cấp thông tin kinh doanh chính xác.\n" +
            "4. Hiệu lực: Chuyển đổi có hiệu lực ngay sau khi Công ty phê duyệt yêu cầu.";

    private static final String DEFAULT_DOWNGRADE_TERMS =
            "ĐIỀU KHOẢN CHUYỂN ĐỔI TỪ KHÁCH SỈ VỀ KHÁCH LẺ (RETAIL)\n\n" +
            "1. Cấn trừ công nợ & Tiền bảo lãnh (TBL): Khi Công ty xét duyệt chuyển về Khách lẻ, hệ thống sẽ tự động sử dụng số dư Tiền bảo lãnh (TBL) để cấn trừ hết toàn bộ công nợ chưa thanh toán. Công ty chỉ xác nhận phê duyệt khi toàn bộ công nợ đã được cấn trừ / tất toán về 0đ.\n" +
            "2. Chính sách giá & Đặt hàng: Sau khi chuyển về Khách lẻ, các đơn hàng mới sẽ áp dụng bảng giá Khách lẻ và không sử dụng tính năng đặt hàng thay Người mua (Tôi bán).\n" +
            "3. Chiết khấu & Ưu đãi sỉ: Các chương trình chỉ áp dụng cho Khách sỉ sẽ ngừng tích lũy đơn mới kể từ thời điểm chuyển đổi (thành tích đã tích lũy trước đó vẫn được bảo lưu để quyết toán).\n" +
            "4. Tài khoản nhân viên: Các tài khoản nhân viên thuộc đại lý vẫn được giữ nguyên hoạt động bình thường.\n" +
            "5. Đơn hàng đang xử lý: Các đơn hàng đã tạo trước thời điểm chuyển đổi vẫn giữ nguyên giá và điều kiện thanh toán ban đầu.";

    @Autowired
    private SystemConfigRepository systemConfigRepository;

    @GetMapping("/terms/customer-upgrade")
    public ResponseEntity<?> getTerms() {
        SystemConfig content = systemConfigRepository.findByKey(TERMS_KEY).orElse(null);
        SystemConfig version = systemConfigRepository.findByKey(TERMS_VERSION_KEY).orElse(null);
        String text = (content != null && content.getValue() != null && !content.getValue().isBlank())
                ? content.getValue()
                : DEFAULT_UPGRADE_TERMS;
        return ResponseEntity.ok(Map.of(
            "content", text,
            "version", version != null ? version.getValue() : "1"
        ));
    }

    @PutMapping("/admin/terms/customer-upgrade")
    @PreAuthorize("hasAnyRole('COMPANY', 'ADMIN')")
    public ResponseEntity<?> updateTerms(@RequestBody Map<String, String> body) {
        return saveTermsInternal(TERMS_KEY, TERMS_VERSION_KEY, body.get("content"));
    }

    @GetMapping("/terms/customer-downgrade")
    public ResponseEntity<?> getDowngradeTerms() {
        SystemConfig content = systemConfigRepository.findByKey(DOWNGRADE_TERMS_KEY).orElse(null);
        SystemConfig version = systemConfigRepository.findByKey(DOWNGRADE_TERMS_VERSION_KEY).orElse(null);
        String text = (content != null && content.getValue() != null && !content.getValue().isBlank())
                ? content.getValue()
                : DEFAULT_DOWNGRADE_TERMS;
        return ResponseEntity.ok(Map.of(
            "content", text,
            "version", version != null ? version.getValue() : "1"
        ));
    }

    @PutMapping("/admin/terms/customer-downgrade")
    @PreAuthorize("hasAnyRole('COMPANY', 'ADMIN')")
    public ResponseEntity<?> updateDowngradeTerms(@RequestBody Map<String, String> body) {
        return saveTermsInternal(DOWNGRADE_TERMS_KEY, DOWNGRADE_TERMS_VERSION_KEY, body.get("content"));
    }

    private ResponseEntity<?> saveTermsInternal(String contentKey, String versionKey, String content) {
        if (content == null) {
            return ResponseEntity.badRequest().body(Map.of("message", "Content is required"));
        }

        SystemConfig config = systemConfigRepository.findByKey(contentKey)
                .orElseGet(() -> {
                    SystemConfig c = new SystemConfig();
                    c.setKey(contentKey);
                    return c;
                });
        config.setValue(content);
        systemConfigRepository.save(config);

        SystemConfig verConfig = systemConfigRepository.findByKey(versionKey)
                .orElseGet(() -> {
                    SystemConfig c = new SystemConfig();
                    c.setKey(versionKey);
                    c.setValue("1");
                    return c;
                });
        int currentVer = Integer.parseInt(verConfig.getValue());
        verConfig.setValue(String.valueOf(currentVer + 1));
        systemConfigRepository.save(verConfig);

        return ResponseEntity.ok(Map.of("message", "Đã lưu điều khoản", "version", currentVer + 1));
    }
}