'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import Navbar from '@/components/Navbar';
import Main from '@/components/Main';
import {
  customerRankingApi,
  CustomerRankHistoryDTO,
  RankingSettingDTO,
} from '@/lib/api';
import {
  Award,
  Calendar,
  Search,
  Filter,
  Play,
  Settings,
  X,
  TrendingUp,
  Clock
} from 'lucide-react';

const fmt = (n?: number | null) =>
  new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(n ?? 0);

const fmtDate = (s?: string) =>
  s ? new Date(s).toLocaleString('vi-VN') : '—';

export default function RankHistoryPage() {
  const [histories, setHistories] = useState<CustomerRankHistoryDTO[]>([]);
  const [setting, setSetting] = useState<RankingSettingDTO | null>(null);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [sourceFilter, setSourceFilter] = useState<string>('ALL');

  // Modal điều chỉnh kỳ xét
  const [editSettingModalOpen, setEditSettingModalOpen] = useState(false);
  const [nextMonthsInput, setNextMonthsInput] = useState<number>(3);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [histData, setData] = await Promise.all([
        customerRankingApi.getHistories(),
        customerRankingApi.getSetting().catch(() => null),
      ]);
      setHistories(histData);
      setSetting(setData);
      if (setData) setNextMonthsInput(setData.nextPeriodMonths);
    } catch (err: any) {
      setMessage({ text: err.message || 'Lỗi tải lịch sử cấp bậc', type: 'error' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleUpdateSetting = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await customerRankingApi.updateSetting(nextMonthsInput);
      setSetting(res);
      setMessage({ text: `Đã cập nhật kỳ xét cấp bậc kế tiếp: ${nextMonthsInput} tháng`, type: 'success' });
      setEditSettingModalOpen(false);
    } catch (err: any) {
      alert('Cập nhật thất bại: ' + err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleTriggerEvaluate = async () => {
    if (!confirm('Bạn có chắc chắn muốn Kích hoạt xét duyệt cấp bậc cho tất cả Khách bán Sỉ ngay bây giờ?')) return;
    try {
      await customerRankingApi.evaluate(false);
      setMessage({ text: 'Đã hoàn tất xét duyệt cấp bậc', type: 'success' });
      loadData();
    } catch (err: any) {
      alert('Xét duyệt thất bại: ' + err.message);
    }
  };

  const filteredHistories = useMemo(() => {
    return histories.filter(h => {
      if (sourceFilter !== 'ALL' && h.source !== sourceFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const code = (h.agencyCode || '').toLowerCase();
        const name = (h.agencyName || '').toLowerCase();
        const rk = (h.newRank || '').toLowerCase();
        return code.includes(q) || name.includes(q) || rk.includes(q);
      }
      return true;
    });
  }, [histories, sourceFilter, searchQuery]);

  const renderSourceLabel = (src: string) => {
    switch (src) {
      case 'REACH_REVENUE':
        return <span style={{ color: '#22c55e', fontWeight: 600 }}>Đạt Doanh thu</span>;
      case 'YEAR_END_RESET':
        return <span style={{ color: '#38bdf8', fontWeight: 600 }}>Tính lại cuối năm</span>;
      case 'TYPE_CHANGE':
        return <span style={{ color: '#eab308', fontWeight: 600 }}>Đổi loại KH</span>;
      case 'INITIAL':
        return <span style={{ color: '#94a3b8', fontWeight: 600 }}>Gốc (Tạo tài khoản)</span>;
      default:
        return src;
    }
  };

  return (
    <>
      <Navbar />
      <Main>
        <div style={{ maxWidth: 1400, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 20 }}>
          {/* Header */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
            <div>
              <h1 style={{ fontSize: '1.5rem', fontWeight: 800, margin: 0, color: 'var(--text-primary)' }}>
                Lịch sử Thay đổi Cấp bậc & Chu kỳ xét duyệt
              </h1>
              <p style={{ margin: '4px 0 0', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                Quản lý lịch sử nâng cấp bậc của Khách bán Sỉ theo doanh thu kỳ hiện tại và điều chỉnh chu kỳ xét [n] tháng
              </p>
            </div>

            <div style={{ display: 'flex', gap: 10 }}>
              <button
                type="button"
                className="btn-secondary"
                onClick={() => setEditSettingModalOpen(true)}
              >
                <Settings size={16} /> Điều chỉnh kỳ xét [{setting?.appliedPeriodMonths ?? 3} tháng]
              </button>
              <button
                type="button"
                className="btn-primary"
                onClick={handleTriggerEvaluate}
              >
                <Play size={16} /> Kích hoạt xét duyệt ngay
              </button>
            </div>
          </div>

          {message && (
            <div
              style={{
                padding: '12px 16px',
                borderRadius: 8,
                background: message.type === 'success' ? 'rgba(34, 197, 94, 0.1)' : 'rgba(239, 68, 68, 0.1)',
                border: `1px solid ${message.type === 'success' ? '#22c55e' : '#ef4444'}`,
                color: message.type === 'success' ? '#22c55e' : '#ef4444',
                fontSize: '0.88rem',
              }}
            >
              {message.text}
            </div>
          )}

          {/* Cards thông tin kỳ xét cấp bậc */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 14 }}>
            <div className="glass-card" style={{ padding: 18, borderLeft: '4px solid #38bdf8' }}>
              <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginBottom: 4 }}>
                Kỳ xét cấp bậc đang áp dụng
              </div>
              <div style={{ fontSize: '1.4rem', fontWeight: 800, color: '#38bdf8' }}>
                {setting?.appliedPeriodMonths ?? 3} tháng / lần
              </div>
              <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: 4 }}>
                Xét tự động lúc 23:00 ngày cuối cùng của kỳ
              </div>
            </div>

            <div className="glass-card" style={{ padding: 18, borderLeft: '4px solid #a78bfa' }}>
              <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginBottom: 4 }}>
                Kỳ xét cấp bậc cho kỳ kế tiếp
              </div>
              <div style={{ fontSize: '1.4rem', fontWeight: 800, color: '#a78bfa' }}>
                {setting?.nextPeriodMonths ?? 3} tháng
              </div>
              <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: 4 }}>
                Sẽ tự động chuyển thành kỳ đang áp dụng khi qua kỳ mới
              </div>
            </div>
          </div>

          {/* Filters */}
          <div className="glass-card" style={{ padding: 16, display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
            <div style={{ position: 'relative', flex: 1, minWidth: 260 }}>
              <Search size={18} style={{ position: 'absolute', left: 12, top: 11, color: 'var(--text-muted)' }} />
              <input
                className="form-input"
                style={{ paddingLeft: 38 }}
                placeholder="Tìm theo Mã KH, Tên KH, Cấp bậc..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
              />
            </div>

            <select
              className="form-input"
              value={sourceFilter}
              onChange={e => setSourceFilter(e.target.value)}
              style={{ minWidth: 170 }}
            >
              <option value="ALL">Tất cả nguồn thay đổi</option>
              <option value="REACH_REVENUE">Đạt Doanh thu</option>
              <option value="YEAR_END_RESET">Tính lại cuối năm</option>
              <option value="TYPE_CHANGE">Đổi loại Khách hàng</option>
              <option value="INITIAL">Gốc</option>
            </select>
          </div>

          {/* Table */}
          <div className="glass-card" style={{ padding: 0, overflow: 'hidden' }}>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.86rem' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border)', background: 'rgba(255,255,255,0.02)', textAlign: 'left', color: 'var(--text-muted)' }}>
                    <th style={{ padding: '12px 14px' }}>Thời gian thay đổi</th>
                    <th style={{ padding: '12px 14px' }}>Mã KH</th>
                    <th style={{ padding: '12px 14px' }}>Tên Khách hàng</th>
                    <th style={{ padding: '12px 14px', textAlign: 'center' }}>Cấp bậc cũ</th>
                    <th style={{ padding: '12px 14px', textAlign: 'center' }}>Cấp bậc mới</th>
                    <th style={{ padding: '12px 14px', textAlign: 'right' }}>Doanh thu xét</th>
                    <th style={{ padding: '12px 14px' }}>Nguồn thay đổi</th>
                    <th style={{ padding: '12px 14px' }}>Ghi chú</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan={8} style={{ padding: 32, textAlign: 'center', color: 'var(--text-muted)' }}>
                        Đang tải lịch sử cấp bậc...
                      </td>
                    </tr>
                  ) : filteredHistories.length === 0 ? (
                    <tr>
                      <td colSpan={8} style={{ padding: 32, textAlign: 'center', color: 'var(--text-muted)' }}>
                        Chưa có lịch sử thay đổi cấp bậc nào.
                      </td>
                    </tr>
                  ) : (
                    filteredHistories.map(h => (
                      <tr key={h.id} style={{ borderBottom: '1px solid var(--border)' }}>
                        <td style={{ padding: '12px 14px', color: 'var(--text-secondary)' }}>{fmtDate(h.changedAt)}</td>
                        <td style={{ padding: '12px 14px', fontWeight: 600 }}>{h.agencyCode || `KH#${h.agencyId}`}</td>
                        <td style={{ padding: '12px 14px', fontWeight: 600 }}>{h.agencyName || '—'}</td>
                        <td style={{ padding: '12px 14px', textAlign: 'center', color: 'var(--text-muted)' }}>
                          {h.oldRank || '—'}
                        </td>
                        <td style={{ padding: '12px 14px', textAlign: 'center' }}>
                          <span style={{ fontWeight: 800, color: '#38bdf8', padding: '2px 8px', borderRadius: 4, background: 'rgba(56, 189, 248, 0.1)' }}>
                            {h.newRank}
                          </span>
                        </td>
                        <td style={{ padding: '12px 14px', textAlign: 'right', fontWeight: 700, color: '#22c55e' }}>
                          {fmt(h.revenueEvaluated)}
                        </td>
                        <td style={{ padding: '12px 14px' }}>{renderSourceLabel(h.source)}</td>
                        <td style={{ padding: '12px 14px', color: 'var(--text-muted)', maxWidth: 220 }}>{h.note || '—'}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Modal Điều chỉnh kỳ xét */}
        {editSettingModalOpen && (
          <div
            style={{
              position: 'fixed',
              inset: 0,
              background: 'rgba(0,0,0,0.6)',
              backdropFilter: 'blur(4px)',
              zIndex: 1000,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: 16,
            }}
          >
            <div
              className="glass-card"
              style={{
                width: '100%',
                maxWidth: 480,
                padding: 24,
                borderRadius: 16,
                background: 'var(--bg-card)',
                border: '1px solid var(--border)',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                <h3 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 800 }}>Điều chỉnh Kỳ xét cấp bậc</h3>
                <button type="button" className="icon-btn" onClick={() => setEditSettingModalOpen(false)}>
                  <X size={20} />
                </button>
              </div>

              <div style={{ padding: 12, borderRadius: 8, background: 'rgba(255,255,255,0.03)', marginBottom: 16, fontSize: '0.85rem' }}>
                <div>Kỳ xét cấp bậc đang áp dụng: <b>{setting?.appliedPeriodMonths ?? 3} tháng</b></div>
                <div style={{ color: 'var(--text-muted)', marginTop: 4 }}>
                  Khi điều chỉnh, kỳ mới sẽ được áp dụng bắt đầu từ kỳ xét kế tiếp.
                </div>
              </div>

              <form onSubmit={handleUpdateSetting} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div>
                  <label className="form-label">Chọn kỳ xét cấp bậc kế tiếp *</label>
                  <select
                    className="form-input"
                    value={nextMonthsInput}
                    onChange={e => setNextMonthsInput(Number(e.target.value))}
                  >
                    <option value={1}>1 tháng / lần (Hàng tháng)</option>
                    <option value={2}>2 tháng / lần</option>
                    <option value={3}>3 tháng / lần (Mặc định - Hàng quý)</option>
                    <option value={6}>6 tháng / lần (Bán niên)</option>
                    <option value={12}>12 tháng / lần (Hàng năm)</option>
                  </select>
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 10 }}>
                  <button type="button" className="btn-secondary" onClick={() => setEditSettingModalOpen(false)}>
                    Hủy bỏ
                  </button>
                  <button type="submit" className="btn-primary" disabled={submitting}>
                    {submitting ? 'Đang lưu...' : 'Lưu thiết lập'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </Main>
    </>
  );
}

