package com.anhtin.tmdt.backend.modules.survey.repository;

import com.anhtin.tmdt.backend.modules.survey.entity.SurveyAssignment;
import com.anhtin.tmdt.backend.modules.survey.entity.SurveyContext;
import com.anhtin.tmdt.backend.modules.survey.entity.SurveyStatus;
import com.anhtin.tmdt.backend.modules.survey.entity.SurveyTargetType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Repository
public interface SurveyAssignmentRepository extends JpaRepository<SurveyAssignment, Long> {
    @Modifying
    @Transactional
    @Query("DELETE FROM SurveyAssignment a WHERE a.id = :id")
    void deleteByIdDirect(Long id);
    List<SurveyAssignment> findByTargetTypeAndTargetIdAndStatus(SurveyTargetType targetType, String targetId, SurveyStatus status);
    List<SurveyAssignment> findByTargetTypeAndTargetIdAndStatusAndContext(SurveyTargetType targetType, String targetId, SurveyStatus status, SurveyContext context);
    List<SurveyAssignment> findByTargetTypeAndTargetIdAndStatusAndContextIsNull(SurveyTargetType targetType, String targetId, SurveyStatus status);
    List<SurveyAssignment> findByTargetTypeAndTargetId(SurveyTargetType targetType, String targetId);
    List<SurveyAssignment> findByTemplate_Id(Long templateId);
    List<SurveyAssignment> findByTargetType(SurveyTargetType targetType);
}
