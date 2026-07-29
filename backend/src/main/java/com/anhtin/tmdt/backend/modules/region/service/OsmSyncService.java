package com.anhtin.tmdt.backend.modules.region.service;

import com.anhtin.tmdt.backend.modules.region.dto.OsmAddressDTO;
import com.anhtin.tmdt.backend.modules.region.dto.OsmProvinceStatusDTO;
import com.anhtin.tmdt.backend.modules.region.dto.PaginatedAddressesDTO;
import com.anhtin.tmdt.backend.modules.region.entity.OsmSyncTask;
import com.anhtin.tmdt.backend.modules.region.repository.LegacyProvinceRepository;
import com.anhtin.tmdt.backend.modules.region.repository.OsmSyncTaskRepository;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.io.File;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Paths;
import java.time.LocalDateTime;
import java.util.*;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.stream.Collectors;

@Service
public class OsmSyncService {

    @Autowired
    private OsmSyncTaskRepository taskRepository;

    @Autowired
    private LegacyProvinceRepository legacyProvinceRepository;

    @Value("${app.osm-sync.python-path:python}")
    private String pythonPath;

    @Value("${app.osm-sync.output-dir:osm_addresses}")
    private String outputDir;

    private final ExecutorService executor = Executors.newSingleThreadExecutor();
    private volatile boolean isRunning = false;
    private final ObjectMapper mapper = new ObjectMapper();

    public synchronized Map<String, Object> startSync(List<Long> provinceCodes) {
        if (isRunning) {
            throw new IllegalStateException("Đang có đồng bộ khác chạy. Vui lòng đợi hoàn tất.");
        }

        if (provinceCodes == null || provinceCodes.isEmpty()) {
            provinceCodes = legacyProvinceRepository.findAll().stream()
                .map(p -> p.getCode())
                .sorted()
                .collect(Collectors.toList());
        }

        List<OsmSyncTask> tasks = new ArrayList<>();
        for (Long code : provinceCodes) {
            Optional<OsmSyncTask> existing = taskRepository.findByProvinceCode(code);
            OsmSyncTask task = existing.orElse(new OsmSyncTask());
            task.setProvinceCode(code);
            task.setStatus("PENDING");
            task.setStartedAt(null);
            task.setCompletedAt(null);
            task.setErrorMessage(null);
            task.setTotalElements(null);
            task.setOutputFilePath(null);
            if (task.getProvinceName() == null) {
                legacyProvinceRepository.findByCode(code).ifPresent(lp -> task.setProvinceName(lp.getName()));
            }
            tasks.add(taskRepository.save(task));
        }

        isRunning = true;
        executor.submit(() -> runSyncChain(tasks));
        return Map.of("status", "STARTED", "taskCount", tasks.size());
    }

    private void runSyncChain(List<OsmSyncTask> tasks) {
        try {
            for (OsmSyncTask task : tasks) {
                runSingleTask(task);
            }
        } finally {
            isRunning = false;
        }
    }

    private void runSingleTask(OsmSyncTask task) {
        task.setStatus("RUNNING");
        task.setStartedAt(LocalDateTime.now());
        taskRepository.save(task);

        String fileName = task.getProvinceCode() + "_" + slugify(task.getProvinceName()) + ".json";
        File outputFile = new File(outputDir, fileName);

        try {
            File outDir = new File(outputDir);
            if (!outDir.exists()) outDir.mkdirs();

            // Delete previous output file if exists
            if (outputFile.exists()) outputFile.delete();

            String projectRoot = new File(System.getProperty("user.dir")).getParent();
            String scriptPath = projectRoot + File.separator + "fetch_osm_addresses.py";
            String outputDirAbsolute = new File(outputDir).getAbsolutePath();

            ProcessBuilder pb = new ProcessBuilder(
                pythonPath,
                scriptPath,
                "--province", String.valueOf(task.getProvinceCode()),
                "--output-dir", outputDirAbsolute,
                "--delay", "1"
            );
            pb.directory(new File(projectRoot));
            pb.redirectErrorStream(true);

            Process process = pb.start();

            // Read merged stdout+stderr
            String output = new String(process.getInputStream().readAllBytes(), java.nio.charset.StandardCharsets.UTF_8);

            boolean finished = process.waitFor(10, java.util.concurrent.TimeUnit.MINUTES);
            int exitCode;
            if (finished) {
                exitCode = process.exitValue();
            } else {
                process.destroyForcibly();
                exitCode = -1;
                output += "\n[TIMEOUT] Process timed out after 10 minutes";
            }

            if (exitCode == 0 && outputFile.exists()) {
                JsonNode root = mapper.readTree(outputFile);
                int count = root.has("elements") ? root.get("elements").size() : 0;
                task.setStatus("SUCCESS");
                task.setTotalElements(count);
                task.setOutputFilePath(outputFile.getAbsolutePath());
            } else {
                task.setStatus("FAILED");
                String msg = "Exit code: " + exitCode;
                if (!output.isBlank()) {
                    msg += " | " + (output.length() > 500 ? output.substring(0, 500) : output);
                }
                task.setErrorMessage(msg);
            }
        } catch (IOException e) {
            task.setStatus("FAILED");
            task.setErrorMessage("IO Error: " + e.getMessage());
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            task.setStatus("FAILED");
            task.setErrorMessage("Interrupted");
        } finally {
            task.setCompletedAt(LocalDateTime.now());
            taskRepository.save(task);
        }
    }

    public List<OsmProvinceStatusDTO> getAllStatus() {
        Map<Long, OsmSyncTask> taskMap = taskRepository.findAllByOrderByProvinceCodeAsc().stream()
            .collect(Collectors.toMap(OsmSyncTask::getProvinceCode, t -> t, (a, b) -> b));

        List<OsmProvinceStatusDTO> result = new ArrayList<>();
        legacyProvinceRepository.findAll().stream()
            .sorted(Comparator.comparing(p -> p.getCode()))
            .forEach(lp -> {
                OsmSyncTask task = taskMap.get(lp.getCode());
                OsmProvinceStatusDTO dto = new OsmProvinceStatusDTO();
                dto.setProvinceCode(lp.getCode());
                dto.setProvinceName(lp.getName());
                if (task != null) {
                    dto.setStatus(task.getStatus());
                    dto.setTotalElements(task.getTotalElements());
                    dto.setErrorMessage(task.getErrorMessage());
                    dto.setStartedAt(task.getStartedAt());
                    dto.setCompletedAt(task.getCompletedAt());
                } else {
                    dto.setStatus("NOT_SYNCED");
                }
                result.add(dto);
            });
        return result;
    }

    public PaginatedAddressesDTO getPaginatedAddresses(Long provinceCode, int page, int size) {
        Optional<OsmSyncTask> taskOpt = taskRepository.findByProvinceCode(provinceCode);
        if (taskOpt.isEmpty() || taskOpt.get().getOutputFilePath() == null) {
            return new PaginatedAddressesDTO(Collections.emptyList(), page, size, 0);
        }

        File file = new File(taskOpt.get().getOutputFilePath());
        if (!file.exists()) {
            // Try to find by naming convention
            String provinceName = taskOpt.get().getProvinceName();
            String fileName = provinceCode + "_" + slugify(provinceName) + ".json";
            file = new File(outputDir, fileName);
            if (!file.exists()) {
                // Try scanning directory
                File dir = new File(outputDir);
                if (dir.exists()) {
                    File[] matches = dir.listFiles((d, name) -> name.startsWith(provinceCode + "_") && name.endsWith(".json"));
                    if (matches != null && matches.length > 0) {
                        file = matches[0];
                    }
                }
            }
        }

        if (!file.exists()) {
            return new PaginatedAddressesDTO(Collections.emptyList(), page, size, 0);
        }

        try {
            JsonNode root = mapper.readTree(file);
            JsonNode elements = root.get("elements");
            if (elements == null || !elements.isArray()) {
                return new PaginatedAddressesDTO(Collections.emptyList(), page, size, 0);
            }

            List<OsmAddressDTO> all = new ArrayList<>();
            for (JsonNode el : elements) {
                OsmAddressDTO dto = new OsmAddressDTO();
                dto.setType(el.get("type").asText());
                dto.setId(el.get("id").asLong());
                dto.setOsmId(dto.getType() + "/" + dto.getId());

                JsonNode center = el.get("center");
                if (center != null) {
                    dto.setLat(center.get("lat").asDouble());
                    dto.setLon(center.get("lon").asDouble());
                } else if (el.has("lat") && el.has("lon")) {
                    dto.setLat(el.get("lat").asDouble());
                    dto.setLon(el.get("lon").asDouble());
                }

                JsonNode tags = el.get("tags");
                if (tags != null) {
                    dto.setHousenumber(getTag(tags, "addr:housenumber"));
                    dto.setStreet(getTag(tags, "addr:street"));
                    dto.setWard(getTag(tags, "addr:ward", "addr:subdistrict", "addr:hamlet"));
                    dto.setDistrict(getTag(tags, "addr:district", "addr:county"));
                    dto.setCity(getTag(tags, "addr:city", "addr:province"));
                }
                all.add(dto);
            }

            int total = all.size();
            int from = Math.min(page * size, total);
            int to = Math.min(from + size, total);
            List<OsmAddressDTO> pageList = all.subList(from, to);

            return new PaginatedAddressesDTO(pageList, page, size, total);
        } catch (IOException e) {
            return new PaginatedAddressesDTO(Collections.emptyList(), page, size, 0);
        }
    }

    private String getTag(JsonNode tags, String... keys) {
        for (String key : keys) {
            JsonNode node = tags.get(key);
            if (node != null && !node.asText().isBlank()) {
                return node.asText();
            }
        }
        return null;
    }

    private String slugify(String s) {
        String result = s.toLowerCase().trim()
            .replaceAll("[^\\w\\s-]", "")
            .replaceAll("[\\s_]+", "-");
        return result;
    }

    public boolean isRunning() {
        return isRunning;
    }
}
