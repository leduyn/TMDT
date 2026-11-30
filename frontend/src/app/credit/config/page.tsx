'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import Navbar from '@/components/Navbar';
import Main from '@/components/Main';
import { creditApi, creditPolicyApi, AgencyCreditSummary, CreditPolicyConfigDTO } from '@/lib/api';
import NotificationModal from '@/components/NotificationModal';

// UI Components
import PageHeader from '@/components/ui/PageHeader';
import SearchActionHeader from '@/components/ui/SearchActionHeader';
import DataTable, { Column } from '@/components/ui/DataTable';
import Badge from '@/components/ui/Badge';
import { Settings, Search, Check, X, RefreshCw, ExternalLink, AlertCircle, Sliders, ShieldAlert, Clock, Save, ChevronDown, ChevronUp } from 'lucide-react';
import Pagination from '@/components/ui/Pagination';

// ── Helpers ─────────────────────────────────────────────────────────────────
const fmt = (n: number) =>
  new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(n);

// ── Main Page ─────────────────────────────────────────────────────────────────
export default function CreditConfigPage() {
  const [summaries, setSummaries] = useState<AgencyCreditSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editLimit, setEditLimit] = useState<string>('');
  const [editTerm, setEditTerm] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);
  const [modal, setModal] = useState<{ isOpen: boolean; title: string; message: string; type: 'success' | 'error' | 'info' | 'warning' }>({
    isOpen: false, title: '', message: '', type: 'info'
  });
  const [page, setPage] = useState(0);
  const pageSize = 20;

  // ── Policy Config states ──────────────────────────────────────────────────
  const [policy, setPolicy] = useState<CreditPolicyConfigDTO | null>(null);
  const [policyLoading, setPolicyLoading] = useState(false);
  const [policySaving, setPolicySaving] = useState(false);
  const [showPolicyCard, setShowPolicyCard] = useState(true);
  const [interestRatePercent, setInterestRatePercent] = useState('0.04');
  const [gracePeriodDays, setGracePeriodDays] = useState('2');
  const [defaultDebtTermDays, setDefaultDebtTermDays] = useState('30');
  const [pendingHoldTimeoutHours, setPendingHoldTimeoutHours] = useState('2');
  const [acoinRate, setAcoinRate] = useState('100000');
  const [policyNotes, setPolicyNotes] = useState('');

  useEffect(() => {
    loadSummaries();
    loadPolicy();
  }, []);

  const loadPolicy = async () => {
    setPolicyLoading(true);
    try {
      const p = await creditPolicyApi.getPolicy();
      setPolicy(p);
      setInterestRatePercent((p.dailyOverdueInterestRate * 100).toFixed(4).replace(/\.?0+$/, ''));
      setGracePeriodDays(p.gracePeriodDays.toString());
      setDefaultDebtTermDays(p.defaultDebtTermDays.toString());
      setPendingHoldTimeoutHours(p.pendingOrderHoldTimeoutHours.toString());
      setAcoinRate(p.acoinConversionRate.toString());
      setPolicyNotes(p.notes || '');
    } catch (e: any) {
      console.error('Không thể tải chính sách công nợ:', e);
    } finally {
      setPolicyLoading(false);
    }
  };

  const handleSavePolicy = async () => {
    setPolicySaving(true);
    try {
      const dailyRate = parseFloat(interestRatePercent) / 100;
      if (isNaN(dailyRate) || dailyRate < 0) throw new Error('Lãi suất không hợp lệ');
      const graceDays = parseInt(gracePeriodDays);
      if (isNaN(graceDays) || graceDays < 0) throw new Error('Số ngày ân hạn không hợp lệ');
      const termDays = parseInt(defaultDebtTermDays);
      if (isNaN(termDays) || termDays <= 0) throw new Error('Kỳ hạn mặc định không hợp lệ');
      const timeoutHours = parseInt(pendingHoldTimeoutHours);
      if (isNaN(timeoutHours) || timeoutHours <= 0) throw new Error('Thời gian giữ hạn mức không hợp lệ');
      const acoin = parseFloat(acoinRate);
      if (isNaN(acoin) || acoin <= 0) throw new Error('Tỷ lệ đổi A-Coin không hợp lệ');

      const updated = await creditPolicyApi.updatePolicy({
        policyCode: 'DEFAULT',
        dailyOverdueInterestRate: dailyRate,
        gracePeriodDays: graceDays,
        defaultDebtTermDays: termDays,
        pendingOrderHoldTimeoutHours: timeoutHours,
        acoinConversionRate: acoin,
        notes: policyNotes,
      });
      setPolicy(updated);
      setModal({ isOpen: true, title: 'Thành công', message: 'Đã lưu cấu hình chính sách công nợ hệ thống thành công!', type: 'success' });
    } catch (e: any) {
      setModal({ isOpen: true, title: 'Lỗi lưu chính sách', message: e.message || 'Không thể lưu chính sách', type: 'error' });
    } finally {
      setPolicySaving(false);
    }
  };

  const loadSummaries = async () => {
    setLoading(true);
    try {
      const data = await creditApi.getAllSummaries();
      setSummaries(data);
    } catch (e: any) {
      setModal({ isOpen: true, title: 'Lỗi', message: e.message ?? 'Không thể tải danh sách tín dụng', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const startEdit = (s: AgencyCreditSummary) => {
    setEditingId(s.agencyId);
    setEditLimit(s.creditLimit.toString());
    setEditTerm(s.debtTermDays.toString());
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditLimit('');
    setEditTerm('');
  };

  const handleUpdate = async (agencyId: number) => {
    setSubmitting(true);
    try {
      const limit = parseFloat(editLimit);
      const term = parseInt(editTerm);
      if (isNaN(limit) || limit < 0) throw new Error('Hạn mức không hợp lệ');
      if (isNaN(term) || term <= 0) throw new Error('Kỳ hạn nợ không hợp lệ');

      await creditApi.updateTerms(agencyId, {
        creditLimit: limit,
        debtTermDays: term
      });
      setModal({ isOpen: true, title: 'Thành công', message: 'Cập nhật thông tin công nợ thành công', type: 'success' });
      cancelEdit();
      loadSummaries();
    } catch (e: any) {
      setModal({ isOpen: true, title: 'Lỗi cập nhật', message: e.message ?? 'Cập nhật thất bại', type: 'error' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleTriggerOverdue = async () => {
    setSubmitting(true);
    try {
      const res = await creditApi.triggerOverdue();
      setModal({ isOpen: true, title: 'Kích hoạt', message: res.message || 'Đã kích hoạt kiểm tra nợ', type: 'success' });
      loadSummaries();
    } catch (e: any) {
      setModal({ isOpen: true, title: 'Lỗi', message: e.message ?? 'Không thể kích hoạt kiểm tra nợ', type: 'error' });
    } finally {
      setSubmitting(false);
    }
  };

  const filteredSummaries = summaries.filter(s => 
    s.agencyName.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (s.agencyPhone || '').includes(searchQuery) ||
    s.agencyId.toString().includes(searchQuery)
  );

  const totalPages = Math.ceil(filteredSummaries.length / pageSize) || 1;
  const paginatedSummaries = filteredSummaries.slice(page * pageSize, (page + 1) * pageSize);

  const columns: Column<any>[] = [
    { 
      header: 'Người mua', 
      key: 'agencyName',
      render: (s) => (
        <div>
          <div style={{ fontWeight: 600 }}>{s.agencyName}</div>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
            ID: {s.agencyId} • {s.agencyPhone}
          </div>
        </div>
      )
    },
    { 
      header: 'Hạn mức tín dụng', 
      key: 'creditLimit',
      render: (s) => (
        editingId === s.agencyId ? (
          <input
            type="number"
            className="input-field"
            value={editLimit}
            onChange={e => setEditLimit(e.target.value)}
            style={{ width: 150, margin: 0, padding: '6px 12px' }}
          />
        ) : (
          <span style={{ fontWeight: 600, color: s.creditInitialized ? 'inherit' : 'var(--text-muted)' }}>
            {s.creditInitialized ? fmt(s.creditLimit) : fmt(0)}
          </span>
        )
      )
    },
    { 
      header: 'Kỳ hạn nợ', 
      key: 'debtTermDays',
      render: (s) => (
        editingId === s.agencyId ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <input
              type="number"
              className="input-field"
              value={editTerm}
              onChange={e => setEditTerm(e.target.value)}
              style={{ width: 80, margin: 0, padding: '6px 12px' }}
            />
            <span style={{ fontSize: '0.85rem' }}>ngày</span>
          </div>
        ) : (
          <span>{s.debtTermDays} ngày</span>
        )
      )
    },
    { 
      header: 'HMKD Hiện tại', 
      key: 'hmkd',
      render: (s) => <span style={{ color: 'var(--accent)', fontWeight: 500 }}>{fmt(s.hmkd)}</span>
    },
    { 
      header: 'Dư nợ', 
      key: 'totalDebt',
      render: (s) => (
        <div>
          <div style={{ color: s.totalDebt > 0 ? 'var(--error)' : 'var(--success)', fontWeight: 600 }}>
            {fmt(s.totalDebt)}
          </div>
          {s.activeOverdueCount > 0 && (
            <Badge 
              label={`${s.activeOverdueCount} quá hạn`} 
              type="error" 
              icon="AlertCircle"
              style={{ fontSize: '0.7rem', marginTop: 4 }}
            />
          )}
        </div>
      )
    },
    { 
      header: 'Thao tác', 
      key: 'actions', 
      align: 'right',
      render: (s) => (
        <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
          {editingId === s.agencyId ? (
            <>
              <button
                onClick={() => handleUpdate(s.agencyId)}
                disabled={submitting}
                className="btn-primary"
                style={{ padding: '6px 12px', fontSize: '0.8rem', background: 'var(--success)' }}
              >
                <Check size={14} style={{ marginRight: 4 }} /> Lưu
              </button>
              <button
                onClick={cancelEdit}
                className="btn-outline"
                style={{ padding: '6px 12px', fontSize: '0.8rem' }}
              >
                <X size={14} style={{ marginRight: 4 }} /> Huỷ
              </button>
            </>
          ) : (
            <>
              <button
                onClick={() => startEdit(s)}
                className="btn-primary"
                style={{ padding: '6px 12px', fontSize: '0.8rem' }}
              >
                <RefreshCw size={14} style={{ marginRight: 4 }} /> Chỉnh sửa
              </button>
              <Link href={`/credit?agencyId=${s.agencyId}`} className="btn-outline" style={{ padding: '8px', borderRadius: 8 }}>
                <ExternalLink size={16} />
              </Link>
            </>
          )}
        </div>
      )
    }
  ];

  return (
    <>
      <Navbar />
      <Main>
        <PageHeader 
          title="Cấu hình Công nợ Người mua" 
          subtitle="Thiết lập hạn mức tín dụng và kỳ hạn thanh toán cho từng Người mua"
          icon="Settings"
          actions={
            <button 
              onClick={handleTriggerOverdue}
              disabled={submitting}
              className="btn-outline"
              style={{ 
                padding: '10px 20px', 
                borderRadius: 12,
                display: 'flex',
                alignItems: 'center',
                gap: 8
              }}
            >
              <Search size={18} />
              Kiểm tra nợ
            </button>
          }
        />

        {/* System Credit Policy Card */}
        <div style={{
          background: 'var(--bg-card)',
          border: '1px solid var(--border)',
          borderRadius: 16,
          padding: 24,
          marginBottom: 28,
          boxShadow: '0 4px 20px rgba(0,0,0,0.06)',
        }}>
          <div 
            onClick={() => setShowPolicyCard(!showPolicyCard)}
            style={{ 
              display: 'flex', justifyContent: 'space-between', alignItems: 'center', 
              cursor: 'pointer', userSelect: 'none' 
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <div style={{
                background: 'linear-gradient(135deg, #0284c7, #2563eb)',
                color: '#fff',
                padding: 10,
                borderRadius: 10,
                display: 'flex', alignItems: 'center', justifyContent: 'center'
              }}>
                <Sliders size={20} />
              </div>
              <div>
                <h3 style={{ fontSize: 16, fontWeight: 700, margin: 0, color: 'var(--text-primary)' }}>
                  ⚙️ Chính sách Công nợ & Lãi phạt toàn hệ thống
                </h3>
                <p style={{ fontSize: 13, color: 'var(--text-secondary)', margin: '4px 0 0 0' }}>
                  Thiết lập lãi phạt, thời gian ân hạn, thời gian giữ hạn mức và tỷ lệ quy đổi A-Coin (Kế toán & Quản trị viên)
                </p>
              </div>
            </div>
            <button style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}>
              {showPolicyCard ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
            </button>
          </div>

          {showPolicyCard && (
            <div style={{ marginTop: 20, borderTop: '1px solid var(--border)', paddingTop: 20 }}>
              {policyLoading ? (
                <div style={{ textAlign: 'center', padding: 20, color: 'var(--text-muted)' }}>Đang tải cấu hình chính sách...</div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
                  <div style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                    gap: 16,
                  }}>
                    {/* 1. Lãi phạt nợ quá hạn */}
                    <div style={{ background: 'var(--bg-surface)', padding: 16, borderRadius: 12, border: '1px solid var(--border)' }}>
                      <label style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)', display: 'block', marginBottom: 6 }}>
                        📈 Lãi phạt nợ quá hạn (%/ngày)
                      </label>
                      <input
                        type="number"
                        step="0.0001"
                        min="0"
                        value={interestRatePercent}
                        onChange={e => setInterestRatePercent(e.target.value)}
                        className="input-field"
                        style={{ width: '100%', padding: '8px 12px', fontSize: 14 }}
                      />
                      <div style={{ fontSize: 12, color: '#f59e0b', marginTop: 6, fontWeight: 500 }}>
                        ≈ {(parseFloat(interestRatePercent || '0') * 365).toFixed(2)}%/năm
                      </div>
                    </div>

                    {/* 2. Số ngày ân hạn */}
                    <div style={{ background: 'var(--bg-surface)', padding: 16, borderRadius: 12, border: '1px solid var(--border)' }}>
                      <label style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)', display: 'block', marginBottom: 6 }}>
                        ⏳ Số ngày ân hạn (ngày)
                      </label>
                      <input
                        type="number"
                        min="0"
                        value={gracePeriodDays}
                        onChange={e => setGracePeriodDays(e.target.value)}
                        className="input-field"
                        style={{ width: '100%', padding: '8px 12px', fontSize: 14 }}
                      />
                      <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 6 }}>
                        Sau ngày đến hạn + ân hạn mới tính phạt & khóa đơn
                      </div>
                    </div>

                    {/* 3. Kỳ hạn nợ mặc định */}
                    <div style={{ background: 'var(--bg-surface)', padding: 16, borderRadius: 12, border: '1px solid var(--border)' }}>
                      <label style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)', display: 'block', marginBottom: 6 }}>
                        📅 Kỳ hạn nợ mặc định (ngày)
                      </label>
                      <input
                        type="number"
                        min="1"
                        value={defaultDebtTermDays}
                        onChange={e => setDefaultDebtTermDays(e.target.value)}
                        className="input-field"
                        style={{ width: '100%', padding: '8px 12px', fontSize: 14 }}
                      />
                      <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 6 }}>
                        Mặc định khi cấp tín dụng mới
                      </div>
                    </div>

                    {/* 4. Timeout giữ hạn mức */}
                    <div style={{ background: 'var(--bg-surface)', padding: 16, borderRadius: 12, border: '1px solid var(--border)' }}>
                      <label style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)', display: 'block', marginBottom: 6 }}>
                        ⏰ Thời gian giữ HMKD đơn chờ (giờ)
                      </label>
                      <input
                        type="number"
                        min="1"
                        value={pendingHoldTimeoutHours}
                        onChange={e => setPendingHoldTimeoutHours(e.target.value)}
                        className="input-field"
                        style={{ width: '100%', padding: '8px 12px', fontSize: 14 }}
                      />
                      <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 6 }}>
                        Hết giờ tự hủy đơn, hoàn kho & hoàn trả HMKD
                      </div>
                    </div>

                    {/* 5. A-Coin conversion */}
                    <div style={{ background: 'var(--bg-surface)', padding: 16, borderRadius: 12, border: '1px solid var(--border)' }}>
                      <label style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)', display: 'block', marginBottom: 6 }}>
                        🪙 Tỷ lệ quy đổi A-Coin (VND/điểm)
                      </label>
                      <input
                        type="number"
                        min="1"
                        value={acoinRate}
                        onChange={e => setAcoinRate(e.target.value)}
                        className="input-field"
                        style={{ width: '100%', padding: '8px 12px', fontSize: 14 }}
                      />
                      <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 6 }}>
                        Quy đổi tiền hàng sang điểm tích lũy
                      </div>
                    </div>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 12, alignItems: 'center' }}>
                    {policy?.updatedAt && (
                      <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                        Cập nhật lần cuối: {new Date(policy.updatedAt).toLocaleString('vi-VN')}
                      </span>
                    )}
                    <button
                      onClick={handleSavePolicy}
                      disabled={policySaving}
                      className="btn-primary"
                      style={{
                        padding: '10px 24px',
                        borderRadius: 10,
                        display: 'flex',
                        alignItems: 'center',
                        gap: 8,
                        fontWeight: 600,
                      }}
                    >
                      <Save size={16} />
                      {policySaving ? 'Đang lưu...' : 'Lưu chính sách'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        <SearchActionHeader 
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          placeholder="Tìm kiếm Người mua theo tên, ID hoặc số điện thoại..."
        />

        <DataTable 
          data={paginatedSummaries.map(s => ({ ...s, id: s.agencyId }))}
          columns={columns}
          loading={loading}
          emptyMessage={searchQuery ? 'Không tìm thấy Người mua nào phù hợp' : 'Chưa có thông tin tín dụng nào'}
          page={page}
          totalPages={totalPages}
          onPageChange={setPage}
        />
      </Main>

      <NotificationModal 
        isOpen={modal.isOpen} 
        onClose={() => setModal({ ...modal, isOpen: false })} 
        title={modal.title}
        message={modal.message}
        type={modal.type}
      />
    </>
  );
}
