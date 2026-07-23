'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import Navbar from '@/components/Navbar';
import Main from '@/components/Main';
import Pagination from '@/components/Pagination';
import { useAuth } from '@/context/AuthContext';
import { surveyApi, SurveyAssignmentDTO, SurveyTemplateDTO } from '@/modules/survey/surveyApi';
import { Plus, Trash2, Check, X } from 'lucide-react';

const PAGE_SIZE = 10;

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080';

export default function SurveyAssignmentsPage() {
  const { user, isLoading, token } = useAuth();
  const router = useRouter();

  const [assignments, setAssignments] = useState<SurveyAssignmentDTO[]>([]);
  const [templates, setTemplates] = useState<SurveyTemplateDTO[]>([]);
  const [targetTypes, setTargetTypes] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Form state
  const [formTargetType, setFormTargetType] = useState('FUNCTION');
  const [formTargetIds, setFormTargetIds] = useState<string[]>([]);
  const [formManualIds, setFormManualIds] = useState('');
  const [formTemplateId, setFormTemplateId] = useState('');
  const [formPriority, setFormPriority] = useState(0);
  const [formCategoryLevel, setFormCategoryLevel] = useState<number>(1);

  // Auto-loaded targets
  const [targetOptions, setTargetOptions] = useState<{ id: string; name: string }[]>([]);
  const [loadingTargets, setLoadingTargets] = useState(false);
  const [categoryLevels, setCategoryLevels] = useState<Record<number, string>>({});
  const [currentPage, setCurrentPage] = useState(0);

  // Filters
  const [filterStatus, setFilterStatus] = useState('');
  const [filterTargetType, setFilterTargetType] = useState('');
  const [filterTargetName, setFilterTargetName] = useState('');
  const [filterTemplateId, setFilterTemplateId] = useState('');

  useEffect(() => {
    if (!isLoading && !user) { router.push('/login'); return; }
    if (!isLoading && user && !user.roles.some((r: string) => ['ROLE_COMPANY', 'ROLE_ADMIN'].includes(r))) {
      router.push('/dashboard');
    }
  }, [user, isLoading, router]);

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const [assigns, tpls, types] = await Promise.all([
        surveyApi.getAssignments(),
        surveyApi.getTemplates(),
        surveyApi.getTargetTypes(),
      ]);
      setAssignments(assigns);
      setTemplates(tpls);
      setTargetTypes(types);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { if (user) fetchData(); }, [user, fetchData]);

  // Load category level names
  useEffect(() => {
    if (formTargetType !== 'CATEGORY' || !token) { setCategoryLevels({}); return; }
    fetch(`${API_BASE}/api/categories/levels`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then(r => r.ok ? r.json() : {})
      .then(setCategoryLevels)
      .catch(() => setCategoryLevels({}));
  }, [formTargetType, token]);

  // Load target options when target type changes
  useEffect(() => {
    if (!formTargetType || !token) { setTargetOptions([]); return; }

    const loadTargets = async () => {
      setLoadingTargets(true);
      try {
        switch (formTargetType) {
          case 'FUNCTION':
            setTargetOptions([
              { id: 'REGISTER', name: 'Đăng ký' },
              { id: 'CHECKOUT', name: 'Thanh toán' },
              { id: 'ORDER', name: 'Đơn hàng' },
              { id: 'PROFILE', name: 'Hồ sơ cá nhân' },
              { id: 'PRODUCT_DETAIL', name: 'Chi tiết sản phẩm' },
            ]);
            break;
          case 'CATEGORY': {
            const catRes = await fetch(`${API_BASE}/api/categories/level/${formCategoryLevel}`, {
              headers: { Authorization: `Bearer ${token}` },
            });
            const cats = catRes.ok ? await catRes.json() : [];
            setTargetOptions(cats.map((c: any) => ({ id: String(c.id), name: c.name })));
            break;
          }
          case 'AGENCY': {
            const agRes = await fetch(`${API_BASE}/api/agencies`, {
              headers: { Authorization: `Bearer ${token}` },
            });
            const agencies = agRes.ok ? await agRes.json() : [];
            setTargetOptions(agencies.map((a: any) => ({ id: String(a.id), name: a.name || a.code })));
            break;
          }
          case 'PROMOTION': {
            const promRes = await fetch(`${API_BASE}/api/promotions`, {
              headers: { Authorization: `Bearer ${token}` },
            });
            const promos = promRes.ok ? await promRes.json() : [];
            setTargetOptions(promos.map((p: any) => ({ id: p.code, name: p.description || p.code })));
            break;
          }
          case 'PRODUCT': {
            const prodRes = await fetch(`${API_BASE}/api/products?page=0&size=50`, {
              headers: { Authorization: `Bearer ${token}` },
            });
            const prodData = prodRes.ok ? await prodRes.json() : {};
            const prods = prodData.content || prodData;
            setTargetOptions(prods.map((p: any) => ({ id: String(p.id), name: p.name })));
            break;
          }
          default:
            setTargetOptions([]);
        }
      } catch {
        setTargetOptions([]);
      } finally {
        setLoadingTargets(false);
      }
    };
    loadTargets();
  }, [formTargetType, formCategoryLevel, token]);

  const toggleTargetId = (id: string) => {
    setFormTargetIds(prev =>
      prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
    );
  };

  const getSelectedIds = (): string[] => {
    if (targetOptions.length > 0) {
      return formTargetIds;
    }
    return formManualIds
      .split('\n')
      .map(s => s.trim())
      .filter(Boolean);
  };

  const handleCreate = async () => {
    const ids = getSelectedIds();
    if (ids.length === 0 || !formTemplateId) {
      setError('Vui lòng chọn ít nhất một đối tượng và template');
      return;
    }
    setSaving(true); setError(null);
    try {
      if (ids.length === 1) {
        await surveyApi.createAssignment({
          templateId: Number(formTemplateId),
          targetType: formTargetType,
          targetId: ids[0],
          priority: formPriority,
        });
      } else {
        await surveyApi.createAssignmentsBatch({
          templateId: Number(formTemplateId),
          targetType: formTargetType,
          targetIds: ids,
          priority: formPriority,
        });
      }
      setShowForm(false);
      resetForm();
      setSuccessMsg(`Đã tạo ${ids.length} assignment thành công`);
      setTimeout(() => setSuccessMsg(null), 3000);
      await fetchData();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Xóa assignment này?')) return;
    try {
      await surveyApi.deleteAssignment(id);
      await fetchData();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const resetForm = () => {
    setFormTargetType('FUNCTION');
    setFormTargetIds([]);
    setFormManualIds('');
    setFormTemplateId('');
    setFormPriority(0);
    setFormCategoryLevel(1);
  };

  const getTargetTypeColor = (type: string) => {
    const colors: Record<string, string> = {
      FUNCTION: '#8b5cf6', CATEGORY: '#10b981', PRODUCT: '#3b82f6',
      AGENCY: '#f59e0b', PROMOTION: '#ef4444',
    };
    return colors[type] || '#6b7280';
  };

  const filteredAssignments = useMemo(() => {
    return assignments.filter(a => {
      if (filterStatus && a.status !== filterStatus) return false;
      if (filterTargetType && a.targetType !== filterTargetType) return false;
      if (filterTargetName) {
        const q = filterTargetName.toLowerCase();
        const name = (a.targetName || '').toLowerCase();
        const id = a.targetId.toLowerCase();
        if (!name.includes(q) && !id.includes(q)) return false;
      }
      if (filterTemplateId && a.templateId !== Number(filterTemplateId)) return false;
      return true;
    });
  }, [assignments, filterStatus, filterTargetType, filterTargetName, filterTemplateId]);

  const totalPages = Math.ceil(filteredAssignments.length / PAGE_SIZE);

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
                background: 'linear-gradient(135deg, #10b981, #3b82f6)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: 22, boxShadow: '0 8px 24px rgba(16,185,129,0.4)',
              }}>🎯</div>
              <div>
                <h1 style={{ margin: 0, fontSize: '1.75rem', fontWeight: 700 }}>Survey Assignments</h1>
                <p style={{ margin: '2px 0 0', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                  Gán bộ câu hỏi khảo sát vào đối tượng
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
              <a href="/survey/templates" style={{
                padding: '10px 20px', borderRadius: 8, cursor: 'pointer',
                border: '1.5px solid var(--border)', background: 'var(--surface)',
                color: 'var(--text)', fontWeight: 500, fontSize: '0.9rem',
                textDecoration: 'none',
              }}>📦 Templates</a>
              <button
                onClick={() => { setShowForm(true); resetForm(); }}
                style={{
                  padding: '10px 20px', borderRadius: 8, cursor: 'pointer', border: 'none',
                  background: 'linear-gradient(135deg, #10b981, #3b82f6)',
                  color: 'white', fontWeight: 600, fontSize: '0.9rem',
                  display: 'flex', alignItems: 'center', gap: 8,
                  boxShadow: '0 4px 14px rgba(16,185,129,0.4)',
                }}
              >
                <Plus size={18} /> Thêm assignment
              </button>
            </div>
          </div>
        </div>

        {successMsg && (
          <div style={{
            marginBottom: 16, padding: '12px 16px', borderRadius: 8,
            background: 'rgba(16,185,129,0.12)',
            border: '1px solid rgba(16,185,129,0.3)',
            color: '#10b981', fontSize: '0.9rem', fontWeight: 500,
          }}>
            {successMsg}
          </div>
        )}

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

        {showForm && (
          <div className="glass-card fade-in-up" style={{ padding: 28, marginBottom: 24 }}>
            <h3 style={{ margin: '0 0 20px', fontSize: '1.05rem', fontWeight: 600 }}>Thêm assignment mới</h3>

            <div style={{ display: 'flex', gap: 16, marginBottom: 16, flexWrap: 'wrap' }}>
              <div style={{ flex: 1, minWidth: 160 }}>
                <label style={{ display: 'block', marginBottom: 6, fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-muted)' }}>
                  Loại đối tượng
                </label>
                <select
                  value={formTargetType}
                  onChange={e => { setFormTargetType(e.target.value); setFormTargetIds([]); setFormManualIds(''); setFormCategoryLevel(1); }}
                  style={{
                    width: '100%', padding: '10px 14px', borderRadius: 8,
                    border: '1.5px solid var(--border)', background: 'var(--surface)',
                    color: 'var(--text)', fontSize: '0.95rem', outline: 'none',
                  }}
                >
                  {targetTypes.map(tt => (
                    <option key={tt} value={tt}>{tt}</option>
                  ))}
                </select>
              </div>

              <div style={{ flex: 2, minWidth: 200 }}>
                <label style={{ display: 'block', marginBottom: 6, fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-muted)' }}>
                  Đối tượng <span style={{ color: '#10b981' }}>(chọn nhiều)</span>
                </label>

                {formTargetType === 'CATEGORY' && (
                  <div style={{ marginBottom: 8 }}>
                    <label style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-muted)', marginRight: 8 }}>
                      Cấp danh mục:
                    </label>
                    <select
                      value={formCategoryLevel}
                      onChange={e => { setFormCategoryLevel(Number(e.target.value)); setFormTargetIds([]); }}
                      style={{
                        padding: '6px 10px', borderRadius: 6,
                        border: '1.5px solid var(--border)', background: 'var(--surface)',
                        color: 'var(--text)', fontSize: '0.9rem', outline: 'none',
                      }}
                    >
                      {Object.entries(categoryLevels).length > 0 ? (
                        Object.entries(categoryLevels)
                          .sort(([a], [b]) => Number(a) - Number(b))
                          .map(([level, name]) => (
                            <option key={level} value={level}>{name} (Cấp {level})</option>
                          ))
                      ) : (
                        [0, 1, 2, 3, 4].map(lvl => (
                          <option key={lvl} value={lvl}>Cấp {lvl}</option>
                        ))
                      )}
                    </select>
                  </div>
                )}

                {targetOptions.length > 0 ? (
                  <div>
                    <div style={{ marginBottom: 6, display: 'flex', gap: 8 }}>
                      <button
                        onClick={() => setFormTargetIds(targetOptions.map(t => t.id))}
                        style={{
                          padding: '4px 12px', borderRadius: 6, cursor: 'pointer',
                          border: '1.5px solid var(--border)', background: 'var(--surface)',
                          color: 'var(--text)', fontSize: '0.78rem', fontWeight: 500,
                        }}
                      >
                        Chọn tất cả
                      </button>
                      <button
                        onClick={() => setFormTargetIds([])}
                        style={{
                          padding: '4px 12px', borderRadius: 6, cursor: 'pointer',
                          border: '1.5px solid var(--border)', background: 'var(--surface)',
                          color: 'var(--text)', fontSize: '0.78rem', fontWeight: 500,
                        }}
                      >
                        Bỏ chọn
                      </button>
                    </div>
                    <div style={{
                      maxHeight: 200, overflowY: 'auto',
                      border: '1.5px solid var(--border)', borderRadius: 8, padding: 8,
                      background: 'var(--surface)',
                    }}>
                      {loadingTargets ? (
                        <div style={{ padding: 12, textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.85rem' }}>Đang tải...</div>
                      ) : (
                        targetOptions.map(to => {
                          const checked = formTargetIds.includes(to.id);
                          return (
                            <label key={to.id} onClick={() => toggleTargetId(to.id)} style={{
                              display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer',
                              padding: '6px 10px', borderRadius: 6, marginBottom: 2,
                              background: checked ? 'rgba(16,185,129,0.08)' : 'transparent',
                              transition: 'background 0.1s',
                            }}>
                              <input type="checkbox" checked={checked} readOnly style={{ width: 16, height: 16, cursor: 'pointer' }} />
                              <span style={{ fontSize: '0.9rem', fontWeight: checked ? 600 : 400 }}>{to.name}</span>
                              <code style={{ marginLeft: 'auto', fontSize: '0.75rem', color: 'var(--text-muted)' }}>{to.id}</code>
                            </label>
                          );
                        })
                      )}
                    </div>
                  </div>
                ) : (
                  <textarea
                    value={formManualIds}
                    onChange={e => setFormManualIds(e.target.value)}
                    placeholder="Nhập ID hoặc code, mỗi dòng một đối tượng&#10;VD:&#10;DL001&#10;DL002&#10;DL003"
                    rows={4}
                    style={{
                      width: '100%', padding: '10px 14px', borderRadius: 8,
                      border: '1.5px solid var(--border)', background: 'var(--surface)',
                      color: 'var(--text)', fontSize: '0.9rem', outline: 'none', resize: 'vertical',
                      fontFamily: 'inherit',
                    }}
                  />
                )}
                {loadingTargets && targetOptions.length === 0 && <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Đang tải...</span>}
                <div style={{ marginTop: 4, fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                  {targetOptions.length > 0
                    ? `Đã chọn ${formTargetIds.length} / ${targetOptions.length}`
                    : `Đã nhập ${getSelectedIds().length} ID`}
                </div>
              </div>

              <div style={{ flex: 2, minWidth: 200 }}>
                <label style={{ display: 'block', marginBottom: 6, fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-muted)' }}>
                  Template
                </label>
                <select
                  value={formTemplateId}
                  onChange={e => setFormTemplateId(e.target.value)}
                  style={{
                    width: '100%', padding: '10px 14px', borderRadius: 8,
                    border: '1.5px solid var(--border)', background: 'var(--surface)',
                    color: 'var(--text)', fontSize: '0.95rem', outline: 'none',
                  }}
                >
                  <option value="">-- Chọn template --</option>
                  {templates.filter(t => t.status === 'ACTIVE').map(t => (
                    <option key={t.id} value={t.id}>[{t.code}] {t.title}</option>
                  ))}
                </select>
              </div>

              <div style={{ minWidth: 100 }}>
                <label style={{ display: 'block', marginBottom: 6, fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-muted)' }}>
                  Priority
                </label>
                <input
                  type="number"
                  min={0}
                  value={formPriority}
                  onChange={e => setFormPriority(parseInt(e.target.value) || 0)}
                  style={{
                    width: '100%', padding: '10px 14px', borderRadius: 8,
                    border: '1.5px solid var(--border)', background: 'var(--surface)',
                    color: 'var(--text)', fontSize: '0.95rem', outline: 'none',
                  }}
                />
              </div>
            </div>

            <div style={{ display: 'flex', gap: 12 }}>
              <button
                onClick={handleCreate}
                disabled={saving}
                style={{
                  padding: '10px 24px', borderRadius: 8, cursor: 'pointer', border: 'none',
                  background: saving ? 'rgba(16,185,129,0.5)' : 'linear-gradient(135deg, #10b981, #3b82f6)',
                  color: 'white', fontWeight: 600, fontSize: '0.9rem',
                  display: 'flex', alignItems: 'center', gap: 8,
                  boxShadow: saving ? 'none' : '0 4px 14px rgba(16,185,129,0.4)',
                }}
              >
                {saving ? '⏳ Đang lưu...' : `💾 Lưu (${getSelectedIds().length} đối tượng)`}
              </button>
              <button
                onClick={() => { setShowForm(false); resetForm(); setError(null); }}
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
        <div className="glass-card fade-in-up" style={{ padding: '16px 20px', marginBottom: 16 }}>
          <div style={{ display: 'flex', gap: 12, alignItems: 'flex-end', flexWrap: 'wrap' }}>
            <div style={{ minWidth: 140 }}>
              <label style={{ display: 'block', marginBottom: 4, fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Trạng thái</label>
              <select
                value={filterStatus}
                onChange={e => { setFilterStatus(e.target.value); setCurrentPage(0); }}
                style={{ width: '100%', padding: '8px 12px', borderRadius: 6, border: '1.5px solid var(--border)', background: 'var(--surface)', color: 'var(--text)', fontSize: '0.85rem', outline: 'none' }}
              >
                <option value="">Tất cả</option>
                <option value="ACTIVE">Đang hoạt động</option>
                <option value="INACTIVE">Đã tắt</option>
              </select>
            </div>
            <div style={{ minWidth: 140 }}>
              <label style={{ display: 'block', marginBottom: 4, fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Target Type</label>
              <select
                value={filterTargetType}
                onChange={e => { setFilterTargetType(e.target.value); setCurrentPage(0); }}
                style={{ width: '100%', padding: '8px 12px', borderRadius: 6, border: '1.5px solid var(--border)', background: 'var(--surface)', color: 'var(--text)', fontSize: '0.85rem', outline: 'none' }}
              >
                <option value="">Tất cả</option>
                {targetTypes.map(tt => (
                  <option key={tt} value={tt}>{tt}</option>
                ))}
              </select>
            </div>
            <div style={{ minWidth: 180, flex: 1 }}>
              <label style={{ display: 'block', marginBottom: 4, fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Target Name / ID</label>
              <input
                value={filterTargetName}
                onChange={e => { setFilterTargetName(e.target.value); setCurrentPage(0); }}
                placeholder="Tìm theo tên hoặc ID..."
                style={{ width: '100%', padding: '8px 12px', borderRadius: 6, border: '1.5px solid var(--border)', background: 'var(--surface)', color: 'var(--text)', fontSize: '0.85rem', outline: 'none' }}
              />
            </div>
            <div style={{ minWidth: 180, flex: 1 }}>
              <label style={{ display: 'block', marginBottom: 4, fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Template</label>
              <select
                value={filterTemplateId}
                onChange={e => { setFilterTemplateId(e.target.value); setCurrentPage(0); }}
                style={{ width: '100%', padding: '8px 12px', borderRadius: 6, border: '1.5px solid var(--border)', background: 'var(--surface)', color: 'var(--text)', fontSize: '0.85rem', outline: 'none' }}
              >
                <option value="">Tất cả</option>
                {templates.map(t => (
                  <option key={t.id} value={t.id}>[{t.code}] {t.title}</option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <div className="glass-card fade-in-up" style={{ padding: 0, overflow: 'hidden' }}>
          {loading ? (
            <div style={{ padding: 48, display: 'flex', justifyContent: 'center' }}>
              <div style={{ width: 32, height: 32, border: '3px solid var(--border)', borderTopColor: 'var(--accent)', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
            </div>
          ) : (() => {
            return filteredAssignments.length === 0 ? (
            <div style={{ padding: 48, textAlign: 'center', color: 'var(--text-muted)' }}>
              <div style={{ fontSize: 48, marginBottom: 12 }}>🎯</div>
              <p>Chưa có assignment nào.</p>
            </div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 800 }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border)', background: 'var(--bg-secondary)' }}>
                    <th style={{ padding: '14px 16px', textAlign: 'left', fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Target Type</th>
                    <th style={{ padding: '14px 16px', textAlign: 'left', fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Target ID</th>
                    <th style={{ padding: '14px 16px', textAlign: 'left', fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Context</th>
                    <th style={{ padding: '14px 16px', textAlign: 'left', fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Template</th>
                    <th style={{ padding: '14px 16px', textAlign: 'center', fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', width: 80 }}>Priority</th>
                    <th style={{ padding: '14px 16px', textAlign: 'center', fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', width: 100 }}>Trạng thái</th>
                    <th style={{ padding: '14px 16px', textAlign: 'center', fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', width: 80 }}>Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredAssignments.slice(currentPage * PAGE_SIZE, (currentPage + 1) * PAGE_SIZE).map(a => (
                    <tr key={a.id} style={{ borderBottom: '1px solid var(--border)' }}
                      onMouseEnter={e => { e.currentTarget.style.background = 'var(--bg-secondary)'; }}
                      onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; }}
                    >
                      <td style={{ padding: '14px 16px' }}>
                        <span style={{
                          padding: '2px 10px', borderRadius: 12, fontSize: '0.78rem', fontWeight: 600,
                          background: `${getTargetTypeColor(a.targetType)}15`,
                          color: getTargetTypeColor(a.targetType),
                        }}>
                          {a.targetType}
                        </span>
                      </td>
                      <td style={{ padding: '14px 16px', fontWeight: 500 }}>
                        <div>{a.targetName || a.targetId}</div>
                        {a.targetName && <code style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{a.targetId}</code>}
                      </td>
                      <td style={{ padding: '14px 16px' }}>
                        {a.context ? (
                          <span style={{
                            padding: '2px 10px', borderRadius: 12, fontSize: '0.78rem', fontWeight: 600,
                            background: 'rgba(245,158,11,0.12)',
                            color: '#f59e0b',
                          }}>
                            {a.context === 'REGISTER' ? 'Đăng ký' : a.context === 'OPEN_CATEGORY' ? 'Mở thêm danh mục' : a.context}
                          </span>
                        ) : (
                          <span style={{ color: 'var(--text-muted)', fontSize: '0.82rem' }}>—</span>
                        )}
                      </td>
                      <td style={{ padding: '14px 16px' }}>
                        <code style={{ fontSize: '0.82rem', color: '#f59e0b', background: 'rgba(245,158,11,0.08)', padding: '2px 8px', borderRadius: 4 }}>
                          {a.templateCode}
                        </code>
                        <span style={{ marginLeft: 8, fontSize: '0.9rem' }}>{a.templateTitle}</span>
                      </td>
                      <td style={{ padding: '14px 16px', textAlign: 'center' }}>
                        <span style={{
                          padding: '2px 8px', borderRadius: 8, fontSize: '0.82rem', fontWeight: 600,
                          background: a.priority > 0 ? 'rgba(245,158,11,0.12)' : 'transparent',
                          color: a.priority > 0 ? '#f59e0b' : 'var(--text-muted)',
                        }}>
                          {a.priority}
                        </span>
                      </td>
                      <td style={{ padding: '14px 16px', textAlign: 'center' }}>
                        <span style={{
                          padding: '2px 10px', borderRadius: 12, fontSize: '0.78rem', fontWeight: 500,
                          background: a.status === 'ACTIVE' ? 'rgba(16,185,129,0.12)' : 'rgba(239,68,68,0.12)',
                          color: a.status === 'ACTIVE' ? '#10b981' : '#ef4444',
                          display: 'inline-flex', alignItems: 'center', gap: 4,
                        }}>
                          {a.status === 'ACTIVE' ? <Check size={12} /> : <X size={12} />}
                          {a.status === 'ACTIVE' ? 'Bật' : 'Tắt'}
                        </span>
                      </td>
                      <td style={{ padding: '14px 16px', textAlign: 'center' }}>
                        <button
                          onClick={() => a.id && handleDelete(a.id)}
                          title="Xóa"
                          style={{
                            padding: 6, borderRadius: 6, cursor: 'pointer',
                            border: '1px solid rgba(239,68,68,0.3)', background: 'rgba(239,68,68,0.08)',
                            color: '#ef4444', display: 'flex',
                          }}
                        >
                          <Trash2 size={16} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          );
          })()}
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
