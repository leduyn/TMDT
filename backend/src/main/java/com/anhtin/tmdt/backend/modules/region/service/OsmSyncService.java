package com.anhtin.tmdt.backend.modules.region.service;

import com.anhtin.tmdt.backend.modules.region.dto.*;
import com.anhtin.tmdt.backend.modules.region.entity.LegacyDistrict;
import com.anhtin.tmdt.backend.modules.region.entity.OsmSyncTask;
import com.anhtin.tmdt.backend.modules.region.repository.LegacyDistrictRepository;
import com.anhtin.tmdt.backend.modules.region.repository.LegacyProvinceRepository;
import com.anhtin.tmdt.backend.modules.region.repository.OsmSyncTaskRepository;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.io.*;
import java.time.LocalDateTime;
import java.util.*;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.stream.Collectors;

@Service
@SuppressWarnings("null")
public class OsmSyncService {

    @Autowired
    private OsmSyncTaskRepository taskRepository;

    @Autowired
    private LegacyProvinceRepository legacyProvinceRepository;

    @Autowired
    private LegacyDistrictRepository legacyDistrictRepository;

    @Value("${app.osm-sync.python-path:python}")
    private String pythonPath;

    @Value("${app.osm-sync.output-dir:osm_addresses}")
    private String outputDir;

    @Value("${app.osm-sync.boundary-file:vietnam_boundaries.geojson}")
    private String boundaryFile;

    private final ExecutorService executor = Executors.newSingleThreadExecutor();
    private volatile boolean isRunning = false;
    private final ObjectMapper mapper = new ObjectMapper();

    public synchronized Map<String, Object> startSync(OsmSyncRequest request) {
        if (isRunning) {
            throw new IllegalStateException("Đang có đồng bộ khác chạy. Vui lòng đợi hoàn tất.");
        }

        List<OsmSyncTask> tasks = new ArrayList<>();
        int order = 0;

        // 1. Handle provinceCodes: auto-expand to district tasks
        List<Long> provinceCodes = request != null ? request.getProvinceCodes() : null;
        if (provinceCodes != null) {
            for (Long pcode : provinceCodes) {
                // Cancel stale tasks from previous runs of this province
                taskRepository.cancelByProvinceCode(pcode);
                // Get province name
                String pname = legacyProvinceRepository.findByCode(pcode)
                    .map(lp -> lp.getName()).orElse("Tỉnh " + pcode);
                // Find all districts for this province
                List<LegacyDistrict> districts = legacyDistrictRepository.findByProvinceCode(pcode);
                if (districts.isEmpty()) {
                    // No districts found — create single task for the whole province
                    OsmSyncTask task = createTask(pcode, pname, null, null, order++);
                    tasks.add(taskRepository.save(task));
                } else {
                    for (LegacyDistrict d : districts) {
                        OsmSyncTask task = createTask(pcode, pname, d.getCode(), d.getName(), order++);
                        tasks.add(taskRepository.save(task));
                    }
                }
            }
        }

        // 2. Handle individual district requests
        List<OsmSyncRequest.DistrictRequest> districtReqs = request != null ? request.getDistricts() : null;
        if (districtReqs != null) {
            for (OsmSyncRequest.DistrictRequest dr : districtReqs) {
                Optional<LegacyDistrict> distOpt = legacyDistrictRepository.findByCode(dr.getDistrictCode());
                if (distOpt.isEmpty()) continue;
                LegacyDistrict d = distOpt.get();
                String pname = d.getProvince().getName();
                // Cancel stale task for this district so status reflects only the new run
                taskRepository.cancelByProvinceAndDistrict(dr.getProvinceCode(), dr.getDistrictCode());
                OsmSyncTask task = createTask(dr.getProvinceCode(), pname, d.getCode(), d.getName(), order++);
                tasks.add(taskRepository.save(task));
            }
        }

        if (tasks.isEmpty()) {
            throw new IllegalArgumentException("Không có tỉnh/quận nào được chọn.");
        }

        isRunning = true;
        final List<OsmSyncTask> tasksCopy = new ArrayList<>(tasks);
        executor.submit(() -> runSyncChain(tasksCopy));
        return Map.of("status", "STARTED", "taskCount", tasks.size());
    }

    private OsmSyncTask createTask(Long provinceCode, String provinceName,
                                    Long districtCode, String districtName, int order) {
        OsmSyncTask task = new OsmSyncTask();
        task.setProvinceCode(provinceCode);
        task.setProvinceName(provinceName);
        task.setDistrictCode(districtCode);
        task.setDistrictName(districtName);
        task.setStatus("PENDING");
        task.setTaskOrder(order);
        task.setSyncedCount(0);
        return task;
    }

    private void runSyncChain(List<OsmSyncTask> tasks) {
        try {
            for (int i = 0; i < tasks.size(); i++) {
                if (Thread.currentThread().isInterrupted()) break;
                runSingleTask(tasks.get(i));
                // Small delay between tasks to avoid hammering Overpass
                if (i < tasks.size() - 1) {
                    try { Thread.sleep(500); } catch (InterruptedException e) {
                        Thread.currentThread().interrupt();
                        break;
                    }
                }
            }
        } finally {
            isRunning = false;
        }
    }

    private void runSingleTask(OsmSyncTask task) {
        task.setStatus("RUNNING");
        task.setStartedAt(LocalDateTime.now());
        taskRepository.save(task);

        File outputFile = null;
        try {
            File outDir = new File(outputDir);
            if (!outDir.exists()) outDir.mkdirs();

            String projectRoot = new File(System.getProperty("user.dir")).getParent();
            String scriptPath = projectRoot + File.separator + "fetch_osm_addresses.py";
            String outputDirAbsolute = new File(outputDir).getAbsolutePath();

            // Build command: fetch_osm_addresses.py --province X [--district Y]
            List<String> command = new ArrayList<>(Arrays.asList(
                pythonPath, scriptPath,
                "--province", String.valueOf(task.getProvinceCode()),
                "--output-dir", outputDirAbsolute,
                "--boundary", boundaryFile,
                "--delay", "3"
            ));
            if (task.getDistrictCode() != null) {
                command.add("--district");
                command.add(String.valueOf(task.getDistrictCode()));
            }

            ProcessBuilder pb = new ProcessBuilder(command);
            pb.directory(new File(projectRoot));
            pb.redirectErrorStream(true);
            Process process = pb.start();

            String output = new String(process.getInputStream().readAllBytes(),
                java.nio.charset.StandardCharsets.UTF_8);

            boolean finished = process.waitFor(10, java.util.concurrent.TimeUnit.MINUTES);
            int exitCode;
            if (finished) {
                exitCode = process.exitValue();
            } else {
                process.destroyForcibly();
                exitCode = -1;
                output += "\n[TIMEOUT] Process timed out after 10 minutes";
            }

            if (exitCode != 0) {
                task.setStatus("FAILED");
                String msg = "Exit code: " + exitCode;
                if (!output.isBlank()) {
                    msg += " | " + (output.length() > 500 ? output.substring(0, 500) : output);
                }
                task.setErrorMessage(msg);
                return;
            }

            // Determine output file path from the script output (last OK line)
            int fetchedCount = 0;
            outputFile = findOutputFile(task, output, outputDirAbsolute);
            if (outputFile != null && outputFile.exists()) {
                JsonNode root = mapper.readTree(outputFile);
                fetchedCount = root.has("elements") ? root.get("elements").size() : 0;
                task.setOutputFilePath(outputFile.getAbsolutePath());
            } else {
                // Parse count from script output line: "OK: N elements -> path"
                for (String line : output.split("\n")) {
                    line = line.trim();
                    if (line.startsWith("OK:")) {
                        String[] parts = line.split("\\s+");
                        for (int i = 0; i < parts.length; i++) {
                            if ("elements".equals(parts[i]) && i > 0) {
                                try { fetchedCount = Integer.parseInt(parts[i - 1]); } catch (NumberFormatException e) { /* ignore */ }
                                break;
                            }
                        }
                        break;
                    }
                }
            }

            task.setSyncedCount(fetchedCount);
            task.setTotalElements(fetchedCount);
            taskRepository.save(task);

            if (outputFile == null || !outputFile.exists()) {
                task.setStatus("FAILED");
                task.setErrorMessage("Output file not found after OSM download");
                taskRepository.save(task);
                return;
            }

            // Step 2: Run import_osm_addresses.py with boundary enrichment
            String importScript = projectRoot + File.separator + "import_osm_addresses.py";
            List<String> importCmd = new ArrayList<>(Arrays.asList(
                pythonPath, importScript,
                "--file", outputFile.getAbsolutePath(),
                "--boundary", boundaryFile
            ));
            ProcessBuilder importPb = new ProcessBuilder(importCmd);
            importPb.directory(new File(projectRoot));
            importPb.redirectErrorStream(true);
            Process importProcess = importPb.start();

            String importOutput = new String(importProcess.getInputStream().readAllBytes(),
                java.nio.charset.StandardCharsets.UTF_8);

            boolean importFinished = importProcess.waitFor(5, java.util.concurrent.TimeUnit.MINUTES);
            int importExitCode;
            if (importFinished) {
                importExitCode = importProcess.exitValue();
            } else {
                importProcess.destroyForcibly();
                importExitCode = -1;
                importOutput += "\n[TIMEOUT] Import timed out";
            }

            if (importExitCode == 0) {
                // Parse import count from last output line: "Total imported: X addresses from N files"
                int importedCount = parseImportCount(importOutput);
                task.setStatus("SUCCESS");
                task.setTotalElements(importedCount > 0 ? importedCount : fetchedCount);
                task.setSyncedCount(importedCount > 0 ? importedCount : fetchedCount);
            } else {
                task.setStatus("SUCCESS"); // Fetch succeeded even if import fails
                task.setTotalElements(fetchedCount);
                task.setSyncedCount(fetchedCount);
                String msg = "Import failed (exit " + importExitCode + "), fetch OK";
                if (!importOutput.isBlank()) {
                    msg += " | " + (importOutput.length() > 300 ? importOutput.substring(0, 300) : importOutput);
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

    private File findOutputFile(OsmSyncTask task, String scriptOutput, String outputDirAbsolute) {
        // Try to extract path from "OK: N elements -> path" line
        for (String line : scriptOutput.split("\n")) {
            line = line.trim();
            if (line.contains("OK:") && line.contains("->")) {
                String path = line.substring(line.lastIndexOf("->") + 2).trim();
                File f = new File(path);
                if (f.exists()) return f;
            }
        }
        // Fallback: guess by naming convention using the same absolute dir used by Python
        String dir = outputDirAbsolute != null ? outputDirAbsolute : outputDir;
        if (task.getDistrictCode() != null) {
            return new File(dir, task.getProvinceCode() + "_" + task.getDistrictCode() + "_" + slugify(String.valueOf(task.getDistrictCode())) + ".json");
        }
        return new File(dir, task.getProvinceCode() + "_" + slugify(task.getProvinceName()) + ".json");
    }

    private int parseImportCount(String output) {
        for (String line : output.split("\n")) {
            line = line.trim();
            if (line.startsWith("Total imported:")) {
                String[] parts = line.split("\\s+");
                for (int i = 0; i < parts.length; i++) {
                    if (parts[i].equals("imported:") && i + 1 < parts.length) {
                        try { return Integer.parseInt(parts[i + 1].replace(",", "")); }
                        catch (NumberFormatException e) { /* ignore */ }
                    }
                }
            }
        }
        return 0;
    }

    public OsmSyncProgressDTO getProgress() {
        OsmSyncProgressDTO dto = new OsmSyncProgressDTO();
        List<OsmSyncTask> activeTasks = taskRepository.findByStatusInOrderByTaskOrderAsc(
            Arrays.asList("PENDING", "RUNNING", "SUCCESS", "FAILED"));
        // Only report an in-progress run when at least one task is pending/running.
        // Completed (SUCCESS/FAILED) tasks alone mean the sync has finished.
        boolean inProgress = activeTasks.stream()
            .anyMatch(t -> "PENDING".equals(t.getStatus()) || "RUNNING".equals(t.getStatus()));
        if (!inProgress) {
            dto.setStatus("IDLE");
            return dto;
        }
        dto.setTotalTasks(activeTasks.size());
        int completed = 0;
        int totalSynced = 0;
        String runningName = null;
        Integer runningOrder = null;
        for (OsmSyncTask t : activeTasks) {
            if ("SUCCESS".equals(t.getStatus()) || "FAILED".equals(t.getStatus())) {
                completed++;
            }
            if ("RUNNING".equals(t.getStatus())) {
                String label = t.getDistrictName() != null
                    ? t.getProvinceName() + " - " + t.getDistrictName()
                    : t.getProvinceName();
                runningName = label;
                runningOrder = t.getTaskOrder();
            }
            if (t.getSyncedCount() != null) totalSynced += t.getSyncedCount();
        }
        dto.setCompletedTasks(completed);
        dto.setRunningTaskOrder(runningOrder);
        dto.setRunningTaskName(runningName);
        dto.setTotalSyncedCount(totalSynced);
        dto.setStatus("RUNNING");
        return dto;
    }

    public List<OsmProvinceStatusDTO> getAllStatus() {
        // Get all district-level tasks grouped by province
        Map<Long, List<OsmSyncTask>> tasksByProvince = taskRepository.findAllByOrderByProvinceCodeAsc()
            .stream().filter(t -> t.getDistrictCode() != null)
            .filter(t -> !"CANCELLED".equals(t.getStatus()))
            .collect(Collectors.groupingBy(OsmSyncTask::getProvinceCode));

        Map<Long, OsmSyncTask> provinceOnlyTasks = taskRepository.findAllByOrderByProvinceCodeAsc()
            .stream().filter(t -> t.getDistrictCode() == null)
            .filter(t -> !"CANCELLED".equals(t.getStatus()))
            .collect(Collectors.toMap(OsmSyncTask::getProvinceCode, t -> t, (a, b) -> b));

        List<OsmProvinceStatusDTO> result = new ArrayList<>();
        legacyProvinceRepository.findAll().stream()
            .sorted(Comparator.comparing(p -> p.getCode()))
            .forEach(lp -> {
                OsmProvinceStatusDTO dto = new OsmProvinceStatusDTO();
                dto.setProvinceCode(lp.getCode());
                dto.setProvinceName(lp.getName());

                List<OsmSyncTask> distTasks = tasksByProvince.get(lp.getCode());
                OsmSyncTask provTask = provinceOnlyTasks.get(lp.getCode());

                // Full district list: all legacy districts merged with task status
                List<LegacyDistrict> allDistricts = legacyDistrictRepository.findByProvinceCode(lp.getCode());
                Map<Long, OsmDistrictStatusDTO> taskByDistrict = new HashMap<>();
                if (distTasks != null) {
                    for (OsmSyncTask t : distTasks) {
                        taskByDistrict.putIfAbsent(t.getDistrictCode(), toDistrictDTO(t));
                    }
                }
                List<OsmDistrictStatusDTO> districtDtos = new ArrayList<>();
                Set<Long> seenCodes = new HashSet<>();
                for (LegacyDistrict d : allDistricts) {
                    if (!seenCodes.add(d.getCode())) continue;
                    OsmDistrictStatusDTO existing = taskByDistrict.get(d.getCode());
                    if (existing != null) {
                        districtDtos.add(existing);
                    } else {
                        OsmDistrictStatusDTO dd = new OsmDistrictStatusDTO();
                        dd.setProvinceCode(lp.getCode());
                        dd.setDistrictCode(d.getCode());
                        dd.setDistrictName(d.getName());
                        dd.setStatus("NOT_SYNCED");
                        districtDtos.add(dd);
                    }
                }
                districtDtos.sort(Comparator.comparing(OsmDistrictStatusDTO::getDistrictCode));
                dto.setDistricts(districtDtos);

                if (distTasks != null && !distTasks.isEmpty()) {
                    // Derive province status from district tasks
                    boolean allSuccess = distTasks.stream().allMatch(t -> "SUCCESS".equals(t.getStatus()));
                    boolean anyFailed = distTasks.stream().anyMatch(t -> "FAILED".equals(t.getStatus()));
                    boolean anyRunning = distTasks.stream().anyMatch(t -> "RUNNING".equals(t.getStatus()));
                    boolean anyPending = distTasks.stream().anyMatch(t -> "PENDING".equals(t.getStatus()));

                    if (anyRunning) dto.setStatus("RUNNING");
                    else if (anyPending) dto.setStatus("PENDING");
                    else if (allSuccess) dto.setStatus("SUCCESS");
                    else if (anyFailed) {
                        dto.setStatus("FAILED");
                        // Copy error message from first failed district
                        distTasks.stream()
                            .filter(t -> "FAILED".equals(t.getStatus()))
                            .findFirst()
                            .ifPresent(t -> dto.setErrorMessage(t.getErrorMessage()));
                    }
                    else dto.setStatus("NOT_SYNCED");

                    dto.setTotalElements(distTasks.stream()
                        .mapToInt(t -> t.getTotalElements() != null ? t.getTotalElements() : 0).sum());
                    dto.setSyncedCount(distTasks.stream()
                        .mapToInt(t -> t.getSyncedCount() != null ? t.getSyncedCount() : 0).sum());
                } else if (provTask != null) {
                    dto.setStatus(provTask.getStatus());
                    dto.setTotalElements(provTask.getTotalElements());
                    dto.setSyncedCount(provTask.getSyncedCount());
                    dto.setErrorMessage(provTask.getErrorMessage());
                    dto.setStartedAt(provTask.getStartedAt());
                    dto.setCompletedAt(provTask.getCompletedAt());
                } else {
                    dto.setStatus("NOT_SYNCED");
                }
                result.add(dto);
            });
        return result;
    }

    private OsmDistrictStatusDTO toDistrictDTO(OsmSyncTask task) {
        OsmDistrictStatusDTO dto = new OsmDistrictStatusDTO();
        dto.setProvinceCode(task.getProvinceCode());
        dto.setDistrictCode(task.getDistrictCode());
        dto.setDistrictName(task.getDistrictName());
        dto.setStatus(task.getStatus());
        dto.setTotalElements(task.getTotalElements());
        dto.setSyncedCount(task.getSyncedCount());
        dto.setErrorMessage(task.getErrorMessage());
        dto.setStartedAt(task.getStartedAt());
        dto.setCompletedAt(task.getCompletedAt());
        return dto;
    }

    public PaginatedAddressesDTO getPaginatedAddresses(Long provinceCode, int page, int size) {
        // Get all district tasks for this province and combine their files
        List<OsmSyncTask> tasks = taskRepository.findByProvinceCodeOrderByTaskOrderAsc(provinceCode);
        if (tasks.isEmpty()) {
            return new PaginatedAddressesDTO(Collections.emptyList(), page, size, 0);
        }

        List<OsmAddressDTO> all = new ArrayList<>();
        for (OsmSyncTask task : tasks) {
            if (task.getOutputFilePath() == null) continue;
            File file = new File(task.getOutputFilePath());
            if (!file.exists()) continue;
            try {
                JsonNode root = mapper.readTree(file);
                JsonNode elements = root.get("elements");
                if (elements == null || !elements.isArray()) continue;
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
            } catch (IOException e) {
                // skip file
            }
        }

        int total = all.size();
        int from = Math.min(page * size, total);
        int to = Math.min(from + size, total);
        List<OsmAddressDTO> pageList = all.subList(from, to);
        return new PaginatedAddressesDTO(pageList, page, size, total);
    }

    public List<OsmDistrictStatusDTO> getDistrictStatus(Long provinceCode) {
        // Get all districts from legacy_districts and merge with task data
        List<LegacyDistrict> allDistricts = legacyDistrictRepository.findByProvinceCode(provinceCode);
        Map<Long, OsmDistrictStatusDTO> taskMap = taskRepository
            .findByProvinceCodeOrderByTaskOrderAsc(provinceCode).stream()
            .filter(t -> t.getDistrictCode() != null)
            .filter(t -> !"CANCELLED".equals(t.getStatus()))
            .map(this::toDistrictDTO)
            .collect(Collectors.toMap(OsmDistrictStatusDTO::getDistrictCode, d -> d, (a, b) -> b));

        Set<Long> seenCodes = new HashSet<>();
        List<OsmDistrictStatusDTO> result = new ArrayList<>();
        for (LegacyDistrict d : allDistricts) {
            if (!seenCodes.add(d.getCode())) continue; // deduplicate
            OsmDistrictStatusDTO existing = taskMap.get(d.getCode());
            if (existing != null) {
                result.add(existing);
            } else {
                OsmDistrictStatusDTO dto = new OsmDistrictStatusDTO();
                dto.setProvinceCode(provinceCode);
                dto.setDistrictCode(d.getCode());
                dto.setDistrictName(d.getName());
                dto.setStatus("NOT_SYNCED");
                result.add(dto);
            }
        }
        return result;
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
        return s.toLowerCase().trim()
            .replaceAll("[^\\w\\s-]", "")
            .replaceAll("[\\s_]+", "-");
    }

    public boolean isRunning() {
        return isRunning;
    }
}
