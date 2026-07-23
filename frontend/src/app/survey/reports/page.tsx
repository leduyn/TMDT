'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Navbar from '@/components/Navbar';
import Main from '@/components/Main';
import Pagination from '@/components/Pagination';
import { useAuth } from '@/context/AuthContext';
import {
  surveyApi,
  SurveyReportDTO,
  QuestionReportDTO,
  OptionStatDTO,
  TextAnswerDTO,
} from '@/modules/survey/surveyApi';
import {
  BarChart3, ArrowLeft, Users, FileText, CheckSquare,
  TrendingUp, PieChart, List, Table2, Star,
} from 'lucide-react';
import { formatNumber } from '@/lib/utils';

const PAGE_SIZE = 10;

const COLORS = ['bg-[var(--accent)]', 'bg-[var(--success)]', 'bg-[var(--warning)]', 'bg-[var(--accent-light)]', 'bg-rose-500', 'bg-cyan-500'];
const HEX_COLORS = ['#6366f1', '#10b981', '#f59e0b', '#818cf8', '#f43f5e', '#06b6d4'];

type ChoiceView = 'bar' | 'pie' | 'sorted' | 'table';
type NumberView = 'stats' | 'list' | 'bigavg';
type RatingView = 'stars' | 'score';

export default function SurveyReportsPage() {
  const { user, isLoading } = useAuth();
  const router = useRouter();

  const [summaries, setSummaries] = useState<SurveyReportDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedTemplate, setSelectedTemplate] = useState<SurveyReportDTO | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [currentPage, setCurrentPage] = useState(0);
  const [viewModes, setViewModes] = useState<Record<number, string>>({});

  useEffect(() => {
    if (!isLoading && !user) { router.push('/login'); return; }
    if (!isLoading && user && !user.roles.some((r: string) => ['ROLE_COMPANY', 'ROLE_ADMIN'].includes(r))) {
      router.push('/dashboard');
    }
  }, [user, isLoading, router]);

  const fetchSummaries = useCallback(async () => {
    try {
      setLoading(true);
      const data = await surveyApi.getReportSummary();
      setSummaries(data);
    } catch (e) {
      console.error('Failed to load report summaries', e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (user && !isLoading) fetchSummaries();
  }, [user, isLoading, fetchSummaries]);

  const openDetail = async (templateId: number) => {
    try {
      setDetailLoading(true);
      const detail = await surveyApi.getReportByTemplate(templateId);
      setSelectedTemplate(detail);
      setViewModes({});
    } catch (e) {
      console.error('Failed to load report detail', e);
    } finally {
      setDetailLoading(false);
    }
  };

  const setView = (qId: number, mode: string) => {
    setViewModes(prev => ({ ...prev, [qId]: mode }));
  };

  // ─── View Toggle ─────────────────────────────

  const renderViewToggle = (qId: number, views: { key: string; icon: React.ReactNode; label: string }[]) => {
    const current = viewModes[qId] || views[0]?.key;
    return (
      <div className="flex items-center gap-1 ml-auto">
        {views.map(v => (
          <button
            key={v.key}
            onClick={() => setView(qId, v.key)}
            className={`p-1.5 rounded transition-colors ${current === v.key ? 'bg-[var(--accent)] text-white' : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-card-hover)]'}`}
            title={v.label}
          >
            {v.icon}
          </button>
        ))}
      </div>
    );
  };

  // ─── Choice Views ────────────────────────────

  const renderChoiceBar = (stats: OptionStatDTO[]) => (
    <div className="pl-2">
      {stats.map((os, i) => (
        <div key={i} className="mb-3">
          <div className="flex justify-between text-sm mb-1">
            <span className="font-medium text-[var(--text-primary)]">{os.label}</span>
            <span className="text-[var(--text-muted)]">{os.count} ({os.percentage.toFixed(1)}%)</span>
          </div>
          <div className="w-full bg-[var(--bg-card-hover)] rounded-full h-5 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-500 ${COLORS[i % COLORS.length]}`}
              style={{ width: `${Math.max(os.percentage, 1)}%` }}
            />
          </div>
        </div>
      ))}
    </div>
  );

  const renderChoicePie = (stats: OptionStatDTO[]) => {
    const total = stats.reduce((s, os) => s + os.count, 0) || 1;
    const segments = stats
      .filter(os => os.count > 0)
      .map((os, i) => {
        const pct = os.count / total;
        return { color: HEX_COLORS[i % HEX_COLORS.length], pct, label: os.label, count: os.count };
      });
    if (segments.length === 0) return <p className="text-[var(--text-muted)] text-sm italic">Chưa có dữ liệu</p>;

    const conicStops: string[] = [];
    let degree = 0;
    segments.forEach(seg => {
      const end = degree + seg.pct * 360;
      conicStops.push(`${seg.color} ${degree}deg ${end}deg`);
      degree = end;
    });

    return (
      <div className="flex flex-col sm:flex-row items-center gap-6 pl-2">
        <div className="relative w-40 h-40 flex-shrink-0">
          <div
            className="w-full h-full rounded-full"
            style={{ background: `conic-gradient(${conicStops.join(', ')})` }}
          />
          <div className="absolute inset-4 rounded-full bg-[var(--bg-card)] flex items-center justify-center text-sm font-bold text-[var(--text-primary)]">
            {total}
          </div>
        </div>
        <div className="space-y-1.5">
          {segments.map((seg, i) => (
            <div key={i} className="flex items-center gap-2 text-sm">
              <span className="w-3 h-3 rounded-sm flex-shrink-0" style={{ background: seg.color }} />
              <span className="text-[var(--text-primary)]">{seg.label}</span>
              <span className="text-[var(--text-muted)]">{seg.count} ({(seg.pct * 100).toFixed(1)}%)</span>
            </div>
          ))}
        </div>
      </div>
    );
  };

  const renderChoiceSorted = (stats: OptionStatDTO[]) => {
    const sorted = [...stats].sort((a, b) => b.count - a.count);
    const maxCount = Math.max(...sorted.map(s => s.count), 1);
    return (
      <div className="pl-2">
        {sorted.map((os, i) => (
          <div key={i} className="mb-3">
            <div className="flex justify-between text-sm mb-1">
              <span className="font-medium text-[var(--text-primary)]">{os.label}</span>
              <span className="text-[var(--text-muted)]">{os.count} ({os.percentage.toFixed(1)}%)</span>
            </div>
            <div className="w-full bg-[var(--bg-card-hover)] rounded-full h-5 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-500 ${COLORS[i % COLORS.length]}`}
                style={{ width: `${(os.count / maxCount) * 100}%` }}
              />
            </div>
          </div>
        ))}
      </div>
    );
  };

  const renderChoiceTable = (stats: OptionStatDTO[]) => (
    <div className="pl-2 overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-[var(--border)]">
            <th className="text-left py-2 pr-4 font-semibold text-[var(--text-secondary)]">Lựa chọn</th>
            <th className="text-right py-2 px-4 font-semibold text-[var(--text-secondary)]">SL</th>
            <th className="text-right py-2 pl-4 font-semibold text-[var(--text-secondary)]">%</th>
          </tr>
        </thead>
        <tbody>
          {stats.map((os, i) => (
            <tr key={i} className="border-b border-[var(--border)] last:border-0">
              <td className="py-2 pr-4 text-[var(--text-primary)]">{os.label}</td>
              <td className="py-2 px-4 text-right text-[var(--text-primary)]">{os.count}</td>
              <td className="py-2 pl-4 text-right text-[var(--text-muted)]">{os.percentage.toFixed(1)}%</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );

  // ─── Text Answers ────────────────────────────

  const renderTextAnswers = (answers: TextAnswerDTO[], isNumber = false) => {
    if (!answers || answers.length === 0) {
      return <p className="text-[var(--text-muted)] text-sm italic">Chưa có câu trả lời</p>;
    }
    return (
      <div className="space-y-2 max-h-80 overflow-y-auto">
        {answers.map((a, i) => (
          <div key={i} className="bg-[var(--bg-secondary)] rounded p-3 border border-[var(--border)]">
            <div className="flex justify-between text-xs text-[var(--text-muted)] mb-1">
              <span>{a.agencyName || `Agency #${a.agencyId}`}</span>
              <span>{a.answeredAt ? new Date(a.answeredAt).toLocaleString('vi-VN') : ''}</span>
            </div>
            {a.targetName && (
              <div className="text-xs text-[var(--accent-light)] mb-1">
                {a.targetType === 'PRODUCT' ? 'SP: ' : a.targetType === 'CATEGORY' ? 'DM: ' : ''}{a.targetName}
              </div>
            )}
            <p className="text-sm text-[var(--text-primary)]">
              {isNumber ? formatNumber(a.value) : a.value}
            </p>
          </div>
        ))}
      </div>
    );
  };

  // ─── Number Views ────────────────────────────

  const renderNumberStats = (q: QuestionReportDTO) => {
    const stats = q.numberStats;
    if (!stats || stats.count === 0) {
      return <p className="text-[var(--text-muted)] text-sm italic">Chưa có dữ liệu số</p>;
    }
    const bucketColors = COLORS;
    const maxCount = stats.distribution ? Math.max(...stats.distribution.map(b => b.count), 1) : 1;

    return (
      <div>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 mb-4">
          {[
            { label: 'Số lượt', value: formatNumber(stats.count) },
            { label: 'Nhỏ nhất', value: stats.min !== undefined ? formatNumber(stats.min) : '—' },
            { label: 'Lớn nhất', value: stats.max !== undefined ? formatNumber(stats.max) : '—' },
            { label: 'Trung bình', value: stats.avg !== undefined ? formatNumber(stats.avg, 1) : '—' },
            { label: 'Tổng', value: stats.sum !== undefined ? formatNumber(stats.sum) : '—' },
          ].map((item, i) => (
            <div key={i} className="bg-[var(--bg-secondary)] rounded-lg p-3 text-center border border-[var(--border)]">
              <div className="text-lg font-bold text-[var(--accent)]">{item.value}</div>
              <div className="text-xs text-[var(--text-muted)] mt-0.5">{item.label}</div>
            </div>
          ))}
        </div>

        {stats.distribution && stats.distribution.length > 0 && (
          <div>
            <h4 className="text-sm font-semibold text-[var(--text-secondary)] mb-2">Phân bố</h4>
            <div className="space-y-2">
              {stats.distribution.map((bucket, i) => (
                <div key={i}>
                  <div className="flex justify-between text-sm mb-0.5">
                    <span className="text-[var(--text-primary)]">{bucket.label}</span>
                    <span className="text-[var(--text-muted)]">{bucket.count}</span>
                  </div>
                  <div className="w-full bg-[var(--bg-card-hover)] rounded-full h-4 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${bucketColors[i % bucketColors.length]}`}
                      style={{ width: `${(bucket.count / maxCount) * 100}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  };

  const renderNumberBigAvg = (q: QuestionReportDTO) => {
    const stats = q.numberStats;
    if (!stats || stats.count === 0) {
      return <p className="text-[var(--text-muted)] text-sm italic">Chưa có dữ liệu số</p>;
    }
    const avg = stats.avg ?? 0;
    const min = stats.min ?? 0;
    const max = stats.max ?? 0;
    const range = max - min || 1;
    const avgPct = ((avg - min) / range) * 100;

    return (
      <div className="flex flex-col items-center py-2">
        <div className="text-5xl font-bold text-[var(--accent)]">{formatNumber(avg, 1)}</div>
        <div className="text-sm text-[var(--text-muted)] mt-1">Trung bình</div>
        <div className="w-full max-w-xs mt-4 flex items-center gap-3 text-xs text-[var(--text-muted)]">
          <span>{formatNumber(min)}</span>
          <div className="flex-1 h-2 bg-[var(--bg-card-hover)] rounded-full relative overflow-hidden">
            <div className="absolute inset-y-0 left-0 bg-[var(--accent)] rounded-full transition-all" style={{ width: `${avgPct}%` }} />
          </div>
          <span>{formatNumber(max)}</span>
        </div>
        <div className="flex gap-6 mt-4 text-sm">
          <div className="text-center">
            <div className="font-semibold text-[var(--text-primary)]">{stats.count}</div>
            <div className="text-xs text-[var(--text-muted)]">Số lượt</div>
          </div>
          <div className="text-center">
            <div className="font-semibold text-[var(--text-primary)]">{stats.sum !== undefined ? formatNumber(stats.sum) : '—'}</div>
            <div className="text-xs text-[var(--text-muted)]">Tổng</div>
          </div>
        </div>
      </div>
    );
  };

  // ─── Rating Views ────────────────────────────

  const renderRatingStars = (q: QuestionReportDTO) => {
    const answers = q.textAnswers || [];
    if (answers.length === 0) return null;

    const ratingCounts: Record<number, number> = {};
    answers.forEach(a => {
      const v = parseInt(a.value, 10);
      if (!isNaN(v)) ratingCounts[v] = (ratingCounts[v] || 0) + 1;
    });
    const maxCount = Math.max(...Object.values(ratingCounts), 1);
    const stars = [1, 2, 3, 4, 5];

    return (
      <div className="space-y-2">
        {stars.map(star => {
          const count = ratingCounts[star] || 0;
          const pct = (count / answers.length) * 100;
          return (
            <div key={star} className="flex items-center gap-2 text-sm">
              <span className="w-12 text-right text-[var(--text-primary)] font-medium">{'★'.repeat(star)}{'☆'.repeat(5 - star)}</span>
              <div className="flex-1 bg-[var(--bg-card-hover)] rounded-full h-4 overflow-hidden">
                <div
                  className="h-full rounded-full bg-[var(--warning)] transition-all duration-500"
                  style={{ width: `${(count / maxCount) * 100}%` }}
                />
              </div>
              <span className="w-16 text-[var(--text-muted)] text-xs">{count} ({pct.toFixed(0)}%)</span>
            </div>
          );
        })}
      </div>
    );
  };

  const renderRatingScore = (q: QuestionReportDTO) => {
    const answers = q.textAnswers || [];
    if (answers.length === 0) return null;

    let sum = 0, count = 0;
    answers.forEach(a => {
      const v = parseInt(a.value, 10);
      if (!isNaN(v)) { sum += v; count++; }
    });
    const avg = count > 0 ? (sum / count) : 0;

    return (
      <div className="flex flex-col items-center py-2">
        <div className="text-5xl font-bold text-[var(--warning)]">{avg.toFixed(1)}</div>
        <div className="text-lg mt-1 text-[var(--warning)]">{'★'.repeat(Math.round(avg))}{'☆'.repeat(5 - Math.round(avg))}</div>
        <div className="text-sm text-[var(--text-muted)] mt-1">{count} lượt đánh giá</div>
        <div className="flex gap-4 mt-3 text-xs text-[var(--text-muted)]">
          {[1, 2, 3, 4, 5].map(s => {
            const c = answers.filter(a => parseInt(a.value, 10) === s).length;
            return <span key={s}>{s}★: {c}</span>;
          })}
        </div>
      </div>
    );
  };

  const renderChoiceContent = (q: QuestionReportDTO) => {
    const view = (viewModes[q.questionId] || 'bar') as ChoiceView;
    const stats = q.optionStats || [];
    const views = [
      { key: 'bar', icon: <BarChart3 className="w-3.5 h-3.5" />, label: 'Bar chart' },
      { key: 'pie', icon: <PieChart className="w-3.5 h-3.5" />, label: 'Pie chart' },
      { key: 'sorted', icon: <TrendingUp className="w-3.5 h-3.5" />, label: 'Sắp xếp' },
      { key: 'table', icon: <Table2 className="w-3.5 h-3.5" />, label: 'Bảng' },
    ];
    return (
      <div>
        <div className="flex justify-end mb-2">{renderViewToggle(q.questionId, views)}</div>
        {view === 'bar' && renderChoiceBar(stats)}
        {view === 'pie' && renderChoicePie(stats)}
        {view === 'sorted' && renderChoiceSorted(stats)}
        {view === 'table' && renderChoiceTable(stats)}
      </div>
    );
  };

  const renderNumberContent = (q: QuestionReportDTO) => {
    const view = (viewModes[q.questionId] || 'stats') as NumberView;
    const views = [
      { key: 'stats', icon: <BarChart3 className="w-3.5 h-3.5" />, label: 'Thống kê' },
      { key: 'list', icon: <List className="w-3.5 h-3.5" />, label: 'Danh sách' },
      { key: 'bigavg', icon: <TrendingUp className="w-3.5 h-3.5" />, label: 'TB lớn' },
    ];
    return (
      <div>
        <div className="flex justify-end mb-2">{renderViewToggle(q.questionId, views)}</div>
        {view === 'stats' && renderNumberStats(q)}
        {view === 'list' && renderTextAnswers(q.textAnswers || [], true)}
        {view === 'bigavg' && renderNumberBigAvg(q)}
      </div>
    );
  };

  const renderRatingContent = (q: QuestionReportDTO) => {
    const view = (viewModes[q.questionId] || 'stars') as RatingView;
    const views = [
      { key: 'stars', icon: <Star className="w-3.5 h-3.5" />, label: 'Phân bố sao' },
      { key: 'score', icon: <TrendingUp className="w-3.5 h-3.5" />, label: 'Điểm TB' },
    ];
    return (
      <div>
        <div className="flex justify-end mb-2">{renderViewToggle(q.questionId, views)}</div>
        {view === 'stars' && (
          <div className="pl-2">
            <div className="mb-3">{renderRatingStars(q)}</div>
            {renderTextAnswers(q.textAnswers || [])}
          </div>
        )}
        {view === 'score' && (
          <div className="pl-2">
            {renderRatingScore(q)}
          </div>
        )}
      </div>
    );
  };

  const renderQuestion = (q: QuestionReportDTO, index: number) => {
    const isChoice = q.questionType === 'SINGLE_CHOICE' || q.questionType === 'MULTI_CHOICE';
    const isNumber = q.questionType === 'NUMBER';
    const isRating = q.questionType === 'RATING';
    let icon;
    if (isChoice) icon = <CheckSquare className="w-5 h-5 text-[var(--accent)]" />;
    else if (isNumber) icon = <TrendingUp className="w-5 h-5 text-[var(--success)]" />;
    else icon = <FileText className="w-5 h-5 text-[var(--warning)]" />;
    const typeLabel = isChoice
      ? (q.questionType === 'SINGLE_CHOICE' ? 'Chọn 1' : 'Chọn nhiều')
      : isNumber ? 'Số'
        : isRating ? 'Đánh giá'
          : q.questionType === 'TEXT' ? 'Nhập tự do'
            : q.questionType === 'DATE' ? 'Ngày'
              : q.questionType;

    return (
      <div key={q.questionId} className="bg-[var(--bg-card)] rounded-xl border border-[var(--border)] p-5 shadow-sm">
        <div className="flex items-start gap-3 mb-4">
          <div className="mt-0.5">{icon}</div>
          <div className="flex-1">
            <h3 className="font-semibold text-[var(--text-primary)]">Câu {index + 1}: {q.questionTitle}</h3>
            <span className="inline-block mt-1 text-xs font-medium text-[var(--text-muted)] bg-[var(--bg-secondary)] px-2 py-0.5 rounded">
              {typeLabel} &middot; {q.totalAnswers} lượt trả lời
            </span>
          </div>
        </div>
        {isChoice && q.optionStats && q.optionStats.length > 0 ? (
          renderChoiceContent(q)
        ) : isNumber && q.numberStats ? (
          renderNumberContent(q)
        ) : isRating ? (
          renderRatingContent(q)
        ) : (
          <div className="pl-2">
            {renderTextAnswers(q.textAnswers || [])}
          </div>
        )}
      </div>
    );
  };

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

  if (selectedTemplate) {
    return (
      <>
        <Navbar />
        <Main>
          <div className="max-w-4xl mx-auto py-6 px-4">
            <button
              onClick={() => setSelectedTemplate(null)}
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
                <div className="mb-8">
                  <h1 className="text-2xl font-bold text-[var(--text-primary)]">{selectedTemplate.templateTitle}</h1>
                  <div className="flex items-center gap-4 mt-2 text-sm text-[var(--text-muted)]">
                    <span className="flex items-center gap-1">
                      <Users className="w-4 h-4" />
                      {selectedTemplate.totalRespondents} người tham gia
                    </span>
                    <span className="flex items-center gap-1">
                      <BarChart3 className="w-4 h-4" />
                      {selectedTemplate.questions?.length || 0} câu hỏi
                    </span>
                  </div>
                </div>

                <div className="space-y-4">
                  {selectedTemplate.questions && selectedTemplate.questions.length > 0 ? (
                    selectedTemplate.questions.map((q, i) => renderQuestion(q, i))
                  ) : (
                    <p className="text-center text-[var(--text-muted)] py-10">Chưa có dữ liệu trả lời cho template này</p>
                  )}
                </div>
              </>
            )}
          </div>
        </Main>
      </>
    );
  }

  return (
    <>
      <Navbar />
      <Main>
        <div className="max-w-4xl mx-auto py-6 px-4">
          <div className="flex items-center gap-3 mb-6">
            <BarChart3 className="w-6 h-6 text-[var(--accent)]" />
            <h1 className="text-2xl font-bold text-[var(--text-primary)]">Thống kê khảo sát</h1>
          </div>

          {summaries.length === 0 ? (
            <div className="text-center py-20 text-[var(--text-muted)]">
              <BarChart3 className="w-16 h-16 mx-auto mb-4 opacity-40" />
              <p>Chưa có template khảo sát nào</p>
            </div>
          ) : (
            <>
              <div className="grid gap-4">
                {summaries.slice(currentPage * PAGE_SIZE, (currentPage + 1) * PAGE_SIZE).map((s) => (
                  <button
                    key={s.templateId}
                    onClick={() => openDetail(s.templateId)}
                    className="w-full text-left bg-[var(--bg-card)] rounded-xl border border-[var(--border)] p-5 hover:border-[var(--border-hover)] hover:shadow-md transition-all"
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <h2 className="font-semibold text-[var(--text-primary)]">{s.templateTitle}</h2>
                        <p className="text-xs text-[var(--text-muted)] mt-0.5">#{s.templateCode}</p>
                      </div>
                      <div className="flex items-center gap-6">
                        <div className="text-center">
                          <div className="text-2xl font-bold text-[var(--accent)]">{s.totalRespondents}</div>
                          <div className="text-xs text-[var(--text-muted)]">Người tham gia</div>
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
                totalPages={Math.ceil(summaries.length / PAGE_SIZE)}
                onPageChange={setCurrentPage}
              />
            </>
          )}
        </div>
      </Main>
    </>
  );
}
