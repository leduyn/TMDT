package com.anhtin.tmdt.backend.modules.agency.controller;

import com.anhtin.tmdt.backend.modules.agency.dto.AgencyStaffDTO;
import com.anhtin.tmdt.backend.modules.agency.dto.CreateAgencyStaffRequest;
import com.anhtin.tmdt.backend.modules.agency.dto.UpdateAgencyStaffRequest;
import com.anhtin.tmdt.backend.modules.agency.entity.Agency;
import com.anhtin.tmdt.backend.modules.agency.entity.AgencyStaff;
import com.anhtin.tmdt.backend.modules.agency.repository.AgencyRepository;
import com.anhtin.tmdt.backend.modules.agency.repository.AgencyStaffRepository;
import com.anhtin.tmdt.backend.modules.common.dto.MessageResponse;
import com.anhtin.tmdt.backend.security.services.AgencyStaffUserDetails;
import com.anhtin.tmdt.backend.security.services.AgencyUserDetails;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.stream.Collectors;

@CrossOrigin(origins = "*", maxAge = 3600)
@RestController
@RequestMapping("/api/agency-staff")
@SuppressWarnings("null")
public class AgencyStaffController {

    @Autowired
    private AgencyStaffRepository agencyStaffRepository;

    @Autowired
    private AgencyRepository agencyRepository;

    @Autowired
    private PasswordEncoder encoder;

    private Long resolveAgencyId(Authentication auth) {
        if (auth == null) return null;
        Object principal = auth.getPrincipal();
        if (principal instanceof AgencyUserDetails) {
            return ((AgencyUserDetails) principal).getId();
        } else if (principal instanceof AgencyStaffUserDetails) {
            return ((AgencyStaffUserDetails) principal).getAgencyId();
        }
        return null;
    }

    private boolean isStaff(Authentication auth) {
        return auth != null && auth.getPrincipal() instanceof AgencyStaffUserDetails;
    }

    private boolean isAgencyMaster(Authentication auth) {
        return auth != null && auth.getPrincipal() instanceof AgencyUserDetails;
    }

    private Long resolveUserId(Authentication auth) {
        if (auth == null) return null;
        Object principal = auth.getPrincipal();
        if (principal instanceof AgencyStaffUserDetails) {
            return ((AgencyStaffUserDetails) principal).getId();
        } else if (principal instanceof AgencyUserDetails) {
            return ((AgencyUserDetails) principal).getId();
        }
        return null;
    }

    @GetMapping("/me")
    @PreAuthorize("hasRole('AGENCY')")
    public ResponseEntity<?> getMyStaffInfo(Authentication authentication) {
        if (!isStaff(authentication)) {
            return ResponseEntity.badRequest().body(new MessageResponse("Tài khoản không phải nhân viên"));
        }
        Long staffId = resolveUserId(authentication);
        AgencyStaff staff = agencyStaffRepository.findById(staffId).orElse(null);
        if (staff == null) {
            return ResponseEntity.badRequest().body(new MessageResponse("Không tìm thấy tài khoản"));
        }
        return ResponseEntity.ok(new AgencyStaffDTO(staff));
    }

    @GetMapping
    @PreAuthorize("hasRole('COMPANY') or hasRole('ADMIN')")
    public ResponseEntity<List<AgencyStaffDTO>> getAllStaff(@RequestParam(required = false) Long agencyId) {
        List<AgencyStaff> staffList = agencyId != null
                ? agencyStaffRepository.findByAgencyIdOrderByCreatedAtDesc(agencyId)
                : agencyStaffRepository.findAll();
        return ResponseEntity.ok(staffList.stream().map(AgencyStaffDTO::new).collect(Collectors.toList()));
    }

    @GetMapping("/by-agency/{agencyId}")
    @PreAuthorize("hasRole('COMPANY') or hasRole('ADMIN') or hasRole('AGENCY')")
    public ResponseEntity<?> getStaffByAgency(@PathVariable Long agencyId, Authentication authentication) {
        if (isStaff(authentication)) {
            return ResponseEntity.status(org.springframework.http.HttpStatus.FORBIDDEN)
                    .body(new MessageResponse("Nhân viên không có quyền quản lý tài khoản"));
        }
        if (isAgencyMaster(authentication) && !agencyId.equals(resolveAgencyId(authentication))) {
            return ResponseEntity.status(org.springframework.http.HttpStatus.FORBIDDEN)
                    .body(new MessageResponse("Không có quyền truy cập"));
        }
        List<AgencyStaff> staffList = agencyStaffRepository.findByAgencyIdOrderByCreatedAtDesc(agencyId);
        return ResponseEntity.ok(staffList.stream().map(AgencyStaffDTO::new).collect(Collectors.toList()));
    }

    @PostMapping
    @PreAuthorize("hasRole('COMPANY') or hasRole('ADMIN') or hasRole('AGENCY')")
    public ResponseEntity<?> createStaff(@Valid @RequestBody CreateAgencyStaffRequest request, Authentication authentication) {
        if (isStaff(authentication)) {
            return ResponseEntity.status(org.springframework.http.HttpStatus.FORBIDDEN)
                    .body(new MessageResponse("Nhân viên không có quyền tạo tài khoản"));
        }

        Long agencyId = request.getAgencyId();
        if (isAgencyMaster(authentication)) {
            agencyId = resolveAgencyId(authentication);
        }
        if (agencyId == null) {
            return ResponseEntity.badRequest().body(new MessageResponse("Thiếu agencyId"));
        }

        Agency agency = agencyRepository.findById(agencyId).orElse(null);
        if (agency == null) {
            return ResponseEntity.badRequest().body(new MessageResponse("Đại lý không tồn tại"));
        }

        if (agencyStaffRepository.existsByPhone(request.getPhone())) {
            return ResponseEntity.badRequest().body(new MessageResponse("Số điện thoại đã được sử dụng!"));
        }
        if (agencyRepository.existsByPhone(request.getPhone())) {
            return ResponseEntity.badRequest().body(new MessageResponse("Số điện thoại đã được sử dụng!"));
        }

        AgencyStaff staff = new AgencyStaff();
        staff.setAgency(agency);
        staff.setFullName(request.getFullName());
        staff.setPhone(request.getPhone());
        staff.setPassword(encoder.encode(request.getPassword()));
        staff.setCanCreateOrder(request.isCanCreateOrder());
        staff.setCanViewPrices(request.isCanViewPrices());
        staff.setCanViewPromotions(request.isCanViewPromotions());
        staff.setActive(true);
        agencyStaffRepository.save(staff);

        return ResponseEntity.ok(new AgencyStaffDTO(staff));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('COMPANY') or hasRole('ADMIN') or hasRole('AGENCY')")
    public ResponseEntity<?> updateStaff(@PathVariable Long id, @Valid @RequestBody UpdateAgencyStaffRequest request, Authentication authentication) {
        if (isStaff(authentication)) {
            return ResponseEntity.status(org.springframework.http.HttpStatus.FORBIDDEN)
                    .body(new MessageResponse("Nhân viên không có quyền quản lý tài khoản"));
        }

        AgencyStaff staff = agencyStaffRepository.findById(id).orElse(null);
        if (staff == null) {
            return ResponseEntity.badRequest().body(new MessageResponse("Không tìm thấy tài khoản"));
        }

        if (isAgencyMaster(authentication) && !staff.getAgency().getId().equals(resolveAgencyId(authentication))) {
            return ResponseEntity.status(org.springframework.http.HttpStatus.FORBIDDEN)
                    .body(new MessageResponse("Không có quyền truy cập"));
        }

        if (!staff.getPhone().equals(request.getPhone())) {
            if (agencyStaffRepository.existsByPhoneAndIdNot(request.getPhone(), id)) {
                return ResponseEntity.badRequest().body(new MessageResponse("Số điện thoại đã được sử dụng!"));
            }
            if (agencyRepository.existsByPhone(request.getPhone())) {
                return ResponseEntity.badRequest().body(new MessageResponse("Số điện thoại đã được sử dụng!"));
            }
        }

        staff.setFullName(request.getFullName());
        staff.setPhone(request.getPhone());
        if (request.getPassword() != null && !request.getPassword().isEmpty()) {
            staff.setPassword(encoder.encode(request.getPassword()));
        }
        if (request.getActive() != null) {
            staff.setActive(request.getActive());
        }
        if (request.getCanCreateOrder() != null) {
            staff.setCanCreateOrder(request.getCanCreateOrder());
        }
        if (request.getCanViewPrices() != null) {
            staff.setCanViewPrices(request.getCanViewPrices());
        }
        if (request.getCanViewPromotions() != null) {
            staff.setCanViewPromotions(request.getCanViewPromotions());
        }
        agencyStaffRepository.save(staff);

        return ResponseEntity.ok(new AgencyStaffDTO(staff));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('COMPANY') or hasRole('ADMIN') or hasRole('AGENCY')")
    public ResponseEntity<?> deleteStaff(@PathVariable Long id, Authentication authentication) {
        if (isStaff(authentication)) {
            return ResponseEntity.status(org.springframework.http.HttpStatus.FORBIDDEN)
                    .body(new MessageResponse("Nhân viên không có quyền quản lý tài khoản"));
        }

        AgencyStaff staff = agencyStaffRepository.findById(id).orElse(null);
        if (staff == null) {
            return ResponseEntity.badRequest().body(new MessageResponse("Không tìm thấy tài khoản"));
        }

        if (isAgencyMaster(authentication) && !staff.getAgency().getId().equals(resolveAgencyId(authentication))) {
            return ResponseEntity.status(org.springframework.http.HttpStatus.FORBIDDEN)
                    .body(new MessageResponse("Không có quyền truy cập"));
        }

        agencyStaffRepository.delete(staff);
        return ResponseEntity.ok(new MessageResponse("Đã xóa tài khoản"));
    }
}
