'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import Navbar from '@/components/Navbar';
import Main from '@/components/Main';
import SearchableSelect, { SearchableSelectOption } from '@/components/ui/SearchableSelect';
import {
  guaranteeDepositApi,
  agencyApi,
  GuaranteeTransactionDTO,
  GuaranteeTransactionRequest,
  GuaranteeTransactionType,
  GuaranteeJobCategory,
  AgencyDTO,
} from '@/lib/api';
import {
  Plus,
  Check,
  X,
  Search,
  Filter,
  ShieldCheck,
  TrendingUp,
  TrendingDown,
  RotateCcw,
  Scissors
} from 'lucide-react';

const fmt = (n?: number | null) =>
  new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(n ?? 0);

const fmtDate = (s?: string) =>
  s ? new Date(s).toLocaleString('vi-VN') : '—';

export default function GuaranteesPage() {
  const [transactions, setTransactions] = useState<GuaranteeTransactionDTO[]>([]);
  const [agencies, setAgencies] = useState<AgencyDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [jobFilter, setJobFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');

  // Modals
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [rejectId, setRejectId] = useState<number | null>(null);
  const [rejectReason, setRejectReason] = useState('');

  // Form states
  const [formAgencyId, setFormAgencyId] = useState<string>('');
  const [formType, setFormType] = useState<GuaranteeTransactionType>('INCREASE_TBL');
  const [formJobCategory, setFormJobCategory] = useState<GuaranteeJobCategory>('DEPOSIT');
  const [formAmount, setFormAmount] = useState<string>('');
  const [formContent, setFormContent] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  // Chỉ lấy Khách bán Sỉ vì Tiền bảo lãnh chỉ áp dụng cho Sỉ [BR-CN-TBL-001]
  const wholesaleAgencyOptions: SearchableSelectOption[] = useMemo(() => {
    return agencies
      .filter(a => a.type === 'WHOLESALE')
      .map(a => ({
        value: String(a.id),
        label: `${a.code || 'KH' + a.id} - ${a.name}`,
        subLabel: 'Khách bán Sỉ',
      }));
  }, [agencies]);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [txs, ags] = await Promise.all([
        guaranteeDepositApi.getAll(),
        agencyApi.getAll().catch(() => []),
      ]);
      setTransactions(txs);
      setAgencies(ags);
    } catch (err: any) {
      setMessage({ text: err.message || 'Lỗi tải danh sách Tiền bảo lãnh', type: 'error' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openCreateModal = () => {
    setFormAgencyId('');
    setFormType('INCREASE_TBL');
    setFormJobCategory('DEPOSIT');
    setFormAmount('');
    setFormContent('');
    setCreateModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formAgencyId) {
      alert('Vui lòng chọn Khách hàng (Sỉ)');
      return;
    }
    const amt = parseFloat(formAmount);
    if (isNaN(amt) || amt <= 0) {
      alert('Giá trị phải > 0');
      return;
    }

    setSubmitting(true);
    try {
      const payload: GuaranteeTransactionRequest = {
        agencyId: Number(formAgencyId),
        transactionType: formType,
        jobCategory: formJobCategory,
        amount: amt,
        content: formContent.trim() || undefined,
      };

      if (formType === 'INCREASE_TBL') {
        await guaranteeDepositApi.createDeposit(payload);
      } else {
        await guaranteeDepositApi.createReduction(payload);
      }

      setMessage({ text: 'Tạo mới giao dịch Tiền bảo lãnh (Nháp) thành công', type: 'success' });
      setCreateModalOpen(false);
      loadData();
    } catch (err: any) {
      alert('Tạo giao dịch thất bại: ' + err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleApprove = async (id: number) => {
    if (!confirm('Bạn có chắc chắn muốn Duyệt giao dịch Tiền bảo lãnh này?')) return;
    try {
      await guaranteeDepositApi.approve(id);
      setMessage({ text: 'Duyệt thành công (Đã cập nhật Số dư Tiền bảo lãnh)', type: 'success' });
      loadData();
    } catch (err: any) {
      alert('Duyệt thất bại: ' + err.message);
    }
  };

  const handleReject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectId || !rejectReason.trim()) {
      alert('Vui lòng nhập lý do từ chối');
      return;
    }
    try {
      await guaranteeDepositApi.reject(rejectId, rejectReason.trim());
      setMessage({ text: 'Đã từ chối giao dịch Tiền bảo lãnh', type: 'success' });
      setRejectId(null);
      setRejectReason('');
      loadData();
    } catch (err: any) {
      alert('Từ chối thất bại: ' + err.message);
    }
  };

  const filteredTxs = useMemo(() => {
    return transactions.filter(t => {
      if (jobFilter !== 'ALL' && t.jobCategory !== jobFilter) return false;
      if (statusFilter !== 'ALL' && t.status !== statusFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const code = (t.transactionCode || '').toLowerCase();
        const agName = (t.agencyName || '').toLowerCase();
        const debtCode = (t.debtCode || '').toLowerCase();
        return code.includes(q) || agName.includes(q) || debtCode.includes(q);
      }
      return true;
    });
  }, [transactions, jobFilter, statusFilter, searchQuery]);

  const renderJobCategoryBadge = (job: GuaranteeJobCategory) => {
    switch (job) {
      case 'DEPOSIT':
        return <span style={{ color: '#22c55e', fontWeight: 600 }}>Nộp Tiền bảo lãnh</span>;
      case 'RESTORE':
        return <span style={{ color: '#38bdf8', fontWeight: 600 }}>Khôi phục Tiền bảo lãnh</span>;
      case 'OFFSET':
        return <span style={{ color: '#eab308', fontWeight: 600 }}>Cấn trừ Tiền bảo lãnh</span>;
      case 'REFUND':
        return <span style={{ color: '#f87171', fontWeight: 600 }}>Chi trả lại Tiền bảo lãnh</span>;
      case 'ADJUST_DECREASE':
        return <span style={{ color: '#ef4444', fontWeight: 600 }}>Điều chỉnh giảm TBL</span>;
      default:
        return job;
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
                Quản lý Tiền Bảo Lãnh (TBL)
              </h1>
              <p style={{ margin: '4px 0 0', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                Theo dõi nộp TBL, cấn trừ công nợ quá hạn/đến hạn, khôi phục TBL và chi trả lại (Khách bán Sỉ)
              </p>
            </div>

            <button type="button" className="btn-primary" onClick={openCreateModal}>
              <ShieldCheck size={16} /> Tăng Giảm TBL
            </button>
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

          {/* Filters */}
          <div className="glass-card" style={{ padding: 16, display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
            <div style={{ position: 'relative', flex: 1, minWidth: 260 }}>
              <Search size={18} style={{ position: 'absolute', left: 12, top: 11, color: 'var(--text-muted)' }} />
              <input
                className="form-input"
                style={{ paddingLeft: 38 }}
                placeholder="Tìm theo Mã TBL, Tên KH, Mã công nợ..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
              />
            </div>

            <select
              className="form-input"
              value={jobFilter}
              onChange={e => setJobFilter(e.target.value)}
              style={{ minWidth: 170 }}
            >
              <option value="ALL">Tất cả hạng mục</option>
              <option value="DEPOSIT">Nộp Tiền bảo lãnh</option>
              <option value="OFFSET">Cấn trừ Tiền bảo lãnh</option>
              <option value="RESTORE">Khôi phục Tiền bảo lãnh</option>
              <option value="REFUND">Chi trả lại TBL</option>
              <option value="ADJUST_DECREASE">Điều chỉnh giảm TBL</option>
            </select>

            <select
              className="form-input"
              value={statusFilter}
              onChange={e => setStatusFilter(e.target.value)}
              style={{ minWidth: 150 }}
            >
              <option value="ALL">Tất cả trạng thái</option>
              <option value="DRAFT">Nháp</option>
              <option value="CONFIRMED">Đã xác nhận</option>
              <option value="REJECTED">Từ chối</option>
            </select>
          </div>

          {/* Table */}
          <div className="glass-card" style={{ padding: 0, overflow: 'hidden' }}>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.86rem' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border)', background: 'rgba(255,255,255,0.02)', textAlign: 'left', color: 'var(--text-muted)' }}>
                    <th style={{ padding: '12px 14px' }}>Mã chứng từ</th>
                    <th style={{ padding: '12px 14px' }}>Ngày xác nhận</th>
                    <th style={{ padding: '12px 14px' }}>Khách hàng (Sỉ)</th>
                    <th style={{ padding: '12px 14px' }}>Người mua liên quan</th>
                    <th style={{ padding: '12px 14px' }}>Mã công nợ</th>
                    <th style={{ padding: '12px 14px' }}>Loại giao dịch</th>
                    <th style={{ padding: '12px 14px' }}>Hạng mục công việc</th>
                    <th style={{ padding: '12px 14px', textAlign: 'right' }}>Giá trị</th>
                    <th style={{ padding: '12px 14px' }}>Nội dung</th>
                    <th style={{ padding: '12px 14px', textAlign: 'center' }}>Trạng thái</th>
                    <th style={{ padding: '12px 14px', textAlign: 'center' }}>Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan={11} style={{ padding: 32, textAlign: 'center', color: 'var(--text-muted)' }}>
                        Đang tải danh sách Tiền bảo lãnh...
                      </td>
                    </tr>
                  ) : filteredTxs.length === 0 ? (
                    <tr>
                      <td colSpan={11} style={{ padding: 32, textAlign: 'center', color: 'var(--text-muted)' }}>
                        Chưa có giao dịch Tiền bảo lãnh nào phù hợp.
                      </td>
                    </tr>
                  ) : (
                    filteredTxs.map(t => {
                      const isIncrease = t.transactionType === 'INCREASE_TBL';
                      return (
                        <tr key={t.id} style={{ borderBottom: '1px solid var(--border)' }}>
                          <td style={{ padding: '12px 14px', fontWeight: 700, color: '#38bdf8' }}>{t.transactionCode}</td>
                          <td style={{ padding: '12px 14px', color: 'var(--text-muted)' }}>{fmtDate(t.confirmedAt || t.createdAt)}</td>
                          <td style={{ padding: '12px 14px', fontWeight: 600 }}>{t.agencyName || `KH#${t.agencyId}`}</td>
                          <td style={{ padding: '12px 14px' }}>{t.customerName || '—'}</td>
                          <td style={{ padding: '12px 14px', color: 'var(--text-secondary)' }}>{t.debtCode || '—'}</td>
                          <td style={{ padding: '12px 14px' }}>
                            {isIncrease ? (
                              <span style={{ color: '#22c55e', fontWeight: 600 }}>Tăng TBL</span>
                            ) : (
                              <span style={{ color: '#f87171', fontWeight: 600 }}>Giảm TBL</span>
                            )}
                          </td>
                          <td style={{ padding: '12px 14px' }}>{renderJobCategoryBadge(t.jobCategory)}</td>
                          <td style={{
                            padding: '12px 14px',
                            textAlign: 'right',
                            fontWeight: 700,
                            color: isIncrease ? '#22c55e' : '#f87171',
                          }}>
                            {isIncrease ? `+${fmt(t.amount)}` : `-${fmt(t.amount)}`}
                          </td>
                          <td style={{ padding: '12px 14px', color: 'var(--text-muted)', maxWidth: 200 }}>{t.content || '—'}</td>
                          <td style={{ padding: '12px 14px', textAlign: 'center' }}>
                            {t.status === 'CONFIRMED' ? (
                              <span style={{ color: '#22c55e', fontWeight: 600 }}>Đã xác nhận</span>
                            ) : t.status === 'REJECTED' ? (
                              <span style={{ color: '#ef4444', fontWeight: 600 }} title={t.rejectReason || ''}>Từ chối</span>
                            ) : (
                              <span style={{ color: '#94a3b8', fontWeight: 600 }}>Nháp</span>
                            )}
                          </td>
                          <td style={{ padding: '12px 14px', textAlign: 'center' }}>
                            {t.status === 'DRAFT' ? (
                              <div style={{ display: 'flex', gap: 6, justifyContent: 'center' }}>
                                <button
                                  type="button"
                                  className="icon-btn"
                                  title="Duyệt"
                                  onClick={() => handleApprove(t.id)}
                                >
                                  <Check size={16} color="#22c55e" />
                                </button>
                                <button
                                  type="button"
                                  className="icon-btn"
                                  title="Từ chối"
                                  onClick={() => {
                                    setRejectId(t.id);
                                    setRejectReason('');
                                  }}
                                >
                                  <X size={16} color="#ef4444" />
                                </button>
                              </div>
                            ) : (
                              <span style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>—</span>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Modal Tạo Tăng/Giảm TBL */}
        {createModalOpen && (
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
                maxWidth: 540,
                padding: 24,
                borderRadius: 16,
                background: 'var(--bg-card)',
                border: '1px solid var(--border)',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                <h3 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 800 }}>Tạo giao dịch Tiền bảo lãnh (TBL)</h3>
                <button type="button" className="icon-btn" onClick={() => setCreateModalOpen(false)}>
                  <X size={20} />
                </button>
              </div>

              <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div>
                  <label className="form-label">Chọn Khách hàng (Sỉ) *</label>
                  <SearchableSelect
                    options={wholesaleAgencyOptions}
                    value={formAgencyId}
                    onChange={val => setFormAgencyId(val ? String(val) : '')}
                    placeholder="-- Tìm theo mã hoặc tên KH Sỉ --"
                    isClearable={false}
                  />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                  <div>
                    <label className="form-label">Loại giao dịch *</label>
                    <select
                      className="form-input"
                      value={formType}
                      onChange={e => {
                        const tp = e.target.value as GuaranteeTransactionType;
                        setFormType(tp);
                        if (tp === 'INCREASE_TBL') setFormJobCategory('DEPOSIT');
                        else setFormJobCategory('ADJUST_DECREASE');
                      }}
                    >
                      <option value="INCREASE_TBL">Tăng Tiền bảo lãnh</option>
                      <option value="DECREASE_TBL">Giảm Tiền bảo lãnh</option>
                    </select>
                  </div>

                  <div>
                    <label className="form-label">Hạng mục công việc *</label>
                    <select
                      className="form-input"
                      value={formJobCategory}
                      onChange={e => setFormJobCategory(e.target.value as GuaranteeJobCategory)}
                    >
                      {formType === 'INCREASE_TBL' ? (
                        <option value="DEPOSIT">Nộp Tiền bảo lãnh</option>
                      ) : (
                        <>
                          <option value="ADJUST_DECREASE">Điều chỉnh giảm TBL</option>
                          <option value="REFUND">Chi trả lại Tiền bảo lãnh</option>
                        </>
                      )}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="form-label">Giá trị (VNĐ) *</label>
                  <input
                    type="number"
                    min="1"
                    step="any"
                    className="form-input"
                    value={formAmount}
                    onChange={e => setFormAmount(e.target.value)}
                    placeholder="VD: 50000000"
                    required
                  />
                </div>

                <div>
                  <label className="form-label">Nội dung diễn giải</label>
                  <textarea
                    className="form-input"
                    rows={3}
                    value={formContent}
                    onChange={e => setFormContent(e.target.value)}
                    placeholder="Nội dung nộp ký quỹ / chi trả hoàn tiền bảo lãnh..."
                  />
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 10 }}>
                  <button type="button" className="btn-secondary" onClick={() => setCreateModalOpen(false)}>
                    Hủy bỏ
                  </button>
                  <button type="submit" className="btn-primary" disabled={submitting}>
                    {submitting ? 'Đang lưu...' : 'Xác nhận tạo Nháp'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Modal Từ chối */}
        {rejectId && (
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
              <h3 style={{ margin: '0 0 16px', fontSize: '1.1rem', fontWeight: 800, color: '#ef4444' }}>
                Từ chối Giao dịch Tiền bảo lãnh
              </h3>
              <form onSubmit={handleReject}>
                <label className="form-label">Lý do từ chối *</label>
                <textarea
                  className="form-input"
                  rows={3}
                  value={rejectReason}
                  onChange={e => setRejectReason(e.target.value)}
                  placeholder="Nhập lý do không duyệt giao dịch..."
                  required
                />
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 16 }}>
                  <button type="button" className="btn-secondary" onClick={() => setRejectId(null)}>
                    Hủy
                  </button>
                  <button type="submit" className="btn-primary" style={{ background: '#ef4444', borderColor: '#ef4444' }}>
                    Xác nhận Từ chối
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

