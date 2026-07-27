package com.anhtin.tmdt.backend.modules.region.service;

import com.anhtin.tmdt.backend.modules.region.entity.*;
import com.anhtin.tmdt.backend.modules.region.repository.*;
import com.anhtin.tmdt.backend.modules.region.engine.AddressNormalizer;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class AliasSeeder {

    @Autowired private AddressAliasRepository aliasRepository;
    @Autowired private CurrentProvinceRepository currentProvinceRepository;
    @Autowired private CurrentWardRepository currentWardRepository;
    @Autowired private LegacyProvinceRepository legacyProvinceRepository;
    @Autowired private LegacyDistrictRepository legacyDistrictRepository;
    @Autowired private LegacyWardRepository legacyWardRepository;
    @Autowired private AddressNormalizer normalizer;

    @Transactional
    public void seedAliases() {
        System.out.println("Generating address aliases...");
        
        // Seed Province aliases
        List<CurrentProvince> provinces = currentProvinceRepository.findAll();
        for (CurrentProvince p : provinces) {
            String name = p.getName();
            Long code = p.getCode();
            
            createAlias(name, name, "PROVINCE", code);
            
            String unaccented = normalizer.removeDiacritics(name);
            createAlias(unaccented, name, "PROVINCE", code);

            if (name.contains("Thành phố")) {
                String shortName = name.replace("Thành phố", "").trim();
                createAlias(shortName, name, "PROVINCE", code);
                createAlias(normalizer.removeDiacritics(shortName), name, "PROVINCE", code);
                
                createAlias("TP. " + shortName, name, "PROVINCE", code);
                createAlias("TP " + shortName, name, "PROVINCE", code);
                createAlias("TP." + shortName, name, "PROVINCE", code);
                createAlias("TP" + shortName, name, "PROVINCE", code);
                
                createAlias(normalizer.removeDiacritics("TP. " + shortName), name, "PROVINCE", code);
                createAlias(normalizer.removeDiacritics("TP " + shortName), name, "PROVINCE", code);
                createAlias(normalizer.removeDiacritics("TP." + shortName), name, "PROVINCE", code);
                createAlias(normalizer.removeDiacritics("TP" + shortName), name, "PROVINCE", code);
            }
            if (name.contains("Tỉnh")) {
                String shortName = name.replace("Tỉnh", "").trim();
                createAlias(shortName, name, "PROVINCE", code);
                createAlias(normalizer.removeDiacritics(shortName), name, "PROVINCE", code);
                createAlias("T. " + shortName, name, "PROVINCE", code);
                createAlias("T " + shortName, name, "PROVINCE", code);
                createAlias("T." + shortName, name, "PROVINCE", code);
                createAlias(normalizer.removeDiacritics("T. " + shortName), name, "PROVINCE", code);
            }

            if (name.contains("Hồ Chí Minh")) {
                createAlias("HCM", name, "PROVINCE", code);
                createAlias("TP.HCM", name, "PROVINCE", code);
                createAlias("TP. HCM", name, "PROVINCE", code);
                createAlias("TPHCM", name, "PROVINCE", code);
                createAlias("Sài Gòn", name, "PROVINCE", code);
                createAlias("Sai Gon", name, "PROVINCE", code);
                createAlias("SG", name, "PROVINCE", code);
            }
            if (name.contains("Hà Nội")) {
                createAlias("HN", name, "PROVINCE", code);
                createAlias("TP.HN", name, "PROVINCE", code);
                createAlias("TPHN", name, "PROVINCE", code);
            }
            if (name.contains("Đà Nẵng")) {
                createAlias("ĐN", name, "PROVINCE", code);
                createAlias("DN", name, "PROVINCE", code);
            }
            if (name.contains("Hải Phòng")) {
                createAlias("HP", name, "PROVINCE", code);
            }
        }

        // Seed Ward aliases
        List<CurrentWard> wards = currentWardRepository.findAll();
        for (CurrentWard w : wards) {
            String name = w.getName();
            Long code = w.getCode();

            createAlias(name, name, "WARD", code);
            createAlias(normalizer.removeDiacritics(name), name, "WARD", code);

            if (name.contains("Phường")) {
                String shortName = name.replace("Phường", "").trim();
                createAlias(shortName, name, "WARD", code);
                createAlias(normalizer.removeDiacritics(shortName), name, "WARD", code);
                createAlias("P. " + shortName, name, "WARD", code);
                createAlias("P." + shortName, name, "WARD", code);
                createAlias("P " + shortName, name, "WARD", code);
                createAlias(normalizer.removeDiacritics("P. " + shortName), name, "WARD", code);
                createAlias(normalizer.removeDiacritics("P." + shortName), name, "WARD", code);
                createAlias(normalizer.removeDiacritics("P " + shortName), name, "WARD", code);
            }
            if (name.contains("Xã")) {
                String shortName = name.replace("Xã", "").trim();
                createAlias(shortName, name, "WARD", code);
                createAlias(normalizer.removeDiacritics(shortName), name, "WARD", code);
                createAlias("X. " + shortName, name, "WARD", code);
                createAlias("X." + shortName, name, "WARD", code);
                createAlias("X " + shortName, name, "WARD", code);
                createAlias(normalizer.removeDiacritics("X. " + shortName), name, "WARD", code);
            }
            if (name.contains("Thị trấn")) {
                String shortName = name.replace("Thị trấn", "").trim();
                createAlias(shortName, name, "WARD", code);
                createAlias(normalizer.removeDiacritics(shortName), name, "WARD", code);
                createAlias("TT. " + shortName, name, "WARD", code);
                createAlias("TT." + shortName, name, "WARD", code);
                createAlias("TT " + shortName, name, "WARD", code);
                createAlias(normalizer.removeDiacritics("TT. " + shortName), name, "WARD", code);
            }
        }
        // Seed Legacy Province aliases
        List<LegacyProvince> legacyProvinces = legacyProvinceRepository.findAll();
        for (LegacyProvince p : legacyProvinces) {
            String name = p.getName();
            Long code = p.getCode();
            createAlias(name, name, "PROVINCE", code);
            createAlias(normalizer.removeDiacritics(name), name, "PROVINCE", code);
            if (name.contains("Thành phố")) {
                String shortName = name.replace("Thành phố", "").trim();
                createAlias(shortName, name, "PROVINCE", code);
                createAlias(normalizer.removeDiacritics(shortName), name, "PROVINCE", code);
                createAlias("TP. " + shortName, name, "PROVINCE", code);
                createAlias("TP " + shortName, name, "PROVINCE", code);
                createAlias("TP." + shortName, name, "PROVINCE", code);
                createAlias("TP" + shortName, name, "PROVINCE", code);
                createAlias(normalizer.removeDiacritics("TP. " + shortName), name, "PROVINCE", code);
                createAlias(normalizer.removeDiacritics("TP " + shortName), name, "PROVINCE", code);
                createAlias(normalizer.removeDiacritics("TP." + shortName), name, "PROVINCE", code);
                createAlias(normalizer.removeDiacritics("TP" + shortName), name, "PROVINCE", code);
            }
            if (name.contains("Tỉnh")) {
                String shortName = name.replace("Tỉnh", "").trim();
                createAlias(shortName, name, "PROVINCE", code);
                createAlias(normalizer.removeDiacritics(shortName), name, "PROVINCE", code);
                createAlias("T. " + shortName, name, "PROVINCE", code);
                createAlias("T " + shortName, name, "PROVINCE", code);
                createAlias("T." + shortName, name, "PROVINCE", code);
                createAlias(normalizer.removeDiacritics("T. " + shortName), name, "PROVINCE", code);
            }
            if (name.contains("Hồ Chí Minh")) {
                createAlias("HCM", name, "PROVINCE", code);
                createAlias("TP.HCM", name, "PROVINCE", code);
                createAlias("TP. HCM", name, "PROVINCE", code);
                createAlias("TPHCM", name, "PROVINCE", code);
                createAlias("Sài Gòn", name, "PROVINCE", code);
                createAlias("Sai Gon", name, "PROVINCE", code);
                createAlias("SG", name, "PROVINCE", code);
            }
            if (name.contains("Hà Nội")) {
                createAlias("HN", name, "PROVINCE", code);
                createAlias("TP.HN", name, "PROVINCE", code);
                createAlias("TPHN", name, "PROVINCE", code);
            }
            if (name.contains("Đà Nẵng")) {
                createAlias("ĐN", name, "PROVINCE", code);
                createAlias("DN", name, "PROVINCE", code);
            }
            if (name.contains("Hải Phòng")) {
                createAlias("HP", name, "PROVINCE", code);
            }
        }

        // Seed Legacy District aliases
        List<LegacyDistrict> legacyDistricts = legacyDistrictRepository.findAll();
        for (LegacyDistrict d : legacyDistricts) {
            String name = d.getName();
            Long code = d.getCode();
            createAlias(name, name, "DISTRICT", code);
            createAlias(normalizer.removeDiacritics(name), name, "DISTRICT", code);
            if (name.contains("Quận")) {
                String shortName = name.replace("Quận", "").trim();
                createAlias(shortName, name, "DISTRICT", code);
                createAlias(normalizer.removeDiacritics(shortName), name, "DISTRICT", code);
                createAlias("Q. " + shortName, name, "DISTRICT", code);
                createAlias("Q." + shortName, name, "DISTRICT", code);
                createAlias("Q " + shortName, name, "DISTRICT", code);
                createAlias(normalizer.removeDiacritics("Q. " + shortName), name, "DISTRICT", code);
                createAlias(normalizer.removeDiacritics("Q." + shortName), name, "DISTRICT", code);
                createAlias(normalizer.removeDiacritics("Q " + shortName), name, "DISTRICT", code);
            }
            if (name.contains("Huyện")) {
                String shortName = name.replace("Huyện", "").trim();
                createAlias(shortName, name, "DISTRICT", code);
                createAlias(normalizer.removeDiacritics(shortName), name, "DISTRICT", code);
                createAlias("H. " + shortName, name, "DISTRICT", code);
                createAlias("H." + shortName, name, "DISTRICT", code);
                createAlias("H " + shortName, name, "DISTRICT", code);
                createAlias(normalizer.removeDiacritics("H. " + shortName), name, "DISTRICT", code);
            }
            if (name.contains("Thành phố")) {
                String shortName = name.replace("Thành phố", "").trim();
                createAlias(shortName, name, "DISTRICT", code);
                createAlias(normalizer.removeDiacritics(shortName), name, "DISTRICT", code);
                createAlias("TP. " + shortName, name, "DISTRICT", code);
                createAlias("TP." + shortName, name, "DISTRICT", code);
                createAlias("TP " + shortName, name, "DISTRICT", code);
            }
            if (name.contains("Thị xã")) {
                String shortName = name.replace("Thị xã", "").trim();
                createAlias(shortName, name, "DISTRICT", code);
                createAlias(normalizer.removeDiacritics(shortName), name, "DISTRICT", code);
                createAlias("TX. " + shortName, name, "DISTRICT", code);
                createAlias("TX." + shortName, name, "DISTRICT", code);
                createAlias("TX " + shortName, name, "DISTRICT", code);
                createAlias(normalizer.removeDiacritics("TX. " + shortName), name, "DISTRICT", code);
            }
        }

        // Seed Legacy Ward aliases
        List<LegacyWard> legacyWards = legacyWardRepository.findAll();
        for (LegacyWard w : legacyWards) {
            String name = w.getName();
            Long code = w.getCode();
            createAlias(name, name, "WARD", code);
            createAlias(normalizer.removeDiacritics(name), name, "WARD", code);
            if (name.contains("Phường")) {
                String shortName = name.replace("Phường", "").trim();
                createAlias(shortName, name, "WARD", code);
                createAlias(normalizer.removeDiacritics(shortName), name, "WARD", code);
                createAlias("P. " + shortName, name, "WARD", code);
                createAlias("P." + shortName, name, "WARD", code);
                createAlias("P " + shortName, name, "WARD", code);
                createAlias(normalizer.removeDiacritics("P. " + shortName), name, "WARD", code);
                createAlias(normalizer.removeDiacritics("P." + shortName), name, "WARD", code);
                createAlias(normalizer.removeDiacritics("P " + shortName), name, "WARD", code);
            }
            if (name.contains("Xã")) {
                String shortName = name.replace("Xã", "").trim();
                createAlias(shortName, name, "WARD", code);
                createAlias(normalizer.removeDiacritics(shortName), name, "WARD", code);
                createAlias("X. " + shortName, name, "WARD", code);
                createAlias("X." + shortName, name, "WARD", code);
                createAlias("X " + shortName, name, "WARD", code);
                createAlias(normalizer.removeDiacritics("X. " + shortName), name, "WARD", code);
            }
            if (name.contains("Thị trấn")) {
                String shortName = name.replace("Thị trấn", "").trim();
                createAlias(shortName, name, "WARD", code);
                createAlias(normalizer.removeDiacritics(shortName), name, "WARD", code);
                createAlias("TT. " + shortName, name, "WARD", code);
                createAlias("TT." + shortName, name, "WARD", code);
                createAlias("TT " + shortName, name, "WARD", code);
                createAlias(normalizer.removeDiacritics("TT. " + shortName), name, "WARD", code);
            }
        }

        System.out.println("Address aliases generation completed!");
    }

    private void createAlias(String aliasText, String canonicalName, String entityType, Long entityCode) {
        if (aliasText == null || aliasText.trim().isEmpty()) return;
        
        String key = aliasText.toLowerCase().trim();
        List<AddressAlias> existing = aliasRepository.findByAlias(key);
        
        boolean found = false;
        for (AddressAlias ea : existing) {
            if (ea.getEntityType().equalsIgnoreCase(entityType) && ea.getEntityCode().equals(entityCode)) {
                found = true;
                break;
            }
        }
        
        if (!found) {
            AddressAlias alias = new AddressAlias();
            alias.setAlias(key);
            alias.setCanonicalName(canonicalName);
            alias.setEntityType(entityType);
            alias.setEntityCode(entityCode);
            aliasRepository.save(alias);
        }
    }
}
