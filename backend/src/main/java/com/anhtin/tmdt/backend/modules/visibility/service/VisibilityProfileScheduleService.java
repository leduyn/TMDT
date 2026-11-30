package com.anhtin.tmdt.backend.modules.visibility.service;

import com.anhtin.tmdt.backend.modules.agency.entity.Agency;
import com.anhtin.tmdt.backend.modules.agency.repository.AgencyRepository;
import com.anhtin.tmdt.backend.modules.customer.entity.Customer;
import com.anhtin.tmdt.backend.modules.customer.repository.CustomerRepository;
import com.anhtin.tmdt.backend.modules.product.entity.Category;
import com.anhtin.tmdt.backend.modules.product.entity.Product;
import com.anhtin.tmdt.backend.modules.product.repository.CategoryRepository;
import com.anhtin.tmdt.backend.modules.product.repository.ProductRepository;
import com.anhtin.tmdt.backend.modules.visibility.dto.*;
import com.anhtin.tmdt.backend.modules.visibility.entity.*;
import com.anhtin.tmdt.backend.modules.visibility.repository.ProductVisibilityProfileItemRepository;
import com.anhtin.tmdt.backend.modules.visibility.repository.ProductVisibilityProfileRepository;
import com.anhtin.tmdt.backend.modules.visibility.repository.ProductVisibilityScheduleRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.*;
import java.util.stream.Collectors;

@Service
@SuppressWarnings("null")
public class VisibilityProfileScheduleService {

    private static final Logger log = LoggerFactory.getLogger(VisibilityProfileScheduleService.class);

    @Autowired
    private ProductVisibilityProfileRepository profileRepository;

    @Autowired
    private ProductVisibilityProfileItemRepository profileItemRepository;

    @Autowired
    private ProductVisibilityScheduleRepository scheduleRepository;

    @Autowired
    private ProductRepository productRepository;

    @Autowired
    private CategoryRepository categoryRepository;

    @Autowired
    private AgencyRepository agencyRepository;

    @Autowired
    private CustomerRepository customerRepository;

    // ─────────────────────────── Profiles CRUD ───────────────────────────

    @Transactional(readOnly = true)
    public List<VisibilityProfileDTO> getAllProfiles() {
        return profileRepository.findAllByOrderByUpdatedAtDescIdDesc().stream()
                .map(this::toProfileDTO)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public VisibilityProfileDTO getProfileById(Long id) {
        ProductVisibilityProfile p = profileRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy thiết lập đối tượng #" + id));
        return toProfileDTO(p);
    }

    @Transactional
    public VisibilityProfileDTO createProfile(VisibilityProfileRequest req, String username) {
        ProductVisibilityProfile profile = new ProductVisibilityProfile();
        profile.setCreatedBy(username);
        applyProfileRequest(profile, req);
        return toProfileDTO(profileRepository.save(profile));
    }

    @Transactional
    public VisibilityProfileDTO updateProfile(Long id, VisibilityProfileRequest req) {
        ProductVisibilityProfile profile = profileRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy thiết lập đối tượng #" + id));
        applyProfileRequest(profile, req);
        return toProfileDTO(profileRepository.save(profile));
    }

    @Transactional
    public VisibilityProfileDTO toggleProfile(Long id) {
        ProductVisibilityProfile profile = profileRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy thiết lập đối tượng #" + id));
        profile.setActive(!profile.isActive());
        return toProfileDTO(profileRepository.save(profile));
    }

    @Transactional
    public void deleteProfile(Long id) {
        profileRepository.deleteById(id);
    }

    @Transactional
    public void removeProfileItem(Long profileId, Long itemId) {
        ProductVisibilityProfile profile = profileRepository.findById(profileId)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy thiết lập đối tượng #" + profileId));
        profile.getItems().removeIf(item -> Objects.equals(item.getId(), itemId));
        profileRepository.save(profile);
    }

    private void applyProfileRequest(ProductVisibilityProfile profile, VisibilityProfileRequest req) {
        profile.setName(req.getName().trim());
        profile.setDescription(req.getDescription());
        profile.setChannel(VisibilityChannel.valueOf(
                req.getChannel() != null ? req.getChannel().trim().toUpperCase() : "ALL"));
        profile.setActive(req.getActive() == null || req.getActive());
        profile.setCustomerChannels(joinStrings(req.getCustomerChannels()));
        profile.setRankLevels(joinStrings(req.getRankLevels()));
        profile.setCustomerGroupIds(joinLongs(req.getCustomerGroupIds()));
        profile.setBusinessRegionIds(joinLongs(req.getBusinessRegionIds()));
        profile.setLegacyProvinceCodes(joinStrings(req.getLegacyProvinceCodes()));
        profile.setCurrentProvinceCodes(joinStrings(req.getCurrentProvinceCodes()));
        if (profile.getIncludedAgencyIds() == null) {
            profile.setIncludedAgencyIds(new HashSet<>());
        } else {
            profile.getIncludedAgencyIds().clear();
        }
        if (req.getIncludedAgencyIds() != null) {
            profile.getIncludedAgencyIds().addAll(req.getIncludedAgencyIds());
        }

        if (profile.getIncludedCustomerIds() == null) {
            profile.setIncludedCustomerIds(new HashSet<>());
        } else {
            profile.getIncludedCustomerIds().clear();
        }
        if (req.getIncludedCustomerIds() != null) {
            profile.getIncludedCustomerIds().addAll(req.getIncludedCustomerIds());
        }
    }

    // ─────────────────────────── Schedules CRUD & Execution ───────────────────────────

    @Transactional(readOnly = true)
    public List<VisibilityScheduleDTO> getAllSchedules() {
        return scheduleRepository.findAllByOrderByScheduledAtDescIdDesc().stream()
                .map(this::toScheduleDTO)
                .collect(Collectors.toList());
    }

    @Transactional
    public VisibilityScheduleDTO createSchedule(VisibilityScheduleRequest req, String username) {
        ProductVisibilityProfile profile = profileRepository.findById(req.getProfileId())
                .orElseThrow(() -> new RuntimeException("Không tìm thấy thiết lập đối tượng #" + req.getProfileId()));

        ProductVisibilitySchedule schedule = new ProductVisibilitySchedule();
        schedule.setCode(generateScheduleCode());
        schedule.setCreatedBy(username);
        schedule.setProfile(profile);
        applyScheduleRequest(schedule, req);
        ProductVisibilitySchedule saved = scheduleRepository.save(schedule);

        if (req.isExecuteImmediately() || !saved.getScheduledAt().isAfter(LocalDateTime.now())) {
            applyScheduleToProfile(saved);
            saved = scheduleRepository.save(saved);
        }
        return toScheduleDTO(saved);
    }

    @Transactional
    public VisibilityScheduleDTO updateSchedule(Long id, VisibilityScheduleRequest req) {
        ProductVisibilitySchedule schedule = scheduleRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy phiếu hẹn giờ #" + id));
        if (schedule.getStatus() != VisibilityScheduleStatus.PENDING) {
            throw new RuntimeException("Chỉ có thể chỉnh sửa phiếu hẹn giờ đang ở trạng thái Chờ chạy");
        }
        ProductVisibilityProfile profile = profileRepository.findById(req.getProfileId())
                .orElseThrow(() -> new RuntimeException("Không tìm thấy thiết lập đối tượng #" + req.getProfileId()));
        schedule.setProfile(profile);
        applyScheduleRequest(schedule, req);
        ProductVisibilitySchedule saved = scheduleRepository.save(schedule);

        if (req.isExecuteImmediately() || !saved.getScheduledAt().isAfter(LocalDateTime.now())) {
            applyScheduleToProfile(saved);
            saved = scheduleRepository.save(saved);
        }
        return toScheduleDTO(saved);
    }

    @Transactional
    public VisibilityScheduleDTO executeScheduleNow(Long id) {
        ProductVisibilitySchedule schedule = scheduleRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy phiếu hẹn giờ #" + id));
        if (schedule.getStatus() == VisibilityScheduleStatus.CANCELLED) {
            throw new RuntimeException("Không thể thực thi phiếu đã hủy");
        }
        if (schedule.getStatus() == VisibilityScheduleStatus.EXECUTED) {
            return toScheduleDTO(schedule);
        }
        applyScheduleToProfile(schedule);
        return toScheduleDTO(scheduleRepository.save(schedule));
    }

    @Transactional
    public VisibilityScheduleDTO cancelSchedule(Long id) {
        ProductVisibilitySchedule schedule = scheduleRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy phiếu hẹn giờ #" + id));
        if (schedule.getStatus() != VisibilityScheduleStatus.PENDING) {
            throw new RuntimeException("Chỉ có thể hủy phiếu đang chờ chạy");
        }
        schedule.setStatus(VisibilityScheduleStatus.CANCELLED);
        return toScheduleDTO(scheduleRepository.save(schedule));
    }

    @Scheduled(cron = "0 * * * * *")
    @Transactional
    public void executeDueSchedules() {
        List<ProductVisibilitySchedule> dueList = scheduleRepository
                .findByStatusAndScheduledAtLessThanEqualOrderByScheduledAtAscIdAsc(
                        VisibilityScheduleStatus.PENDING, LocalDateTime.now());
        for (ProductVisibilitySchedule schedule : dueList) {
            try {
                applyScheduleToProfile(schedule);
                scheduleRepository.save(schedule);
                log.info("Executed visibility schedule {} ({}) for profile #{}",
                        schedule.getCode(), schedule.getName(), schedule.getProfile().getId());
            } catch (Exception ex) {
                log.error("Failed executing visibility schedule {}: {}", schedule.getCode(), ex.getMessage(), ex);
            }
        }
    }

    private void applyScheduleRequest(ProductVisibilitySchedule schedule, VisibilityScheduleRequest req) {
        schedule.setName(req.getName().trim());
        schedule.setNote(req.getNote());
        schedule.setScheduledAt(req.getScheduledAt());

        schedule.getItems().clear();
        for (VisibilityScheduleRequest.ScheduleItemRequest itemReq : req.getItems()) {
            ProductVisibilityScheduleItem item = new ProductVisibilityScheduleItem();
            item.setSchedule(schedule);
            item.setTargetType(VisibilityTargetType.valueOf(itemReq.getTargetType().trim().toUpperCase()));
            item.setTargetId(itemReq.getTargetId());
            item.setAction(VisibilityAction.valueOf(itemReq.getAction().trim().toUpperCase()));
            item.setNote(itemReq.getNote());
            schedule.getItems().add(item);
        }
    }

    private void applyScheduleToProfile(ProductVisibilitySchedule schedule) {
        ProductVisibilityProfile profile = schedule.getProfile();
        LocalDateTime now = LocalDateTime.now();
        LocalDateTime effectiveTime = schedule.getScheduledAt() != null && !schedule.getScheduledAt().isAfter(now)
                ? schedule.getScheduledAt()
                : now;

        for (ProductVisibilityScheduleItem sItem : schedule.getItems()) {
            ProductVisibilityProfileItem pItem = profileItemRepository
                    .findByProfileIdAndTargetTypeAndTargetId(profile.getId(), sItem.getTargetType(), sItem.getTargetId())
                    .orElseGet(() -> {
                        ProductVisibilityProfileItem created = new ProductVisibilityProfileItem();
                        created.setProfile(profile);
                        created.setTargetType(sItem.getTargetType());
                        created.setTargetId(sItem.getTargetId());
                        profile.getItems().add(created);
                        return created;
                    });
            pItem.setAction(sItem.getAction());
            pItem.setEffectiveAt(effectiveTime);
            pItem.setLastScheduleId(schedule.getId());
            pItem.setUpdatedAt(now);
            profileItemRepository.save(pItem);
        }
        profile.setUpdatedAt(now);
        profileRepository.save(profile);

        schedule.setStatus(VisibilityScheduleStatus.EXECUTED);
        schedule.setExecutedAt(now);
    }

    private String generateScheduleCode() {
        String datePart = LocalDateTime.now().format(DateTimeFormatter.ofPattern("yyMMddHHmmss"));
        String code = "PVS-" + datePart;
        int suffix = 1;
        while (scheduleRepository.existsByCode(code)) {
            code = "PVS-" + datePart + "-" + suffix++;
        }
        return code;
    }

    // ─────────────────────────── DTO Mapping ───────────────────────────

    private VisibilityProfileDTO toProfileDTO(ProductVisibilityProfile p) {
        VisibilityProfileDTO dto = new VisibilityProfileDTO();
        dto.setId(p.getId());
        dto.setName(p.getName());
        dto.setDescription(p.getDescription());
        dto.setChannel(p.getChannel().name());
        dto.setActive(p.isActive());
        dto.setCustomerChannels(splitList(p.getCustomerChannels()));
        dto.setRankLevels(splitList(p.getRankLevels()));
        dto.setCustomerGroupIds(splitLongList(p.getCustomerGroupIds()));
        dto.setBusinessRegionIds(splitLongList(p.getBusinessRegionIds()));
        dto.setLegacyProvinceCodes(splitList(p.getLegacyProvinceCodes()));
        dto.setCurrentProvinceCodes(splitList(p.getCurrentProvinceCodes()));
        dto.setIncludedAgencyIds(new ArrayList<>(p.getIncludedAgencyIds()));
        dto.setIncludedCustomerIds(new ArrayList<>(p.getIncludedCustomerIds()));
        dto.setCreatedBy(p.getCreatedBy());
        dto.setCreatedAt(p.getCreatedAt());
        dto.setUpdatedAt(p.getUpdatedAt());

        if (!p.getIncludedAgencyIds().isEmpty()) {
            for (Agency a : agencyRepository.findAllById(p.getIncludedAgencyIds())) {
                dto.getAgencies().add(new ProductVisibilityRuleDTO.IdNameDTO(a.getId(), a.getCode(), a.getName()));
            }
        }
        if (!p.getIncludedCustomerIds().isEmpty()) {
            for (Customer c : customerRepository.findAllById(p.getIncludedCustomerIds())) {
                String label = c.getOrganizationName() != null ? c.getOrganizationName() : c.getReceiverName();
                dto.getCustomers().add(new ProductVisibilityRuleDTO.IdNameDTO(c.getId(), c.getReceiverPhone(), label));
            }
        }

        Map<Long, Product> prodMap = preloadProducts(
                p.getItems().stream().filter(i -> i.getTargetType() == VisibilityTargetType.PRODUCT).map(ProductVisibilityProfileItem::getTargetId).toList());
        Map<Long, Category> catMap = preloadCategories(
                p.getItems().stream().filter(i -> i.getTargetType() == VisibilityTargetType.CATEGORY).map(ProductVisibilityProfileItem::getTargetId).toList());

        for (ProductVisibilityProfileItem item : p.getItems()) {
            VisibilityProfileDTO.ProfileItemDTO iDto = new VisibilityProfileDTO.ProfileItemDTO();
            iDto.setId(item.getId());
            iDto.setTargetType(item.getTargetType().name());
            iDto.setTargetId(item.getTargetId());
            iDto.setAction(item.getAction().name());
            iDto.setEffectiveAt(item.getEffectiveAt());
            iDto.setLastScheduleId(item.getLastScheduleId());
            if (item.getTargetType() == VisibilityTargetType.PRODUCT) {
                Product prod = prodMap.get(item.getTargetId());
                iDto.setTargetCode(prod != null ? prod.getProductCode() : "#" + item.getTargetId());
                iDto.setTargetName(prod != null ? prod.getName() : "Sản phẩm #" + item.getTargetId());
            } else {
                Category cat = catMap.get(item.getTargetId());
                iDto.setTargetCode(cat != null ? "LVL-" + cat.getLevel() : "#" + item.getTargetId());
                iDto.setTargetName(cat != null ? cat.getName() : "Danh mục #" + item.getTargetId());
            }
            dto.getItems().add(iDto);
        }
        dto.getItems().sort(Comparator.comparing(VisibilityProfileDTO.ProfileItemDTO::getEffectiveAt,
                Comparator.nullsLast(Comparator.reverseOrder())));
        return dto;
    }

    private VisibilityScheduleDTO toScheduleDTO(ProductVisibilitySchedule s) {
        VisibilityScheduleDTO dto = new VisibilityScheduleDTO();
        dto.setId(s.getId());
        dto.setCode(s.getCode());
        dto.setName(s.getName());
        dto.setNote(s.getNote());
        dto.setProfileId(s.getProfile() != null ? s.getProfile().getId() : null);
        dto.setProfileName(s.getProfile() != null ? s.getProfile().getName() : null);
        dto.setScheduledAt(s.getScheduledAt());
        dto.setStatus(s.getStatus().name());
        dto.setExecutedAt(s.getExecutedAt());
        dto.setCreatedBy(s.getCreatedBy());
        dto.setCreatedAt(s.getCreatedAt());
        dto.setUpdatedAt(s.getUpdatedAt());

        Map<Long, Product> prodMap = preloadProducts(
                s.getItems().stream().filter(i -> i.getTargetType() == VisibilityTargetType.PRODUCT).map(ProductVisibilityScheduleItem::getTargetId).toList());
        Map<Long, Category> catMap = preloadCategories(
                s.getItems().stream().filter(i -> i.getTargetType() == VisibilityTargetType.CATEGORY).map(ProductVisibilityScheduleItem::getTargetId).toList());

        for (ProductVisibilityScheduleItem item : s.getItems()) {
            VisibilityScheduleDTO.ScheduleItemDTO iDto = new VisibilityScheduleDTO.ScheduleItemDTO();
            iDto.setId(item.getId());
            iDto.setTargetType(item.getTargetType().name());
            iDto.setTargetId(item.getTargetId());
            iDto.setAction(item.getAction().name());
            iDto.setNote(item.getNote());
            if (item.getTargetType() == VisibilityTargetType.PRODUCT) {
                Product prod = prodMap.get(item.getTargetId());
                iDto.setTargetCode(prod != null ? prod.getProductCode() : "#" + item.getTargetId());
                iDto.setTargetName(prod != null ? prod.getName() : "Sản phẩm #" + item.getTargetId());
            } else {
                Category cat = catMap.get(item.getTargetId());
                iDto.setTargetCode(cat != null ? "LVL-" + cat.getLevel() : "#" + item.getTargetId());
                iDto.setTargetName(cat != null ? cat.getName() : "Danh mục #" + item.getTargetId());
            }
            dto.getItems().add(iDto);
        }
        return dto;
    }

    private Map<Long, Product> preloadProducts(List<Long> ids) {
        if (ids.isEmpty()) return Map.of();
        return productRepository.findAllById(ids).stream()
                .collect(Collectors.toMap(Product::getId, p -> p, (a, b) -> a));
    }

    private Map<Long, Category> preloadCategories(List<Long> ids) {
        if (ids.isEmpty()) return Map.of();
        return categoryRepository.findAllById(ids).stream()
                .collect(Collectors.toMap(Category::getId, c -> c, (a, b) -> a));
    }

    private static List<String> splitList(String csv) {
        if (csv == null || csv.isBlank()) return new ArrayList<>();
        return Arrays.stream(csv.split(",")).map(String::trim).filter(s -> !s.isEmpty()).collect(Collectors.toList());
    }

    private static List<Long> splitLongList(String csv) {
        if (csv == null || csv.isBlank()) return new ArrayList<>();
        List<Long> out = new ArrayList<>();
        for (String s : csv.split(",")) {
            if (!s.trim().isEmpty()) {
                try { out.add(Long.parseLong(s.trim())); } catch (NumberFormatException ignored) {}
            }
        }
        return out;
    }

    private static String joinStrings(List<String> list) {
        if (list == null || list.isEmpty()) return null;
        String joined = list.stream().filter(Objects::nonNull).map(String::trim).filter(s -> !s.isEmpty()).collect(Collectors.joining(","));
        return joined.isEmpty() ? null : joined;
    }

    private static String joinLongs(List<Long> list) {
        if (list == null || list.isEmpty()) return null;
        String joined = list.stream().filter(Objects::nonNull).map(String::valueOf).collect(Collectors.joining(","));
        return joined.isEmpty() ? null : joined;
    }
}

