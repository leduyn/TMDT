package com.anhtin.tmdt.backend.modules.menu.controller;

import com.anhtin.tmdt.backend.modules.menu.dto.MenuDTO;
import com.anhtin.tmdt.backend.modules.menu.enums.MenuLocation;
import com.anhtin.tmdt.backend.modules.menu.service.MenuService;
import com.anhtin.tmdt.backend.security.services.UserDetailsImpl;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.web.bind.annotation.*;

import java.util.ArrayList;
import java.util.List;
import java.util.stream.Collectors;

@CrossOrigin(origins = "*", maxAge = 3600)
@RestController
@RequestMapping("/api/public/menus")
@SuppressWarnings("null")
public class PublicMenuController {

    @Autowired
    private MenuService menuService;

    @GetMapping("/location/{location}")
    public ResponseEntity<MenuDTO> getMenuByLocation(@PathVariable MenuLocation location, Authentication authentication) {
        List<String> userRoles = new ArrayList<>();
        if (authentication != null && authentication.getPrincipal() instanceof UserDetailsImpl) {
            userRoles = authentication.getAuthorities().stream()
                    .map(GrantedAuthority::getAuthority)
                    .collect(Collectors.toList());
        }

        return menuService.getPublicMenuByLocation(location, userRoles)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }
}
