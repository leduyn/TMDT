package com.anhtin.tmdt.backend.modules.transporter.service;

import com.anhtin.tmdt.backend.modules.common.service.SystemConfigService;
import com.anhtin.tmdt.backend.modules.customer.entity.CustomerAddressMapping;
import com.anhtin.tmdt.backend.modules.customer.repository.CustomerAddressMappingRepository;
import com.anhtin.tmdt.backend.modules.region.entity.Address;
import com.anhtin.tmdt.backend.modules.transporter.dto.*;
import com.anhtin.tmdt.backend.modules.transporter.entity.*;
import com.anhtin.tmdt.backend.modules.transporter.repository.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.*;
import java.util.*;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.function.Supplier;
import java.util.stream.Collectors;

@Service
@SuppressWarnings("null")
public class TransporterRecommendationService {

    public static final String PICKUP_PROVINCE_KEY = "transport.default.pickup.provinceCode";
    public static final String PICKUP_WARD_KEY = "transport.default.pickup.wardCode";

    private static final long RECOMMEND_TTL_SECONDS = 60;
    private static final long SEARCH_TTL_SECONDS = 300;

    private static final Map<String, CacheEntry> CACHE = new ConcurrentHashMap<>();

    private static final class CacheEntry {
        final Object value;
        final long expiresAt;
        CacheEntry(Object value, long expiresAt) {
            this.value = value;
            this.expiresAt = expiresAt;
        }
        boolean isExpired() {
            return System.currentTimeMillis() > expiresAt;
        }
    }

    @Autowired
    private CustomerTransporterUsageRepository usageRepository;

    @Autowired
    private TransporterRepository transporterRepository;

    @Autowired
    private RouteRepository routeRepository;

    @Autowired
    private TransporterRouteRepository transporterRouteRepository;

    @Autowired
    private ScheduleRepository scheduleRepository;

    @Autowired
    private TripRepository tripRepository;

    @Autowired
    private CustomerAddressMappingRepository customerAddressMappingRepository;

    @Autowired
    private SystemConfigService systemConfigService;

    public PickupConfigDTO getDefaultPickup() {
        Long provinceCode = parseLong(systemConfigService.getConfigValue(PICKUP_PROVINCE_KEY));
        Long wardCode = parseLong(systemConfigService.getConfigValue(PICKUP_WARD_KEY));
        return new PickupConfigDTO(provinceCode, wardCode);
    }

    @Transactional
    public PickupConfigDTO updateDefaultPickup(PickupConfigDTO dto, Long changedByUserId) {
        if (dto.getProvinceCode() != null) {
            systemConfigService.setConfigValue(PICKUP_PROVINCE_KEY, String.valueOf(dto.getProvinceCode()), changedByUserId);
        }
        if (dto.getWardCode() != null) {
            systemConfigService.setConfigValue(PICKUP_WARD_KEY, String.valueOf(dto.getWardCode()), changedByUserId);
        }
        return getDefaultPickup();
    }

    @SuppressWarnings("unchecked")
    private <T> T cachedGet(String key, long ttlSeconds, Supplier<T> supplier) {
        CacheEntry entry = CACHE.get(key);
        if (entry != null && !entry.isExpired()) {
            return (T) entry.value;
        }
        T value = supplier.get();
        CACHE.put(key, new CacheEntry(value, System.currentTimeMillis() + ttlSeconds * 1000));
        return value;
    }

    public void evictAll() {
        CACHE.clear();
    }

    public List<TransporterSearchResultDTO> search(Long originProvinceCode, Long originWardCode,
                                                   Long destProvinceCode, Long destWardCode) {
        String key = "search:" + originProvinceCode + ":" + originWardCode
                + ":" + destProvinceCode + ":" + destWardCode;
        return cachedGet(key, SEARCH_TTL_SECONDS, () -> doSearch(originProvinceCode, originWardCode, destProvinceCode, destWardCode));
    }

    private List<TransporterSearchResultDTO> doSearch(Long originProvinceCode, Long originWardCode,
                                                       Long destProvinceCode, Long destWardCode) {
        List<Route> routes = routeRepository.searchRoutes(
                originProvinceCode, originWardCode, destProvinceCode, destWardCode);

        List<TransporterRoute> tRoutes = transporterRouteRepository.searchRoutes(
                originProvinceCode, originWardCode, destProvinceCode, destWardCode);

        Map<Long, List<RouteDTO>> grouped = new LinkedHashMap<>();
        for (Route r : routes) {
            grouped.computeIfAbsent(r.getTransporter().getId(), k -> new ArrayList<>()).add(new RouteDTO(r));
        }
        for (TransporterRoute tr : tRoutes) {
            List<RouteDTO> existing = grouped.computeIfAbsent(tr.getTransporter().getId(), k -> new ArrayList<>());
            boolean alreadyHas = existing.stream().anyMatch(e ->
                    Objects.equals(e.getOriginProvinceCode(), tr.getOriginProvinceCode()) &&
                    Objects.equals(e.getOriginWardCode(), tr.getOriginWardCode()) &&
                    Objects.equals(e.getDestProvinceCode(), tr.getDestProvinceCode()) &&
                    Objects.equals(e.getDestWardCode(), tr.getDestWardCode()));
            if (!alreadyHas) {
                existing.add(new RouteDTO(tr));
            }
        }

        List<TransporterSearchResultDTO> results = new ArrayList<>();
        for (Map.Entry<Long, List<RouteDTO>> e : grouped.entrySet()) {
            Transporter t = transporterRepository.findById(e.getKey()).orElse(null);
            if (t == null || t.getStatus() != TransporterStatus.ACTIVE) continue;

            TransporterSearchResultDTO dto = new TransporterSearchResultDTO();
            dto.setTransporter(new TransporterDTO(t));
            dto.setRoutes(e.getValue());
            boolean matchesWard = destWardCode != null
                    && e.getValue().stream().anyMatch(r -> destWardCode.equals(r.getDestWardCode()));
            dto.setMatchesDestinationWard(matchesWard);
            results.add(dto);
        }

        // Sort: exact ward matches first, then alphabetically by transporter name
        results.sort((a, b) -> {
            boolean aMatch = a.isMatchesDestinationWard();
            boolean bMatch = b.isMatchesDestinationWard();
            if (aMatch != bMatch) {
                return aMatch ? -1 : 1;
            }
            String nameA = a.getTransporter() != null && a.getTransporter().getName() != null ? a.getTransporter().getName() : "";
            String nameB = b.getTransporter() != null && b.getTransporter().getName() != null ? b.getTransporter().getName() : "";
            return nameA.compareToIgnoreCase(nameB);
        });

        return results;
    }

    public List<TransporterRecommendationDTO> recommend(Long customerId, Long employeeId) {
        if (customerId == null) return new ArrayList<>();
        String key = "rec:" + customerId + ":" + employeeId;
        return cachedGet(key, RECOMMEND_TTL_SECONDS, () -> doRecommend(customerId, employeeId));
    }

    private List<TransporterRecommendationDTO> doRecommend(Long customerId, Long employeeId) {
        List<CustomerTransporterUsage> usages = usageRepository.findUsageForCustomer(customerId, employeeId);
        if (usages.isEmpty()) return new ArrayList<>();

        Long wardCode = null;
        Long provinceCode = null;
        List<CustomerAddressMapping> mappings = customerAddressMappingRepository
                .findByCustomerIdOrderByIsDefaultDescCreatedAtDesc(customerId);
        if (!mappings.isEmpty()) {
            Address addr = mappings.get(0).getAddress();
            if (addr != null) {
                wardCode = addr.getWardCode();
                provinceCode = addr.getProvinceCode();
            }
        }

        // Get current day of week bitmask: T2=2 (Mon), T3=3 (Tue), T4=4 (Wed), T5=5 (Thu), T6=6 (Fri), T7=7 (Sat), CN=1 (Sun)
        int currentDow = LocalDate.now().getDayOfWeek().getValue(); // 1=Mon..7=Sun
        int dayBitmask = 0;
        if (currentDow >= 1 && currentDow <= 5) {
            dayBitmask = currentDow + 1; // Mon->2, Tue->3, Wed->4, Thu->5, Fri->6
        } else if (currentDow == 6) {
            dayBitmask = 7; // Sat
        } else if (currentDow == 7) {
            dayBitmask = 1; // Sun (CN)
        }

        LocalDate today = LocalDate.now();
        LocalTime now = LocalTime.now();

        final Long finalWardCode = wardCode;
        final Long finalProvinceCode = provinceCode;

        List<TransporterRecommendationDTO> results = new ArrayList<>();
        for (CustomerTransporterUsage u : usages) {
            Transporter t = transporterRepository.findById(u.getTransporterId()).orElse(null);
            if (t == null) continue;
            if (t.getStatus() == TransporterStatus.INACTIVE) continue;

            List<Route> routes = routeRepository.searchRoutes(
                    finalProvinceCode, finalWardCode, null, null);
            if (routes.isEmpty()) continue;

            Route bestRoute = routes.stream()
                    .filter(r -> r.getActive())
                    .max(Comparator.comparing(r -> finalWardCode != null && finalWardCode.equals(r.getDestWardCode()) ? 0 : 1))
                    .orElse(null);
            if (bestRoute == null) continue;

            List<Schedule> schedules = scheduleRepository.findByRouteIdAndDaysOfWeek(bestRoute.getId(), dayBitmask);
            if (schedules.isEmpty()) continue;

            int score = 0;
            List<String> reasons = new ArrayList<>();

            int usageCount = u.getUsageCount() != null ? u.getUsageCount() : 0;
            if (usageCount > 0) {
                score += 50;
                reasons.add("Đã dùng " + usageCount + " lần");
            }

            score += Math.min(usageCount, 10) * 2;

            if (u.getLastUsedAt() != null) {
                long days = Duration.between(u.getLastUsedAt(), LocalDateTime.now()).toDays();
                if (days <= 7) {
                    score += 10;
                    reasons.add("Dùng trong 7 ngày gần đây");
                } else if (days <= 30) {
                    score += 5;
                    reasons.add("Dùng trong tháng gần đây");
                }
            }

            if (bestRoute != null) {
                if (wardCode != null && wardCode.equals(bestRoute.getDestWardCode())) {
                    score += 20;
                    reasons.add("Đúng phường nhận");
                } else if (provinceCode != null && provinceCode.equals(bestRoute.getDestProvinceCode())) {
                    score += 10;
                    reasons.add("Đúng tỉnh nhận");
                }
            }

            if (t.getStatus() == TransporterStatus.ACTIVE) {
                score += 5;
            }
            reasons.add("Đang hoạt động");

            TransporterRecommendationDTO dto = new TransporterRecommendationDTO();
            dto.setTransporter(new TransporterDTO(t));
            dto.setScore(score);
            dto.setReasonCodes(reasons);
            dto.setUsageCount(usageCount);
            dto.setCompletedCount(u.getCompletedCount());
            dto.setLastUsedAt(u.getLastUsedAt());

            // Find matching trip and score by time proximity
            Trip bestTrip = null;
            int tripScore = 0;

            for (Schedule schedule : schedules) {
                List<Trip> scheduleTrips = tripRepository.findByScheduleId(schedule.getId());
                for (Trip trip : scheduleTrips) {
                    if (!today.equals(trip.getDate())) continue;
                    if (trip.getStatus() != Trip.TripStatus.PENDING) continue;

                    if (trip.getSchedule().getPickupTime() != null) {
                        try {
                            LocalTime pickup = LocalTime.parse(trip.getSchedule().getPickupTime());
                            long minutesToPickup = Duration.between(now, pickup).toMinutes();
                            if (minutesToPickup >= -30 && minutesToPickup <= 120) {
                                int ts = (int) Math.abs(minutesToPickup);
                                if (ts < tripScore || tripScore == 0) {
                                    tripScore = ts;
                                    bestTrip = trip;
                                }
                            }
                        } catch (Exception e) {
                            if (bestTrip == null) {
                                bestTrip = trip;
                                tripScore = 100;
                            }
                        }
                    }
                }
            }

            if (bestTrip != null) {
                TripDTO tripDto = new TripDTO();
                tripDto.setId(bestTrip.getId());
                tripDto.setScheduleId(bestTrip.getSchedule().getId());
                tripDto.setDate(bestTrip.getDate());
                tripDto.setStatus(bestTrip.getStatus() != null ? bestTrip.getStatus().name() : null);
                tripDto.setActualPickupTime(bestTrip.getActualPickupTime());
                tripDto.setActualDropoffTime(bestTrip.getActualDropoffTime());
                tripDto.setActualEtaTime(bestTrip.getActualEtaTime());
                tripDto.setVehicleId(bestTrip.getVehicleId());
                tripDto.setDriverName(bestTrip.getDriverName());
                tripDto.setDriverPhone(bestTrip.getDriverPhone());
                tripDto.setOrderCount(bestTrip.getOrderCount());
                tripDto.setCreatedAt(bestTrip.getCreatedAt());
                dto.setMatchedTrip(tripDto);

                if (tripScore > 0) {
                    score += (120 - tripScore);
                    reasons.add("Chuyến lúc " + bestTrip.getSchedule().getPickupTime());
                }
            } else {
                // No trip today, find nearest future trip
                for (Schedule schedule : schedules) {
                    List<Trip> weekTrips = tripRepository.findByScheduleId(schedule.getId());
                    for (Trip trip : weekTrips) {
                        if (today.isBefore(trip.getDate())) {
                            bestTrip = trip;
                            break;
                        }
                    }
                    if (bestTrip != null) break;
                }
                if (bestTrip != null) {
                    TripDTO tripDto = new TripDTO();
                    tripDto.setId(bestTrip.getId());
                    tripDto.setScheduleId(bestTrip.getSchedule().getId());
                    tripDto.setDate(bestTrip.getDate());
                    tripDto.setStatus(bestTrip.getStatus() != null ? bestTrip.getStatus().name() : null);
                    tripDto.setActualPickupTime(bestTrip.getActualPickupTime());
                    tripDto.setActualDropoffTime(bestTrip.getActualDropoffTime());
                    tripDto.setActualEtaTime(bestTrip.getActualEtaTime());
                    tripDto.setVehicleId(bestTrip.getVehicleId());
                    tripDto.setDriverName(bestTrip.getDriverName());
                    tripDto.setDriverPhone(bestTrip.getDriverPhone());
                    tripDto.setOrderCount(bestTrip.getOrderCount());
                    tripDto.setCreatedAt(bestTrip.getCreatedAt());
                    dto.setMatchedTrip(tripDto);
                    reasons.add("Chuyến sắp tới ngày " + bestTrip.getDate());
                }
            }

            results.add(dto);
        }

        results.sort(Comparator.comparing(TransporterRecommendationDTO::getScore, Comparator.nullsLast(Comparator.reverseOrder()))
                .thenComparing(TransporterRecommendationDTO::getLastUsedAt,
                        Comparator.nullsLast(Comparator.reverseOrder())));
        return results;
    }

    private Long parseLong(String value) {
        if (value == null || value.isBlank()) return null;
        try {
            return Long.parseLong(value.trim());
        } catch (NumberFormatException e) {
            return null;
        }
    }
}