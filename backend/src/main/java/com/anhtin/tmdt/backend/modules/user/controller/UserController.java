package com.anhtin.tmdt.backend.modules.user.controller;

import com.anhtin.tmdt.backend.modules.user.dto.UserDTO;
import com.anhtin.tmdt.backend.modules.user.dto.UserProfileRequest;
import com.anhtin.tmdt.backend.modules.user.service.UserService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/users")
@CrossOrigin(origins = "*")
public class UserController {

    @Autowired
    private UserService userService;

    @Autowired
    private com.anhtin.tmdt.backend.modules.agency.repository.AgencyRepository agencyRepository;

    @GetMapping("/me")
    @PreAuthorize("isAuthenticated()")
    public UserDTO getMyProfile() {
        org.springframework.security.core.Authentication auth = org.springframework.security.core.context.SecurityContextHolder
                .getContext().getAuthentication();
        if (auth.getPrincipal() instanceof com.anhtin.tmdt.backend.security.services.UserDetailsImpl) {
            com.anhtin.tmdt.backend.security.services.UserDetailsImpl userDetails =
                    (com.anhtin.tmdt.backend.security.services.UserDetailsImpl) auth.getPrincipal();
            return userService.getUserById(userDetails.getId());
        } else if (auth.getPrincipal() instanceof com.anhtin.tmdt.backend.security.services.AgencyUserDetails) {
            com.anhtin.tmdt.backend.security.services.AgencyUserDetails agencyDetails =
                    (com.anhtin.tmdt.backend.security.services.AgencyUserDetails) auth.getPrincipal();
            com.anhtin.tmdt.backend.modules.agency.entity.Agency agency = agencyRepository.findById(agencyDetails.getId())
                    .orElseThrow(() -> new RuntimeException("Không tìm thấy thông tin đại lý"));
            return convertAgencyToUserDTO(agency);
        } else if (auth.getPrincipal() instanceof com.anhtin.tmdt.backend.security.services.AgencyStaffUserDetails) {
            com.anhtin.tmdt.backend.security.services.AgencyStaffUserDetails staffDetails =
                    (com.anhtin.tmdt.backend.security.services.AgencyStaffUserDetails) auth.getPrincipal();
            com.anhtin.tmdt.backend.modules.agency.entity.Agency agency = agencyRepository.findById(staffDetails.getAgencyId())
                    .orElseThrow(() -> new RuntimeException("Không tìm thấy thông tin đại lý"));
            UserDTO dto = convertAgencyToUserDTO(agency);
            dto.setUsername(staffDetails.getPhone());
            dto.setPhone(staffDetails.getPhone());
            dto.setOrganizationName(staffDetails.getFullName() + " (" + agency.getName() + ")");
            return dto;
        }
        throw new RuntimeException("Không tìm thấy thông tin người dùng");
    }

    private UserDTO convertAgencyToUserDTO(com.anhtin.tmdt.backend.modules.agency.entity.Agency agency) {
        UserDTO dto = new UserDTO();
        dto.setId(agency.getId());
        dto.setUsername(agency.getPhone() != null ? agency.getPhone() : agency.getCode());
        dto.setEmail(agency.getEmail());
        dto.setPhone(agency.getPhone());
        dto.setActive(agency.isActive());
        dto.setOrganizationName(agency.getName());
        dto.setTaxCode(agency.getTaxCode());
        dto.setShippingAddress(agency.getShippingAddress());
        dto.setBillingAddress(agency.getBillingAddress());
        dto.setAgencyId(agency.getId());
        dto.setAvatarUrl(agency.getAvatarUrl());
        dto.setRole(com.anhtin.tmdt.backend.modules.user.entity.Role.AGENCY);
        if (agency.getCreatedAt() != null) {
            dto.setCreatedAt(agency.getCreatedAt());
        }
        return dto;
    }

    @GetMapping("/all")
    @PreAuthorize("hasRole('COMPANY')")
    public List<UserDTO> getAllUsers() {
        return userService.getAllUsers();
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('COMPANY', 'AGENCY')")
    public UserDTO getUserById(@PathVariable Long id) {
        return userService.getUserById(id);
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('COMPANY')")
    public void deleteUser(@PathVariable Long id) {
        userService.deleteUser(id);
    }

    @PutMapping("/profile")
    @PreAuthorize("isAuthenticated()")
    public UserDTO updateProfile(@RequestBody UserProfileRequest request) {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth.getPrincipal() instanceof com.anhtin.tmdt.backend.security.services.UserDetailsImpl) {
            com.anhtin.tmdt.backend.security.services.UserDetailsImpl userDetails =
                    (com.anhtin.tmdt.backend.security.services.UserDetailsImpl) auth.getPrincipal();
            return userService.updateProfile(userDetails.getId(), request);
        } else if (auth.getPrincipal() instanceof com.anhtin.tmdt.backend.security.services.AgencyUserDetails) {
            com.anhtin.tmdt.backend.security.services.AgencyUserDetails agencyDetails =
                    (com.anhtin.tmdt.backend.security.services.AgencyUserDetails) auth.getPrincipal();
            com.anhtin.tmdt.backend.modules.agency.entity.Agency agency = agencyRepository.findById(agencyDetails.getId())
                    .orElseThrow(() -> new RuntimeException("Không tìm thấy thông tin đại lý"));
            if (request.getAvatarUrl() != null) agency.setAvatarUrl(request.getAvatarUrl());
            if (request.getEmail() != null) agency.setEmail(request.getEmail());
            if (request.getPhone() != null) agency.setPhone(request.getPhone());
            if (request.getShippingAddress() != null) agency.setShippingAddress(request.getShippingAddress());
            if (request.getBillingAddress() != null) agency.setBillingAddress(request.getBillingAddress());
            if (request.getOrganizationName() != null) agency.setName(request.getOrganizationName());
            if (request.getTaxCode() != null) agency.setTaxCode(request.getTaxCode());
            agencyRepository.save(agency);
            return convertAgencyToUserDTO(agency);
        }
        throw new RuntimeException("Không hỗ trợ cập nhật profile cho tài khoản này");
    }
}
