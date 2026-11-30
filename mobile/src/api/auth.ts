import { fetchJSON, API_BASE } from './client';
import type { LoginRequest, AgencyLoginRequest, RegisterRequest, AgencyRegisterRequest, JwtResponse, UserDTO, SurveyQuestion, CategoryDTO, TaxLookupResponse } from '../types';

export const taxApi = {
  lookup: (taxCode: string) =>
    fetchJSON<TaxLookupResponse>(`/api/tax/lookup?taxCode=${encodeURIComponent(taxCode)}`),
};

export const authApi = {
  login: (data: LoginRequest) =>
    fetchJSON<JwtResponse>('/api/auth/signin', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  agencyLogin: (data: AgencyLoginRequest) =>
    fetchJSON<JwtResponse>('/api/auth/agency/signin', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  register: (data: RegisterRequest) =>
    fetchJSON<{ message: string }>('/api/auth/signup', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  registerAgency: (data: AgencyRegisterRequest) =>
    fetchJSON<JwtResponse>('/api/auth/agency/signup', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
};

export const userApi = {
  getMe: () => fetchJSON<UserDTO>('/api/users/me'),
  updateProfile: (data: Partial<UserDTO>) =>
    fetchJSON<UserDTO>('/api/users/profile', {
      method: 'PUT',
      body: JSON.stringify(data),
    }),
};

export const registerApi = {
  getCategoryLevel: () =>
    fetchJSON<number>('/api/config/registration-category-level'),
  getCategoriesByLevel: (level: number) =>
    fetchJSON<CategoryDTO[]>('/api/categories/level/' + level),
  getSurveyRuntimeQuestions: (targetType: string, targetId: string, context?: string) =>
    fetchJSON<SurveyQuestion[]>(`/api/survey/runtime?targetType=${targetType}&targetId=${targetId}${context ? '&context=' + context : ''}`),
  registerAgency: (data: AgencyRegisterRequest) =>
    fetchJSON<JwtResponse>('/api/auth/agency/signup', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  saveAgencyCategories: (agencyId: number, categoryIds: number[]) =>
    fetchJSON<{ message: string }>('/api/agencies/' + agencyId + '/categories', {
      method: 'PUT',
      body: JSON.stringify({ categoryIds, source: 'REGISTRATION' }),
    }),
  getLocationHierarchy: () =>
    fetchJSON<{ id: number; code: number; name: string; wards: { id: number; name: string; districtName?: string }[] }[]>('/api/locations/hierarchy'),
  submitSurveyAnswers: (agencyId: number, targetType: string, targetId: string, answers: { questionId: number; answer: string }[], context?: string) =>
    fetchJSON<{ message: string }>('/api/survey/runtime/answers', {
      method: 'POST',
      body: JSON.stringify({
        agencyId,
        targetType,
        targetId,
        context: context || undefined,
        answers: answers.map(a => {
          try {
            const parsed = JSON.parse(a.answer);
            if (parsed && parsed.optionId) {
              return { questionId: a.questionId, value: parsed.value || '', optionId: parsed.optionId };
            }
          } catch {}
          return { questionId: a.questionId, value: a.answer };
        }),
      }),
    }),
};
