'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import Link from 'next/link';
import Navbar from '@/components/Navbar';
import Main from '@/components/Main';
import SearchableSelect, { SearchableSelectOption } from '@/components/ui/SearchableSelect';
import {
  debtTransactionApi,
  agencyApi,
  customerApi,
  DebtTransactionDTO,
  DebtTransactionRequest,
  DebtTransactionType,
  DebtTypeCategory,
  ImpactType,
  TransactionStatus,
  AgencyDTO,
  CustomerDTO,
} from '@/lib/api';
import {
  Plus,
  Check,
  X,
  Search,
  Filter,
  CreditCard,
  TrendingUp,
  TrendingDown,
  DollarSign,
  AlertTriangle
} from 'lucide-react';

const fmt = (n?: number | null) =>
  new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(n ?? 0);

const fmtDate = (s?: string) =>
  s ? new Date(s).toLocaleString('vi-VN') : '—';

export default function DebtTransactionsPage() {
  const [transactions, setTransactions] = useState<DebtTransactionDTO[]>([]);
  const [agencies, setAgencies] = useState<AgencyDTO[]>([]);
  const [customers, setCustomers] = useState<CustomerDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');

  // Modals
  const [modalType, setModalType] = useState<'PAYMENT' | 'ADJUSTMENT' | 'SURCHARGE' | null>(null);
  const [rejectId, setRejectId] = useState<number | null>(null);
  const [rejectReason, setRejectReason] = useState('');

  // Form states
  const [formAgencyId, setFormAgencyId] = useState<string>('');
  const [formCustomerId, setFormCustomerId] = useState<string>('');
  const [formDebtType, setFormDebtType] = useState<DebtTypeCategory>('INCREASE_DEBT');
  const [formJobCategory, setFormJobCategory] = useState<string>('Khoản thanh toán của người mua');
  const [formAmount, setFormAmount] = useState<string>('');
  const [formContent, setFormContent] = useState<string>('');
  const [formAffectsRevenue, setFormAffectsRevenue] = useState<ImpactType>('NONE');
  const [formAffectsCashInflow, setFormAffectsCashInflow] = useState<ImpactType>('NONE');
  const [formPaymentSourceType, setFormPaymentSourceType] = useState<string>('BANK_TRANSFER');
  const [formBankName, setFormBankName] = useState<string>('Vietcombank');
  const [formBankAccountNumber, setFormBankAccountNumber] = useState<string>('');
  const [formBankReferenceCode, setFormBankReferenceCode] = useState<string>('');
  const [formReceiptUrl, setFormReceiptUrl] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  const agencyOptions: SearchableSelectOption[] = useMemo(() => {
    return agencies.map(a => ({
      value: String(a.id),
      label: `${a.code || 'KH' + a.id} - ${a.name}`,
      subLabel: a.type === 'WHOLESALE' ? 'Khách bán Sỉ' : 'Khách bán Lẻ',
    }));
  }, [agencies]);

  const customerOptions: SearchableSelectOption[] = useMemo(() => {
    const list: SearchableSelectOption[] = [
      { value: '', label: '-- Người mua là chính Khách hàng (Tôi mua) --' },
    ];
    customers.forEach(c => {
      list.push({
        value: String(c.id),
        label: `${c.taxCode || 'NM' + c.id} - ${c.organizationName || c.receiverName || 'Người mua'}`,
      });
    });
    return list;
  }, [customers]);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [txs, ags, csts] = await Promise.all([
        debtTransactionApi.getAll(),
        agencyApi.getAll().catch(() => []),
        customerApi.getAll().catch(() => []),
      ]);
      setTransactions(txs);
      setAgencies(ags);
      setCustomers(csts);
    } catch (err: any) {
      setMessage({ text: err.message || 'Lỗi tải danh sách giao dịch công nợ', type: 'error' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openPaymentModal = () => {
    setFormAgencyId('');
    setFormCustomerId('');
    setFormAmount('');
    setFormContent('');
    setFormJobCategory('Khoản thanh toán của người mua');
    setFormPaymentSourceType('BANK_TRANSFER');
    setFormBankName('Vietcombank');
    setFormBankAccountNumber('');
    setFormBankReferenceCode('');
    setFormReceiptUrl('');
    setModalType('PAYMENT');
  };

  const openAdjustmentModal = () => {
    setFormAgencyId('');
    setFormCustomerId('');
    setFormDebtType('INCREASE_DEBT');
    setFormJobCategory('Khoản chênh lệch đổi trả');
    setFormAmount('');
    setFormContent('');
    setFormAffectsRevenue('NONE');
    setFormAffectsCashInflow('NONE');
    setModalType('ADJUSTMENT');
  };

  const openSurchargeModal = () => {
    setFormAgencyId('');
    setFormCustomerId('');
    setFormDebtType('INCREASE_DEBT');
    setFormJobCategory('Phí sửa chữa');
    setFormAmount('');
    setFormContent('');
    setModalType('SURCHARGE');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formAgencyId) {
      alert('Vui lòng chọn Khách hàng');
      return;
    }
    const amt = parseFloat(formAmount);
    if (isNaN(amt) || amt <= 0) {
      alert('Giá trị giao dịch phải > 0');
      return;
    }

    setSubmitting(true);
    try {
      const payload: DebtTransactionRequest = {
        agencyId: Number(formAgencyId),
        customerId: formCustomerId ? Number(formCustomerId) : null,
        amount: amt,
        content: formContent.trim() || undefined,
        debtType: formDebtType,
        jobCategory: formJobCategory,
        affectsRevenue: formAffectsRevenue,
        affectsCashInflow: formAffectsCashInflow,
        paymentSourceType: modalType === 'PAYMENT' ? formPaymentSourceType : undefined,
        bankName: modalType === 'PAYMENT' && formPaymentSourceType === 'BANK_TRANSFER' ? formBankName : undefined,
        bankAccountNumber: modalType === 'PAYMENT' && formPaymentSourceType === 'BANK_TRANSFER' ? formBankAccountNumber : undefined,
        bankReferenceCode: modalType === 'PAYMENT' && formPaymentSourceType === 'BANK_TRANSFER' ? formBankReferenceCode : undefined,
        receiptAttachmentUrl: modalType === 'PAYMENT' ? formReceiptUrl : undefined,
      };

      if (modalType === 'PAYMENT') {
        await debtTransactionApi.createPayment(payload);
      } else if (modalType === 'ADJUSTMENT') {
        await debtTransactionApi.createAdjustment(payload);
      } else if (modalType === 'SURCHARGE') {
        await debtTransactionApi.createSurcharge(payload);
      }

      setMessage({ text: 'Tạo giao dịch công nợ (Nháp) thành công', type: 'success' });
      setModalType(null);
      loadData();
    } catch (err: any) {
      alert('Tạo giao dịch thất bại: ' + err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleApprove = async (id: number) => {
    if (!confirm('Bạn có chắc chắn muốn Duyệt giao dịch công nợ này?')) return;
    try {
      await debtTransactionApi.approve(id);
      setMessage({ text: 'Duyệt giao dịch thành công (Đã cập nhật công nợ)', type: 'success' });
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
      await debtTransactionApi.reject(rejectId, rejectReason.trim());
      setMessage({ text: 'Đã từ chối giao dịch', type: 'success' });
      setRejectId(null);
      setRejectReason('');
      loadData();
    } catch (err: any) {
      alert('Từ chối thất bại: ' + err.message);
    }
  };

  // Filtered
  const filteredTxs = useMemo(() => {
    return transactions.filter(t => {
      if (typeFilter !== 'ALL' && t.transactionType !== typeFilter) return false;
      if (statusFilter !== 'ALL' && t.status !== statusFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const code = (t.transactionCode || '').toLowerCase();
        const agName = (t.agencyName || '').toLowerCase();
        const cusName = (t.customerName || '').toLowerCase();
        const job = (t.jobCategory || '').toLowerCase();
        return code.includes(q) || agName.includes(q) || cusName.includes(q) || job.includes(q);
      }
      return true;
    });
  }, [transactions, typeFilter, statusFilter, searchQuery]);

  return (
    <>
      <Navbar />
      <Main>
        <div style={{ maxWidth: 1400, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 20 }}>
          {/* Header */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
            <div>
              <h1 style={{ fontSize: '1.5rem', fontWeight: 800, margin: 0, color: 'var(--text-primary)' }}>
                Giao dịch Tăng / Giảm Công nợ
              </h1>
              <p style={{ margin: '4px 0 0', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                Quản lý các khoản tăng/giảm công nợ, thanh toán, phí phát sinh theo cặp KH – NM (Nhận từ Bravo / CMS)
              </p>
            </div>

            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <Link
                href="/credit/reconciliation"
                className="btn-secondary"
                style={{ display: 'flex', alignItems: 'center', gap: 6, textDecoration: 'none', color: '#38bdf8', borderColor: 'rgba(56, 189, 248, 0.4)' }}
              >
                📊 Đối soát & Dòng tiền
              </Link>
              <button
                type="button"
                className="btn-primary"
                onClick={openPaymentModal}
                style={{ background: '#22c55e', borderColor: '#22c55e' }}
              >
                <DollarSign size={16} /> Thanh toán
              </button>
              <button type="button" className="btn-primary" onClick={openAdjustmentModal}>
                <TrendingUp size={16} /> Tăng giảm
              </button>
              <button
                type="button"
                className="btn-secondary"
                onClick={openSurchargeModal}
                style={{ color: '#eab308', borderColor: 'rgba(234, 179, 8, 0.4)' }}
              >
                <AlertTriangle size={16} /> Phí phát sinh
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

          {/* Filters */}
          <div className="glass-card" style={{ padding: 16, display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
            <div style={{ position: 'relative', flex: 1, minWidth: 260 }}>
              <Search size={18} style={{ position: 'absolute', left: 12, top: 11, color: 'var(--text-muted)' }} />
              <input
                className="form-input"
                style={{ paddingLeft: 38 }}
                placeholder="Tìm theo Mã GD, Tên KH, Tên NM, Hạng mục..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
              />
            </div>

            <select
              className="form-input"
              value={typeFilter}
              onChange={e => setTypeFilter(e.target.value)}
              style={{ minWidth: 160 }}
            >
              <option value="ALL">Tất cả loại giao dịch</option>
              <option value="PAYMENT">Thanh toán</option>
              <option value="ADJUSTMENT">Tăng giảm</option>
              <option value="SURCHARGE">Phí phát sinh</option>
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
                    <th style={{ padding: '12px 14px' }}>Mã GD</th>
                    <th style={{ padding: '12px 14px' }}>Ngày xác nhận</th>
                    <th style={{ padding: '12px 14px' }}>Khách hàng (KH)</th>
                    <th style={{ padding: '12px 14px' }}>Người mua (NM)</th>
                    <th style={{ padding: '12px 14px' }}>Loại giao dịch</th>
                    <th style={{ padding: '12px 14px' }}>Loại công nợ</th>
                    <th style={{ padding: '12px 14px' }}>Hạng mục công việc</th>
                    <th style={{ padding: '12px 14px', textAlign: 'right' }}>Giá trị</th>
                    <th style={{ padding: '12px 14px', textAlign: 'center' }}>Loại KH</th>
                    <th style={{ padding: '12px 14px', textAlign: 'center' }}>Trạng thái</th>
                    <th style={{ padding: '12px 14px', textAlign: 'center' }}>Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan={11} style={{ padding: 32, textAlign: 'center', color: 'var(--text-muted)' }}>
                        Đang tải danh sách giao dịch...
                      </td>
                    </tr>
                  ) : filteredTxs.length === 0 ? (
                    <tr>
                      <td colSpan={11} style={{ padding: 32, textAlign: 'center', color: 'var(--text-muted)' }}>
                        Chưa có giao dịch công nợ nào phù hợp bộ lọc.
                      </td>
                    </tr>
                  ) : (
                    filteredTxs.map(t => {
                      const isDecrease = t.debtType === 'DECREASE_DEBT';
                      return (
                        <tr key={t.id} style={{ borderBottom: '1px solid var(--border)' }}>
                          <td style={{ padding: '12px 14px', fontWeight: 700, color: '#38bdf8' }}>{t.transactionCode}</td>
                          <td style={{ padding: '12px 14px', color: 'var(--text-muted)' }}>{fmtDate(t.confirmedAt || t.createdAt)}</td>
                          <td style={{ padding: '12px 14px', fontWeight: 600 }}>{t.agencyName || `KH#${t.agencyId}`}</td>
                          <td style={{ padding: '12px 14px' }}>{t.customerName || '(Chính KH)'}</td>
                          <td style={{ padding: '12px 14px' }}>
                            {t.transactionType === 'PAYMENT' ? (
                              <span style={{ color: '#22c55e', fontWeight: 600 }}>Thanh toán</span>
                            ) : t.transactionType === 'SURCHARGE' ? (
                              <span style={{ color: '#eab308', fontWeight: 600 }}>Phí phát sinh</span>
                            ) : (
                              <span>Tăng giảm</span>
                            )}
                          </td>
                          <td style={{ padding: '12px 14px' }}>
                            {t.debtType === 'DECREASE_DEBT' ? (
                              <span style={{ color: '#ef4444', fontWeight: 600 }}>Giảm công nợ</span>
                            ) : (
                              <span style={{ color: '#3b82f6', fontWeight: 600 }}>Tăng công nợ</span>
                            )}
                          </td>
                          <td style={{ padding: '12px 14px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                              <span>{t.jobCategory}</span>
                              {t.isFromMobile && (
                                <span style={{
                                  fontSize: '0.72rem',
                                  padding: '2px 6px',
                                  borderRadius: 4,
                                  background: 'rgba(56, 189, 248, 0.15)',
                                  color: '#38bdf8',
                                  fontWeight: 600,
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: 3
                                }}>
                                  📱 VietQR App
                                </span>
                              )}
                            </div>
                            {t.orderId ? (
                              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: 2 }}>
                                Đơn hàng: <Link href={`/orders/${t.orderId}`} style={{ color: '#38bdf8', textDecoration: 'underline' }}>#{t.orderId}</Link>
                              </div>
                            ) : null}
                            {t.bankReferenceCode ? (
                              <div style={{ fontSize: '0.75rem', color: '#94a3b8', marginTop: 1 }}>
                                Cú pháp: <code style={{ color: '#e2e8f0', background: 'rgba(255,255,255,0.06)', padding: '1px 4px', borderRadius: 3 }}>{t.bankReferenceCode}</code>
                              </div>
                            ) : null}
                          </td>
                          <td style={{
                            padding: '12px 14px',
                            textAlign: 'right',
                            fontWeight: 700,
                            color: isDecrease ? '#ef4444' : '#22c55e', // Giảm CN hiển thị màu đỏ [BR-CN-GD-004]
                          }}>
                            {isDecrease ? `-${fmt(t.amount)}` : `+${fmt(t.amount)}`}
                          </td>
                          <td style={{ padding: '12px 14px', textAlign: 'center' }}>
                            <span style={{ fontSize: '0.8rem', padding: '2px 6px', borderRadius: 4, background: 'rgba(255,255,255,0.05)' }}>
                              {t.agencyTypeSnapshot === 'WHOLESALE' ? 'Sỉ' : 'Lẻ'}
                            </span>
                          </td>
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
                                  title="Duyệt giao dịch"
                                  onClick={() => handleApprove(t.id)}
                                >
                                  <Check size={16} color="#22c55e" />
                                </button>
                                <button
                                  type="button"
                                  className="icon-btn"
                                  title="Từ chối giao dịch"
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

        {/* Modal Form Giao dịch */}
        {modalType && (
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
                maxWidth: 600,
                maxHeight: '90vh',
                overflowY: 'auto',
                padding: 24,
                borderRadius: 16,
                background: 'var(--bg-card)',
                border: '1px solid var(--border)',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                <h3 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 800 }}>
                  {modalType === 'PAYMENT'
                    ? 'Tạo mới Giao dịch Thanh toán'
                    : modalType === 'SURCHARGE'
                    ? 'Tạo mới Phí phát sinh'
                    : 'Tạo mới Tăng / Giảm Công nợ'}
                </h3>
                <button type="button" className="icon-btn" onClick={() => setModalType(null)}>
                  <X size={20} />
                </button>
              </div>

              <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div>
                  <label className="form-label">Khách hàng *</label>
                  <SearchableSelect
                    options={agencyOptions}
                    value={formAgencyId}
                    onChange={val => setFormAgencyId(val ? String(val) : '')}
                    placeholder="-- Chọn Khách hàng --"
                    isClearable={false}
                  />
                </div>

                <div>
                  <label className="form-label">Người mua (nếu bán cho NM khác)</label>
                  <SearchableSelect
                    options={customerOptions}
                    value={formCustomerId}
                    onChange={val => setFormCustomerId(val ? String(val) : '')}
                    placeholder="-- Chọn Người mua hoặc bỏ trống nếu là chính KH --"
                  />
                </div>

                {modalType === 'ADJUSTMENT' && (
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                    <div>
                      <label className="form-label">Loại công nợ *</label>
                      <select
                        className="form-input"
                        value={formDebtType}
                        onChange={e => {
                          const dt = e.target.value as DebtTypeCategory;
                          setFormDebtType(dt);
                          if (dt === 'INCREASE_DEBT') setFormJobCategory('Khoản chênh lệch đổi trả');
                          else setFormJobCategory('Cấn trừ công nợ đối tác');
                        }}
                      >
                        <option value="INCREASE_DEBT">Tăng công nợ</option>
                        <option value="DECREASE_DEBT">Giảm công nợ</option>
                      </select>
                    </div>

                    <div>
                      <label className="form-label">Hạng mục công việc *</label>
                      <select
                        className="form-input"
                        value={formJobCategory}
                        onChange={e => setFormJobCategory(e.target.value)}
                      >
                        {formDebtType === 'INCREASE_DEBT' ? (
                          <>
                            <option value="Khoản chênh lệch đổi trả">Khoản chênh lệch đổi trả</option>
                            <option value="Chi lại tiền">Chi lại tiền</option>
                            <option value="Điều chỉnh khoản thanh toán">Điều chỉnh khoản thanh toán</option>
                            <option value="Phí sửa chữa liên quan hàng hóa">Phí sửa chữa liên quan hàng hóa</option>
                            <option value="Phí định kỳ">Phí định kỳ</option>
                            <option value="Loại khác">Loại khác</option>
                          </>
                        ) : (
                          <>
                            <option value="Cấn trừ công nợ đối tác">Cấn trừ công nợ đối tác</option>
                            <option value="Chiết khấu sau">Chiết khấu sau</option>
                            <option value="Hàng trả">Hàng trả</option>
                            <option value="Hỗ trợ chi phí">Hỗ trợ chi phí</option>
                            <option value="Loại khác">Loại khác</option>
                          </>
                        )}
                      </select>
                    </div>
                  </div>
                )}

                {modalType === 'SURCHARGE' && (
                  <div>
                    <label className="form-label">Hạng mục phí phát sinh *</label>
                    <select
                      className="form-input"
                      value={formJobCategory}
                      onChange={e => setFormJobCategory(e.target.value)}
                    >
                      <option value="Phí sửa chữa">Phí sửa chữa</option>
                      <option value="Phí khác">Phí khác</option>
                    </select>
                  </div>
                )}

                {modalType === 'PAYMENT' && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 12, padding: 14, background: 'rgba(255,255,255,0.03)', borderRadius: 10, border: '1px solid rgba(255,255,255,0.08)' }}>
                    <div>
                      <label className="form-label">Nguồn tiền thanh toán *</label>
                      <select
                        className="form-input"
                        value={formPaymentSourceType}
                        onChange={e => setFormPaymentSourceType(e.target.value)}
                      >
                        <option value="BANK_TRANSFER">🏦 Chuyển khoản Ngân hàng (Bank)</option>
                        <option value="CASH">💵 Tiền mặt (Cash / Phiếu thu)</option>
                        <option value="GUARANTEE_OFFSET">🔄 Cấn trừ Tiền bảo lãnh (TBL)</option>
                        <option value="PREPAID_CREDIT">🪙 Trừ Dư có nạp trước (Prepaid)</option>
                      </select>
                    </div>

                    {formPaymentSourceType === 'BANK_TRANSFER' && (
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                        <div>
                          <label className="form-label" style={{ fontSize: 12 }}>Ngân hàng nhận *</label>
                          <select
                            className="form-input"
                            value={formBankName}
                            onChange={e => setFormBankName(e.target.value)}
                          >
                            <option value="Vietcombank">Vietcombank</option>
                            <option value="MB Bank">MB Bank</option>
                            <option value="Techcombank">Techcombank</option>
                            <option value="BIDV">BIDV</option>
                            <option value="VietinBank">VietinBank</option>
                            <option value="ACB">ACB</option>
                            <option value="Khác">Ngân hàng khác</option>
                          </select>
                        </div>
                        <div>
                          <label className="form-label" style={{ fontSize: 12 }}>Số tài khoản nhận</label>
                          <input
                            type="text"
                            className="form-input"
                            value={formBankAccountNumber}
                            onChange={e => setFormBankAccountNumber(e.target.value)}
                            placeholder="VD: 1029384756"
                          />
                        </div>
                        <div style={{ gridColumn: 'span 2' }}>
                          <label className="form-label" style={{ fontSize: 12 }}>Mã chuẩn chi / Trace code ngân hàng</label>
                          <input
                            type="text"
                            className="form-input"
                            value={formBankReferenceCode}
                            onChange={e => setFormBankReferenceCode(e.target.value)}
                            placeholder="VD: FT26112000889"
                          />
                        </div>
                        <div style={{ gridColumn: 'span 2' }}>
                          <label className="form-label" style={{ fontSize: 12 }}>Đường dẫn / Ảnh ủy nhiệm chi (nếu có)</label>
                          <input
                            type="text"
                            className="form-input"
                            value={formReceiptUrl}
                            onChange={e => setFormReceiptUrl(e.target.value)}
                            placeholder="https://..."
                          />
                        </div>
                      </div>
                    )}
                  </div>
                )}

                <div>
                  <label className="form-label">Giá trị (VNĐ) *</label>
                  <input
                    type="number"
                    min="1"
                    step="any"
                    className="form-input"
                    value={formAmount}
                    onChange={e => setFormAmount(e.target.value)}
                    placeholder="VD: 5000000"
                    required
                  />
                </div>

                <div>
                  <label className="form-label">Nội dung ghi chú</label>
                  <textarea
                    className="form-input"
                    rows={3}
                    value={formContent}
                    onChange={e => setFormContent(e.target.value)}
                    placeholder="Nội dung diễn giải nghiệp vụ..."
                  />
                </div>

                {modalType === 'PAYMENT' && parseFloat(formAmount) > 0 && (
                  <div style={{ padding: '10px 14px', background: 'rgba(34,197,94,0.06)', borderRadius: 8, border: '1px solid rgba(34,197,94,0.2)', fontSize: 12 }}>
                    <div style={{ fontWeight: 600, color: '#4ade80', marginBottom: 4 }}>📊 Tác động tài chính dự kiến sau duyệt:</div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', color: '#cbd5e1', padding: '2px 0' }}>
                      <span>Doanh thu thuần:</span>
                      <span style={{ fontWeight: 600, color: '#94a3b8' }}>0 đ (Không đổi)</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', color: '#cbd5e1', padding: '2px 0' }}>
                      <span>Dòng tiền thu:</span>
                      <span style={{ fontWeight: 600, color: (formPaymentSourceType === 'GUARANTEE_OFFSET' || formPaymentSourceType === 'PREPAID_CREDIT') ? '#c084fc' : '#4ade80' }}>
                        {formPaymentSourceType === 'GUARANTEE_OFFSET' || formPaymentSourceType === 'PREPAID_CREDIT'
                          ? '0 đ (Cấn trừ phi tiền mặt)'
                          : `+ ${fmt(parseFloat(formAmount))}`}
                      </span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', color: '#cbd5e1', padding: '2px 0' }}>
                      <span>Công nợ phải thu:</span>
                      <span style={{ fontWeight: 600, color: '#4ade80' }}>- {fmt(parseFloat(formAmount))} (Giảm nợ)</span>
                    </div>
                  </div>
                )}

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 10 }}>
                  <button type="button" className="btn-secondary" onClick={() => setModalType(null)}>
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
                Từ chối Giao dịch Công nợ
              </h3>
              <form onSubmit={handleReject}>
                <label className="form-label">Lý do từ chối *</label>
                <textarea
                  className="form-input"
                  rows={3}
                  value={rejectReason}
                  onChange={e => setRejectReason(e.target.value)}
                  placeholder="Nhập lý do không chấp nhận giao dịch..."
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

