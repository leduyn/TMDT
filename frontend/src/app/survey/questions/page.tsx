'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import Navbar from '@/components/Navbar';
import Main from '@/components/Main';
import Pagination from '@/components/Pagination';
import { useAuth } from '@/context/AuthContext';
import { surveyApi, SurveyQuestionDTO, OptionDTO } from '@/modules/survey/surveyApi';
import { Plus, Edit2, Trash2, Check, X, GripVertical } from 'lucide-react';

const PAGE_SIZE = 10;

const emptyQuestion = () => ({
  code: '',
  title: '',
  description: '',
  type: 'TEXT',
  sortOrder: 0,
  status: 'ACTIVE',
  options: [],
});

const QUESTION_TYPES = [
  { value: 'TEXT', label: 'Text (nhập tự do)' },
  { value: 'NUMBER', label: 'Number (số)' },
  { value: 'SINGLE_CHOICE', label: 'Single Choice (chọn 1)' },
  { value: 'MULTI_CHOICE', label: 'Multi Choice (chọn nhiều)' },
  { value: 'DATE', label: 'Date (ngày tháng)' },
  { value: 'RATING', label: 'Rating (đánh giá)' },
];

export default function SurveyQuestionsPage() {
  const { user, isLoading } = useAuth();
  const router = useRouter();

  const [questions, setQuestions] = useState<SurveyQuestionDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<any>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(0);
  const [filterStatus, setFilterStatus] = useState('');
  const [filterType, setFilterType] = useState('');
  const [filterSearch, setFilterSearch] = useState('');

  useEffect(() => {
    if (!isLoading && !user) { router.push('/login'); return; }
    if (!isLoading && user && !user.roles.some((r: string) => ['ROLE_COMPANY', 'ROLE_ADMIN'].includes(r))) {
      router.push('/dashboard');
    }
  }, [user, isLoading, router]);

  const fetchQuestions = useCallback(async () => {
    try {
      setLoading(true);
      const data = await surveyApi.getQuestions();
      setQuestions(data);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { if (user) fetchQuestions(); }, [user, fetchQuestions]);

  const handleSave = async () => {
    if (!editing || !editing.title.trim()) { setError('Vui lòng nhập nội dung câu hỏi'); return; }
    if (!editing.code.trim()) { setError('Vui lòng nhập mã câu hỏi'); return; }

    setSaving(true); setError(null);
    try {
      const body = {
        ...editing,
        options: editing.type === 'SINGLE_CHOICE' || editing.type === 'MULTI_CHOICE'
          ? editing.options?.filter((o: OptionDTO) => o.label.trim()) : [],
      };
      if (editing.id) {
        await surveyApi.updateQuestion(editing.id, body);
      } else {
        await surveyApi.createQuestion(body);
      }
      setEditing(null);
      await fetchQuestions();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Xóa câu hỏi này?')) return;
    try {
      await surveyApi.deleteQuestion(id);
      await fetchQuestions();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const toggleStatus = async (q: SurveyQuestionDTO) => {
    try {
      await surveyApi.updateQuestion(q.id, {
        ...q,
        status: q.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE',
        options: q.options,
      });
      await fetchQuestions();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const addOption = () => {
    if (!editing) return;
    const opts = editing.options || [];
    setEditing({
      ...editing,
      options: [...opts, { label: '', value: '', sortOrder: opts.length }],
    });
  };

  const updateOption = (idx: number, field: string, val: any) => {
    const opts = [...(editing.options || [])];
    opts[idx] = { ...opts[idx], [field]: val };
    if (field === 'label' && !opts[idx].value) {
      opts[idx].value = val.toLowerCase().replace(/[^a-z0-9]/g, '_');
    }
    setEditing({ ...editing, options: opts });
  };

  const removeOption = (idx: number) => {
    const opts = (editing.options || []).filter((_: any, i: number) => i !== idx);
    setEditing({ ...editing, options: opts });
  };

  const filteredQuestions = useMemo(() => {
    return questions.filter(q => {
      if (filterStatus && q.status !== filterStatus) return false;
      if (filterType && q.type !== filterType) return false;
      if (filterSearch) {
        const s = filterSearch.toLowerCase();
        if (!q.code.toLowerCase().includes(s) && !q.title.toLowerCase().includes(s)) return false;
      }
      return true;
    });
  }, [questions, filterStatus, filterType, filterSearch]);

  const totalPages = Math.ceil(filteredQuestions.length / PAGE_SIZE);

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
                background: 'linear-gradient(135deg, #06b6d4, #3b82f6)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: 22, boxShadow: '0 8px 24px rgba(6,182,212,0.4)',
              }}>📋</div>
              <div>
                <h1 style={{ margin: 0, fontSize: '1.75rem', fontWeight: 700 }}>Quản lý câu hỏi khảo sát</h1>
                <p style={{ margin: '2px 0 0', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                  Tạo và quản lý các câu hỏi khảo sát
                </p>
              </div>
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <a href="/survey/templates" style={{
                padding: '10px 20px', borderRadius: 8, cursor: 'pointer',
                border: '1.5px solid var(--border)', background: 'var(--surface)',
                color: 'var(--text)', fontWeight: 500, fontSize: '0.9rem',
                textDecoration: 'none',
              }}>📦 Templates</a>
              <a href="/survey/assignments" style={{
                padding: '10px 20px', borderRadius: 8, cursor: 'pointer',
                border: '1.5px solid var(--border)', background: 'var(--surface)',
                color: 'var(--text)', fontWeight: 500, fontSize: '0.9rem',
                textDecoration: 'none',
              }}>🎯 Assignments</a>
              <button
                onClick={() => setEditing(emptyQuestion())}
                style={{
                  padding: '10px 20px', borderRadius: 8, cursor: 'pointer',
                  border: 'none',
                  background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
                  color: 'white', fontWeight: 600, fontSize: '0.9rem',
                  display: 'flex', alignItems: 'center', gap: 8,
                  boxShadow: '0 4px 14px rgba(99,102,241,0.4)',
                }}
              >
                <Plus size={18} /> Thêm câu hỏi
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
              {editing.id ? 'Chỉnh sửa câu hỏi' : 'Thêm câu hỏi mới'}
            </h3>

            <div style={{ display: 'flex', gap: 16, marginBottom: 16 }}>
              <div style={{ flex: 1 }}>
                <label style={{ display: 'block', marginBottom: 6, fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-muted)' }}>
                  Mã câu hỏi <span style={{ color: '#ef4444' }}>*</span>
                </label>
                <input
                  value={editing.code}
                  onChange={e => setEditing({ ...editing, code: e.target.value })}
                  placeholder="VD: STORE_DISPLAY"
                  style={{
                    width: '100%', padding: '10px 14px', borderRadius: 8,
                    border: '1.5px solid var(--border)', background: 'var(--surface)',
                    color: 'var(--text)', fontSize: '0.95rem', outline: 'none',
                  }}
                />
              </div>
              <div style={{ flex: 1 }}>
                <label style={{ display: 'block', marginBottom: 6, fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-muted)' }}>
                  Loại câu trả lời
                </label>
                <select
                  value={editing.type}
                  onChange={e => setEditing({ ...editing, type: e.target.value })}
                  style={{
                    width: '100%', padding: '10px 14px', borderRadius: 8,
                    border: '1.5px solid var(--border)', background: 'var(--surface)',
                    color: 'var(--text)', fontSize: '0.95rem', outline: 'none',
                  }}
                >
                  {QUESTION_TYPES.map(t => (
                    <option key={t.value} value={t.value}>{t.label}</option>
                  ))}
                </select>
              </div>
            </div>

            <div style={{ marginBottom: 16 }}>
              <label style={{ display: 'block', marginBottom: 6, fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-muted)' }}>
                Nội dung câu hỏi <span style={{ color: '#ef4444' }}>*</span>
              </label>
              <textarea
                value={editing.title}
                onChange={e => setEditing({ ...editing, title: e.target.value })}
                rows={3}
                style={{
                  width: '100%', padding: '10px 14px', borderRadius: 8,
                  border: '1.5px solid var(--border)', background: 'var(--surface)',
                  color: 'var(--text)', fontSize: '0.95rem', outline: 'none', resize: 'vertical',
                  fontFamily: 'inherit',
                }}
              />
            </div>

            <div style={{ marginBottom: 16 }}>
              <label style={{ display: 'block', marginBottom: 6, fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-muted)' }}>
                Mô tả / hướng dẫn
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

              <div style={{ display: 'flex', gap: 16, marginBottom: 16, flexWrap: 'wrap' }}>
                <div style={{ flex: 1, minWidth: 100 }}>
                  <label style={{ display: 'block', marginBottom: 6, fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-muted)' }}>
                    Thứ tự
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={editing.sortOrder}
                    onChange={e => setEditing({ ...editing, sortOrder: parseInt(e.target.value) || 0 })}
                    style={{
                      width: '100%', padding: '10px 14px', borderRadius: 8,
                      border: '1.5px solid var(--border)', background: 'var(--surface)',
                      color: 'var(--text)', fontSize: '0.95rem', outline: 'none',
                    }}
                  />
                </div>

                <div style={{ display: 'flex', alignItems: 'flex-end', gap: 16, paddingBottom: 4 }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={editing.status === 'ACTIVE'}
                      onChange={e => setEditing({ ...editing, status: e.target.checked ? 'ACTIVE' : 'INACTIVE' })}
                      style={{ width: 18, height: 18, cursor: 'pointer' }}
                    />
                    <span style={{ fontSize: '0.9rem', fontWeight: 500 }}>Kích hoạt</span>
                  </label>
                </div>
              </div>

            {(editing.type === 'SINGLE_CHOICE' || editing.type === 'MULTI_CHOICE') && (
              <div style={{ marginBottom: 20 }}>
                <label style={{ display: 'block', marginBottom: 8, fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-muted)' }}>
                  Danh sách lựa chọn
                </label>
                {(editing.options || []).map((opt: any, idx: number) => (
                  <div key={idx} style={{ display: 'flex', gap: 8, marginBottom: 6, alignItems: 'center' }}>
                    <GripVertical size={16} style={{ color: 'var(--text-muted)', cursor: 'grab' }} />
                    <input
                      value={opt.label}
                      onChange={e => updateOption(idx, 'label', e.target.value)}
                      placeholder="Nhãn hiển thị"
                      style={{
                        flex: 1, padding: '8px 12px', borderRadius: 6,
                        border: '1.5px solid var(--border)', background: 'var(--surface)',
                        color: 'var(--text)', fontSize: '0.9rem', outline: 'none',
                      }}
                    />
                    <input
                      value={opt.value}
                      onChange={e => updateOption(idx, 'value', e.target.value)}
                      placeholder="Giá trị"
                      style={{
                        flex: 1, padding: '8px 12px', borderRadius: 6,
                        border: '1.5px solid var(--border)', background: 'var(--surface)',
                        color: 'var(--text)', fontSize: '0.9rem', outline: 'none',
                      }}
                    />
                    <button
                      onClick={() => removeOption(idx)}
                      style={{
                        padding: '6px 10px', borderRadius: 6, cursor: 'pointer',
                        border: '1px solid rgba(239,68,68,0.3)', background: 'rgba(239,68,68,0.08)',
                        color: '#ef4444', display: 'flex',
                      }}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}
                <button
                  onClick={addOption}
                  style={{
                    marginTop: 8, padding: '6px 14px', borderRadius: 6, cursor: 'pointer',
                    border: '1.5px dashed var(--border)', background: 'transparent',
                    color: 'var(--accent)', fontSize: '0.85rem', fontWeight: 500,
                  }}
                >
                  + Thêm lựa chọn
                </button>
              </div>
            )}

            <div style={{ display: 'flex', gap: 12 }}>
              <button
                onClick={handleSave}
                disabled={saving}
                style={{
                  padding: '10px 24px', borderRadius: 8, cursor: 'pointer',
                  border: 'none',
                  background: saving ? 'rgba(99,102,241,0.5)' : 'linear-gradient(135deg, #6366f1, #8b5cf6)',
                  color: 'white', fontWeight: 600, fontSize: '0.9rem',
                  display: 'flex', alignItems: 'center', gap: 8,
                  boxShadow: saving ? 'none' : '0 4px 14px rgba(99,102,241,0.4)',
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
            <div style={{ minWidth: 140 }}>
              <label style={{ display: 'block', marginBottom: 4, fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Loại</label>
              <select value={filterType} onChange={e => { setFilterType(e.target.value); setCurrentPage(0); }}
                style={{ width: '100%', padding: '8px 12px', borderRadius: 6, border: '1.5px solid var(--border)', background: 'var(--surface)', color: 'var(--text)', fontSize: '0.85rem', outline: 'none' }}>
                <option value="">Tất cả</option>
                {QUESTION_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
              </select>
            </div>
            <div style={{ minWidth: 180, flex: 1 }}>
              <label style={{ display: 'block', marginBottom: 4, fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Tìm kiếm</label>
              <input value={filterSearch} onChange={e => { setFilterSearch(e.target.value); setCurrentPage(0); }}
                placeholder="Mã hoặc nội dung câu hỏi..."
                style={{ width: '100%', padding: '8px 12px', borderRadius: 6, border: '1.5px solid var(--border)', background: 'var(--surface)', color: 'var(--text)', fontSize: '0.85rem', outline: 'none' }} />
            </div>
          </div>
        </div>

        <div className="glass-card fade-in-up" style={{ padding: 0, overflow: 'hidden' }}>
          {loading ? (
            <div style={{ padding: 48, display: 'flex', justifyContent: 'center' }}>
              <div style={{ width: 32, height: 32, border: '3px solid var(--border)', borderTopColor: 'var(--accent)', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
            </div>
          ) : filteredQuestions.length === 0 ? (
            <div style={{ padding: 48, textAlign: 'center', color: 'var(--text-muted)' }}>
              <div style={{ fontSize: 48, marginBottom: 12 }}>📋</div>
              <p>Chưa có câu hỏi khảo sát nào.</p>
              <p style={{ fontSize: '0.85rem' }}>Nhấn "Thêm câu hỏi" để tạo câu hỏi đầu tiên.</p>
            </div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 700 }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border)', background: 'var(--bg-secondary)' }}>
                    <th style={{ padding: '14px 16px', textAlign: 'left', fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', width: 60 }}>STT</th>
                    <th style={{ padding: '14px 16px', textAlign: 'left', fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Mã</th>
                    <th style={{ padding: '14px 16px', textAlign: 'left', fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Câu hỏi</th>
                    <th style={{ padding: '14px 16px', textAlign: 'center', fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', width: 120 }}>Loại</th>
                    <th style={{ padding: '14px 16px', textAlign: 'center', fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', width: 100 }}>Trạng thái</th>
                    <th style={{ padding: '14px 16px', textAlign: 'center', fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', width: 120 }}>Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredQuestions
                    .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
                    .slice(currentPage * PAGE_SIZE, (currentPage + 1) * PAGE_SIZE)
                    .map((q, idx) => (
                      <tr key={q.id} style={{ borderBottom: '1px solid var(--border)', transition: 'background 0.15s' }}
                        onMouseEnter={e => { e.currentTarget.style.background = 'var(--bg-secondary)'; }}
                        onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; }}
                      >
                        <td style={{ padding: '14px 16px', color: 'var(--text-muted)', fontSize: '0.85rem' }}>{idx + 1}</td>
                        <td style={{ padding: '14px 16px' }}>
                          <code style={{ fontSize: '0.82rem', color: 'var(--accent)', background: 'rgba(99,102,241,0.08)', padding: '2px 8px', borderRadius: 4 }}>
                            {q.code}
                          </code>
                        </td>
                        <td style={{ padding: '14px 16px' }}>
                          <div style={{ fontWeight: 500, marginBottom: 2 }}>{q.title}</div>
                          {q.description && (
                            <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{q.description}</div>
                          )}
                          {(q.type === 'SINGLE_CHOICE' || q.type === 'MULTI_CHOICE') && q.options?.length > 0 && (
                            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: 4 }}>
                              Options: {q.options.map(o => o.label).join(', ')}
                            </div>
                          )}
                        </td>
                        <td style={{ padding: '14px 16px', textAlign: 'center' }}>
                          <span style={{
                            padding: '2px 10px', borderRadius: 12, fontSize: '0.78rem', fontWeight: 500,
                            background: q.type === 'TEXT' ? 'rgba(99,102,241,0.12)' :
                              q.type === 'NUMBER' ? 'rgba(245,158,11,0.12)' :
                              q.type === 'SINGLE_CHOICE' ? 'rgba(16,185,129,0.12)' :
                              q.type === 'MULTI_CHOICE' ? 'rgba(239,68,68,0.12)' :
                              q.type === 'DATE' ? 'rgba(139,92,246,0.12)' : 'rgba(236,72,153,0.12)',
                            color: q.type === 'TEXT' ? '#818cf8' :
                              q.type === 'NUMBER' ? '#f59e0b' :
                              q.type === 'SINGLE_CHOICE' ? '#10b981' :
                              q.type === 'MULTI_CHOICE' ? '#ef4444' :
                              q.type === 'DATE' ? '#8b5cf6' : '#ec4899',
                          }}>
                            {q.type === 'SINGLE_CHOICE' ? 'Single' :
                             q.type === 'MULTI_CHOICE' ? 'Multi' :
                             q.type === 'TEXT' ? 'Text' : q.type}
                          </span>
                        </td>
                        <td style={{ padding: '14px 16px', textAlign: 'center' }}>
                          <button
                            onClick={() => toggleStatus(q)}
                            style={{
                              padding: '4px 12px', borderRadius: 12, cursor: 'pointer',
                              border: 'none', fontSize: '0.78rem', fontWeight: 500,
                              background: q.status === 'ACTIVE' ? 'rgba(16,185,129,0.12)' : 'rgba(239,68,68,0.12)',
                              color: q.status === 'ACTIVE' ? '#10b981' : '#ef4444',
                              display: 'inline-flex', alignItems: 'center', gap: 4,
                            }}
                          >
                            {q.status === 'ACTIVE' ? <Check size={14} /> : <X size={14} />}
                            {q.status === 'ACTIVE' ? 'Bật' : 'Tắt'}
                          </button>
                        </td>
                        <td style={{ padding: '14px 16px', textAlign: 'center' }}>
                          <div style={{ display: 'flex', gap: 8, justifyContent: 'center' }}>
                            <button
                              onClick={() => setEditing({ ...q, options: q.options?.map(o => ({ ...o })) || [] })}
                              title="Sửa"
                              style={{
                                padding: 6, borderRadius: 6, cursor: 'pointer',
                                border: '1px solid var(--border)', background: 'var(--surface)',
                                color: 'var(--text-secondary)', display: 'flex',
                              }}
                            >
                              <Edit2 size={16} />
                            </button>
                            <button
                              onClick={() => q.id && handleDelete(q.id)}
                              title="Xóa"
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
