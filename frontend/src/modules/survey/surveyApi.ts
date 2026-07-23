import { fetchJSON } from "@/lib/fetcher";

export interface SurveyQuestionDTO {
  id: number;
  code: string;
  title: string;
  description?: string;
  type: string;
  required: boolean;
  sortOrder: number;
  status: string;
  options: OptionDTO[];
}

export interface OptionDTO {
  id?: number;
  label: string;
  value: string;
  sortOrder: number;
}

export interface SurveyTemplateDTO {
  id: number;
  code: string;
  title: string;
  description?: string;
  status: string;
  questions: TemplateQuestionDTO[];
}

export interface TemplateQuestionDTO {
  id: number;
  questionId: number;
  questionCode: string;
  questionTitle: string;
  questionType: string;
  required: boolean;
  sortOrder: number;
}

export interface SurveyAssignmentDTO {
  id: number;
  templateId: number;
  templateCode: string;
  templateTitle: string;
  targetType: string;
  targetId: string;
  targetName?: string;
  context?: string;
  priority: number;
  startDate?: string;
  endDate?: string;
  status: string;
}

export const surveyApi = {
  // Runtime
  getRuntimeQuestions: (targetType: string, targetId: string, agencyId?: number) => {
    const params = new URLSearchParams({ targetType, targetId });
    if (agencyId) params.set('agencyId', String(agencyId));
    return fetchJSON<SurveyQuestionDTO[]>(`/api/survey/runtime?${params}`);
  },

  submitRuntimeAnswers: (data: {
    agencyId: number;
    targetType: string;
    targetId: string;
    context?: string;
    answers: { questionId: number; optionId?: number; value: string }[];
  }) => fetchJSON<void>('/api/survey/runtime/answers', {
    method: 'POST',
    body: JSON.stringify(data),
  }),

  getTargetTypes: () => fetchJSON<string[]>('/api/survey/target-types'),

  // Questions CRUD
  getQuestions: () => fetchJSON<SurveyQuestionDTO[]>('/api/survey/questions'),

  getQuestion: (id: number) => fetchJSON<SurveyQuestionDTO>(`/api/survey/questions/${id}`),

  createQuestion: (data: Partial<SurveyQuestionDTO> & { options?: OptionDTO[] }) =>
    fetchJSON<SurveyQuestionDTO>('/api/survey/questions', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  updateQuestion: (id: number, data: Partial<SurveyQuestionDTO> & { options?: OptionDTO[] }) =>
    fetchJSON<SurveyQuestionDTO>(`/api/survey/questions/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  deleteQuestion: (id: number) =>
    fetchJSON<void>(`/api/survey/questions/${id}`, { method: 'DELETE' }),

  // Templates CRUD
  getTemplates: () => fetchJSON<SurveyTemplateDTO[]>('/api/survey/templates'),

  getTemplate: (id: number) => fetchJSON<SurveyTemplateDTO>(`/api/survey/templates/${id}`),

  createTemplate: (data: Partial<SurveyTemplateDTO> & { templateQuestions?: { questionId: number; sortOrder: number; required?: boolean }[] }) =>
    fetchJSON<SurveyTemplateDTO>('/api/survey/templates', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  updateTemplate: (id: number, data: Partial<SurveyTemplateDTO> & { templateQuestions?: { questionId: number; sortOrder: number; required?: boolean }[] }) =>
    fetchJSON<SurveyTemplateDTO>(`/api/survey/templates/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  deleteTemplate: (id: number) =>
    fetchJSON<void>(`/api/survey/templates/${id}`, { method: 'DELETE' }),

  // Assignments CRUD
  getAssignments: () => fetchJSON<SurveyAssignmentDTO[]>('/api/survey/assignments'),

  getAssignmentsByTarget: (targetType: string, targetId: string) =>
    fetchJSON<SurveyAssignmentDTO[]>(`/api/survey/assignments/by-target?targetType=${targetType}&targetId=${targetId}`),

  createAssignment: (data: { templateId: number; targetType: string; targetId: string; priority?: number; context?: string }) =>
    fetchJSON<SurveyAssignmentDTO>('/api/survey/assignments', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  createAssignmentsBatch: (data: { templateId: number; targetType: string; targetIds: string[]; priority?: number; context?: string }) =>
    fetchJSON<SurveyAssignmentDTO[]>('/api/survey/assignments/batch-create', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  deleteAssignment: (id: number) =>
    fetchJSON<void>(`/api/survey/assignments/${id}`, { method: 'DELETE' }),

  // Answers
  getAgencyAnswers: (agencyId: number) =>
    fetchJSON<any[]>(`/api/survey/answers/agency/${agencyId}`),

  getAgencyAnswersByTarget: (agencyId: number, targetType: string, targetId: string) =>
    fetchJSON<any[]>(`/api/survey/answers/agency/${agencyId}/by-target?targetType=${targetType}&targetId=${targetId}`),

  // Reports
  getReportSummary: () => fetchJSON<SurveyReportDTO[]>('/api/survey/reports/summary'),

  getReportByTemplate: (templateId: number) =>
    fetchJSON<SurveyReportDTO>(`/api/survey/reports/template/${templateId}`),

  getReportByAssignment: (assignmentId: number) =>
    fetchJSON<SurveyReportDTO>(`/api/survey/reports/assignment/${assignmentId}`),

  // Assignment Stats
  getAllAssignmentStats: () => fetchJSON<SurveyAssignmentStatsDTO[]>('/api/survey/stats/assignments'),

  getAssignmentStats: (assignmentId: number) =>
    fetchJSON<SurveyAssignmentStatsDTO>(`/api/survey/stats/assignment/${assignmentId}`),
};

export interface SurveyReportDTO {
  templateId: number;
  templateCode: string;
  templateTitle: string;
  totalRespondents: number;
  questions?: QuestionReportDTO[];
}

export interface QuestionReportDTO {
  questionId: number;
  questionTitle: string;
  questionType: string;
  totalAnswers: number;
  optionStats?: OptionStatDTO[];
  textAnswers?: TextAnswerDTO[];
  numberStats?: NumberStatsDTO;
}

export interface OptionStatDTO {
  label: string;
  value: string;
  count: number;
  percentage: number;
}

export interface TextAnswerDTO {
  agencyId: number;
  agencyName: string;
  value: string;
  answeredAt: string;
  targetType?: string;
  targetId?: string;
  targetName?: string;
}

export interface NumberStatsDTO {
  count: number;
  min?: number;
  max?: number;
  avg?: number;
  sum?: number;
  distribution?: NumberBucketDTO[];
}

export interface NumberBucketDTO {
  label: string;
  from: number;
  to: number;
  count: number;
}

export interface SurveyAssignmentStatsDTO {
  assignmentId: number;
  targetType: string;
  targetId: string;
  targetName: string;
  context?: string;
  templateTitle: string;
  templateCode: string;
  totalRespondents: number;
  questions: QuestionInfo[];
  rows: AgencyRow[];
}

export interface QuestionInfo {
  questionId: number;
  questionTitle: string;
  questionType: string;
  sortOrder: number;
}

export interface AgencyRow {
  agencyId: number;
  agencyName: string;
  answers: string[];
  answeredAt: string;
}
