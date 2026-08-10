package com.anhtin.tmdt.backend.modules.menu.entity;

import com.anhtin.tmdt.backend.modules.menu.enums.MenuItemType;
import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "tbl_menu_item")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class MenuItem {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "menu_id", nullable = false)
    @JsonIgnore
    private Menu menu;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "parent_id")
    @JsonIgnore
    private MenuItem parent;

    @Column(nullable = false)
    private String label;

    private String icon;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private MenuItemType type = MenuItemType.CUSTOM_LINK;

    @Column(length = 500)
    private String url;

    @Column(length = 20)
    private String target = "_self";

    @Column(name = "required_roles", length = 500)
    private String requiredRoles;

    @Column(name = "sort_order", nullable = false)
    private Integer sortOrder = 0;

    @Column(nullable = false)
    private Integer depth = 0;

    @Column(name = "is_active", nullable = false)
    private Boolean isActive = true;

    @OneToMany(mappedBy = "parent", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("sortOrder ASC")
    private List<MenuItem> children = new ArrayList<>();
}
