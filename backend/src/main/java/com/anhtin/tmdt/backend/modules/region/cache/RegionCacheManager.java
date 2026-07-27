package com.anhtin.tmdt.backend.modules.region.cache;

import com.anhtin.tmdt.backend.modules.region.entity.*;
import com.anhtin.tmdt.backend.modules.region.repository.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.context.annotation.Lazy;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;
import java.util.concurrent.ConcurrentHashMap;

@Component
public class RegionCacheManager {

    @Autowired private CurrentProvinceRepository currentProvinceRepository;
    @Autowired private CurrentWardRepository currentWardRepository;

    @Autowired private LegacyProvinceRepository legacyProvinceRepository;
    @Autowired private LegacyDistrictRepository legacyDistrictRepository;
    @Autowired private LegacyWardRepository legacyWardRepository;

    @Autowired private ProvinceMappingRepository provinceMappingRepository;
    @Autowired private WardMappingRepository wardMappingRepository;

    @Autowired private AddressAliasRepository addressAliasRepository;

    // Cache maps by Code
    private final Map<Long, CurrentProvince> currentProvincesByCode = new ConcurrentHashMap<>();
    private final Map<Long, CurrentWard> currentWardsByCode = new ConcurrentHashMap<>();

    private final Map<Long, LegacyProvince> legacyProvincesByCode = new ConcurrentHashMap<>();
    private final Map<Long, LegacyDistrict> legacyDistrictsByCode = new ConcurrentHashMap<>();
    private final Map<Long, LegacyWard> legacyWardsByCode = new ConcurrentHashMap<>();

    // Lists for searching
    private final List<CurrentProvince> currentProvincesList = new ArrayList<>();
    private final List<CurrentWard> currentWardsList = new ArrayList<>();

    private final List<LegacyProvince> legacyProvincesList = new ArrayList<>();
    private final List<LegacyDistrict> legacyDistrictsList = new ArrayList<>();
    private final List<LegacyWard> legacyWardsList = new ArrayList<>();

    // Aliases Map: alias (unaccented, lowercase) -> List of Alias Objects
    private final Map<String, List<AddressAlias>> aliasMap = new ConcurrentHashMap<>();

    // Mappings: Source Code -> Target Codes
    private final Map<Long, List<Long>> provinceLegacyToCurrent = new ConcurrentHashMap<>();
    private final Map<Long, List<Long>> provinceCurrentToLegacy = new ConcurrentHashMap<>();

    private final Map<Long, List<Long>> wardLegacyToCurrent = new ConcurrentHashMap<>();
    private final Map<Long, List<Long>> wardCurrentToLegacy = new ConcurrentHashMap<>();

    private boolean loaded = false;

    @Autowired @Lazy
    private RegionCacheManager self;

    @EventListener(ApplicationReadyEvent.class)
    public void onApplicationReady() {
        self.reloadTransactional();
    }

    @Transactional
    public synchronized void reloadTransactional() {
        reload();
    }

    public synchronized void reload() {
        System.out.println("--- BẮT ĐẦU TẢI DỮ LIỆU ĐỊA CHÍNH VÀO CACHE ---");

        // Clear caches
        currentProvincesByCode.clear();
        currentWardsByCode.clear();
        legacyProvincesByCode.clear();
        legacyDistrictsByCode.clear();
        legacyWardsByCode.clear();

        currentProvincesList.clear();
        currentWardsList.clear();
        legacyProvincesList.clear();
        legacyDistrictsList.clear();
        legacyWardsList.clear();

        aliasMap.clear();

        provinceLegacyToCurrent.clear();
        provinceCurrentToLegacy.clear();
        wardLegacyToCurrent.clear();
        wardCurrentToLegacy.clear();

        // Load entities
        List<CurrentProvince> cps = currentProvinceRepository.findAll();
        for (CurrentProvince cp : cps) {
            currentProvincesByCode.put(cp.getCode(), cp);
            currentProvincesList.add(cp);
        }

        List<CurrentWard> cws = currentWardRepository.findAll();
        for (CurrentWard cw : cws) {
            currentWardsByCode.put(cw.getCode(), cw);
            currentWardsList.add(cw);
        }

        List<LegacyProvince> lps = legacyProvinceRepository.findAll();
        for (LegacyProvince lp : lps) {
            legacyProvincesByCode.put(lp.getCode(), lp);
            legacyProvincesList.add(lp);
        }

        List<LegacyDistrict> lds = legacyDistrictRepository.findAll();
        for (LegacyDistrict ld : lds) {
            legacyDistrictsByCode.put(ld.getCode(), ld);
            legacyDistrictsList.add(ld);
        }

        List<LegacyWard> lws = legacyWardRepository.findAll();
        for (LegacyWard lw : lws) {
            legacyWardsByCode.put(lw.getCode(), lw);
            legacyWardsList.add(lw);
        }

        // Load Aliases
        List<AddressAlias> aliases = addressAliasRepository.findAll();
        for (AddressAlias alias : aliases) {
            String key = alias.getAlias().toLowerCase().trim();
            aliasMap.computeIfAbsent(key, k -> new ArrayList<>()).add(alias);
        }

        // Load mappings
        List<ProvinceMapping> pMaps = provinceMappingRepository.findAll();
        for (ProvinceMapping pm : pMaps) {
            if (pm.getLegacyProvince() != null && pm.getCurrentProvince() != null) {
                Long legCode = pm.getLegacyProvince().getCode();
                Long currCode = pm.getCurrentProvince().getCode();

                provinceLegacyToCurrent.computeIfAbsent(legCode, k -> new ArrayList<>()).add(currCode);
                provinceCurrentToLegacy.computeIfAbsent(currCode, k -> new ArrayList<>()).add(legCode);
            }
        }

        List<WardMapping> wMaps = wardMappingRepository.findAll();
        for (WardMapping wm : wMaps) {
            if (wm.getLegacyWard() != null && wm.getCurrentWard() != null) {
                Long legCode = wm.getLegacyWard().getCode();
                Long currCode = wm.getCurrentWard().getCode();

                wardLegacyToCurrent.computeIfAbsent(legCode, k -> new ArrayList<>()).add(currCode);
                wardCurrentToLegacy.computeIfAbsent(currCode, k -> new ArrayList<>()).add(legCode);
            }
        }

        loaded = true;
        System.out.println("--- HOÀN TẤT TẢI DỮ LIỆU ĐỊA CHÍNH: "
            + currentProvincesList.size() + " Tỉnh mới, "
            + currentWardsList.size() + " Phường mới ---");
    }

    public boolean isLoaded() { return loaded; }

    // Getters for maps and lists
    public Map<Long, CurrentProvince> getCurrentProvincesByCode() { return currentProvincesByCode; }
    public Map<Long, CurrentWard> getCurrentWardsByCode() { return currentWardsByCode; }

    public Map<Long, LegacyProvince> getLegacyProvincesByCode() { return legacyProvincesByCode; }
    public Map<Long, LegacyDistrict> getLegacyDistrictsByCode() { return legacyDistrictsByCode; }
    public Map<Long, LegacyWard> getLegacyWardsByCode() { return legacyWardsByCode; }

    public List<CurrentProvince> getCurrentProvincesList() { return currentProvincesList; }
    public List<CurrentWard> getCurrentWardsList() { return currentWardsList; }

    public List<LegacyProvince> getLegacyProvincesList() { return legacyProvincesList; }
    public List<LegacyDistrict> getLegacyDistrictsList() { return legacyDistrictsList; }
    public List<LegacyWard> getLegacyWardsList() { return legacyWardsList; }

    public Map<String, List<AddressAlias>> getAliasMap() { return aliasMap; }

    public Map<Long, List<Long>> getProvinceLegacyToCurrent() { return provinceLegacyToCurrent; }
    public Map<Long, List<Long>> getProvinceCurrentToLegacy() { return provinceCurrentToLegacy; }

    public Map<Long, List<Long>> getWardLegacyToCurrent() { return wardLegacyToCurrent; }
    public Map<Long, List<Long>> getWardCurrentToLegacy() { return wardCurrentToLegacy; }
}
