package com.anhtin.tmdt.backend.modules.product.service;

import com.anhtin.tmdt.backend.modules.user.entity.User;
import com.anhtin.tmdt.backend.modules.user.repository.UserRepository;
import com.anhtin.tmdt.backend.security.services.AgencyStaffUserDetails;
import com.anhtin.tmdt.backend.security.services.AgencyUserDetails;
import com.anhtin.tmdt.backend.security.services.UserDetailsImpl;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.authentication.AnonymousAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Component;

@Component
public class PrincipalIdentityHelper {

    public record PrincipalIdentity(
            String principalType,
            Long principalId,
            Long userId,
            Long agencyId,
            String displayName,
            boolean isAdmin
    ) {}

    @Autowired
    private UserRepository userRepository;

    public PrincipalIdentity resolve(Authentication authentication) {
        if (authentication == null || !authentication.isAuthenticated()
                || authentication instanceof AnonymousAuthenticationToken) {
            return null;
        }
        boolean isAdmin = authentication.getAuthorities().stream()
                .anyMatch(a -> "ROLE_ADMIN".equals(a.getAuthority()) || "ROLE_COMPANY".equals(a.getAuthority()));

        Object principal = authentication.getPrincipal();
        if (principal instanceof AgencyUserDetails agency) {
            String display = agency.getName() != null && !agency.getName().isBlank()
                    ? agency.getName()
                    : (agency.getPhone() != null ? agency.getPhone() : "Đại lý #" + agency.getId());
            return new PrincipalIdentity("AGENCY", agency.getId(), null, agency.getId(), display, isAdmin);
        }
        if (principal instanceof AgencyStaffUserDetails staff) {
            String display = staff.getFullName() != null && !staff.getFullName().isBlank()
                    ? staff.getFullName()
                    : (staff.getPhone() != null ? staff.getPhone() : "Nhân viên #" + staff.getId());
            return new PrincipalIdentity("AGENCY_STAFF", staff.getId(), null, staff.getAgencyId(), display, isAdmin);
        }
        if (principal instanceof UserDetailsImpl userDetails) {
            User user = userRepository.findById(userDetails.getId()).orElse(null);
            String display = userDetails.getUsername();
            if (user != null) {
                if (user.getOrganizationName() != null && !user.getOrganizationName().isBlank()) {
                    display = user.getOrganizationName();
                } else if (user.getRepresentativeName() != null && !user.getRepresentativeName().isBlank()) {
                    display = user.getRepresentativeName();
                }
            }
            return new PrincipalIdentity("USER", userDetails.getId(), userDetails.getId(), userDetails.getAgencyId(), display, isAdmin);
        }
        return null;
    }
}
