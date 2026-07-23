'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import Navbar from '@/components/Navbar';
import Main from '@/components/Main';
import Pagination from '@/components/Pagination';
import { useAuth } from '@/context/AuthContext';
import { formatNumber } from '@/lib/utils';
import {
  surveyApi,
  SurveyAssignmentStatsDTO,
} from '@/modules/survey/surveyApi';
import {
  BarChart3, ArrowLeft, Users, FileText, ClipboardList,
  Search, ChevronDown,
} from 'lucide-react';

const PAGE_SIZE = 10;

const TARGET_TYPE_OPTIONS = [
  { value: '', label: 'Tất cả loại' },
  { value: 'FUNCTION', label: 'Chức năng' },
  { value: 'CATEGORY', label: 'Danh mục' },
  { value: 'PRODUCT', label: 'Sản phẩm' },
  { value: 'AGENCY', label: 'Đại lý' },
  { value: 'PROMOTION', label: 'Khuyến mãi' },
];

const CONTEXT_OPTIONS = [
  { value: '', label: 'Tất cả bối cảnh' },
  { value: 'REGISTER', label: 'Đăng ký' },
  { value: 'OPEN_CATEGORY', label: 'Mở thêm' },
];

const SORT_OPTIONS = [
  { value: 'default', label: 'Mặc định' },
  { value: 'name_asc', label: 'Tên A-Z' },
  { value: 'name_desc', label: 'Tên Z-A' },
  { value: 'respondents_desc', label: 'Nhiều trả lời nhất' },
  { value: 'respondents_asc', label: 'Ít trả lời nhất' },
];

export default function SurveyStatsPage() {
  const { user, isLoading } = useAuth();
  const router = useRouter();

  const [assignments, setAssignments] = useState<SurveyAssignmentStatsDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<SurveyAssignmentStatsDTO | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [currentPage, setCurrentPage] = useState(0);

  // Filter & sort state
  const [filterTargetType, setFilterTargetType] = useState('');
  const [filterContext, setFilterContext] = useState('');
  const [searchText, setSearchText] = useState('');
  const [sortBy, setSortBy] = useState('default');

  useEffect(() => {
    if (!isLoading && !user) { router.push('/login'); return; }
    if (!isLoading && user && !user.roles.some((r: string) => ['ROLE_COMPANY', 'ROLE_ADMIN'].includes(r))) {
      router.push('/dashboard');
    }
  }, [user, isLoading, router]);

  const fetchList = useCallback(async () => {
    try {
      setLoading(true);
      const data = await surveyApi.getAllAssignmentStats();
      setAssignments(data);
    } catch {
      // silently fail
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (user && !isLoading) fetchList();
  }, [user, isLoading, fetchList]);

  const openDetail = async (assignmentId: number) => {
    try {
      setDetailLoading(true);
      const data = await surveyApi.getAssignmentStats(assignmentId);
      setSelected(data);
    } catch {
      // silently fail
    } finally {
      setDetailLoading(false);
    }
  };

  const contextLabel = (ctx?: string) => {
    if (ctx === 'REGISTER') return 'Đăng ký';
    if (ctx === 'OPEN_CATEGORY') return 'Mở thêm';
    return '—';
  };

  const targetTypeLabel = (type: string) => {
    switch (type) {
      case 'FUNCTION': return 'Chức năng';
      case 'CATEGORY': return 'Danh mục';
      case 'PRODUCT': return 'Sản phẩm';
      case 'AGENCY': return 'Đại lý';
      case 'PROMOTION': return 'Khuyến mãi';
      default: return type;
    }
  };

  const filteredAndSorted = useMemo(() => {
    let result = [...assignments];

    // Filter by target type
    if (filterTargetType) {
      result = result.filter(a => a.targetType === filterTargetType);
    }

    // Filter by context
    if (filterContext) {
      result = result.filter(a => a.context === filterContext);
    }

    // Filter by search text
    if (searchText.trim()) {
      const q = searchText.trim().toLowerCase();
      result = result.filter(a =>
        (a.targetName && a.targetName.toLowerCase().includes(q)) ||
        (a.templateTitle && a.templateTitle.toLowerCase().includes(q)) ||
        (a.templateCode && a.templateCode.toLowerCase().includes(q))
      );
    }

    // Sort
    switch (sortBy) {
      case 'name_asc':
        result.sort((a, b) => (a.targetName || '').localeCompare(b.targetName || ''));
        break;
      case 'name_desc':
        result.sort((a, b) => (b.targetName || '').localeCompare(a.targetName || ''));
        break;
      case 'respondents_desc':
        result.sort((a, b) => b.totalRespondents - a.totalRespondents);
        break;
      case 'respondents_asc':
        result.sort((a, b) => a.totalRespondents - b.totalRespondents);
        break;
      default:
        // keep original order
        break;
    }

    return result;
  }, [assignments, filterTargetType, filterContext, searchText, sortBy]);

  // Reset page when filters change
  useEffect(() => {
    setCurrentPage(0);
  }, [filterTargetType, filterContext, searchText, sortBy]);

  const paginated = filteredAndSorted.slice(currentPage * PAGE_SIZE, (currentPage + 1) * PAGE_SIZE);

  if (isLoading || loading) {
    return (
      <>
        <Navbar />
        <Main>
          <div className="flex items-center justify-center py-20">
            <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-[var(--accent)]" />
          </div>
        </Main>
      </>
    );
  }

  // ─── Detail View ──────────────────────────────
  if (selected) {
    return (
      <>
        <Navbar />
        <Main>
          <div className="max-w-6xl mx-auto py-6 px-4">
            <button
              onClick={() => setSelected(null)}
              className="flex items-center gap-2 text-[var(--text-muted)] hover:text-[var(--text-primary)] mb-6 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              <span className="text-sm">Quay lại danh sách</span>
            </button>

            {detailLoading ? (
              <div className="flex items-center justify-center py-20">
                <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-[var(--accent)]" />
              </div>
            ) : (
              <>
                <div className="mb-6">
                  <h1 className="text-2xl font-bold text-[var(--text-primary)]">
                    {selected.targetName || selected.templateTitle}
                  </h1>
                  <div className="flex flex-wrap items-center gap-4 mt-2 text-sm text-[var(--text-muted)]">
                    <span className="inline-block text-xs font-medium text-[var(--text-muted)] bg-[var(--bg-secondary)] px-2 py-0.5 rounded">
                      {targetTypeLabel(selected.targetType)}
                    </span>
                    <span className="inline-block text-xs font-medium text-[var(--text-muted)] bg-[var(--bg-secondary)] px-2 py-0.5 rounded">
                      {contextLabel(selected.context)}
                    </span>
                    <span className="flex items-center gap-1">
                      <Users className="w-4 h-4" />
                      {selected.totalRespondents} người trả lời
                    </span>
                    <span className="flex items-center gap-1">
                      <FileText className="w-4 h-4" />
                      {selected.questions.length} câu hỏi
                    </span>
                    <span className="text-[var(--text-muted)]">
                      Template: {selected.templateTitle} (#{selected.templateCode})
                    </span>
                  </div>
                </div>

                {selected.rows.length === 0 ? (
                  <div className="text-center py-16 text-[var(--text-muted)]">
                    <BarChart3 className="w-16 h-16 mx-auto mb-4 opacity-40" />
                    <p>Chưa có câu trả lời nào cho assignment này</p>
                  </div>
                ) : (
                  <div className="overflow-x-auto bg-[var(--bg-card)] rounded-xl border border-[var(--border)] shadow-sm">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="bg-[var(--bg-secondary)] border-b border-[var(--border)]">
                          <th className="text-left px-4 py-3 font-semibold text-[var(--text-secondary)] whitespace-nowrap sticky left-0 bg-[var(--bg-secondary)]">
                            Khách hàng
                          </th>
                          {selected.questions.map((q) => (
                            <th
                              key={q.questionId}
                              className="text-left px-4 py-3 font-semibold text-[var(--text-secondary)] whitespace-nowrap min-w-[160px]"
                            >
                              <div className="flex items-center gap-2">
                                <span>{q.questionTitle}</span>
                                <span className="text-xs font-medium text-[var(--text-muted)] bg-[var(--bg-card-hover)] px-1.5 py-0.5 rounded">
                                  {q.questionType === 'SINGLE_CHOICE' ? '1' : q.questionType === 'MULTI_CHOICE' ? 'N' : 'T'}
                                </span>
                              </div>
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {selected.rows.map((row) => (
                          <tr key={row.agencyId} className="border-b border-[var(--border)] hover:bg-[var(--bg-card-hover)] transition-colors">
                            <td className="px-4 py-3 font-medium text-[var(--text-primary)] sticky left-0 bg-[var(--bg-card)] whitespace-nowrap">
                              {row.agencyName || `Agency #${row.agencyId}`}
                            </td>
                            {row.answers.map((ans, i) => (
                              <td key={i} className="px-4 py-3 text-[var(--text-secondary)]">
                                {selected.questions[i]?.questionType === 'NUMBER' && ans
                                  ? formatNumber(ans)
                                  : ans || <span className="text-[var(--text-muted)] italic">—</span>}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </>
            )}
          </div>
        </Main>
      </>
    );
  }

  // ─── List View ────────────────────────────────
  return (
    <>
      <Navbar />
      <Main>
        <div className="max-w-4xl mx-auto py-6 px-4">
          <div className="flex items-center gap-3 mb-6">
            <ClipboardList className="w-6 h-6 text-[var(--accent)]" />
            <h1 className="text-2xl font-bold text-[var(--text-primary)]">Chi tiết khảo sát</h1>
          </div>

          {/* ─── Filter & Sort Bar ─────────────── */}
          <div className="bg-[var(--bg-card)] rounded-xl border border-[var(--border)] p-4 mb-4">
            <div className="flex flex-wrap items-center gap-3">
              {/* Target Type filter */}
              <div className="relative">
                <select
                  value={filterTargetType}
                  onChange={e => setFilterTargetType(e.target.value)}
                  className="appearance-none bg-[var(--bg-secondary)] border border-[var(--border)] rounded-lg px-3 py-2 pr-8 text-sm text-[var(--text-primary)] cursor-pointer outline-none focus:border-[var(--accent)]"
                >
                  {TARGET_TYPE_OPTIONS.map(opt => (
                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                  ))}
                </select>
                <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--text-muted)] pointer-events-none" />
              </div>

              {/* Context filter */}
              <div className="relative">
                <select
                  value={filterContext}
                  onChange={e => setFilterContext(e.target.value)}
                  className="appearance-none bg-[var(--bg-secondary)] border border-[var(--border)] rounded-lg px-3 py-2 pr-8 text-sm text-[var(--text-primary)] cursor-pointer outline-none focus:border-[var(--accent)]"
                >
                  {CONTEXT_OPTIONS.map(opt => (
                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                  ))}
                </select>
                <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--text-muted)] pointer-events-none" />
              </div>

              {/* Search */}
              <div className="relative flex-1 min-w-[200px]">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--text-muted)]" />
                <input
                  type="text"
                  value={searchText}
                  onChange={e => setSearchText(e.target.value)}
                  placeholder="Tìm kiếm theo tên, template..."
                  className="w-full bg-[var(--bg-secondary)] border border-[var(--border)] rounded-lg pl-9 pr-3 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none focus:border-[var(--accent)]"
                />
              </div>

              {/* Sort */}
              <div className="relative">
                <select
                  value={sortBy}
                  onChange={e => setSortBy(e.target.value)}
                  className="appearance-none bg-[var(--bg-secondary)] border border-[var(--border)] rounded-lg px-3 py-2 pr-8 text-sm text-[var(--text-primary)] cursor-pointer outline-none focus:border-[var(--accent)]"
                >
                  {SORT_OPTIONS.map(opt => (
                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                  ))}
                </select>
                <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--text-muted)] pointer-events-none" />
              </div>
            </div>

            {filteredAndSorted.length < assignments.length && (
              <div className="mt-3 text-xs text-[var(--text-muted)]">
                Hiển thị {filteredAndSorted.length} / {assignments.length} assignment
              </div>
            )}
          </div>

          {assignments.length === 0 ? (
            <div className="text-center py-20 text-[var(--text-muted)]">
              <ClipboardList className="w-16 h-16 mx-auto mb-4 opacity-40" />
              <p>Chưa có assignment khảo sát nào</p>
            </div>
          ) : filteredAndSorted.length === 0 ? (
            <div className="text-center py-20 text-[var(--text-muted)]">
              <Search className="w-16 h-16 mx-auto mb-4 opacity-40" />
              <p>Không tìm thấy assignment phù hợp</p>
            </div>
          ) : (
            <>
              <div className="grid gap-3">
                {paginated.map((a) => (
                  <button
                    key={a.assignmentId}
                    onClick={() => openDetail(a.assignmentId)}
                    className="w-full text-left bg-[var(--bg-card)] rounded-xl border border-[var(--border)] p-4 hover:border-[var(--border-hover)] hover:shadow-md transition-all"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4 min-w-0">
                        <div className="flex-shrink-0 w-10 h-10 rounded-lg bg-[var(--bg-secondary)] flex items-center justify-center">
                          <ClipboardList className="w-5 h-5 text-[var(--accent)]" />
                        </div>
                        <div className="min-w-0">
                          <div className="font-semibold text-[var(--text-primary)] truncate">
                            {a.targetName || a.templateTitle}
                          </div>
                          <div className="flex items-center gap-2 mt-1">
                            <span className="text-xs font-medium text-[var(--text-muted)] bg-[var(--bg-secondary)] px-1.5 py-0.5 rounded">
                              {targetTypeLabel(a.targetType)}
                            </span>
                            <span className="text-xs font-medium text-[var(--text-muted)] bg-[var(--bg-secondary)] px-1.5 py-0.5 rounded">
                              {contextLabel(a.context)}
                            </span>
                            <span className="text-xs text-[var(--text-muted)]">
                              {a.templateTitle}
                            </span>
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-4 flex-shrink-0">
                        <div className="text-center">
                          <div className="text-lg font-bold text-[var(--accent)]">{a.totalRespondents}</div>
                          <div className="text-xs text-[var(--text-muted)]">Trả lời</div>
                        </div>
                        <svg className="w-5 h-5 text-[var(--accent-light)]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                        </svg>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
              <Pagination
                currentPage={currentPage}
                totalPages={Math.ceil(filteredAndSorted.length / PAGE_SIZE)}
                onPageChange={setCurrentPage}
              />
            </>
          )}
        </div>
      </Main>
    </>
  );
}
