package com.anhtin.tmdt.backend.modules.survey.repository;

import com.anhtin.tmdt.backend.modules.survey.entity.SurveyTemplateQuestion;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface SurveyTemplateQuestionRepository extends JpaRepository<SurveyTemplateQuestion, Long> {
    List<SurveyTemplateQuestion> findByTemplateIdOrderBySortOrderAsc(Long templateId);
    void deleteByTemplateId(Long templateId);
}
