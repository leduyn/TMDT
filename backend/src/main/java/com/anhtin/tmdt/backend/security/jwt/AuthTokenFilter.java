package com.anhtin.tmdt.backend.security.jwt;

import com.anhtin.tmdt.backend.security.services.UserDetailsServiceImpl;
import com.anhtin.tmdt.backend.security.services.AgencyUserDetails;
import com.anhtin.tmdt.backend.security.services.AgencyStaffUserDetails;
import com.anhtin.tmdt.backend.modules.agency.entity.Agency;
import com.anhtin.tmdt.backend.modules.agency.entity.AgencyStaff;
import com.anhtin.tmdt.backend.modules.agency.repository.AgencyRepository;
import com.anhtin.tmdt.backend.modules.agency.repository.AgencyStaffRepository;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.web.authentication.WebAuthenticationDetailsSource;
import org.springframework.lang.NonNull;
import org.springframework.util.StringUtils;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;

public class AuthTokenFilter extends OncePerRequestFilter {
    @Autowired
    private JwtUtils jwtUtils;

    @Autowired
    private UserDetailsServiceImpl userDetailsService;

    @Autowired
    private AgencyRepository agencyRepository;

    @Autowired
    private AgencyStaffRepository agencyStaffRepository;

    @Override
    protected void doFilterInternal(@NonNull HttpServletRequest request, @NonNull HttpServletResponse response, @NonNull FilterChain filterChain)
            throws ServletException, IOException {
        try {
            String jwt = parseJwt(request);
            if (jwt != null && jwtUtils.validateJwtToken(jwt)) {
                String tokenType = jwtUtils.getTypeFromJwtToken(jwt);

                UserDetails userDetails;
                if ("AGENCY".equals(tokenType)) {
                    String phone = jwtUtils.getUserNameFromJwtToken(jwt);
                    Agency agency = agencyRepository.findByPhone(phone).orElse(null);
                    if (agency != null) {
                        userDetails = AgencyUserDetails.build(agency);
                        request.setAttribute("agencyId", agency.getId());
                    } else {
                        userDetails = null;
                    }
                } else if ("AGENCY_STAFF".equals(tokenType)) {
                    String phone = jwtUtils.getUserNameFromJwtToken(jwt);
                    AgencyStaff staff = agencyStaffRepository.findByPhone(phone).orElse(null);
                    if (staff != null && staff.isActive()) {
                        userDetails = AgencyStaffUserDetails.build(staff);
                        request.setAttribute("agencyId", staff.getAgency().getId());
                        request.setAttribute("staffId", staff.getId());
                    } else {
                        userDetails = null;
                    }
                } else {
                    String username = jwtUtils.getUserNameFromJwtToken(jwt);
                    userDetails = userDetailsService.loadUserByUsername(username);
                }

                if (userDetails != null) {
                    UsernamePasswordAuthenticationToken authentication =
                            new UsernamePasswordAuthenticationToken(
                                    userDetails,
                                    null,
                                    userDetails.getAuthorities());
                    authentication.setDetails(new WebAuthenticationDetailsSource().buildDetails(request));
                    SecurityContextHolder.getContext().setAuthentication(authentication);
                }
            } else if (jwt != null) {
                System.err.println("JWT Validation failed for token: " + jwt.substring(0, Math.min(jwt.length(), 10)) + "...");
            }
        } catch (Exception e) {
            System.err.println("Cannot set user authentication: " + e.getMessage());
        }

        filterChain.doFilter(request, response);
    }

    private String parseJwt(HttpServletRequest request) {
        String headerAuth = request.getHeader("Authorization");

        if (StringUtils.hasText(headerAuth) && headerAuth.startsWith("Bearer ")) {
            return headerAuth.substring(7);
        }
        
        String tokenParam = request.getParameter("token");
        if (StringUtils.hasText(tokenParam)) {
            return tokenParam;
        }

        return null;
    }
}
