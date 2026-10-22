package com.anhtin.tmdt.backend.modules.region.service;

import com.anhtin.tmdt.backend.modules.region.cache.RegionCacheManager;
import com.anhtin.tmdt.backend.modules.region.entity.*;
import com.anhtin.tmdt.backend.modules.region.repository.*;
import com.anhtin.tmdt.backend.modules.region.engine.AddressNormalizer;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;

import javax.net.ssl.*;
import java.io.IOException;
import java.net.HttpURLConnection;
import java.security.cert.X509Certificate;
import java.time.LocalDateTime;
import java.util.*;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

@Service
@SuppressWarnings("null")
public class RegionSyncService {

    @Autowired private CurrentProvinceRepository currentProvinceRepository;
    @Autowired private CurrentWardRepository currentWardRepository;

    @Autowired private LegacyProvinceRepository legacyProvinceRepository;
    @Autowired private LegacyDistrictRepository legacyDistrictRepository;
    @Autowired private LegacyWardRepository legacyWardRepository;

    @Autowired private ProvinceMappingRepository provinceMappingRepository;
    @Autowired private WardMappingRepository wardMappingRepository;

    @Autowired private SyncHistoryRepository syncHistoryRepository;
    @Autowired private RegionCacheManager cacheManager;
    @Autowired private AliasSeeder aliasSeeder;
    @Autowired private AddressNormalizer normalizer;

    private final ExecutorService executor = Executors.newSingleThreadExecutor();
    private final RestTemplate restTemplate = createUnsecureRestTemplate();

    private volatile boolean isRunning = false;
    private volatile int progressCount = 0;
    private volatile int totalCount = 0;
    private volatile String currentStatusMsg = "Idle";

    public boolean isSyncing() {
        return isRunning;
    }

    public int getProgressCount() {
        return progressCount;
    }

    public int getTotalCount() {
        return totalCount;
    }

    public String getCurrentStatusMsg() {
        return currentStatusMsg;
    }

    public synchronized void triggerSync(String triggeredBy) {
        if (isRunning) {
            return;
        }

        isRunning = true;
        progressCount = 0;
        totalCount = 0;
        currentStatusMsg = "Starting sync...";

        SyncHistory history = new SyncHistory();
        history.setSyncType("FULL_SYNC");
        history.setStatus("RUNNING");
        history.setStartedAt(LocalDateTime.now());
        history.setTriggeredBy(triggeredBy);
        final SyncHistory savedHistory = syncHistoryRepository.save(history);

        executor.submit(() -> {
            try {
                runSyncFlow(savedHistory);
            } catch (Exception e) {
                e.printStackTrace();
                savedHistory.setStatus("FAILED");
                savedHistory.setErrorMessage(e.getMessage() != null ? e.getMessage() : "Unknown error during sync");
                savedHistory.setCompletedAt(LocalDateTime.now());
                syncHistoryRepository.save(savedHistory);
            } finally {
                isRunning = false;
                currentStatusMsg = "Completed with status: " + savedHistory.getStatus();
                cacheManager.reload();
            }
        });
    }

    private void runSyncFlow(SyncHistory history) throws Exception {
        // --- 1. SYNC LEGACY DATA (v1 API) ---
        currentStatusMsg = "Fetching legacy provinces...";
        System.out.println("Fetching legacy provinces from v1 API...");
        ProvinceV1[] provincesV1 = restTemplate.getForObject("https://provinces.open-api.vn/api/p/", ProvinceV1[].class);
        if (provincesV1 == null) {
            throw new RuntimeException("Could not fetch provinces from v1 API");
        }

        Map<Long, LegacyProvince> legacyProvincesMap = new HashMap<>();
        Map<Long, LegacyDistrict> legacyDistrictsMap = new HashMap<>();
        Map<Long, LegacyWard> legacyWardsMap = new HashMap<>();

        currentStatusMsg = "Syncing legacy hierarchy...";
        totalCount = provincesV1.length;
        for (ProvinceV1 pData : provincesV1) {
            progressCount++;
            currentStatusMsg = "Syncing legacy province: " + pData.name;

            // Save LegacyProvince
            LegacyProvince lp = legacyProvinceRepository.findByCode((long) pData.code)
                    .orElse(new LegacyProvince());
            lp.setCode((long) pData.code);
            lp.setName(pData.name);
            lp.setCodename(pData.codename);
            lp.setDivisionType(pData.division_type);
            lp.setPhoneCode(pData.phone_code);
            lp.setNameSearch(normalizer.removeDiacritics(pData.name).toLowerCase());
            lp = legacyProvinceRepository.save(lp);
            legacyProvincesMap.put(lp.getCode(), lp);

            // Fetch detailed hierarchy (legacy districts + wards)
            try {
                ProvinceV1 detail = restTemplate.getForObject(
                    "https://provinces.open-api.vn/api/p/" + pData.code + "?depth=3",
                    ProvinceV1.class
                );
                if (detail != null && detail.districts != null) {
                    for (DistrictV1 dData : detail.districts) {
                        LegacyDistrict ld = legacyDistrictRepository.findByCode((long) dData.code)
                                .orElse(new LegacyDistrict());
                        ld.setCode((long) dData.code);
                        ld.setName(dData.name);
                        ld.setCodename(dData.codename);
                        ld.setDivisionType(dData.division_type);
                        ld.setNameSearch(normalizer.removeDiacritics(dData.name).toLowerCase());
                        ld.setProvince(lp);
                        ld = legacyDistrictRepository.save(ld);
                        legacyDistrictsMap.put(ld.getCode(), ld);

                        if (dData.wards != null) {
                            for (WardV1 wData : dData.wards) {
                                LegacyWard lw = legacyWardRepository.findByCode((long) wData.code)
                                        .orElse(new LegacyWard());
                                lw.setCode((long) wData.code);
                                lw.setName(wData.name);
                                lw.setCodename(wData.codename);
                                lw.setDivisionType(wData.division_type);
                                lw.setNameSearch(normalizer.removeDiacritics(wData.name).toLowerCase());
                                lw.setDistrict(ld);
                                lw = legacyWardRepository.save(lw);
                                legacyWardsMap.put(lw.getCode(), lw);
                            }
                        }
                    }
                }
                Thread.sleep(50);
            } catch (Exception e) {
                System.err.println("Failed to sync legacy details for province " + pData.name + ": " + e.getMessage());
            }
        }

        // --- 2. SYNC CURRENT DATA (v2 API) ---
        // Current system: Province -> Ward (no district)
        currentStatusMsg = "Fetching current provinces (v2)...";
        System.out.println("Fetching current provinces from v2 API...");
        ProvinceV2[] provincesV2 = restTemplate.getForObject("https://provinces.open-api.vn/api/v2/p/", ProvinceV2[].class);
        if (provincesV2 == null) {
            throw new RuntimeException("Could not fetch current provinces from v2 API");
        }

        Map<Long, CurrentProvince> currentProvincesMap = new HashMap<>();

        for (ProvinceV2 pData : provincesV2) {
            CurrentProvince cp = currentProvinceRepository.findByCode((long) pData.code)
                    .orElse(new CurrentProvince());
            cp.setCode((long) pData.code);
            cp.setName(pData.name);
            cp.setCodename(pData.codename);
            cp.setDivisionType(pData.division_type);
            cp.setPhoneCode(pData.phone_code);
            cp.setNameSearch(normalizer.removeDiacritics(pData.name).toLowerCase());
            cp = currentProvinceRepository.save(cp);
            currentProvincesMap.put(cp.getCode(), cp);

            // Create mapping for province
            LegacyProvince lp = legacyProvincesMap.get(cp.getCode());
            if (lp != null) {
                ProvinceMapping pm = provinceMappingRepository.findByLegacyProvinceIdAndCurrentProvinceId(lp.getId(), cp.getId())
                        .orElse(new ProvinceMapping());
                pm.setLegacyProvince(lp);
                pm.setCurrentProvince(cp);
                provinceMappingRepository.save(pm);
            }
        }

        // --- 3. SYNC CURRENT WARDS (v2 API, no district) ---
        currentStatusMsg = "Fetching current wards (v2)...";
        System.out.println("Fetching current wards from v2 API...");
        WardV2[] wardsV2 = restTemplate.getForObject("https://provinces.open-api.vn/api/v2/w/", WardV2[].class);
        if (wardsV2 == null) {
            throw new RuntimeException("Could not fetch current wards from v2 API");
        }

        currentStatusMsg = "Mapping current wards to provinces and legacy...";
        progressCount = 0;
        totalCount = wardsV2.length;

        int recordsSaved = 0;

        for (WardV2 wData : wardsV2) {
            progressCount++;
            if (progressCount % 100 == 0) {
                currentStatusMsg = "Mapping wards: " + progressCount + "/" + totalCount;
            }

            CurrentWard cw = currentWardRepository.findByCode((long) wData.code)
                    .orElse(new CurrentWard());
            cw.setCode((long) wData.code);
            cw.setName(wData.name);
            cw.setCodename(wData.codename);
            cw.setDivisionType(wData.division_type);
            cw.setShortCodename(wData.short_codename);
            cw.setNameSearch(normalizer.removeDiacritics(wData.name).toLowerCase());

            // Current ward belongs directly to province (no district)
            CurrentProvince province = currentProvincesMap.get((long) wData.province_code);
            if (province == null) {
                System.out.println("   - Skipping ward " + wData.name + " (code=" + wData.code + "): cannot find province");
                continue;
            }
            cw.setProvince(province);
            cw = currentWardRepository.save(cw);
            recordsSaved++;

            // Fetch to-legacies mapping for legacy ward relationship
            LegacyWardMapping[] legacyMappings = null;
            try {
                legacyMappings = restTemplate.getForObject(
                    "https://provinces.open-api.vn/api/v2/w/" + wData.code + "/to-legacies/",
                    LegacyWardMapping[].class
                );
                Thread.sleep(10);
            } catch (Exception e) {
                // Ignore API lookup errors
            }

            if (legacyMappings != null) {
                for (LegacyWardMapping lm : legacyMappings) {
                    LegacyWard lw = legacyWardsMap.get((long) lm.code);
                    if (lw != null) {
                        WardMapping wm = wardMappingRepository.findByLegacyWardIdAndCurrentWardId(lw.getId(), cw.getId())
                                .orElse(new WardMapping());
                        wm.setLegacyWard(lw);
                        wm.setCurrentWard(cw);
                        wardMappingRepository.save(wm);
                    }
                }
            }
        }

        // --- 4. SEED ALIASES ---
        currentStatusMsg = "Seeding address aliases...";
        aliasSeeder.seedAliases();

        history.setStatus("SUCCESS");
        history.setTotalRecords(recordsSaved);
        history.setCompletedAt(LocalDateTime.now());
        syncHistoryRepository.save(history);
        System.out.println("Sync completed successfully!");
    }

    private RestTemplate createUnsecureRestTemplate() {
        try {
            TrustManager[] trustAllCerts = new TrustManager[]{
                new X509TrustManager() {
                    public X509Certificate[] getAcceptedIssuers() { return null; }
                    public void checkClientTrusted(X509Certificate[] certs, String authType) {}
                    public void checkServerTrusted(X509Certificate[] certs, String authType) {}
                }
            };

            SSLContext sc = SSLContext.getInstance("SSL");
            sc.init(null, trustAllCerts, new java.security.SecureRandom());
            HttpsURLConnection.setDefaultSSLSocketFactory(sc.getSocketFactory());

            HostnameVerifier allHostsValid = (hostname, session) -> true;
            HttpsURLConnection.setDefaultHostnameVerifier(allHostsValid);

            return new RestTemplate(new SimpleClientHttpRequestFactory() {
                @Override
                protected void prepareConnection(HttpURLConnection connection, String httpMethod) throws IOException {
                    if (connection instanceof HttpsURLConnection) {
                        ((HttpsURLConnection) connection).setSSLSocketFactory(sc.getSocketFactory());
                        ((HttpsURLConnection) connection).setHostnameVerifier(allHostsValid);
                    }
                    super.prepareConnection(connection, httpMethod);
                }
            });
        } catch (Exception e) {
            return new RestTemplate();
        }
    }

    // Static API DTO classes
    public static class ProvinceV1 {
        public String name;
        public int code;
        public String codename;
        public String division_type;
        public int phone_code;
        public List<DistrictV1> districts;
    }

    public static class DistrictV1 {
        public String name;
        public int code;
        public String codename;
        public String division_type;
        public int province_code;
        public List<WardV1> wards;
    }

    public static class WardV1 {
        public String name;
        public int code;
        public String codename;
        public String division_type;
        public int district_code;
    }

    public static class ProvinceV2 {
        public String name;
        public int code;
        public String codename;
        public String division_type;
        public int phone_code;
    }

    public static class WardV2 {
        public String name;
        public int code;
        public String codename;
        public String division_type;
        public String short_codename;
        public int province_code;
    }

    public static class LegacyWardMapping {
        public String name;
        public int code;
        public String division_type;
        public String codename;
        public int district_code;
        public int province_code;
    }
}
