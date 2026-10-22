'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Navbar from '@/components/Navbar';
import Main from '@/components/Main';
import { useAuth } from '@/context/AuthContext';
import { retailTrendApi, RetailTrendConfig } from '@/lib/api';
import { surveyApi, SurveyTemplateDTO, SurveyAssignmentDTO } from '@/modules/survey/surveyApi';
import TransporterPickupConfigCard from '@/components/TransporterPickupConfigCard';
import { ChevronDown, ChevronUp } from 'lucide-react';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080';

export default function SettingsPage() {
  const { user, isLoading, token } = useAuth();
  const router = useRouter();

  const [discountDays, setDiscountDays] = useState<number>(7);
  const [inputDays, setInputDays] = useState<string>('7');
  const [loadingConfig, setLoadingConfig] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Retail trend config state
  const [trendConfig, setTrendConfig] = useState<RetailTrendConfig>({
    increaseLabel: 'Tăng thêm',
    increaseColor: '#ef4444',
    decreaseLabel: 'Giảm đi',
    decreaseColor: '#10b981',
    neutralLabel: 'Giữ nguyên',
    neutralColor: '#94a3b8',
  });
  const [trendLoading, setTrendLoading] = useState(true);
  const [trendSaving, setTrendSaving] = useState(false);
  const [trendMessage, setTrendMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Registration category level config
  const [catLevel, setCatLevel] = useState<number | null>(null);
  const [catLevelInput, setCatLevelInput] = useState<string>('1');
  const [catLevelLoading, setCatLevelLoading] = useState(true);
  const [catLevelSaving, setCatLevelSaving] = useState(false);
  const [catLevelMessage, setCatLevelMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [levelNames, setLevelNames] = useState<Record<number, string>>({});

  // Survey template config
  const [surveyTemplates, setSurveyTemplates] = useState<SurveyTemplateDTO[]>([]);
  const [regAssignment, setRegAssignment] = useState<SurveyAssignmentDTO | null>(null);
  const [openCatAssignment, setOpenCatAssignment] = useState<SurveyAssignmentDTO | null>(null);
  const [surveyLoading, setSurveyLoading] = useState(true);
  const [savingRegSurvey, setSavingRegSurvey] = useState(false);
  const [savingOpenCatSurvey, setSavingOpenCatSurvey] = useState(false);
  const [surveyFuncError, setSurveyFuncError] = useState<string | null>(null);

  // Per-category survey config
  const [catSurveyCategories, setCatSurveyCategories] = useState<any[]>([]);
  const [catRegAssignments, setCatRegAssignments] = useState<Record<number, SurveyAssignmentDTO>>({});
  const [catRegSavingBatch, setCatRegSavingBatch] = useState(false);
  const [catRegSavingCat, setCatRegSavingCat] = useState<number | null>(null);
  const [catOpenAssignments, setCatOpenAssignments] = useState<Record<number, SurveyAssignmentDTO>>({});
  const [catOpenSavingBatch, setCatOpenSavingBatch] = useState(false);
  const [catOpenSavingCat, setCatOpenSavingCat] = useState<number | null>(null);
  const [catRegCollapsed, setCatRegCollapsed] = useState(false);
  const [catOpenCollapsed, setCatOpenCollapsed] = useState(false);
  const [catSurveyError, setCatSurveyError] = useState<string | null>(null);

  // Redirect if not COMPANY role
  useEffect(() => {
    if (!isLoading && !user) {
      router.push('/login');
      return;
    }
    if (!isLoading && user && !user.roles.includes('ROLE_COMPANY')) {
      router.push('/dashboard');
    }
  }, [user, isLoading, router]);

  // Load current config
  const loadConfig = useCallback(async () => {
    try {
      setLoadingConfig(true);
      const res = await fetch(`${API_BASE}/api/config/discount-max-days`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (res.ok) {
        const days: number = await res.json();
        setDiscountDays(days);
        setInputDays(String(days));
      }
    } catch {
      // silently fail - backend might be starting
    } finally {
      setLoadingConfig(false);
    }
  }, [token]);

  // Load retail trend config
  const loadTrendConfig = useCallback(async () => {
    try {
      setTrendLoading(true);
      const cfg = await retailTrendApi.get();
      setTrendConfig(cfg);
    } catch {
      // use defaults
    } finally {
      setTrendLoading(false);
    }
  }, []);

  useEffect(() => {
    if (user && token) loadConfig();
  }, [user, token, loadConfig]);

  useEffect(() => {
    if (user && token) loadTrendConfig();
  }, [user, token, loadTrendConfig]);

  // Load registration category level
  const loadCatLevel = useCallback(async () => {
    try {
      setCatLevelLoading(true);
      const [levelRes, namesRes] = await Promise.all([
        fetch(`${API_BASE}/api/config/registration-category-level`, {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        }),
        fetch(`${API_BASE}/api/categories/levels`, {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        }),
      ]);
      if (levelRes.ok) {
        const level: number = await levelRes.json();
        setCatLevel(level);
        setCatLevelInput(String(level));
      }
      if (namesRes.ok) {
        const names: Record<number, string> = await namesRes.json();
        setLevelNames(names);
      }
    } catch {
      // use defaults
    } finally {
      setCatLevelLoading(false);
    }
  }, [token]);

  useEffect(() => {
    if (user && token) loadCatLevel();
  }, [user, token, loadCatLevel]);

  // Load survey data
  const loadSurveyData = useCallback(async () => {
    try {
      setSurveyLoading(true);
      const [templates, regAssignments, openCatAssignments] = await Promise.all([
        surveyApi.getTemplates(),
        surveyApi.getAssignmentsByTarget('FUNCTION', 'REGISTER'),
        surveyApi.getAssignmentsByTarget('FUNCTION', 'OPEN_CATEGORY'),
      ]);
      setSurveyTemplates(templates);
      setRegAssignment(regAssignments.find((a: SurveyAssignmentDTO) => a.status === 'ACTIVE') || null);
      setOpenCatAssignment(openCatAssignments.find((a: SurveyAssignmentDTO) => a.status === 'ACTIVE') || null);
    } catch (e: any) {
      setSurveyFuncError(e?.message || 'Lỗi khi tải dữ liệu khảo sát');
    } finally {
      setSurveyLoading(false);
    }
  }, [token]);

  useEffect(() => {
    if (user && token) loadSurveyData();
  }, [user, token, loadSurveyData]);

  // Load per-category survey data
  const loadCatSurveyData = useCallback(async () => {
    if (catLevel == null) return;
    try {
      const [categoriesRes, allAssignments] = await Promise.all([
        fetch(`${API_BASE}/api/categories/level/${catLevel}`, {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        }),
        surveyApi.getAssignments(),
      ]);
      let categories: any[] = [];
      if (categoriesRes.ok) categories = await categoriesRes.json();
      setCatSurveyCategories(categories || []);

      const regAssignments: Record<number, SurveyAssignmentDTO> = {};
      const openAssignments: Record<number, SurveyAssignmentDTO> = {};
      for (const a of allAssignments || []) {
        if (a.status !== 'ACTIVE') continue;
        if (a.targetType === 'CATEGORY' && a.context === 'REGISTER') {
          regAssignments[Number(a.targetId)] = a;
        } else if (a.targetType === 'CATEGORY' && a.context === 'OPEN_CATEGORY') {
          openAssignments[Number(a.targetId)] = a;
        } else if (a.targetType === 'CATEGORY' && !a.context) {
          regAssignments[Number(a.targetId)] = a;
        }
      }
      setCatRegAssignments(regAssignments);
      setCatOpenAssignments(openAssignments);
    } catch (e: any) {
      setCatSurveyError(e?.message || 'Lỗi khi tải dữ liệu khảo sát danh mục');
    }
  }, [catLevel, token]);

  useEffect(() => {
    if (catLevel != null) loadCatSurveyData();
  }, [catLevel, loadCatSurveyData]);

  const handleRegBatch = async (templateId: string) => {
    setCatRegSavingBatch(true);
    setCatSurveyError(null);
    try {
      const existingIds = Object.values(catRegAssignments).map(a => a.id);
      for (const id of existingIds) {
        await surveyApi.deleteAssignment(id);
      }
      if (templateId) {
        const targetIds = catSurveyCategories.map(c => String(c.id));
        if (targetIds.length > 0) {
          await surveyApi.createAssignmentsBatch({ templateId: Number(templateId), targetType: 'CATEGORY', targetIds, context: 'REGISTER' });
        }
      }
      await loadCatSurveyData();
    } catch (e: any) {
      setCatSurveyError(e?.message || 'Lỗi khi lưu khảo sát danh mục đăng ký');
    } finally {
      setCatRegSavingBatch(false);
    }
  };

  const handleRegSingle = async (categoryId: number, templateId: string) => {
    setCatRegSavingCat(categoryId);
    setCatSurveyError(null);
    try {
      const existing = catRegAssignments[categoryId];
      if (templateId) {
        await surveyApi.createAssignment({
          templateId: Number(templateId),
          targetType: 'CATEGORY',
          targetId: String(categoryId),
          context: 'REGISTER',
        });
      } else if (existing) {
        await surveyApi.deleteAssignment(existing.id);
      }
      await loadCatSurveyData();
    } catch (e: any) {
      setCatSurveyError(e?.message || 'Lỗi khi lưu khảo sát danh mục đăng ký');
    } finally {
      setCatRegSavingCat(null);
    }
  };

  const getRegBatchValue = (): string => {
    const templateIds = catSurveyCategories.map(c => {
      const a = catRegAssignments[c.id];
      return a ? String(a.templateId) : '';
    });
    const unique = [...new Set(templateIds)];
    if (unique.length === 1) return unique[0];
    return '';
  };

  const handleOpenBatch = async (templateId: string) => {
    setCatOpenSavingBatch(true);
    setCatSurveyError(null);
    try {
      const existingIds = Object.values(catOpenAssignments).map(a => a.id);
      for (const id of existingIds) {
        await surveyApi.deleteAssignment(id);
      }
      if (templateId) {
        const targetIds = catSurveyCategories.map(c => String(c.id));
        if (targetIds.length > 0) {
          await surveyApi.createAssignmentsBatch({ templateId: Number(templateId), targetType: 'CATEGORY', targetIds, context: 'OPEN_CATEGORY' });
        }
      }
      await loadCatSurveyData();
    } catch (e: any) {
      setCatSurveyError(e?.message || 'Lỗi khi lưu khảo sát danh mục mở thêm');
    } finally {
      setCatOpenSavingBatch(false);
    }
  };

  const handleOpenSingle = async (categoryId: number, templateId: string) => {
    setCatOpenSavingCat(categoryId);
    setCatSurveyError(null);
    try {
      const existing = catOpenAssignments[categoryId];
      if (templateId) {
        await surveyApi.createAssignment({
          templateId: Number(templateId),
          targetType: 'CATEGORY',
          targetId: String(categoryId),
          context: 'OPEN_CATEGORY',
        });
      } else if (existing) {
        await surveyApi.deleteAssignment(existing.id);
      }
      await loadCatSurveyData();
    } catch (e: any) {
      setCatSurveyError(e?.message || 'Lỗi khi lưu khảo sát danh mục mở thêm');
    } finally {
      setCatOpenSavingCat(null);
    }
  };

  const getOpenBatchValue = (): string => {
    const templateIds = catSurveyCategories.map(c => {
      const a = catOpenAssignments[c.id];
      return a ? String(a.templateId) : '';
    });
    const unique = [...new Set(templateIds)];
    if (unique.length === 1) return unique[0];
    return '';
  };

  const handleSurveyTemplateChange = async (type: 'REGISTER' | 'OPEN_CATEGORY', templateId: string) => {
    if (type === 'REGISTER') setSavingRegSurvey(true);
    else setSavingOpenCatSurvey(true);
    setSurveyFuncError(null);
    try {
      const assignment = type === 'REGISTER' ? regAssignment : openCatAssignment;
      if (assignment) {
        await surveyApi.deleteAssignment(assignment.id);
      }
      if (templateId) {
        await surveyApi.createAssignment({
          templateId: Number(templateId),
          targetType: 'FUNCTION',
          targetId: type,
          priority: 0,
        });
      }
      await loadSurveyData();
    } catch (e: any) {
      setSurveyFuncError(e?.message || `Lỗi khi lưu khảo sát chức năng ${type === 'REGISTER' ? 'đăng ký' : 'mở thêm'}`);
    } finally {
      if (type === 'REGISTER') setSavingRegSurvey(false);
      else setSavingOpenCatSurvey(false);
    }
  };

  const handleSaveCatLevel = async () => {
    const level = parseInt(catLevelInput, 10);
    if (isNaN(level) || level < 0) {
      setCatLevelMessage({ type: 'error', text: 'Vui lòng chọn cấp danh mục hợp lệ.' });
      return;
    }

    setCatLevelSaving(true);
    setCatLevelMessage(null);

    try {
      const res = await fetch(`${API_BASE}/api/config/registration-category-level`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ level }),
      });

      if (res.ok) {
        setCatLevel(level);
        setCatLevelMessage({ type: 'success', text: `✅ Đã cập nhật: cấp danh mục đăng ký là cấp ${level}.` });
      } else {
        const err = await res.text();
        setCatLevelMessage({ type: 'error', text: `❌ Lỗi: ${err || res.statusText}` });
      }
    } catch {
      setCatLevelMessage({ type: 'error', text: '❌ Không thể kết nối đến máy chủ.' });
    } finally {
      setCatLevelSaving(false);
    }
  };

  const handleSave = async () => {
    const days = parseInt(inputDays, 10);
    if (isNaN(days) || days < 1 || days > 365) {
      setMessage({ type: 'error', text: 'Số ngày phải nằm trong khoảng từ 1 đến 365.' });
      return;
    }

    setSaving(true);
    setMessage(null);

    try {
      const res = await fetch(`${API_BASE}/api/config/discount-max-days`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ days }),
      });

      if (res.ok) {
        setDiscountDays(days);
        setMessage({ type: 'success', text: `✅ Đã cập nhật: hiển thị giá cũ trong ${days} ngày gần nhất.` });
      } else {
        const err = await res.text();
        setMessage({ type: 'error', text: `❌ Lỗi: ${err || res.statusText}` });
      }
    } catch (e) {
      setMessage({ type: 'error', text: '❌ Không thể kết nối đến máy chủ.' });
    } finally {
      setSaving(false);
    }
  };

  const handleSaveTrend = async () => {
    setTrendSaving(true);
    setTrendMessage(null);
    try {
      await retailTrendApi.update(trendConfig);
      setTrendMessage({ type: 'success', text: '✅ Đã cập nhật cấu hình xu hướng giá bán lẻ.' });
    } catch (e: any) {
      setTrendMessage({ type: 'error', text: `❌ Lỗi: ${e.message || 'Không thể lưu'}` });
    } finally {
      setTrendSaving(false);
    }
  };

  const presets = [3, 7, 14, 30, 60, 90];

  if (isLoading || !user) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{
          width: 48, height: 48,
          border: '3px solid var(--border)', borderTopColor: 'var(--accent)',
          borderRadius: '50%', animation: 'spin 0.8s linear infinite',
        }} />
      </div>
    );
  }

  if (!user.roles.includes('ROLE_COMPANY')) return null;

  return (
    <>
      <Navbar />
      <Main>
        {/* Header */}
        <div className="fade-in-up" style={{ marginBottom: 32 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 8 }}>
            <div style={{
              width: 48, height: 48, borderRadius: 12,
              background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 22, boxShadow: '0 8px 24px rgba(99,102,241,0.4)',
            }}>⚙️</div>
            <div>
              <h1 style={{ margin: 0, fontSize: '1.75rem', fontWeight: 700 }}>
                Cài đặt hệ thống
              </h1>
              <p style={{ margin: '2px 0 0', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                Cấu hình hiển thị giá và các tham số hệ thống
              </p>
            </div>
          </div>
        </div>

        {/* Discount Days Card */}
        <div className="glass-card fade-in-up" style={{ padding: 32, marginBottom: 24, animationDelay: '0.05s' }}>
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: 16, marginBottom: 24 }}>
            <div style={{
              width: 44, height: 44, borderRadius: 10,
              background: 'rgba(245,158,11,0.15)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 22, border: '1px solid rgba(245,158,11,0.3)', flexShrink: 0,
            }}>🏷️</div>
            <div>
              <h2 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 700 }}>
                Thời gian hiển thị giá cũ / giá mới
              </h2>
              <p style={{ margin: '6px 0 0', color: 'var(--text-secondary)', fontSize: '0.88rem', lineHeight: 1.6 }}>
                Khi giá sản phẩm thay đổi, hệ thống sẽ hiển thị <strong>giá cũ gạch ngang</strong> kèm theo{' '}
                <strong>phần trăm thay đổi</strong> trong vòng <strong style={{ color: 'var(--accent)' }}>N ngày</strong> kể từ lúc thay đổi.
                Sau khoảng thời gian này, giá cũ sẽ không còn hiển thị nữa.
              </p>
            </div>
          </div>

          {/* Current value display */}
          <div style={{
            display: 'flex', alignItems: 'center', gap: 12, marginBottom: 24,
            padding: '16px 20px',
            background: 'rgba(99,102,241,0.08)', borderRadius: 10,
            border: '1px solid rgba(99,102,241,0.2)',
          }}>
            <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>Giá trị hiện tại:</span>
            {loadingConfig ? (
              <div style={{
                width: 20, height: 20,
                border: '2px solid var(--border)', borderTopColor: 'var(--accent)',
                borderRadius: '50%', animation: 'spin 0.8s linear infinite',
              }} />
            ) : (
              <span style={{
                fontSize: '1.4rem', fontWeight: 700, color: '#6366f1',
                display: 'flex', alignItems: 'center', gap: 6,
              }}>
                {discountDays}
                <span style={{ fontSize: '0.95rem', fontWeight: 500, color: 'var(--text-secondary)' }}>ngày</span>
              </span>
            )}
          </div>

          {/* Preset buttons */}
          <div style={{ marginBottom: 20 }}>
            <p style={{ margin: '0 0 10px', fontSize: '0.82rem', color: 'var(--text-muted)', fontWeight: 500, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              Chọn nhanh
            </p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {presets.map(p => (
                <button
                  key={p}
                  onClick={() => setInputDays(String(p))}
                  style={{
                    padding: '6px 16px', borderRadius: 20, cursor: 'pointer',
                    border: inputDays === String(p)
                      ? '1.5px solid var(--accent)'
                      : '1.5px solid var(--border)',
                    background: inputDays === String(p)
                      ? 'rgba(99,102,241,0.15)'
                      : 'var(--surface)',
                    color: inputDays === String(p) ? 'var(--accent)' : 'var(--text-secondary)',
                    fontWeight: inputDays === String(p) ? 600 : 400,
                    fontSize: '0.9rem',
                    transition: 'all 0.2s ease',
                  }}
                >
                  {p} ngày
                </button>
              ))}
            </div>
          </div>

          {/* Input + Save */}
          <div style={{ display: 'flex', gap: 12, alignItems: 'flex-end' }}>
            <div style={{ flex: 1 }}>
              <label style={{
                display: 'block', marginBottom: 8,
                fontSize: '0.82rem', fontWeight: 600,
                color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em',
              }}>
                Nhập số ngày tùy chỉnh
              </label>
              <div style={{ display: 'flex', alignItems: 'center', gap: 0 }}>
                <input
                  id="discount-days-input"
                  type="number"
                  min={1}
                  max={365}
                  value={inputDays}
                  onChange={e => setInputDays(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && handleSave()}
                  style={{
                    flex: 1,
                    padding: '10px 14px',
                    borderRadius: '8px 0 0 8px',
                    border: '1.5px solid var(--border)',
                    borderRight: 'none',
                    background: 'var(--surface)',
                    color: 'var(--text)',
                    fontSize: '1rem',
                    outline: 'none',
                    transition: 'border-color 0.2s',
                  }}
                  onFocus={e => { e.currentTarget.style.borderColor = 'var(--accent)'; }}
                  onBlur={e => { e.currentTarget.style.borderColor = 'var(--border)'; }}
                />
                <span style={{
                  padding: '10px 14px',
                  border: '1.5px solid var(--border)',
                  borderLeft: 'none', borderRadius: '0 8px 8px 0',
                  background: 'rgba(0,0,0,0.15)',
                  color: 'var(--text-muted)', fontSize: '0.9rem', whiteSpace: 'nowrap',
                }}>
                  ngày
                </span>
              </div>
            </div>
            <button
              id="save-discount-days-btn"
              onClick={handleSave}
              disabled={saving || loadingConfig}
              style={{
                padding: '10px 28px', borderRadius: 8, cursor: 'pointer',
                border: 'none',
                background: saving
                  ? 'rgba(99,102,241,0.5)'
                  : 'linear-gradient(135deg, #6366f1, #8b5cf6)',
                color: 'white', fontWeight: 600, fontSize: '0.95rem',
                boxShadow: saving ? 'none' : '0 4px 14px rgba(99,102,241,0.4)',
                transition: 'all 0.2s ease',
                whiteSpace: 'nowrap',
              }}
            >
              {saving ? '⏳ Đang lưu...' : '💾 Lưu cài đặt'}
            </button>
          </div>

          {/* Message */}
          {message && (
            <div style={{
              marginTop: 16, padding: '12px 16px', borderRadius: 8,
              background: message.type === 'success'
                ? 'rgba(16,185,129,0.12)'
                : 'rgba(239,68,68,0.12)',
              border: `1px solid ${message.type === 'success' ? 'rgba(16,185,129,0.3)' : 'rgba(239,68,68,0.3)'}`,
              color: message.type === 'success' ? '#10b981' : '#ef4444',
              fontSize: '0.9rem', fontWeight: 500,
              animation: 'fadeIn 0.3s ease',
            }}>
              {message.text}
            </div>
          )}
        </div>

        {/* Retail Trend Config Card */}
        <div className="glass-card fade-in-up" style={{ padding: 32, marginBottom: 24, animationDelay: '0.1s' }}>
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: 16, marginBottom: 24 }}>
            <div style={{
              width: 44, height: 44, borderRadius: 10,
              background: 'rgba(99,102,241,0.15)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 22, border: '1px solid rgba(99,102,241,0.3)', flexShrink: 0,
            }}>📈</div>
            <div>
              <h2 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 700 }}>
                Hiển thị xu hướng giá bán lẻ
              </h2>
              <p style={{ margin: '6px 0 0', color: 'var(--text-secondary)', fontSize: '0.88rem', lineHeight: 1.6 }}>
                Cấu hình nhãn và màu sắc hiển thị xu hướng giá khi áp dụng chính sách bán lẻ.
                Hiển thị trong phần <strong>Xem trước</strong> của form tạo chính sách bán lẻ.
              </p>
            </div>
          </div>

          {trendLoading ? (
            <div style={{ display: 'flex', justifyContent: 'center', padding: 24 }}>
              <div style={{
                width: 24, height: 24,
                border: '2px solid var(--border)', borderTopColor: 'var(--accent)',
                borderRadius: '50%', animation: 'spin 0.8s linear infinite',
              }} />
            </div>
          ) : (
            <>
              {/* Increase */}
              <div style={{ marginBottom: 20 }}>
                <label style={{ display: 'block', marginBottom: 8, fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  Khi giá tăng
                </label>
                <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                  <div style={{ width: 36, height: 36, borderRadius: 8, background: trendConfig.increaseColor, flexShrink: 0 }} />
                  <input
                    type="text"
                    value={trendConfig.increaseLabel}
                    onChange={e => setTrendConfig({ ...trendConfig, increaseLabel: e.target.value })}
                    placeholder="Tăng thêm"
                    style={{
                      flex: 1, padding: '10px 14px', borderRadius: 8,
                      border: '1.5px solid var(--border)', background: 'var(--surface)',
                      color: 'var(--text)', fontSize: '0.95rem', outline: 'none',
                    }}
                    onFocus={e => { e.currentTarget.style.borderColor = 'var(--accent)'; }}
                    onBlur={e => { e.currentTarget.style.borderColor = 'var(--border)'; }}
                  />
                  <input
                    type="color"
                    value={trendConfig.increaseColor}
                    onChange={e => setTrendConfig({ ...trendConfig, increaseColor: e.target.value })}
                    style={{ width: 44, height: 44, borderRadius: 8, cursor: 'pointer', border: '1.5px solid var(--border)', background: 'none', padding: 2 }}
                  />
                  <span style={{
                    padding: '8px 14px', borderRadius: 6, fontSize: '0.85rem', fontWeight: 600,
                    color: trendConfig.increaseColor, background: `${trendConfig.increaseColor}15`,
                    border: `1px solid ${trendConfig.increaseColor}40`, whiteSpace: 'nowrap',
                  }}>
                    {trendConfig.increaseLabel || 'Tăng thêm'}
                  </span>
                </div>
              </div>

              {/* Decrease */}
              <div style={{ marginBottom: 20 }}>
                <label style={{ display: 'block', marginBottom: 8, fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  Khi giá giảm
                </label>
                <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                  <div style={{ width: 36, height: 36, borderRadius: 8, background: trendConfig.decreaseColor, flexShrink: 0 }} />
                  <input
                    type="text"
                    value={trendConfig.decreaseLabel}
                    onChange={e => setTrendConfig({ ...trendConfig, decreaseLabel: e.target.value })}
                    placeholder="Giảm đi"
                    style={{
                      flex: 1, padding: '10px 14px', borderRadius: 8,
                      border: '1.5px solid var(--border)', background: 'var(--surface)',
                      color: 'var(--text)', fontSize: '0.95rem', outline: 'none',
                    }}
                    onFocus={e => { e.currentTarget.style.borderColor = 'var(--accent)'; }}
                    onBlur={e => { e.currentTarget.style.borderColor = 'var(--border)'; }}
                  />
                  <input
                    type="color"
                    value={trendConfig.decreaseColor}
                    onChange={e => setTrendConfig({ ...trendConfig, decreaseColor: e.target.value })}
                    style={{ width: 44, height: 44, borderRadius: 8, cursor: 'pointer', border: '1.5px solid var(--border)', background: 'none', padding: 2 }}
                  />
                  <span style={{
                    padding: '8px 14px', borderRadius: 6, fontSize: '0.85rem', fontWeight: 600,
                    color: trendConfig.decreaseColor, background: `${trendConfig.decreaseColor}15`,
                    border: `1px solid ${trendConfig.decreaseColor}40`, whiteSpace: 'nowrap',
                  }}>
                    {trendConfig.decreaseLabel || 'Giảm đi'}
                  </span>
                </div>
              </div>

              {/* Neutral */}
              <div style={{ marginBottom: 24 }}>
                <label style={{ display: 'block', marginBottom: 8, fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  Khi giá không đổi
                </label>
                <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                  <div style={{ width: 36, height: 36, borderRadius: 8, background: trendConfig.neutralColor, flexShrink: 0 }} />
                  <input
                    type="text"
                    value={trendConfig.neutralLabel}
                    onChange={e => setTrendConfig({ ...trendConfig, neutralLabel: e.target.value })}
                    placeholder="Giữ nguyên"
                    style={{
                      flex: 1, padding: '10px 14px', borderRadius: 8,
                      border: '1.5px solid var(--border)', background: 'var(--surface)',
                      color: 'var(--text)', fontSize: '0.95rem', outline: 'none',
                    }}
                    onFocus={e => { e.currentTarget.style.borderColor = 'var(--accent)'; }}
                    onBlur={e => { e.currentTarget.style.borderColor = 'var(--border)'; }}
                  />
                  <input
                    type="color"
                    value={trendConfig.neutralColor}
                    onChange={e => setTrendConfig({ ...trendConfig, neutralColor: e.target.value })}
                    style={{ width: 44, height: 44, borderRadius: 8, cursor: 'pointer', border: '1.5px solid var(--border)', background: 'none', padding: 2 }}
                  />
                  <span style={{
                    padding: '8px 14px', borderRadius: 6, fontSize: '0.85rem', fontWeight: 600,
                    color: trendConfig.neutralColor, background: `${trendConfig.neutralColor}15`,
                    border: `1px solid ${trendConfig.neutralColor}40`, whiteSpace: 'nowrap',
                  }}>
                    {trendConfig.neutralLabel || 'Giữ nguyên'}
                  </span>
                </div>
              </div>

              {/* Save button */}
              <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                <button
                  onClick={handleSaveTrend}
                  disabled={trendSaving}
                  style={{
                    padding: '10px 28px', borderRadius: 8, cursor: 'pointer',
                    border: 'none',
                    background: trendSaving
                      ? 'rgba(99,102,241,0.5)'
                      : 'linear-gradient(135deg, #6366f1, #8b5cf6)',
                    color: 'white', fontWeight: 600, fontSize: '0.95rem',
                    boxShadow: trendSaving ? 'none' : '0 4px 14px rgba(99,102,241,0.4)',
                    transition: 'all 0.2s ease', whiteSpace: 'nowrap',
                  }}
                >
                  {trendSaving ? '⏳ Đang lưu...' : '💾 Lưu cài đặt'}
                </button>
              </div>

              {/* Message */}
              {trendMessage && (
                <div style={{
                  marginTop: 16, padding: '12px 16px', borderRadius: 8,
                  background: trendMessage.type === 'success'
                    ? 'rgba(16,185,129,0.12)' : 'rgba(239,68,68,0.12)',
                  border: `1px solid ${trendMessage.type === 'success' ? 'rgba(16,185,129,0.3)' : 'rgba(239,68,68,0.3)'}`,
                  color: trendMessage.type === 'success' ? '#10b981' : '#ef4444',
                  fontSize: '0.9rem', fontWeight: 500,
                  animation: 'fadeIn 0.3s ease',
                }}>
                  {trendMessage.text}
                </div>
              )}
            </>
          )}
        </div>

        {/* Registration Category Level Card */}
        <div className="glass-card fade-in-up" style={{ padding: 32, marginBottom: 24, animationDelay: '0.15s' }}>
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: 16, marginBottom: 24 }}>
            <div style={{
              width: 44, height: 44, borderRadius: 10,
              background: 'rgba(16,185,129,0.15)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 22, border: '1px solid rgba(16,185,129,0.3)', flexShrink: 0,
            }}>📂</div>
            <div>
              <h2 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 700 }}>
                Cấp danh mục đăng ký đại lý
              </h2>
              <p style={{ margin: '6px 0 0', color: 'var(--text-secondary)', fontSize: '0.88rem', lineHeight: 1.6 }}>
                Khi đại lý đăng ký, hệ thống sẽ hiển thị danh mục sản phẩm ở cấp độ này để đại lý chọn.
                Ví dụ: cấp 1 là danh mục cha, cấp 2 là danh mục con, v.v.
              </p>
            </div>
          </div>

          <div style={{
            display: 'flex', alignItems: 'center', gap: 12, marginBottom: 24,
            padding: '16px 20px',
            background: 'rgba(16,185,129,0.08)', borderRadius: 10,
            border: '1px solid rgba(16,185,129,0.2)',
          }}>
            <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>Cấp hiện tại:</span>
            {catLevelLoading ? (
              <div style={{
                width: 20, height: 20,
                border: '2px solid var(--border)', borderTopColor: 'var(--accent)',
                borderRadius: '50%', animation: 'spin 0.8s linear infinite',
              }} />
            ) : (
              <span style={{
                fontSize: '1.4rem', fontWeight: 700, color: '#10b981',
                display: 'flex', alignItems: 'center', gap: 6,
              }}>
                <span>Cấp {catLevel}</span>
                {catLevel != null && levelNames[catLevel] && (
                  <span style={{ fontSize: '0.95rem', fontWeight: 500, color: 'var(--text-secondary)' }}>
                    - {levelNames[catLevel]}
                  </span>
                )}
              </span>
            )}
          </div>

          <div style={{ display: 'flex', gap: 12, alignItems: 'flex-end' }}>
            <div style={{ flex: 1 }}>
              <label style={{
                display: 'block', marginBottom: 8,
                fontSize: '0.82rem', fontWeight: 600,
                color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em',
              }}>
                Chọn cấp danh mục
              </label>
              <select
                value={catLevelInput}
                onChange={e => setCatLevelInput(e.target.value)}
                style={{
                  width: '100%', padding: '10px 14px', borderRadius: 8,
                  border: '1.5px solid var(--border)', background: 'var(--surface)',
                  color: 'var(--text)', fontSize: '0.95rem', outline: 'none',
                }}
                onFocus={e => { e.currentTarget.style.borderColor = 'var(--accent)'; }}
                onBlur={e => { e.currentTarget.style.borderColor = 'var(--border)'; }}
              >
                {Object.entries(levelNames)
                  .sort(([a], [b]) => Number(a) - Number(b))
                  .map(([level, name]) => (
                    <option key={level} value={level}>
                      Cấp {level} - {name}
                    </option>
                  ))}
              </select>
            </div>
            <button
              onClick={handleSaveCatLevel}
              disabled={catLevelSaving || catLevelLoading}
              style={{
                padding: '10px 28px', borderRadius: 8, cursor: 'pointer',
                border: 'none',
                background: catLevelSaving
                  ? 'rgba(99,102,241,0.5)'
                  : 'linear-gradient(135deg, #6366f1, #8b5cf6)',
                color: 'white', fontWeight: 600, fontSize: '0.95rem',
                boxShadow: catLevelSaving ? 'none' : '0 4px 14px rgba(99,102,241,0.4)',
                transition: 'all 0.2s ease',
                whiteSpace: 'nowrap',
              }}
            >
              {catLevelSaving ? '⏳ Đang lưu...' : '💾 Lưu cài đặt'}
            </button>
          </div>

          {catLevelMessage && (
            <div style={{
              marginTop: 16, padding: '12px 16px', borderRadius: 8,
              background: catLevelMessage.type === 'success'
                ? 'rgba(16,185,129,0.12)' : 'rgba(239,68,68,0.12)',
              border: `1px solid ${catLevelMessage.type === 'success' ? 'rgba(16,185,129,0.3)' : 'rgba(239,68,68,0.3)'}`,
              color: catLevelMessage.type === 'success' ? '#10b981' : '#ef4444',
              fontSize: '0.9rem', fontWeight: 500,
              animation: 'fadeIn 0.3s ease',
            }}>
              {catLevelMessage.text}
            </div>
          )}
        </div>

        <TransporterPickupConfigCard />

        {surveyFuncError && (
          <div style={{
            marginBottom: 16, padding: '12px 16px', borderRadius: 8,
            background: 'rgba(239,68,68,0.12)',
            border: '1px solid rgba(239,68,68,0.3)',
            color: '#ef4444', fontSize: '0.9rem', fontWeight: 500,
            display: 'flex', alignItems: 'center', gap: 8,
          }}>
            <span>⚠️</span>
            <span style={{ flex: 1 }}>{surveyFuncError}</span>
            <button onClick={() => setSurveyFuncError(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#ef4444', fontSize: '1.1rem' }}>✕</button>
          </div>
        )}

        {/* Survey Template: Register */}
        <div className="glass-card fade-in-up" style={{ padding: 32, marginBottom: 24, animationDelay: '0.2s' }}>
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: 16, marginBottom: 24 }}>
            <div style={{
              width: 44, height: 44, borderRadius: 10,
              background: 'rgba(139,92,246,0.15)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 22, border: '1px solid rgba(139,92,246,0.3)', flexShrink: 0,
            }}>📋</div>
            <div>
              <h2 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 700 }}>
                Khảo sát khi đăng ký đại lý
              </h2>
              <p style={{ margin: '6px 0 0', color: 'var(--text-secondary)', fontSize: '0.88rem', lineHeight: 1.6 }}>
                Chọn một template khảo sát sẽ được hiển thị cho đại lý khi họ đăng ký tài khoản.
                Chọn <strong>Không sử dụng</strong> để tắt tính năng này.
              </p>
            </div>
          </div>

          {surveyLoading ? (
            <div style={{ display: 'flex', justifyContent: 'center', padding: 24 }}>
              <div style={{
                width: 24, height: 24,
                border: '2px solid var(--border)', borderTopColor: 'var(--accent)',
                borderRadius: '50%', animation: 'spin 0.8s linear infinite',
              }} />
            </div>
          ) : (
            <div style={{ display: 'flex', gap: 12, alignItems: 'flex-end' }}>
              <div style={{ flex: 1 }}>
                <select
                  value={regAssignment ? String(regAssignment.templateId) : ''}
                  onChange={e => handleSurveyTemplateChange('REGISTER', e.target.value)}
                  disabled={savingRegSurvey}
                  style={{
                    width: '100%', padding: '10px 14px', borderRadius: 8,
                    border: '1.5px solid var(--border)', background: 'var(--surface)',
                    color: 'var(--text)', fontSize: '0.95rem', outline: 'none',
                  }}
                >
                  <option value="">Không sử dụng</option>
                  {surveyTemplates.map(t => (
                    <option key={t.id} value={t.id}>{t.title}</option>
                  ))}
                </select>
              </div>
              {savingRegSurvey && (
                <div style={{
                  width: 20, height: 20,
                  border: '2px solid var(--border)', borderTopColor: 'var(--accent)',
                  borderRadius: '50%', animation: 'spin 0.8s linear infinite',
                }} />
              )}
            </div>
          )}
          {regAssignment && (
            <div style={{
              marginTop: 12, padding: '10px 14px', borderRadius: 8,
              background: 'rgba(16,185,129,0.08)',
              border: '1px solid rgba(16,185,129,0.2)',
              fontSize: '0.85rem', color: 'var(--text-secondary)',
            }}>
              Đang sử dụng: <strong>{regAssignment.templateTitle}</strong>
            </div>
          )}
        </div>

        {/* Survey Template: Open Category */}
        <div className="glass-card fade-in-up" style={{ padding: 32, marginBottom: 24, animationDelay: '0.25s' }}>
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: 16, marginBottom: 24 }}>
            <div style={{
              width: 44, height: 44, borderRadius: 10,
              background: 'rgba(251,146,60,0.15)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 22, border: '1px solid rgba(251,146,60,0.3)', flexShrink: 0,
            }}>📂</div>
            <div>
              <h2 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 700 }}>
                Khảo sát khi mở thêm danh mục
              </h2>
              <p style={{ margin: '6px 0 0', color: 'var(--text-secondary)', fontSize: '0.88rem', lineHeight: 1.6 }}>
                Chọn một template khảo sát sẽ được hiển thị cho đại lý khi họ mở thêm danh mục sản phẩm.
                Chọn <strong>Không sử dụng</strong> để tắt tính năng này.
              </p>
            </div>
          </div>

          {surveyLoading ? (
            <div style={{ display: 'flex', justifyContent: 'center', padding: 24 }}>
              <div style={{
                width: 24, height: 24,
                border: '2px solid var(--border)', borderTopColor: 'var(--accent)',
                borderRadius: '50%', animation: 'spin 0.8s linear infinite',
              }} />
            </div>
          ) : (
            <div style={{ display: 'flex', gap: 12, alignItems: 'flex-end' }}>
              <div style={{ flex: 1 }}>
                <select
                  value={openCatAssignment ? String(openCatAssignment.templateId) : ''}
                  onChange={e => handleSurveyTemplateChange('OPEN_CATEGORY', e.target.value)}
                  disabled={savingOpenCatSurvey}
                  style={{
                    width: '100%', padding: '10px 14px', borderRadius: 8,
                    border: '1.5px solid var(--border)', background: 'var(--surface)',
                    color: 'var(--text)', fontSize: '0.95rem', outline: 'none',
                  }}
                >
                  <option value="">Không sử dụng</option>
                  {surveyTemplates.map(t => (
                    <option key={t.id} value={t.id}>{t.title}</option>
                  ))}
                </select>
              </div>
              {savingOpenCatSurvey && (
                <div style={{
                  width: 20, height: 20,
                  border: '2px solid var(--border)', borderTopColor: 'var(--accent)',
                  borderRadius: '50%', animation: 'spin 0.8s linear infinite',
                }} />
              )}
            </div>
          )}
          {openCatAssignment && (
            <div style={{
              marginTop: 12, padding: '10px 14px', borderRadius: 8,
              background: 'rgba(16,185,129,0.08)',
              border: '1px solid rgba(16,185,129,0.2)',
              fontSize: '0.85rem', color: 'var(--text-secondary)',
            }}>
              Đang sử dụng: <strong>{openCatAssignment.templateTitle}</strong>
            </div>
          )}
        </div>

        {catSurveyError && (
          <div style={{
            marginBottom: 16, padding: '12px 16px', borderRadius: 8,
            background: 'rgba(239,68,68,0.12)',
            border: '1px solid rgba(239,68,68,0.3)',
            color: '#ef4444', fontSize: '0.9rem', fontWeight: 500,
            display: 'flex', alignItems: 'center', gap: 8,
          }}>
            <span>⚠️</span>
            <span style={{ flex: 1 }}>{catSurveyError}</span>
            <button onClick={() => setCatSurveyError(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#ef4444', fontSize: '1.1rem' }}>✕</button>
          </div>
        )}

        {/* Per-Category Survey Templates: Register */}
        <div className="glass-card fade-in-up" style={{ padding: 32, marginBottom: 24, animationDelay: '0.3s' }}>
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: 16, marginBottom: catRegCollapsed ? 0 : 24 }}>
            <div style={{
              width: 44, height: 44, borderRadius: 10,
              background: 'rgba(139,92,246,0.15)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 22, border: '1px solid rgba(139,92,246,0.3)', flexShrink: 0,
            }}>📋</div>
            <div style={{ flex: 1 }}>
              <h2 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 700 }}>
                Khảo sát danh mục khi đăng ký
              </h2>
              <p style={{ margin: '6px 0 0', color: 'var(--text-secondary)', fontSize: '0.88rem', lineHeight: 1.6 }}>
                Cấu hình template khảo sát cho từng danh mục ở cấp {catLevel}{catLevel != null && levelNames[catLevel] ? ` (${levelNames[catLevel]})` : ''}.
                Đại lý sẽ trả lời khảo sát này khi chọn danh mục tại trang đăng ký.
              </p>
            </div>
            <button
              onClick={() => setCatRegCollapsed(!catRegCollapsed)}
              style={{
                padding: 6, borderRadius: 6, cursor: 'pointer', flexShrink: 0,
                border: '1.5px solid var(--border)', background: 'var(--surface)',
                color: 'var(--text-muted)', display: 'flex',
                transition: 'all 0.2s',
              }}
            >
              {catRegCollapsed ? <ChevronDown size={20} /> : <ChevronUp size={20} />}
            </button>
          </div>

          {!catRegCollapsed && (<>
          <div style={{
            display: 'flex', gap: 12, alignItems: 'flex-end', marginBottom: 24,
            padding: 16, borderRadius: 10,
            background: 'rgba(139,92,246,0.05)',
            border: '1px solid rgba(139,92,246,0.15)',
          }}>
            <div style={{ flex: 1 }}>
              <label style={{
                display: 'block', marginBottom: 8,
                fontSize: '0.8rem', fontWeight: 600,
                color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em',
              }}>
                Áp dụng cho tất cả ({catSurveyCategories.length} danh mục)
              </label>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                <select
                  value={getRegBatchValue()}
                  onChange={e => handleRegBatch(e.target.value)}
                  disabled={catRegSavingBatch}
                  style={{
                    flex: 1, padding: '10px 14px', borderRadius: 8,
                    border: '1.5px solid var(--border)', background: 'var(--surface)',
                    color: 'var(--text)', fontSize: '0.95rem', outline: 'none',
                  }}
                >
                  <option value="">Không sử dụng</option>
                  {surveyTemplates.map(t => (
                    <option key={t.id} value={t.id}>{t.title}</option>
                  ))}
                </select>
                {catRegSavingBatch && (
                  <div style={{
                    width: 20, height: 20,
                    border: '2px solid var(--border)', borderTopColor: 'var(--accent)',
                    borderRadius: '50%', animation: 'spin 0.8s linear infinite', flexShrink: 0,
                  }} />
                )}
              </div>
            </div>
          </div>

          {catSurveyCategories.length === 0 ? (
            <div style={{
              padding: 24, textAlign: 'center', borderRadius: 8,
              background: 'rgba(0,0,0,0.15)', fontSize: '0.9rem', color: 'var(--text-muted)',
            }}>
              Không có danh mục nào ở cấp {catLevel}
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {catSurveyCategories.map(cat => {
                const assignment = catRegAssignments[cat.id];
                const isSaving = catRegSavingCat === cat.id;
                return (
                  <div key={cat.id} style={{
                    display: 'flex', alignItems: 'center', gap: 12,
                    padding: '12px 16px', borderRadius: 8,
                    background: 'rgba(0,0,0,0.08)',
                    border: '1px solid var(--border)',
                  }}>
                    <div style={{
                      width: 36, height: 36, borderRadius: 8, overflow: 'hidden', flexShrink: 0,
                      background: cat.imageUrl ? 'transparent' : 'rgba(99,102,241,0.1)',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      fontSize: 16,
                    }}>
                      {cat.imageUrl ? (
                        <img src={cat.imageUrl} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                      ) : (
                        '📁'
                      )}
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontWeight: 600, fontSize: '0.9rem', color: 'var(--text)' }}>
                        {cat.name}
                      </div>
                      {assignment && (
                        <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: 2 }}>
                          Đang dùng: {assignment.templateTitle}
                        </div>
                      )}
                    </div>
                    <div style={{ width: 220, flexShrink: 0 }}>
                      <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                        <select
                          value={assignment ? String(assignment.templateId) : ''}
                          onChange={e => handleRegSingle(cat.id, e.target.value)}
                          disabled={isSaving}
                          style={{
                            flex: 1, padding: '8px 10px', borderRadius: 6,
                            border: '1.5px solid var(--border)', background: 'var(--surface)',
                            color: 'var(--text)', fontSize: '0.85rem', outline: 'none',
                          }}
                        >
                          <option value="">Không sử dụng</option>
                          {surveyTemplates.map(t => (
                            <option key={t.id} value={t.id}>{t.title}</option>
                          ))}
                        </select>
                        {isSaving && (
                          <div style={{
                            width: 16, height: 16,
                            border: '2px solid var(--border)', borderTopColor: 'var(--accent)',
                            borderRadius: '50%', animation: 'spin 0.8s linear infinite', flexShrink: 0,
                          }} />
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
          </>)}
        </div>

        {/* Per-Category Survey Templates: Open Category */}
        <div className="glass-card fade-in-up" style={{ padding: 32, marginBottom: 24, animationDelay: '0.35s' }}>
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: 16, marginBottom: catOpenCollapsed ? 0 : 24 }}>
            <div style={{
              width: 44, height: 44, borderRadius: 10,
              background: 'rgba(251,146,60,0.15)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 22, border: '1px solid rgba(251,146,60,0.3)', flexShrink: 0,
            }}>📂</div>
            <div style={{ flex: 1 }}>
              <h2 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 700 }}>
                Khảo sát danh mục khi mở thêm
              </h2>
              <p style={{ margin: '6px 0 0', color: 'var(--text-secondary)', fontSize: '0.88rem', lineHeight: 1.6 }}>
                Cấu hình template khảo sát cho từng danh mục ở cấp {catLevel}{catLevel != null && levelNames[catLevel] ? ` (${levelNames[catLevel]})` : ''}.
                Đại lý sẽ trả lời khảo sát này khi mở thêm danh mục sản phẩm.
              </p>
            </div>
            <button
              onClick={() => setCatOpenCollapsed(!catOpenCollapsed)}
              style={{
                padding: 6, borderRadius: 6, cursor: 'pointer', flexShrink: 0,
                border: '1.5px solid var(--border)', background: 'var(--surface)',
                color: 'var(--text-muted)', display: 'flex',
                transition: 'all 0.2s',
              }}
            >
              {catOpenCollapsed ? <ChevronDown size={20} /> : <ChevronUp size={20} />}
            </button>
          </div>

          {!catOpenCollapsed && (<>
          <div style={{
            display: 'flex', gap: 12, alignItems: 'flex-end', marginBottom: 24,
            padding: 16, borderRadius: 10,
            background: 'rgba(251,146,60,0.05)',
            border: '1px solid rgba(251,146,60,0.15)',
          }}>
            <div style={{ flex: 1 }}>
              <label style={{
                display: 'block', marginBottom: 8,
                fontSize: '0.8rem', fontWeight: 600,
                color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em',
              }}>
                Áp dụng cho tất cả ({catSurveyCategories.length} danh mục)
              </label>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                <select
                  value={getOpenBatchValue()}
                  onChange={e => handleOpenBatch(e.target.value)}
                  disabled={catOpenSavingBatch}
                  style={{
                    flex: 1, padding: '10px 14px', borderRadius: 8,
                    border: '1.5px solid var(--border)', background: 'var(--surface)',
                    color: 'var(--text)', fontSize: '0.95rem', outline: 'none',
                  }}
                >
                  <option value="">Không sử dụng</option>
                  {surveyTemplates.map(t => (
                    <option key={t.id} value={t.id}>{t.title}</option>
                  ))}
                </select>
                {catOpenSavingBatch && (
                  <div style={{
                    width: 20, height: 20,
                    border: '2px solid var(--border)', borderTopColor: 'var(--accent)',
                    borderRadius: '50%', animation: 'spin 0.8s linear infinite', flexShrink: 0,
                  }} />
                )}
              </div>
            </div>
          </div>

          {catSurveyCategories.length === 0 ? (
            <div style={{
              padding: 24, textAlign: 'center', borderRadius: 8,
              background: 'rgba(0,0,0,0.15)', fontSize: '0.9rem', color: 'var(--text-muted)',
            }}>
              Không có danh mục nào ở cấp {catLevel}
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {catSurveyCategories.map(cat => {
                const assignment = catOpenAssignments[cat.id];
                const isSaving = catOpenSavingCat === cat.id;
                return (
                  <div key={cat.id} style={{
                    display: 'flex', alignItems: 'center', gap: 12,
                    padding: '12px 16px', borderRadius: 8,
                    background: 'rgba(0,0,0,0.08)',
                    border: '1px solid var(--border)',
                  }}>
                    <div style={{
                      width: 36, height: 36, borderRadius: 8, overflow: 'hidden', flexShrink: 0,
                      background: cat.imageUrl ? 'transparent' : 'rgba(99,102,241,0.1)',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      fontSize: 16,
                    }}>
                      {cat.imageUrl ? (
                        <img src={cat.imageUrl} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                      ) : (
                        '📁'
                      )}
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontWeight: 600, fontSize: '0.9rem', color: 'var(--text)' }}>
                        {cat.name}
                      </div>
                      {assignment && (
                        <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: 2 }}>
                          Đang dùng: {assignment.templateTitle}
                        </div>
                      )}
                    </div>
                    <div style={{ width: 220, flexShrink: 0 }}>
                      <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                        <select
                          value={assignment ? String(assignment.templateId) : ''}
                          onChange={e => handleOpenSingle(cat.id, e.target.value)}
                          disabled={isSaving}
                          style={{
                            flex: 1, padding: '8px 10px', borderRadius: 6,
                            border: '1.5px solid var(--border)', background: 'var(--surface)',
                            color: 'var(--text)', fontSize: '0.85rem', outline: 'none',
                          }}
                        >
                          <option value="">Không sử dụng</option>
                          {surveyTemplates.map(t => (
                            <option key={t.id} value={t.id}>{t.title}</option>
                          ))}
                        </select>
                        {isSaving && (
                          <div style={{
                            width: 16, height: 16,
                            border: '2px solid var(--border)', borderTopColor: 'var(--accent)',
                            borderRadius: '50%', animation: 'spin 0.8s linear infinite', flexShrink: 0,
                          }} />
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
          </>)}
        </div>

        {/* Info card */}
        <div className="glass-card fade-in-up" style={{
          padding: 24, animationDelay: '0.35s',
          background: 'rgba(10,15,30,0.5)',
          borderLeft: '3px solid rgba(99,102,241,0.5)',
        }}>
          <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--text-muted)', lineHeight: 1.7 }}>
            💡 <strong style={{ color: 'var(--text-secondary)' }}>Cách hoạt động:</strong>{' '}
            Khi bạn cập nhật giá sản phẩm, hệ thống lưu lại lịch sử thay đổi.
            Trên giao diện mua hàng, sản phẩm có giá thay đổi trong vòng <strong>N ngày</strong> qua
            sẽ hiển thị <span style={{ textDecoration: 'line-through', color: 'var(--text-muted)' }}>giá cũ</span>{' '}
            và <span style={{ color: '#10b981', fontWeight: 600 }}>giá mới</span> kèm phần trăm thay đổi.
            Mặc định là <strong>7 ngày</strong>.
          </p>
        </div>
      </Main>
    </>
  );
}
