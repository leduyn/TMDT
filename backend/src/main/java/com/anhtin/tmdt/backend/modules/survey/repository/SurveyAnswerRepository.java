package com.anhtin.tmdt.backend.modules.survey.repository;

import com.anhtin.tmdt.backend.modules.survey.entity.SurveyAnswer;
import com.anhtin.tmdt.backend.modules.survey.entity.SurveyTargetType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface SurveyAnswerRepository extends JpaRepository<SurveyAnswer, Long> {
    List<SurveyAnswer> findByAgencyId(Long agencyId);
    List<SurveyAnswer> findByAgencyIdAndTargetTypeAndTargetId(Long agencyId, SurveyTargetType targetType, String targetId);
    List<SurveyAnswer> findByAssignmentId(Long assignmentId);
    List<SurveyAnswer> findByAssignmentIdIn(List<Long> assignmentIds);
}
