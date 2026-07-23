package com.anhtin.tmdt.backend.modules.survey.service;

import com.anhtin.tmdt.backend.modules.common.dto.MessageResponse;
import com.anhtin.tmdt.backend.modules.survey.dto.QuestionReportDTO;
import com.anhtin.tmdt.backend.modules.survey.dto.RuntimeAnswerRequest;
import com.anhtin.tmdt.backend.modules.survey.dto.SurveyAssignmentDTO;
import com.anhtin.tmdt.backend.modules.survey.dto.SurveyQuestionDTO;
import com.anhtin.tmdt.backend.modules.survey.dto.SurveyAssignmentStatsDTO;
import com.anhtin.tmdt.backend.modules.survey.dto.SurveyReportDTO;
import com.anhtin.tmdt.backend.modules.survey.dto.SurveyTemplateDTO;
import com.anhtin.tmdt.backend.modules.survey.entity.QuestionType;
import com.anhtin.tmdt.backend.modules.survey.entity.SurveyAnswer;
import com.anhtin.tmdt.backend.modules.survey.entity.SurveyAnswerDetail;
import com.anhtin.tmdt.backend.modules.survey.entity.SurveyAssignment;
import com.anhtin.tmdt.backend.modules.survey.entity.SurveyContext;
import com.anhtin.tmdt.backend.modules.survey.entity.SurveyOption;
import com.anhtin.tmdt.backend.modules.survey.entity.SurveyQuestion;
import com.anhtin.tmdt.backend.modules.survey.entity.SurveyStatus;
import com.anhtin.tmdt.backend.modules.survey.entity.SurveyTargetType;
import com.anhtin.tmdt.backend.modules.survey.entity.SurveyTemplate;
import com.anhtin.tmdt.backend.modules.survey.entity.SurveyTemplateQuestion;
import com.anhtin.tmdt.backend.modules.survey.repository.SurveyAnswerRepository;
import com.anhtin.tmdt.backend.modules.survey.repository.SurveyAssignmentRepository;
import com.anhtin.tmdt.backend.modules.survey.repository.SurveyOptionRepository;
import com.anhtin.tmdt.backend.modules.survey.repository.SurveyQuestionRepository;
import com.anhtin.tmdt.backend.modules.survey.repository.SurveyTemplateQuestionRepository;
import com.anhtin.tmdt.backend.modules.survey.repository.SurveyTemplateRepository;
import com.anhtin.tmdt.backend.modules.agency.repository.AgencyRepository;
import com.anhtin.tmdt.backend.modules.agency.entity.Agency;
import com.anhtin.tmdt.backend.modules.product.repository.CategoryRepository;
import com.anhtin.tmdt.backend.modules.product.repository.ProductRepository;
import com.anhtin.tmdt.backend.modules.promotion.repository.PromotionRepository;
import com.anhtin.tmdt.backend.modules.product.entity.Category;
import com.anhtin.tmdt.backend.modules.product.entity.Product;
import com.anhtin.tmdt.backend.modules.promotion.entity.Promotion;
import com.anhtin.tmdt.backend.modules.agency.repository.AgencyCategorySelectionRepository;
import com.anhtin.tmdt.backend.modules.agency.entity.AgencyCategorySelection;
import com.anhtin.tmdt.backend.modules.survey.dto.SurveyAnswerInfoDTO;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class SurveyEngineService {

    @Autowired
    private AgencyCategorySelectionRepository categorySelectionRepository;

    @Autowired
    private SurveyQuestionRepository questionRepository;

    @Autowired
    private SurveyOptionRepository optionRepository;

    @Autowired
    private SurveyTemplateRepository templateRepository;

    @Autowired
    private SurveyTemplateQuestionRepository templateQuestionRepository;

    @Autowired
    private SurveyAssignmentRepository assignmentRepository;

    @Autowired
    private SurveyAnswerRepository answerRepository;

    @Autowired
    private AgencyRepository agencyRepository;

    @Autowired
    private CategoryRepository categoryRepository;

    @Autowired
    private ProductRepository productRepository;

    @Autowired
    private PromotionRepository promotionRepository;

    @PersistenceContext
    private EntityManager entityManager;

    private String resolveTargetName(SurveyTargetType targetType, String targetId) {
        try {
            switch (targetType) {
                case CATEGORY:
                    return categoryRepository.findById(Long.valueOf(targetId))
                            .map(Category::getName).orElse(targetId);
                case AGENCY:
                    return agencyRepository.findById(Long.valueOf(targetId))
                            .map(Agency::getName).orElse(targetId);
                case PRODUCT:
                    return productRepository.findById(Long.valueOf(targetId))
                            .map(Product::getName).orElse(targetId);
                case PROMOTION:
                    return promotionRepository.findByCode(targetId)
                            .map(p -> p.getDescription() != null ? p.getDescription() : p.getCode())
                            .orElse(targetId);
                case FUNCTION:
                    switch (targetId) {
                        case "REGISTER": return "Đăng ký";
                        case "CHECKOUT": return "Thanh toán";
                        case "ORDER": return "Đơn hàng";
                        case "PROFILE": return "Hồ sơ cá nhân";
                        case "PRODUCT_DETAIL": return "Chi tiết sản phẩm";
                        default: return targetId;
                    }
                default:
                    return targetId;
            }
        } catch (Exception e) {
            return targetId;
        }
    }

    // ──────────────────────────────────────────────
    //  RUNTIME ENGINE – lấy câu hỏi cho target
    // ──────────────────────────────────────────────

    @Transactional(readOnly = true)
    public List<SurveyQuestionDTO> getQuestionsForTarget(String targetType, String targetId) {
        return getQuestionsForTarget(targetType, targetId, null, null);
    }

    @Transactional(readOnly = true)
    public List<SurveyQuestionDTO> getQuestionsForTarget(String targetTypeStr, String targetId, Long agencyId) {
        return getQuestionsForTarget(targetTypeStr, targetId, agencyId, null);
    }

    @Transactional(readOnly = true)
    public List<SurveyQuestionDTO> getQuestionsForTarget(String targetTypeStr, String targetId, Long agencyId, String contextStr) {
        SurveyTargetType targetType;
        try {
            targetType = SurveyTargetType.valueOf(targetTypeStr);
        } catch (IllegalArgumentException e) {
            return Collections.emptyList();
        }

        SurveyContext context = null;
        if (contextStr != null && !contextStr.isEmpty()) {
            try {
                context = SurveyContext.valueOf(contextStr);
            } catch (IllegalArgumentException e) {
                // ignore invalid context
            }
        }

        Set<Long> seenQuestionIds = new LinkedHashSet<>();
        List<SurveyQuestion> merged = new ArrayList<>();
        Map<Long, Boolean> requiredMap = new HashMap<>();

        List<SurveyAssignment> assignments;
        if (context != null) {
            assignments = assignmentRepository
                    .findByTargetTypeAndTargetIdAndStatusAndContext(targetType, targetId, SurveyStatus.ACTIVE, context);
        } else {
            assignments = assignmentRepository
                    .findByTargetTypeAndTargetIdAndStatusAndContextIsNull(targetType, targetId, SurveyStatus.ACTIVE);
        }

        for (SurveyAssignment assignment : assignments) {
            if (assignment.getStartDate() != null && assignment.getStartDate().isAfter(LocalDateTime.now())) continue;
            if (assignment.getEndDate() != null && assignment.getEndDate().isBefore(LocalDateTime.now())) continue;

            SurveyTemplate template = assignment.getTemplate();
            if (template == null || template.getStatus() != SurveyStatus.ACTIVE) continue;

            List<SurveyTemplateQuestion> templateQuestions = template.getTemplateQuestions().stream()
                    .sorted(Comparator.comparingInt(tq -> tq.getSortOrder() != null ? tq.getSortOrder() : 0))
                    .toList();

            for (SurveyTemplateQuestion tq : templateQuestions) {
                SurveyQuestion q = tq.getQuestion();
                if (q == null || q.getStatus() != SurveyStatus.ACTIVE) continue;
                if (seenQuestionIds.add(q.getId())) {
                    merged.add(q);
                }
                if (tq.isRequired()) {
                    requiredMap.put(q.getId(), true);
                } else if (!requiredMap.containsKey(q.getId())) {
                    requiredMap.put(q.getId(), false);
                }
            }
        }

        return merged.stream().map(q -> {
            SurveyQuestionDTO dto = new SurveyQuestionDTO(q);
            if (requiredMap.containsKey(q.getId())) {
                dto.setRequired(requiredMap.get(q.getId()));
            }
            return dto;
        }).collect(Collectors.toList());
    }

    // ──────────────────────────────────────────────
    //  RUNTIME – gửi câu trả lời
    // ──────────────────────────────────────────────

    @Transactional
    public void submitAnswers(RuntimeAnswerRequest request) {
        SurveyTargetType targetType = SurveyTargetType.valueOf(request.getTargetType());

        SurveyAnswer answer = new SurveyAnswer();
        answer.setAgencyId(request.getAgencyId());
        answer.setTargetType(targetType);
        answer.setTargetId(request.getTargetId());

        // Look up matching assignment to link this answer
        SurveyContext context = null;
        if (request.getContext() != null && !request.getContext().isEmpty()) {
            try {
                context = SurveyContext.valueOf(request.getContext());
            } catch (IllegalArgumentException e) {
                // ignore invalid context
            }
        }
        SurveyAssignment assignment = findMatchingByTargetAndContext(targetType, request.getTargetId(), context);
        if (assignment != null) {
            answer.setAssignmentId(assignment.getId());
        }

        for (RuntimeAnswerRequest.AnswerEntry entry : request.getAnswers()) {
            SurveyAnswerDetail detail = new SurveyAnswerDetail();
            detail.setAnswer(answer);
            detail.setQuestionId(entry.getQuestionId());
            detail.setOptionId(entry.getOptionId());
            detail.setValue(entry.getValue());
            answer.getDetails().add(detail);
        }

        entityManager.persist(answer);
        entityManager.flush();
    }

    // ──────────────────────────────────────────────
    //  QUESTION CRUD
    // ──────────────────────────────────────────────

    @Transactional(readOnly = true)
    public List<SurveyQuestionDTO> getAllQuestions() {
        return questionRepository.findAll().stream()
                .map(SurveyQuestionDTO::new)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public SurveyQuestionDTO getQuestionById(Long id) {
        SurveyQuestion q = questionRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Câu hỏi không tồn tại"));
        return new SurveyQuestionDTO(q);
    }

    @Transactional
    public SurveyQuestionDTO createQuestion(SurveyQuestion question) {
        if (question.getCode() == null || question.getCode().isBlank()) {
            throw new RuntimeException("Mã câu hỏi không được để trống");
        }
        if (question.getTitle() == null || question.getTitle().isBlank()) {
            throw new RuntimeException("Nội dung câu hỏi không được để trống");
        }
        question.setCreatedAt(LocalDateTime.now());
        if (question.getOptions() != null) {
            for (SurveyOption opt : question.getOptions()) {
                opt.setQuestion(question);
            }
        }
        SurveyQuestion saved = questionRepository.save(question);
        return new SurveyQuestionDTO(saved);
    }

    @Transactional
    public SurveyQuestionDTO updateQuestion(Long id, SurveyQuestion updated) {
        SurveyQuestion q = questionRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Câu hỏi không tồn tại"));

        q.setCode(updated.getCode());
        q.setTitle(updated.getTitle());
        q.setDescription(updated.getDescription());
        q.setType(updated.getType());
        q.setSortOrder(updated.getSortOrder());
        q.setStatus(updated.getStatus());
        q.setUpdatedAt(LocalDateTime.now());

        if (updated.getOptions() != null) {
            q.getOptions().clear();
            for (SurveyOption opt : updated.getOptions()) {
                opt.setId(null);
                opt.setQuestion(q);
                q.getOptions().add(opt);
            }
        }

        return new SurveyQuestionDTO(questionRepository.save(q));
    }

    @Transactional
    public void deleteQuestion(Long id) {
        questionRepository.deleteById(id);
    }

    // ──────────────────────────────────────────────
    //  TEMPLATE CRUD
    // ──────────────────────────────────────────────

    @Transactional(readOnly = true)
    public List<SurveyTemplateDTO> getAllTemplates() {
        return templateRepository.findAll().stream()
                .map(SurveyTemplateDTO::new)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public SurveyTemplateDTO getTemplateById(Long id) {
        SurveyTemplate t = templateRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Template không tồn tại"));
        return new SurveyTemplateDTO(t);
    }

    @Transactional
    public SurveyTemplateDTO createTemplate(SurveyTemplate template) {
        if (template.getCode() == null || template.getCode().isBlank()) {
            throw new RuntimeException("Mã template không được để trống");
        }
        template.setCreatedAt(LocalDateTime.now());

        if (template.getTemplateQuestions() != null) {
            for (SurveyTemplateQuestion stq : template.getTemplateQuestions()) {
                stq.setTemplate(template);
                if (stq.getQuestionId() != null) {
                    SurveyQuestion q = questionRepository.findById(stq.getQuestionId())
                            .orElseThrow(() -> new RuntimeException("Câu hỏi không tồn tại: " + stq.getQuestionId()));
                    stq.setQuestion(q);
                }
            }
        }

        SurveyTemplate saved = templateRepository.save(template);
        return new SurveyTemplateDTO(saved);
    }

    @Transactional
    public SurveyTemplateDTO updateTemplate(Long id, SurveyTemplate updated) {
        SurveyTemplate t = templateRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Template không tồn tại"));

        t.setCode(updated.getCode());
        t.setTitle(updated.getTitle());
        t.setDescription(updated.getDescription());
        t.setStatus(updated.getStatus());
        t.setUpdatedAt(LocalDateTime.now());

        if (updated.getTemplateQuestions() != null) {
            t.getTemplateQuestions().clear();
            for (SurveyTemplateQuestion stq : updated.getTemplateQuestions()) {
                if (stq.getQuestionId() != null) {
                    SurveyQuestion q = questionRepository.findById(stq.getQuestionId())
                            .orElseThrow(() -> new RuntimeException("Câu hỏi không tồn tại: " + stq.getQuestionId()));
                    stq.setQuestion(q);
                }
                stq.setId(null);
                stq.setTemplate(t);
                t.getTemplateQuestions().add(stq);
            }
        }

        return new SurveyTemplateDTO(templateRepository.save(t));
    }

    @Transactional
    public void deleteTemplate(Long id) {
        templateRepository.deleteById(id);
    }

    // ──────────────────────────────────────────────
    //  ASSIGNMENT CRUD
    // ──────────────────────────────────────────────

    @Transactional(readOnly = true)
    public List<SurveyAssignmentDTO> getAllAssignments() {
        return assignmentRepository.findAll().stream()
                .map(SurveyAssignmentDTO::new)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<SurveyAssignmentDTO> getAssignmentsByTarget(String targetTypeStr, String targetId) {
        SurveyTargetType targetType = SurveyTargetType.valueOf(targetTypeStr);
        return assignmentRepository.findByTargetTypeAndTargetId(targetType, targetId).stream()
                .map(SurveyAssignmentDTO::new)
                .collect(Collectors.toList());
    }

    private void deactivateAssignments(SurveyTargetType targetType, String targetId, SurveyContext context) {
        List<SurveyAssignment> active;
        if (context != null) {
            active = assignmentRepository
                    .findByTargetTypeAndTargetIdAndStatusAndContext(targetType, targetId, SurveyStatus.ACTIVE, context);
        } else {
            active = assignmentRepository
                    .findByTargetTypeAndTargetIdAndStatusAndContextIsNull(targetType, targetId, SurveyStatus.ACTIVE);
        }
        for (SurveyAssignment a : active) {
            a.setStatus(SurveyStatus.INACTIVE);
        }
        assignmentRepository.saveAll(active);
    }

    private SurveyAssignment findMatchingByTargetAndContext(SurveyTargetType targetType, String targetId, SurveyContext context) {
        List<SurveyAssignment> existing = assignmentRepository.findByTargetTypeAndTargetId(targetType, targetId);
        for (SurveyAssignment e : existing) {
            if (context == null && e.getContext() == null) return e;
            if (context != null && context.equals(e.getContext())) return e;
            // backward compat: null-context matches any context (REGISTER, OPEN_CATEGORY, etc.)
            if (context != null && e.getContext() == null) return e;
        }
        return null;
    }

    @Transactional
    public SurveyAssignmentDTO createAssignment(SurveyAssignment assignment) {
        Long tplId = assignment.getTemplateId();
        if (tplId == null && assignment.getTemplate() != null) {
            tplId = assignment.getTemplate().getId();
        }
        SurveyTemplate template = templateRepository.findById(tplId)
                .orElseThrow(() -> new RuntimeException("Template không tồn tại"));

        SurveyAssignment existing = findMatchingByTargetAndContext(
                assignment.getTargetType(), assignment.getTargetId(), assignment.getContext());

        if (existing != null) {
            existing.setTemplate(template);
            existing.setStatus(SurveyStatus.ACTIVE);
            existing.setTargetName(resolveTargetName(assignment.getTargetType(), assignment.getTargetId()));
            existing.setContext(assignment.getContext());
            return new SurveyAssignmentDTO(assignmentRepository.save(existing));
        }

        deactivateAssignments(assignment.getTargetType(), assignment.getTargetId(), assignment.getContext());
        assignment.setTemplate(template);
        assignment.setTargetName(resolveTargetName(assignment.getTargetType(), assignment.getTargetId()));
        assignment.setCreatedAt(LocalDateTime.now());
        assignment.setStatus(SurveyStatus.ACTIVE);
        return new SurveyAssignmentDTO(assignmentRepository.save(assignment));
    }

    @Transactional
    public List<SurveyAssignmentDTO> createAssignmentsBatch(Long templateId, String targetTypeStr, List<String> targetIds, Integer priority, SurveyContext context) {
        SurveyTargetType targetType = SurveyTargetType.valueOf(targetTypeStr);
        SurveyTemplate template = templateRepository.findById(templateId)
                .orElseThrow(() -> new RuntimeException("Template không tồn tại"));

        List<SurveyAssignment> created = new ArrayList<>();
        for (String targetId : targetIds) {
            SurveyAssignment existing = findMatchingByTargetAndContext(targetType, targetId, context);
            if (existing != null) {
                existing.setTemplate(template);
                existing.setStatus(SurveyStatus.ACTIVE);
                existing.setTargetName(resolveTargetName(targetType, targetId));
                existing.setContext(context);
                if (priority != null) existing.setPriority(priority);
                created.add(assignmentRepository.save(existing));
            } else {
                deactivateAssignments(targetType, targetId, context);
                SurveyAssignment a = new SurveyAssignment();
                a.setTemplate(template);
                a.setTargetType(targetType);
                a.setTargetId(targetId);
                a.setTargetName(resolveTargetName(targetType, targetId));
                a.setContext(context);
                a.setPriority(priority != null ? priority : 0);
                a.setCreatedAt(LocalDateTime.now());
                a.setStatus(SurveyStatus.ACTIVE);
                created.add(assignmentRepository.save(a));
            }
        }
        return created.stream().map(SurveyAssignmentDTO::new).collect(Collectors.toList());
    }

    @Transactional
    public void deleteAssignment(Long id) {
        SurveyAssignment a = assignmentRepository.findById(id)
                .orElse(null);
        if (a != null) {
            a.setStatus(SurveyStatus.INACTIVE);
        }
    }

    // ──────────────────────────────────────────────
    //  REPORTS – thống kê
    // ──────────────────────────────────────────────

    private String resolveAgencyName(Long agencyId) {
        return agencyRepository.findById(agencyId)
                .map(Agency::getName)
                .orElse("N/A");
    }

    @Transactional(readOnly = true)
    public SurveyReportDTO getReportByTemplate(Long templateId) {
        SurveyTemplate template = templateRepository.findById(templateId)
                .orElseThrow(() -> new RuntimeException("Template không tồn tại"));

        List<SurveyAssignment> assignments = assignmentRepository.findByTemplate_Id(templateId);
        List<Long> assignmentIds = assignments.stream().map(SurveyAssignment::getId).collect(Collectors.toList());

        SurveyReportDTO dto = new SurveyReportDTO();
        dto.setTemplateId(template.getId());
        dto.setTemplateCode(template.getCode());
        dto.setTemplateTitle(template.getTitle());

        if (assignmentIds.isEmpty()) {
            dto.setTotalRespondents(0);
            dto.setQuestions(Collections.emptyList());
            return dto;
        }

        List<SurveyAnswer> answers = answerRepository.findByAssignmentIdIn(assignmentIds);
        long distinctAgencies = answers.stream().map(SurveyAnswer::getAgencyId).distinct().count();
        dto.setTotalRespondents((int) distinctAgencies);

        Map<Long, SurveyAssignment> assignmentMap = assignments.stream()
                .collect(Collectors.toMap(SurveyAssignment::getId, a -> a));

        List<SurveyAnswerDetail> allDetails = answers.stream()
                .flatMap(a -> a.getDetails().stream())
                .collect(Collectors.toList());

        List<QuestionReportDTO> questionReports = new ArrayList<>();
        List<SurveyTemplateQuestion> tqs = template.getTemplateQuestions().stream()
                .sorted(Comparator.comparingInt(tq -> tq.getSortOrder() != null ? tq.getSortOrder() : 0))
                .toList();

        for (SurveyTemplateQuestion tq : tqs) {
            SurveyQuestion q = tq.getQuestion();
            if (q == null) continue;

            List<SurveyAnswerDetail> qDetails = allDetails.stream()
                    .filter(d -> d.getQuestionId() != null && d.getQuestionId().equals(q.getId()))
                    .collect(Collectors.toList());

            QuestionReportDTO qr = new QuestionReportDTO();
            qr.setQuestionId(q.getId());
            qr.setQuestionTitle(q.getTitle());
            qr.setQuestionType(q.getType().name());
            qr.setTotalAnswers(qDetails.size());

            if (q.getType() == QuestionType.SINGLE_CHOICE || q.getType() == QuestionType.MULTI_CHOICE) {

                boolean hasAnyOptionId = qDetails.stream().anyMatch(d -> d.getOptionId() != null);

                Map<Long, Long> optionCounts = new HashMap<>();
                if (hasAnyOptionId) {
                    for (SurveyAnswerDetail d : qDetails) {
                        if (d.getOptionId() != null) {
                            optionCounts.merge(d.getOptionId(), 1L, Long::sum);
                        }
                    }
                } else {
                    Map<String, Long> valueCounts = new HashMap<>();
                    for (SurveyAnswerDetail d : qDetails) {
                        if (d.getValue() != null && !d.getValue().isEmpty()) {
                            valueCounts.merge(d.getValue(), 1L, Long::sum);
                        }
                    }
                    for (SurveyOption opt : q.getOptions()) {
                        Long count = valueCounts.get(opt.getValue());
                        if (count != null) {
                            optionCounts.put(opt.getId(), count);
                        }
                    }
                }

                long totalOptionAnswers = optionCounts.values().stream().mapToLong(Long::longValue).sum();

                List<QuestionReportDTO.OptionStatDTO> optionStats = new ArrayList<>();
                for (SurveyOption opt : q.getOptions()) {
                    QuestionReportDTO.OptionStatDTO os = new QuestionReportDTO.OptionStatDTO();
                    os.setLabel(opt.getLabel());
                    os.setValue(opt.getValue());
                    long count = optionCounts.getOrDefault(opt.getId(), 0L);
                    os.setCount(count);
                    os.setPercentage(totalOptionAnswers > 0 ? (count * 100.0 / totalOptionAnswers) : 0);
                    optionStats.add(os);
                }
                qr.setOptionStats(optionStats);
            } else {
                List<QuestionReportDTO.TextAnswerDTO> textAnswers = qDetails.stream()
                        .filter(d -> d.getValue() != null && !d.getValue().isEmpty())
                        .map(d -> {
                            QuestionReportDTO.TextAnswerDTO ta = new QuestionReportDTO.TextAnswerDTO();
                            ta.setAgencyId(d.getAnswer().getAgencyId());
                            ta.setAgencyName(resolveAgencyName(d.getAnswer().getAgencyId()));
                            ta.setValue(d.getValue());
                            ta.setAnsweredAt(d.getAnswer().getCreatedAt() != null
                                    ? d.getAnswer().getCreatedAt().toString() : "");
                            SurveyAssignment ass = assignmentMap.get(d.getAnswer().getAssignmentId());
                            if (ass != null) {
                                ta.setTargetType(ass.getTargetType() != null ? ass.getTargetType().name() : null);
                                ta.setTargetId(ass.getTargetId());
                                ta.setTargetName(resolveTargetName(ass.getTargetType(), ass.getTargetId()));
                            }
                            return ta;
                        })
                        .collect(Collectors.toList());
                qr.setTextAnswers(textAnswers);

                if (q.getType() == QuestionType.NUMBER) {
                    qr.setNumberStats(computeNumberStats(qDetails));
                }
            }
            questionReports.add(qr);
        }

        dto.setQuestions(questionReports);
        return dto;
    }

    private QuestionReportDTO.NumberStatsDTO computeNumberStats(List<SurveyAnswerDetail> details) {
        List<Double> values = details.stream()
                .map(d -> d.getValue())
                .filter(v -> v != null && !v.isEmpty())
                .map(v -> {
                    try { return Double.parseDouble(v.trim()); } catch (NumberFormatException e) { return null; }
                })
                .filter(v -> v != null)
                .collect(Collectors.toList());

        QuestionReportDTO.NumberStatsDTO stats = new QuestionReportDTO.NumberStatsDTO();
        if (values.isEmpty()) {
            stats.setCount(0);
            stats.setDistribution(Collections.emptyList());
            return stats;
        }

        double min = values.stream().mapToDouble(Double::doubleValue).min().getAsDouble();
        double max = values.stream().mapToDouble(Double::doubleValue).max().getAsDouble();
        double sum = values.stream().mapToDouble(Double::doubleValue).sum();
        double avg = sum / values.size();

        stats.setCount(values.size());
        stats.setMin(min);
        stats.setMax(max);
        stats.setAvg(avg);
        stats.setSum(sum);

        // Auto-bucket into 5 ranges
        List<QuestionReportDTO.NumberBucketDTO> buckets = new ArrayList<>();
        if (min == max) {
            QuestionReportDTO.NumberBucketDTO bucket = new QuestionReportDTO.NumberBucketDTO();
            bucket.setLabel(formatBucketLabel(min, max));
            bucket.setFrom(min);
            bucket.setTo(max);
            bucket.setCount(values.size());
            buckets.add(bucket);
        } else {
            int numBuckets = 5;
            double range = max - min;
            double step = range / numBuckets;
            step = niceRound(step);

            double bucketStart = Math.floor(min / step) * step;
            for (int i = 0; i < numBuckets; i++) {
                double from = bucketStart + i * step;
                double to = bucketStart + (i + 1) * step;
                boolean isLast = (i == numBuckets - 1);
                if (isLast) to = Math.max(to, max);

                final double fFrom = from;
                final double fTo = to;
                final boolean last = isLast;
                long count = values.stream()
                        .filter(v -> v >= fFrom && (last ? v <= fTo : v < fTo))
                        .count();
                if (count > 0) {
                    QuestionReportDTO.NumberBucketDTO bucket = new QuestionReportDTO.NumberBucketDTO();
                    bucket.setLabel(formatBucketLabel(from, to));
                    bucket.setFrom(from);
                    bucket.setTo(to);
                    bucket.setCount(count);
                    buckets.add(bucket);
                }
            }
        }
        stats.setDistribution(buckets);
        return stats;
    }

    private double niceRound(double step) {
        double pow = Math.pow(10, Math.floor(Math.log10(step)));
        double normalized = step / pow;
        double nice;
        if (normalized <= 1.5) nice = 1;
        else if (normalized <= 3.5) nice = 2;
        else if (normalized <= 7.5) nice = 5;
        else nice = 10;
        return nice * pow;
    }

    private String formatBucketLabel(double from, double to) {
        java.text.NumberFormat fmt = java.text.NumberFormat.getInstance(java.util.Locale.GERMANY);
        fmt.setMaximumFractionDigits(0);
        return fmt.format(from) + " - " + fmt.format(to);
    }

    @Transactional(readOnly = true)
    public SurveyReportDTO getReportByAssignment(Long assignmentId) {
        SurveyAssignment assignment = assignmentRepository.findById(assignmentId)
                .orElseThrow(() -> new RuntimeException("Assignment không tồn tại"));
        SurveyTemplate template = assignment.getTemplate();
        if (template == null) throw new RuntimeException("Template không tồn tại trong assignment");

        return getReportByTemplate(template.getId());
    }

    @Transactional(readOnly = true)
    public List<SurveyReportDTO> getReportSummary() {
        List<SurveyTemplate> templates = templateRepository.findByStatusOrderByTitleAsc(SurveyStatus.ACTIVE);
        List<SurveyReportDTO> summaries = new ArrayList<>();

        for (SurveyTemplate template : templates) {
            List<SurveyAssignment> assignments = assignmentRepository.findByTemplate_Id(template.getId());
            List<Long> assignmentIds = assignments.stream().map(SurveyAssignment::getId).collect(Collectors.toList());

            SurveyReportDTO dto = new SurveyReportDTO();
            dto.setTemplateId(template.getId());
            dto.setTemplateCode(template.getCode());
            dto.setTemplateTitle(template.getTitle());

            if (!assignmentIds.isEmpty()) {
                List<SurveyAnswer> answers = answerRepository.findByAssignmentIdIn(assignmentIds);
                long distinctAgencies = answers.stream().map(SurveyAnswer::getAgencyId).distinct().count();
                dto.setTotalRespondents((int) distinctAgencies);
            } else {
                dto.setTotalRespondents(0);
            }
            summaries.add(dto);
        }
        return summaries;
    }

    // ──────────────────────────────────────────────
    //  ASSIGNMENT STATS – bảng chi tiết
    // ──────────────────────────────────────────────

    @Transactional(readOnly = true)
    public List<SurveyAssignmentStatsDTO> getAllAssignmentStats() {
        List<SurveyAssignment> assignments = assignmentRepository.findAll();
        List<SurveyAssignmentStatsDTO> result = new ArrayList<>();

        for (SurveyAssignment a : assignments) {
            SurveyAssignmentStatsDTO dto = new SurveyAssignmentStatsDTO();
            dto.setAssignmentId(a.getId());
            dto.setTargetType(a.getTargetType().name());
            dto.setTargetId(a.getTargetId());
            dto.setTargetName(a.getTargetName());
            dto.setContext(a.getContext() != null ? a.getContext().name() : null);
            dto.setTemplateTitle(a.getTemplate() != null ? a.getTemplate().getTitle() : "");
            dto.setTemplateCode(a.getTemplate() != null ? a.getTemplate().getCode() : "");

            List<SurveyAnswer> answers = answerRepository.findByAssignmentId(a.getId());
            long distinctAgencies = answers.stream().map(SurveyAnswer::getAgencyId).distinct().count();
            dto.setTotalRespondents((int) distinctAgencies);

            result.add(dto);
        }
        return result;
    }

    @Transactional(readOnly = true)
    public SurveyAssignmentStatsDTO getAssignmentStats(Long assignmentId) {
        SurveyAssignment a = assignmentRepository.findById(assignmentId)
                .orElseThrow(() -> new RuntimeException("Assignment không tồn tại"));

        SurveyAssignmentStatsDTO dto = new SurveyAssignmentStatsDTO();
        dto.setAssignmentId(a.getId());
        dto.setTargetType(a.getTargetType().name());
        dto.setTargetId(a.getTargetId());
        dto.setTargetName(a.getTargetName());
        dto.setContext(a.getContext() != null ? a.getContext().name() : null);
        dto.setTemplateTitle(a.getTemplate() != null ? a.getTemplate().getTitle() : "");
        dto.setTemplateCode(a.getTemplate() != null ? a.getTemplate().getCode() : "");

        SurveyTemplate template = a.getTemplate();

        // Build ordered question list
        List<SurveyAssignmentStatsDTO.QuestionInfo> questionList = new ArrayList<>();
        if (template != null) {
            List<SurveyTemplateQuestion> tqs = template.getTemplateQuestions().stream()
                    .sorted(Comparator.comparingInt(tq -> tq.getSortOrder() != null ? tq.getSortOrder() : 0))
                    .toList();
            for (SurveyTemplateQuestion tq : tqs) {
                SurveyQuestion q = tq.getQuestion();
                if (q == null) continue;
                SurveyAssignmentStatsDTO.QuestionInfo qi = new SurveyAssignmentStatsDTO.QuestionInfo();
                qi.setQuestionId(q.getId());
                qi.setQuestionTitle(q.getTitle());
                qi.setQuestionType(q.getType().name());
                qi.setSortOrder(tq.getSortOrder() != null ? tq.getSortOrder() : 0);
                questionList.add(qi);
            }
        }
        dto.setQuestions(questionList);

        // Build agency rows
        List<SurveyAnswer> answers = answerRepository.findByAssignmentId(a.getId());
        Map<Long, List<SurveyAnswer>> byAgency = answers.stream()
                .collect(Collectors.groupingBy(SurveyAnswer::getAgencyId));

        List<SurveyAssignmentStatsDTO.AgencyRow> rows = new ArrayList<>();
        for (Map.Entry<Long, List<SurveyAnswer>> entry : byAgency.entrySet()) {
            Long agencyId = entry.getKey();
            List<SurveyAnswer> agencyAnswers = entry.getValue();

            SurveyAssignmentStatsDTO.AgencyRow row = new SurveyAssignmentStatsDTO.AgencyRow();
            row.setAgencyId(agencyId);
            row.setAgencyName(resolveAgencyName(agencyId));

            // Gather all details from all answers of this agency
            Map<Long, List<String>> answerMap = new HashMap<>();
            String answeredAt = "";
            for (SurveyAnswer ans : agencyAnswers) {
                for (SurveyAnswerDetail d : ans.getDetails()) {
                    String val = d.getValue() != null ? d.getValue() : "";
                    if (d.getOptionId() != null) {
                        Optional<SurveyOption> opt = optionRepository.findById(d.getOptionId());
                        if (opt.isPresent()) {
                            val = opt.get().getLabel();
                        }
                    }
                    answerMap.computeIfAbsent(d.getQuestionId(), k -> new ArrayList<>()).add(val);
                }
                if (ans.getCreatedAt() != null) {
                    answeredAt = ans.getCreatedAt().toString();
                }
            }
            row.setAnsweredAt(answeredAt);

            // Map answers to question order
            List<String> orderedAnswers = new ArrayList<>();
            for (SurveyAssignmentStatsDTO.QuestionInfo qi : questionList) {
                List<String> vals = answerMap.get(qi.getQuestionId());
                if (vals == null || vals.isEmpty()) {
                    orderedAnswers.add("");
                } else if ("MULTI_CHOICE".equals(qi.getQuestionType())) {
                    orderedAnswers.add(String.join(", ", vals));
                } else {
                    orderedAnswers.add(vals.get(vals.size() - 1));
                }
            }
            row.setAnswers(orderedAnswers);
            rows.add(row);
        }
        dto.setRows(rows);
        dto.setTotalRespondents(rows.size());

        return dto;
    }

    // ──────────────────────────────────────────────
    //  ANSWERS – tra cứu
    // ──────────────────────────────────────────────

    @Transactional(readOnly = true)
    public List<SurveyAnswerInfoDTO> getAnswersByAgency(Long agencyId) {
        List<SurveyAnswer> answers = answerRepository.findByAgencyId(agencyId);
        return convertToAnswerInfoDTOs(agencyId, answers);
    }

    @Transactional(readOnly = true)
    public List<SurveyAnswerInfoDTO> getAnswersByAgencyAndTarget(Long agencyId, String targetTypeStr, String targetId) {
        SurveyTargetType targetType = SurveyTargetType.valueOf(targetTypeStr);
        List<SurveyAnswer> answers = answerRepository.findByAgencyIdAndTargetTypeAndTargetId(agencyId, targetType, targetId);
        return convertToAnswerInfoDTOs(agencyId, answers);
    }

    private List<SurveyAnswerInfoDTO> convertToAnswerInfoDTOs(Long agencyId, List<SurveyAnswer> answers) {
        if (answers == null || answers.isEmpty()) {
            return Collections.emptyList();
        }

        // Fetch agency's registered categories
        Set<Long> agencyCategoryIds = categorySelectionRepository.findByAgencyId(agencyId).stream()
                .map(com.anhtin.tmdt.backend.modules.agency.entity.AgencyCategorySelection::getCategoryId)
                .collect(Collectors.toSet());

        // Fetch category assignments to map questionId -> categoryId
        List<SurveyAssignment> catAssignments = assignmentRepository.findByTargetType(SurveyTargetType.CATEGORY);
        Map<Long, List<Long>> questionToCategoriesMap = new HashMap<>();
        for (SurveyAssignment assignment : catAssignments) {
            if (assignment.getTemplate() != null && assignment.getTemplate().getTemplateQuestions() != null) {
                try {
                    Long catId = Long.valueOf(assignment.getTargetId());
                    for (SurveyTemplateQuestion tq : assignment.getTemplate().getTemplateQuestions()) {
                        if (tq.getQuestion() != null) {
                            questionToCategoriesMap.computeIfAbsent(tq.getQuestion().getId(), k -> new ArrayList<>()).add(catId);
                        }
                    }
                } catch (NumberFormatException e) {
                    // ignore
                }
            }
        }

        // Fetch all questions and options for mapping
        Map<Long, SurveyQuestion> questionMap = questionRepository.findAll().stream()
                .collect(Collectors.toMap(SurveyQuestion::getId, q -> q, (q1, q2) -> q1));
        Map<Long, SurveyOption> optionMap = optionRepository.findAll().stream()
                .collect(Collectors.toMap(SurveyOption::getId, o -> o, (o1, o2) -> o1));

        List<SurveyAnswerInfoDTO> result = new ArrayList<>();
        for (SurveyAnswer ans : answers) {
            String answeredAt = ans.getCreatedAt() != null ? ans.getCreatedAt().toString() : "";
            for (SurveyAnswerDetail detail : ans.getDetails()) {
                SurveyQuestion question = questionMap.get(detail.getQuestionId());
                if (question == null) continue;

                Long categoryId = null;
                if (ans.getTargetType() == SurveyTargetType.CATEGORY && ans.getTargetId() != null) {
                    try {
                        categoryId = Long.valueOf(ans.getTargetId());
                    } catch (NumberFormatException e) {
                        // ignore
                    }
                } else {
                    List<Long> qCategories = questionToCategoriesMap.get(detail.getQuestionId());
                    if (qCategories != null) {
                        for (Long catId : qCategories) {
                            if (agencyCategoryIds.contains(catId)) {
                                categoryId = catId;
                                break;
                            }
                        }
                    }
                }

                String answerText = detail.getValue();
                if (detail.getOptionId() != null) {
                    SurveyOption option = optionMap.get(detail.getOptionId());
                    if (option != null) {
                        answerText = option.getLabel();
                    }
                }

                SurveyAnswerInfoDTO dto = new SurveyAnswerInfoDTO(
                        detail.getId(),
                        categoryId,
                        question.getTitle(),
                        question.getType().name().toLowerCase(),
                        answerText,
                        answeredAt
                );
                result.add(dto);
            }
        }
        return result;
    }

    // ──────────────────────────────────────────────
    //  TARGET TYPE LIST
    // ──────────────────────────────────────────────

    @Transactional(readOnly = true)
    public List<String> getTargetTypes() {
        return Arrays.stream(SurveyTargetType.values())
                .map(Enum::name)
                .collect(Collectors.toList());
    }
}
