package com.anhtin.tmdt.backend.modules.survey.controller;

import com.anhtin.tmdt.backend.modules.common.dto.MessageResponse;
import com.anhtin.tmdt.backend.modules.survey.dto.RuntimeAnswerRequest;
import com.anhtin.tmdt.backend.modules.survey.dto.SurveyAssignmentDTO;
import com.anhtin.tmdt.backend.modules.survey.dto.SurveyQuestionDTO;
import com.anhtin.tmdt.backend.modules.survey.dto.SurveyAssignmentStatsDTO;
import com.anhtin.tmdt.backend.modules.survey.dto.SurveyReportDTO;
import com.anhtin.tmdt.backend.modules.survey.dto.SurveyTemplateDTO;
import com.anhtin.tmdt.backend.modules.survey.dto.SurveyAnswerInfoDTO;
import com.anhtin.tmdt.backend.modules.survey.entity.SurveyAnswer;
import com.anhtin.tmdt.backend.modules.survey.entity.SurveyAssignment;
import com.anhtin.tmdt.backend.modules.survey.entity.SurveyContext;
import com.anhtin.tmdt.backend.modules.survey.entity.SurveyQuestion;
import com.anhtin.tmdt.backend.modules.survey.entity.SurveyTemplate;
import com.anhtin.tmdt.backend.modules.survey.service.SurveyEngineService;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/survey")
@CrossOrigin(origins = "*")
public class SurveyController {

    @Autowired
    private SurveyEngineService surveyEngineService;

    // ──────────────────────────────────────────────
    //  TARGET TYPES
    // ──────────────────────────────────────────────

    @GetMapping("/target-types")
    public List<String> getTargetTypes() {
        return surveyEngineService.getTargetTypes();
    }

    // ──────────────────────────────────────────────
    //  RUNTIME ENGINE (public)
    // ──────────────────────────────────────────────

    @GetMapping("/runtime")
    public List<SurveyQuestionDTO> getRuntimeQuestions(
            @RequestParam String targetType,
            @RequestParam String targetId,
            @RequestParam(required = false) Long agencyId,
            @RequestParam(required = false) String context) {
        return surveyEngineService.getQuestionsForTarget(targetType, targetId, agencyId, context);
    }

    @PostMapping("/runtime/answers")
    public ResponseEntity<?> submitRuntimeAnswers(@Valid @RequestBody RuntimeAnswerRequest request) {
        surveyEngineService.submitAnswers(request);
        return ResponseEntity.ok(new MessageResponse("Đã gửi câu trả lời khảo sát"));
    }

    // ──────────────────────────────────────────────
    //  QUESTION CRUD (COMPANY)
    // ──────────────────────────────────────────────

    @GetMapping("/questions")
    @PreAuthorize("hasRole('COMPANY')")
    public List<SurveyQuestionDTO> getAllQuestions() {
        return surveyEngineService.getAllQuestions();
    }

    @GetMapping("/questions/{id}")
    @PreAuthorize("hasRole('COMPANY')")
    public SurveyQuestionDTO getQuestionById(@PathVariable Long id) {
        return surveyEngineService.getQuestionById(id);
    }

    @PostMapping("/questions")
    @PreAuthorize("hasRole('COMPANY')")
    public SurveyQuestionDTO createQuestion(@Valid @RequestBody SurveyQuestion question) {
        return surveyEngineService.createQuestion(question);
    }

    @PutMapping("/questions/{id}")
    @PreAuthorize("hasRole('COMPANY')")
    public SurveyQuestionDTO updateQuestion(@PathVariable Long id, @Valid @RequestBody SurveyQuestion question) {
        return surveyEngineService.updateQuestion(id, question);
    }

    @DeleteMapping("/questions/{id}")
    @PreAuthorize("hasRole('COMPANY')")
    public ResponseEntity<?> deleteQuestion(@PathVariable Long id) {
        surveyEngineService.deleteQuestion(id);
        return ResponseEntity.ok(new MessageResponse("Đã xóa câu hỏi"));
    }

    // ──────────────────────────────────────────────
    //  TEMPLATE CRUD (COMPANY)
    // ──────────────────────────────────────────────

    @GetMapping("/templates")
    @PreAuthorize("hasRole('COMPANY')")
    public List<SurveyTemplateDTO> getAllTemplates() {
        return surveyEngineService.getAllTemplates();
    }

    @GetMapping("/templates/{id}")
    @PreAuthorize("hasRole('COMPANY')")
    public SurveyTemplateDTO getTemplateById(@PathVariable Long id) {
        return surveyEngineService.getTemplateById(id);
    }

    @PostMapping("/templates")
    @PreAuthorize("hasRole('COMPANY')")
    public SurveyTemplateDTO createTemplate(@Valid @RequestBody SurveyTemplate template) {
        return surveyEngineService.createTemplate(template);
    }

    @PutMapping("/templates/{id}")
    @PreAuthorize("hasRole('COMPANY')")
    public SurveyTemplateDTO updateTemplate(@PathVariable Long id, @Valid @RequestBody SurveyTemplate template) {
        return surveyEngineService.updateTemplate(id, template);
    }

    @DeleteMapping("/templates/{id}")
    @PreAuthorize("hasRole('COMPANY')")
    public ResponseEntity<?> deleteTemplate(@PathVariable Long id) {
        surveyEngineService.deleteTemplate(id);
        return ResponseEntity.ok(new MessageResponse("Đã xóa template"));
    }

    // ──────────────────────────────────────────────
    //  ASSIGNMENT CRUD (COMPANY)
    // ──────────────────────────────────────────────

    @GetMapping("/assignments")
    @PreAuthorize("hasRole('COMPANY')")
    public List<SurveyAssignmentDTO> getAllAssignments() {
        return surveyEngineService.getAllAssignments();
    }

    @GetMapping("/assignments/by-target")
    @PreAuthorize("hasRole('COMPANY')")
    public List<SurveyAssignmentDTO> getAssignmentsByTarget(
            @RequestParam String targetType,
            @RequestParam String targetId) {
        return surveyEngineService.getAssignmentsByTarget(targetType, targetId);
    }

    @PostMapping("/assignments")
    @PreAuthorize("hasRole('COMPANY')")
    public SurveyAssignmentDTO createAssignment(@Valid @RequestBody SurveyAssignment assignment) {
        return surveyEngineService.createAssignment(assignment);
    }

    @PostMapping("/assignments/batch-create")
    @PreAuthorize("hasRole('COMPANY')")
    public List<SurveyAssignmentDTO> createAssignmentsBatch(@RequestBody Map<String, Object> body) {
        Long templateId = Long.valueOf(body.get("templateId").toString());
        String targetType = (String) body.get("targetType");
        @SuppressWarnings("unchecked")
        List<String> targetIds = (List<String>) body.get("targetIds");
        Integer priority = body.containsKey("priority") ? Integer.valueOf(body.get("priority").toString()) : 0;
        String contextStr = (String) body.get("context");
        SurveyContext context = contextStr != null ? SurveyContext.valueOf(contextStr) : null;
        return surveyEngineService.createAssignmentsBatch(templateId, targetType, targetIds, priority, context);
    }

    @DeleteMapping("/assignments/{id}")
    @PreAuthorize("hasRole('COMPANY')")
    public ResponseEntity<?> deleteAssignment(@PathVariable Long id) {
        surveyEngineService.deleteAssignment(id);
        return ResponseEntity.ok(new MessageResponse("Đã xóa assignment"));
    }

    // ──────────────────────────────────────────────
    //  REPORTS (COMPANY/ADMIN)
    // ──────────────────────────────────────────────

    @GetMapping("/reports/summary")
    @PreAuthorize("hasAnyRole('COMPANY', 'ADMIN')")
    public List<SurveyReportDTO> getReportSummary() {
        return surveyEngineService.getReportSummary();
    }

    @GetMapping("/reports/template/{templateId}")
    @PreAuthorize("hasAnyRole('COMPANY', 'ADMIN')")
    public SurveyReportDTO getReportByTemplate(@PathVariable Long templateId) {
        return surveyEngineService.getReportByTemplate(templateId);
    }

    @GetMapping("/reports/assignment/{assignmentId}")
    @PreAuthorize("hasAnyRole('COMPANY', 'ADMIN')")
    public SurveyReportDTO getReportByAssignment(@PathVariable Long assignmentId) {
        return surveyEngineService.getReportByAssignment(assignmentId);
    }

    // ──────────────────────────────────────────────
    //  ASSIGNMENT STATS (COMPANY/ADMIN)
    // ──────────────────────────────────────────────

    @GetMapping("/stats/assignments")
    @PreAuthorize("hasAnyRole('COMPANY', 'ADMIN')")
    public List<SurveyAssignmentStatsDTO> getAllAssignmentStats() {
        return surveyEngineService.getAllAssignmentStats();
    }

    @GetMapping("/stats/assignment/{assignmentId}")
    @PreAuthorize("hasAnyRole('COMPANY', 'ADMIN')")
    public SurveyAssignmentStatsDTO getAssignmentStats(@PathVariable Long assignmentId) {
        return surveyEngineService.getAssignmentStats(assignmentId);
    }

    // ──────────────────────────────────────────────
    //  ANSWERS – tra cứu (COMPANY/ADMIN)
    // ──────────────────────────────────────────────

    @GetMapping("/answers/agency/{agencyId}")
    @PreAuthorize("hasAnyRole('COMPANY', 'ADMIN')")
    public List<SurveyAnswerInfoDTO> getAnswersByAgency(@PathVariable Long agencyId) {
        return surveyEngineService.getAnswersByAgency(agencyId);
    }

    @GetMapping("/answers/agency/{agencyId}/by-target")
    @PreAuthorize("hasAnyRole('COMPANY', 'ADMIN')")
    public List<SurveyAnswerInfoDTO> getAnswersByAgencyAndTarget(
            @PathVariable Long agencyId,
            @RequestParam String targetType,
            @RequestParam String targetId) {
        return surveyEngineService.getAnswersByAgencyAndTarget(agencyId, targetType, targetId);
    }
}
