'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import Navbar from '@/components/Navbar';
import Main from '@/components/Main';
import Pagination from '@/components/Pagination';
import { useAuth } from '@/context/AuthContext';
import { surveyApi, SurveyTemplateDTO, SurveyQuestionDTO } from '@/modules/survey/surveyApi';
import { Plus, Edit2, Trash2, Check, X, GripVertical } from 'lucide-react';

const PAGE_SIZE = 10;

export default function SurveyTemplatesPage() {
  const { user, isLoading } = useAuth();
  const router = useRouter();

  const [templates, setTemplates] = useState<SurveyTemplateDTO[]>([]);
  const [questions, setQuestions] = useState<SurveyQuestionDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<any>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(0);
  const [filterStatus, setFilterStatus] = useState('');
  const [filterSearch, setFilterSearch] = useState('');

  useEffect(() => {
    if (!isLoading && !user) { router.push('/login'); return; }
    if (!isLoading && user && !user.roles.some((r: string) => ['ROLE_COMPANY', 'ROLE_ADMIN'].includes(r))) {
      router.push('/dashboard');
    }
  }, [user, isLoading, router]);

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const [tpls, qs] = await Promise.all([
        surveyApi.getTemplates(),
        surveyApi.getQuestions(),
      ]);
      setTemplates(tpls);
      setQuestions(qs.filter(q => q.status === 'ACTIVE'));
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { if (user) fetchData(); }, [user, fetchData]);

  const handleSave = async () => {
    if (!editing || !editing.title.trim()) { setError('Vui lòng nhập tên template'); return; }
    if (!editing.code.trim()) { setError('Vui lòng nhập mã template'); return; }

    setSaving(true); setError(null);
    try {
      const body = {
        code: editing.code,
        title: editing.title,
        description: editing.description,
        status: editing.status,
        templateQuestions: (editing.selectedQuestions || []).map((sq: any, idx: number) => ({
          questionId: sq.questionId || sq.id,
          sortOrder: sq.sortOrder ?? idx,
          required: sq.required !== false,
        })),
      };
      if (editing.id) {
        await surveyApi.updateTemplate(editing.id, body);
      } else {
        await surveyApi.createTemplate(body);
      }
      setEditing(null);
      await fetchData();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Xóa template này?')) return;
    try {
      await surveyApi.deleteTemplate(id);
      await fetchData();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const addQuestionToTemplate = (questionId: number) => {
    if (!editing) return;
    const selected = editing.selectedQuestions || [];
    if (selected.some((s: any) => (s.questionId || s.id) === questionId)) return;
    const q = questions.find(x => x.id === questionId);
    if (!q) return;
    setEditing({
      ...editing,
      selectedQuestions: [...selected, { ...q, questionId: q.id, sortOrder: selected.length, required: true }],
    });
  };

  const removeQuestionFromTemplate = (idx: number) => {
    const selected = (editing.selectedQuestions || []).filter((_: any, i: number) => i !== idx);
    setEditing({ ...editing, selectedQuestions: selected });
  };

  const filteredTemplates = useMemo(() => {
    return templates.filter(t => {
      if (filterStatus && t.status !== filterStatus) return false;
      if (filterSearch) {
        const s = filterSearch.toLowerCase();
        if (!t.code.toLowerCase().includes(s) && !t.title.toLowerCase().includes(s)) return false;
      }
      return true;
    });
  }, [templates, filterStatus, filterSearch]);

  const totalPages = Math.ceil(filteredTemplates.length / PAGE_SIZE);

  if (isLoading || !user) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ width: 48, height: 48, border: '3px solid var(--border)', borderTopColor: 'var(--accent)', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
      </div>
    );
  }
  if (!user.roles.some((r: string) => ['ROLE_COMPANY', 'ROLE_ADMIN'].includes(r))) return null;

  return (
    <>
      <Navbar />
      <Main>
        <div className="fade-in-up" style={{ marginBottom: 32 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginBottom: 8 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <div style={{
                width: 48, height: 48, borderRadius: 12,
                background: 'linear-gradient(135deg, #f59e0b, #ef4444)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: 22, boxShadow: '0 8px 24px rgba(245,158,11,0.4)',
              }}>📦</div>
              <div>
                <h1 style={{ margin: 0, fontSize: '1.75rem', fontWeight: 700 }}>Quản lý Survey Template</h1>
                <p style={{ margin: '2px 0 0', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                  Gom nhóm câu hỏi vào bộ khảo sát
                </p>
              </div>
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <a href="/survey/questions" style={{
                padding: '10px 20px', borderRadius: 8, cursor: 'pointer',
                border: '1.5px solid var(--border)', background: 'var(--surface)',
                color: 'var(--text)', fontWeight: 500, fontSize: '0.9rem',
                textDecoration: 'none',
              }}>📋 Câu hỏi</a>
              <a href="/survey/assignments" style={{
                padding: '10px 20px', borderRadius: 8, cursor: 'pointer',
                border: '1.5px solid var(--border)', background: 'var(--surface)',
                color: 'var(--text)', fontWeight: 500, fontSize: '0.9rem',
                textDecoration: 'none',
              }}>🎯 Assignments</a>
              <button
                onClick={() => setEditing({
                  code: '', title: '', description: '', status: 'ACTIVE', selectedQuestions: [],
                })}
                style={{
                  padding: '10px 20px', borderRadius: 8, cursor: 'pointer', border: 'none',
                  background: 'linear-gradient(135deg, #f59e0b, #ef4444)',
                  color: 'white', fontWeight: 600, fontSize: '0.9rem',
                  display: 'flex', alignItems: 'center', gap: 8,
                  boxShadow: '0 4px 14px rgba(245,158,11,0.4)',
                }}
              >
                <Plus size={18} /> Thêm template
              </button>
            </div>
          </div>
        </div>

        {error && (
          <div style={{
            marginBottom: 16, padding: '12px 16px', borderRadius: 8,
            background: 'rgba(239,68,68,0.12)',
            border: '1px solid rgba(239,68,68,0.3)',
            color: '#ef4444', fontSize: '0.9rem', fontWeight: 500,
          }}>
            {error}
            <button onClick={() => setError(null)} style={{ marginLeft: 12, background: 'none', border: 'none', cursor: 'pointer', color: '#ef4444' }}>✕</button>
          </div>
        )}

        {editing && (
          <div className="glass-card fade-in-up" style={{ padding: 28, marginBottom: 24 }}>
            <h3 style={{ margin: '0 0 20px', fontSize: '1.05rem', fontWeight: 600 }}>
              {editing.id ? 'Chỉnh sửa template' : 'Thêm template mới'}
            </h3>

            <div style={{ display: 'flex', gap: 16, marginBottom: 16 }}>
              <div style={{ flex: 1 }}>
                <label style={{ display: 'block', marginBottom: 6, fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-muted)' }}>
                  Mã template <span style={{ color: '#ef4444' }}>*</span>
                </label>
                <input
                  value={editing.code}
                  onChange={e => setEditing({ ...editing, code: e.target.value })}
                  placeholder="VD: AGENCY_REGISTRATION"
                  style={{
                    width: '100%', padding: '10px 14px', borderRadius: 8,
                    border: '1.5px solid var(--border)', background: 'var(--surface)',
                    color: 'var(--text)', fontSize: '0.95rem', outline: 'none',
                  }}
                />
              </div>
              <div style={{ flex: 2 }}>
                <label style={{ display: 'block', marginBottom: 6, fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-muted)' }}>
                  Tên template <span style={{ color: '#ef4444' }}>*</span>
                </label>
                <input
                  value={editing.title}
                  onChange={e => setEditing({ ...editing, title: e.target.value })}
                  placeholder="VD: Đăng ký đại lý"
                  style={{
                    width: '100%', padding: '10px 14px', borderRadius: 8,
                    border: '1.5px solid var(--border)', background: 'var(--surface)',
                    color: 'var(--text)', fontSize: '0.95rem', outline: 'none',
                  }}
                />
              </div>
            </div>

            <div style={{ marginBottom: 16 }}>
              <label style={{ display: 'block', marginBottom: 6, fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-muted)' }}>
                Mô tả
              </label>
              <textarea
                value={editing.description || ''}
                onChange={e => setEditing({ ...editing, description: e.target.value })}
                rows={2}
                style={{
                  width: '100%', padding: '10px 14px', borderRadius: 8,
                  border: '1.5px solid var(--border)', background: 'var(--surface)',
                  color: 'var(--text)', fontSize: '0.95rem', outline: 'none', resize: 'vertical',
                  fontFamily: 'inherit',
                }}
              />
            </div>

            <div style={{ marginBottom: 20 }}>
              <label style={{ display: 'block', marginBottom: 8, fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-muted)' }}>
                Câu hỏi trong template
              </label>

              {/* Selected questions */}
              {(editing.selectedQuestions || []).map((sq: any, idx: number) => (
                <div key={idx} style={{
                  display: 'flex', gap: 8, alignItems: 'center', marginBottom: 6,
                  padding: '8px 12px', borderRadius: 8,
                  background: 'rgba(99,102,241,0.06)', border: '1px solid rgba(99,102,241,0.15)',
                }}>
                  <GripVertical size={16} style={{ color: 'var(--text-muted)', cursor: 'grab' }} />
                  <code style={{ fontSize: '0.8rem', color: 'var(--accent)', minWidth: 80 }}>{sq.code}</code>
                  <span style={{ flex: 1, fontSize: '0.9rem' }}>{sq.title}</span>
                  <span style={{
                    fontSize: '0.75rem', padding: '2px 8px', borderRadius: 8,
                    background: 'rgba(99,102,241,0.1)', color: '#818cf8',
                  }}>{sq.type}</span>
                  <label style={{
                    display: 'flex', alignItems: 'center', gap: 4, cursor: 'pointer',
                    fontSize: '0.78rem', color: 'var(--text-muted)',
                  }}>
                    <input
                      type="checkbox"
                      checked={sq.required !== false}
                      onChange={e => {
                        const updated = [...(editing.selectedQuestions || [])];
                        updated[idx] = { ...updated[idx], required: e.target.checked };
                        setEditing({ ...editing, selectedQuestions: updated });
                      }}
                      style={{ width: 14, height: 14, cursor: 'pointer' }}
                    />
                    Bắt buộc
                  </label>
                  <button
                    onClick={() => removeQuestionFromTemplate(idx)}
                    style={{
                      padding: 4, borderRadius: 4, cursor: 'pointer',
                      border: 'none', background: 'none', color: '#ef4444',
                    }}
                  >
                    <X size={14} />
                  </button>
                </div>
              ))}

              {/* Add question dropdown */}
              <div style={{ marginTop: 8 }}>
                <select
                  value=""
                  onChange={e => {
                    if (e.target.value) {
                      addQuestionToTemplate(Number(e.target.value));
                      e.target.value = '';
                    }
                  }}
                  style={{
                    width: '100%', padding: '10px 14px', borderRadius: 8,
                    border: '1.5px solid var(--border)', background: 'var(--surface)',
                    color: 'var(--text)', fontSize: '0.9rem', outline: 'none',
                  }}
                >
                  <option value="">+ Thêm câu hỏi vào template...</option>
                  {questions
                    .filter(q => !(editing.selectedQuestions || []).some((s: any) => (s.questionId || s.id) === q.id))
                    .map(q => (
                      <option key={q.id} value={q.id}>[{q.code}] {q.title}</option>
                    ))}
                </select>
              </div>
            </div>

            <div style={{ display: 'flex', gap: 12 }}>
              <button
                onClick={handleSave}
                disabled={saving}
                style={{
                  padding: '10px 24px', borderRadius: 8, cursor: 'pointer', border: 'none',
                  background: saving ? 'rgba(245,158,11,0.5)' : 'linear-gradient(135deg, #f59e0b, #ef4444)',
                  color: 'white', fontWeight: 600, fontSize: '0.9rem',
                  display: 'flex', alignItems: 'center', gap: 8,
                  boxShadow: saving ? 'none' : '0 4px 14px rgba(245,158,11,0.4)',
                }}
              >
                {saving ? '⏳ Đang lưu...' : '💾 Lưu'}
              </button>
              <button
                onClick={() => { setEditing(null); setError(null); }}
                style={{
                  padding: '10px 24px', borderRadius: 8, cursor: 'pointer',
                  border: '1.5px solid var(--border)', background: 'var(--surface)',
                  color: 'var(--text-secondary)', fontWeight: 500, fontSize: '0.9rem',
                }}
              >
                Hủy
              </button>
            </div>
          </div>
        )}

        {/* Filter bar */}
        <div className="glass-card fade-in-up" style={{ padding: '14px 20px', marginBottom: 16 }}>
          <div style={{ display: 'flex', gap: 12, alignItems: 'flex-end', flexWrap: 'wrap' }}>
            <div style={{ minWidth: 130 }}>
              <label style={{ display: 'block', marginBottom: 4, fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Trạng thái</label>
              <select value={filterStatus} onChange={e => { setFilterStatus(e.target.value); setCurrentPage(0); }}
                style={{ width: '100%', padding: '8px 12px', borderRadius: 6, border: '1.5px solid var(--border)', background: 'var(--surface)', color: 'var(--text)', fontSize: '0.85rem', outline: 'none' }}>
                <option value="">Tất cả</option>
                <option value="ACTIVE">Đang hoạt động</option>
                <option value="INACTIVE">Đã tắt</option>
              </select>
            </div>
            <div style={{ minWidth: 200, flex: 1 }}>
              <label style={{ display: 'block', marginBottom: 4, fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Tìm kiếm</label>
              <input value={filterSearch} onChange={e => { setFilterSearch(e.target.value); setCurrentPage(0); }}
                placeholder="Mã hoặc tên template..."
                style={{ width: '100%', padding: '8px 12px', borderRadius: 6, border: '1.5px solid var(--border)', background: 'var(--surface)', color: 'var(--text)', fontSize: '0.85rem', outline: 'none' }} />
            </div>
          </div>
        </div>

        <div className="glass-card fade-in-up" style={{ padding: 0, overflow: 'hidden' }}>
          {loading ? (
            <div style={{ padding: 48, display: 'flex', justifyContent: 'center' }}>
              <div style={{ width: 32, height: 32, border: '3px solid var(--border)', borderTopColor: 'var(--accent)', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
            </div>
          ) : filteredTemplates.length === 0 ? (
            <div style={{ padding: 48, textAlign: 'center', color: 'var(--text-muted)' }}>
              <div style={{ fontSize: 48, marginBottom: 12 }}>📦</div>
              <p>Chưa có template nào.</p>
            </div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 700 }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border)', background: 'var(--bg-secondary)' }}>
                    <th style={{ padding: '14px 16px', textAlign: 'left', fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Mã</th>
                    <th style={{ padding: '14px 16px', textAlign: 'left', fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Tên</th>
                    <th style={{ padding: '14px 16px', textAlign: 'center', fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', width: 200 }}>Số câu hỏi</th>
                    <th style={{ padding: '14px 16px', textAlign: 'center', fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', width: 150 }}>Trạng thái</th>
                    <th style={{ padding: '14px 16px', textAlign: 'center', fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', width: 200 }}>Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredTemplates.slice(currentPage * PAGE_SIZE, (currentPage + 1) * PAGE_SIZE).map(t => (
                    <tr key={t.id} style={{ borderBottom: '1px solid var(--border)' }}
                      onMouseEnter={e => { e.currentTarget.style.background = 'var(--bg-secondary)'; }}
                      onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; }}
                    >
                      <td style={{ padding: '14px 16px' }}>
                        <code style={{ fontSize: '0.82rem', color: '#f59e0b', background: 'rgba(245,158,11,0.08)', padding: '2px 8px', borderRadius: 4 }}>
                          {t.code}
                        </code>
                      </td>
                      <td style={{ padding: '14px 16px' }}>
                        <div style={{ fontWeight: 500 }}>{t.title}</div>
                        {t.description && <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{t.description}</div>}
                      </td>
                      <td style={{ padding: '14px 16px', textAlign: 'center' }}>
                        <span style={{ fontWeight: 600, color: 'var(--accent)' }}>{t.questions?.length || 0}</span>
                      </td>
                      <td style={{ padding: '14px 16px', textAlign: 'center' }}>
                        <span style={{
                          padding: '2px 10px', borderRadius: 12, fontSize: '0.78rem', fontWeight: 500,
                          background: t.status === 'ACTIVE' ? 'rgba(16,185,129,0.12)' : 'rgba(239,68,68,0.12)',
                          color: t.status === 'ACTIVE' ? '#10b981' : '#ef4444',
                        }}>
                          {t.status === 'ACTIVE' ? 'Hoạt động' : 'Tắt'}
                        </span>
                      </td>
                      <td style={{ padding: '14px 16px', textAlign: 'center' }}>
                        <div style={{ display: 'flex', gap: 8, justifyContent: 'center' }}>
                          <button
                            onClick={() => setEditing({
                              id: t.id, code: t.code, title: t.title,
                              description: t.description, status: t.status,
                              selectedQuestions: (t.questions || []).map(q => ({
                                id: q.questionId, code: q.questionCode,
                                title: q.questionTitle, type: q.questionType,
                                sortOrder: q.sortOrder, required: q.required,
                              })),
                            })}
                            style={{
                              padding: 6, borderRadius: 6, cursor: 'pointer',
                              border: '1px solid var(--border)', background: 'var(--surface)',
                              color: 'var(--text-secondary)', display: 'flex',
                            }}
                          >
                            <Edit2 size={16} />
                          </button>
                          <button
                            onClick={() => t.id && handleDelete(t.id)}
                            style={{
                              padding: 6, borderRadius: 6, cursor: 'pointer',
                              border: '1px solid rgba(239,68,68,0.3)', background: 'rgba(239,68,68,0.08)',
                              color: '#ef4444', display: 'flex',
                            }}
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            onPageChange={setCurrentPage}
          />
        </div>
      </Main>
    </>
  );
}
