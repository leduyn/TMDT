'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { agencyDebtApi, AgencyDebtDTO } from '@/modules/credit/creditApi';
import GlassCard from '@/components/ui/GlassCard';
import Badge from '@/components/ui/Badge';
import {
  Search,
  RefreshCw,
  TrendingUp,
  DollarSign,
  AlertTriangle,
  Building2,
  FileText,
  Users
} from 'lucide-react';

interface CustomerDebtTabProps {
  customerId: number;
  customerName: string;
}

export default function CustomerDebtTab({ customerId, customerName }: CustomerDebtTabProps) {
  const [subTab, setSubTab] = useState<'summary' | 'details'>('summary');
  const [debts, setDebts] = useState<AgencyDebtDTO[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters for Details sub-tab
  const [search, setSearch] = useState('');
  const [paymentFilter, setPaymentFilter] = useState('all');
  const [buyerDebtFilter, setBuyerDebtFilter] = useState('all');

  const loadData = async () => {
    setLoading(true);
    try {
      const data = await agencyDebtApi.getByCustomerId(customerId);
      setDebts(data || []);
    } catch (err) {
      console.error('Error fetching customer debts:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (customerId) {
      loadData();
    }
  }, [customerId]);

  // Aggregate Metrics
  const metrics = useMemo(() => {
    let totalRevenue = 0;
    let totalCollected = 0;
    let debtToCompany = 0;
    let debtToAgency = 0;
    let excessPayment = 0;

    debts.forEach(d => {
      const val = Number(d.value) || 0;
      const paid = Number(d.paidValue) || 0;
      const offset = Number(d.guaranteeOffsetValue) || 0;
      const rem = Number(d.remainingToCollect) != null ? Number(d.remainingToCollect) : (val - paid - offset);
      const bDebt = Number(d.buyerDebtToCustomer) || 0;

      totalRevenue += val;
      totalCollected += (paid + offset);
      debtToAgency += bDebt;

      if (rem > 0) {
        debtToCompany += rem;
      } else if (rem < 0) {
        excessPayment += Math.abs(rem);
      }
    });

    return {
      totalRevenue,
      totalCollected,
      debtToCompany,
      debtToAgency,
      excessPayment,
    };
  }, [debts]);

  // Group by Agency (Summary)
  const agencySummaries = useMemo(() => {
    const map = new Map<number, {
      agencyId: number;
      agencyCode?: string;
      agencyName?: string;
      revenue: number;
      collected: number;
      debtToCompany: number;
      debtToAgency: number;
    }>();

    debts.forEach(d => {
      const aid = d.agencyId;
      const val = Number(d.value) || 0;
      const paid = Number(d.paidValue) || 0;
      const offset = Number(d.guaranteeOffsetValue) || 0;
      const rem = Number(d.remainingToCollect) != null ? Number(d.remainingToCollect) : (val - paid - offset);
      const bDebt = Number(d.buyerDebtToCustomer) || 0;

      const existing = map.get(aid) || {
        agencyId: aid,
        agencyCode: d.agencyCode,
        agencyName: d.agencyName || `Đại lý #${aid}`,
        revenue: 0,
        collected: 0,
        debtToCompany: 0,
        debtToAgency: 0,
      };

      existing.revenue += val;
      existing.collected += (paid + offset);
      if (rem > 0) existing.debtToCompany += rem;
      existing.debtToAgency += bDebt;

      map.set(aid, existing);
    });

    return Array.from(map.values());
  }, [debts]);

  // Filtered debts
  const filteredDebts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return debts.filter(d => {
      const val = Number(d.value) || 0;
      const paid = Number(d.paidValue) || 0;
      const offset = Number(d.guaranteeOffsetValue) || 0;
      const rem = Number(d.remainingToCollect) != null ? Number(d.remainingToCollect) : (val - paid - offset);
      const bDebt = Number(d.buyerDebtToCustomer) || 0;

      if (paymentFilter === 'PAID' && rem > 0) return false;
      if (paymentFilter === 'UNPAID' && rem <= 0) return false;

      if (buyerDebtFilter === 'YES' && bDebt <= 0) return false;
      if (buyerDebtFilter === 'NO' && bDebt > 0) return false;

      if (!q) return true;
      const codeMatch = (d.debtCode || '').toLowerCase().includes(q);
      const orderMatch = d.orderId ? String(d.orderId).includes(q) : false;
      const agencyMatch = (d.agencyName || '').toLowerCase().includes(q);

      return codeMatch || orderMatch || agencyMatch;
    });
  }, [debts, search, paymentFilter, buyerDebtFilter]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* 1. KHỐI THỐNG KÊ CHỈ SỐ CÔNG NỢ NGƯỜI MUA */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14 }}>
        <GlassCard style={{ padding: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#38bdf8', marginBottom: 4 }}>
            <TrendingUp size={16} />
            <span style={{ fontSize: '0.8rem', fontWeight: 600 }}>Doanh thu Người mua</span>
          </div>
          <div style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--text-primary)' }}>
            {metrics.totalRevenue.toLocaleString('vi-VN')}đ
          </div>
          <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: 4 }}>
            Tổng giá trị các khoản phát sinh
          </div>
        </GlassCard>

        <GlassCard style={{ padding: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#34d399', marginBottom: 4 }}>
            <DollarSign size={16} />
            <span style={{ fontSize: '0.8rem', fontWeight: 600 }}>Tiền thu (Đã TT)</span>
          </div>
          <div style={{ fontSize: '1.25rem', fontWeight: 700, color: '#34d399' }}>
            {metrics.totalCollected.toLocaleString('vi-VN')}đ
          </div>
          <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: 4 }}>
            {metrics.excessPayment > 0 ? `Thanh toán dư: ${metrics.excessPayment.toLocaleString('vi-VN')}đ` : 'Không có dư tiền'}
          </div>
        </GlassCard>

        <GlassCard style={{ padding: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#f87171', marginBottom: 4 }}>
            <AlertTriangle size={16} />
            <span style={{ fontSize: '0.8rem', fontWeight: 600 }}>Khoản NM nợ Công ty</span>
          </div>
          <div style={{ fontSize: '1.25rem', fontWeight: 700, color: metrics.debtToCompany > 0 ? '#f87171' : '#34d399' }}>
            {metrics.debtToCompany.toLocaleString('vi-VN')}đ
          </div>
          <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: 4 }}>
            Theo công nợ của KH với Công ty
          </div>
        </GlassCard>

        <GlassCard style={{ padding: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#a78bfa', marginBottom: 4 }}>
            <Building2 size={16} />
            <span style={{ fontSize: '0.8rem', fontWeight: 600 }}>Khoản NM nợ Khách hàng (ĐL)</span>
          </div>
          <div style={{ fontSize: '1.25rem', fontWeight: 700, color: '#a78bfa' }}>
            {metrics.debtToAgency.toLocaleString('vi-VN')}đ
          </div>
          <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: 4 }}>
            (Do KH đã dùng TBL cấn trừ hộ)
          </div>
        </GlassCard>
      </div>

      {/* 2. CHUYỂN ĐỔI SUB-TAB */}
      <div style={{
        display: 'flex', gap: 8, padding: 4,
        background: 'rgba(255,255,255,0.05)', borderRadius: 12, width: 'fit-content'
      }}>
        <button
          type="button"
          onClick={() => setSubTab('summary')}
          style={{
            padding: '8px 18px', borderRadius: 10, border: 'none', cursor: 'pointer',
            background: subTab === 'summary' ? 'var(--accent)' : 'transparent',
            color: subTab === 'summary' ? 'white' : 'var(--text-muted)',
            fontWeight: 600, fontSize: '0.88rem', display: 'flex', alignItems: 'center', gap: 8
          }}
        >
          <Building2 size={15} /> Tổng công nợ theo Khách hàng ({agencySummaries.length})
        </button>
        <button
          type="button"
          onClick={() => setSubTab('details')}
          style={{
            padding: '8px 18px', borderRadius: 10, border: 'none', cursor: 'pointer',
            background: subTab === 'details' ? 'var(--accent)' : 'transparent',
            color: subTab === 'details' ? 'white' : 'var(--text-muted)',
            fontWeight: 600, fontSize: '0.88rem', display: 'flex', alignItems: 'center', gap: 8
          }}
        >
          <FileText size={15} /> Chi tiết công nợ ({debts.length})
        </button>
      </div>

      {/* SUB-TAB 1: TỔNG CÔNG NỢ CỦA NM THEO KHÁCH HÀNG */}
      {subTab === 'summary' && (
        <GlassCard style={{ padding: 20 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <h4 style={{ margin: 0, fontSize: '1.05rem', color: 'var(--accent-light)' }}>
              Tổng hợp Công nợ theo Khách hàng (Đại lý liên kết)
            </h4>
            <button type="button" className="btn-secondary" onClick={loadData} title="Tải lại">
              <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
            </button>
          </div>

          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.86rem' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border)', textAlign: 'left', color: 'var(--text-muted)' }}>
                  <th style={{ padding: 10 }}>STT</th>
                  <th style={{ padding: 10 }}>Mã KH</th>
                  <th style={{ padding: 10 }}>Tên Khách hàng (Đại lý)</th>
                  <th style={{ padding: 10, textAlign: 'right' }}>Doanh thu</th>
                  <th style={{ padding: 10, textAlign: 'right' }}>Tiền thu</th>
                  <th style={{ padding: 10, textAlign: 'right' }}>NM nợ Công ty</th>
                  <th style={{ padding: 10, textAlign: 'right' }}>NM nợ Khách hàng</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={7} style={{ textAlign: 'center', padding: 36, color: 'var(--text-muted)' }}>
                      Đang tải danh sách tổng hợp công nợ...
                    </td>
                  </tr>
                ) : agencySummaries.length === 0 ? (
                  <tr>
                    <td colSpan={7} style={{ textAlign: 'center', padding: 36, color: 'var(--text-muted)' }}>
                      Chưa có dữ liệu công nợ nào cho người mua này.
                    </td>
                  </tr>
                ) : (
                  agencySummaries.map((item, idx) => (
                    <tr
                      key={item.agencyId}
                      style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}
                      className="hover:bg-white/5"
                    >
                      <td style={{ padding: 10, color: 'var(--text-muted)' }}>{idx + 1}</td>
                      <td style={{ padding: 10, fontWeight: 600 }}>#{item.agencyId}</td>
                      <td style={{ padding: 10, fontWeight: 600 }}>{item.agencyName}</td>
                      <td style={{ padding: 10, textAlign: 'right', fontWeight: 600 }}>
                        {item.revenue.toLocaleString('vi-VN')}đ
                      </td>
                      <td style={{ padding: 10, textAlign: 'right', color: '#34d399', fontWeight: 600 }}>
                        {item.collected.toLocaleString('vi-VN')}đ
                      </td>
                      <td style={{
                        padding: 10, textAlign: 'right', fontWeight: 700,
                        color: item.debtToCompany > 0 ? '#f87171' : '#34d399'
                      }}>
                        {item.debtToCompany.toLocaleString('vi-VN')}đ
                      </td>
                      <td style={{
                        padding: 10, textAlign: 'right', fontWeight: 600,
                        color: item.debtToAgency > 0 ? '#a78bfa' : 'var(--text-muted)'
                      }}>
                        {item.debtToAgency > 0 ? `${item.debtToAgency.toLocaleString('vi-VN')}đ` : '—'}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </GlassCard>
      )}

      {/* SUB-TAB 2: CHI TIẾT CÔNG NỢ CỦA NM THEO KH */}
      {subTab === 'details' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <GlassCard style={{ padding: 16 }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
              <div style={{ flex: 1, minWidth: 240, position: 'relative' }}>
                <Search size={16} style={{ position: 'absolute', left: 12, top: 12, color: 'var(--text-muted)' }} />
                <input
                  className="form-input"
                  style={{ paddingLeft: 36, width: '100%' }}
                  placeholder="Tìm mã công nợ, mã đơn, tên đại lý..."
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                />
              </div>

              <select
                className="form-input"
                style={{ width: 170 }}
                value={paymentFilter}
                onChange={e => setPaymentFilter(e.target.value)}
              >
                <option value="all">Tất cả thanh toán</option>
                <option value="UNPAID">Còn phải thu</option>
                <option value="PAID">Đã thanh toán đủ</option>
              </select>

              <select
                className="form-input"
                style={{ width: 170 }}
                value={buyerDebtFilter}
                onChange={e => setBuyerDebtFilter(e.target.value)}
              >
                <option value="all">Khoản NM nợ KH</option>
                <option value="YES">Có nợ KH (&gt; 0)</option>
                <option value="NO">Không nợ KH (= 0)</option>
              </select>

              <button type="button" className="btn-secondary" onClick={loadData} title="Tải lại">
                <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
              </button>
            </div>
          </GlassCard>

          <GlassCard style={{ padding: 20 }}>
            <h4 style={{ margin: '0 0 16px 0', fontSize: '1.05rem', color: 'var(--accent-light)' }}>
              Chi tiết các khoản công nợ ({filteredDebts.length} dòng)
            </h4>

            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.84rem' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border)', textAlign: 'left', color: 'var(--text-muted)' }}>
                    <th style={{ padding: 8 }}>STT</th>
                    <th style={{ padding: 8 }}>Ngày ghi nhận</th>
                    <th style={{ padding: 8 }}>Đại lý liên quan</th>
                    <th style={{ padding: 8 }}>Mã CN / Đơn</th>
                    <th style={{ padding: 8 }}>Hạn TT</th>
                    <th style={{ padding: 8, textAlign: 'right' }}>Giá trị</th>
                    <th style={{ padding: 8, textAlign: 'right' }}>Đã TT</th>
                    <th style={{ padding: 8, textAlign: 'right' }}>Cấn trừ TBL</th>
                    <th style={{ padding: 8, textAlign: 'right' }}>Còn phải thu</th>
                    <th style={{ padding: 8, textAlign: 'right' }}>NM nợ KH</th>
                    <th style={{ padding: 8 }}>Loại KH</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan={11} style={{ textAlign: 'center', padding: 36, color: 'var(--text-muted)' }}>
                        Đang tải chi tiết công nợ...
                      </td>
                    </tr>
                  ) : filteredDebts.length === 0 ? (
                    <tr>
                      <td colSpan={11} style={{ textAlign: 'center', padding: 36, color: 'var(--text-muted)' }}>
                        Không có khoản công nợ nào khớp với bộ lọc.
                      </td>
                    </tr>
                  ) : (
                    filteredDebts.map((d, idx) => {
                      const val = Number(d.value) || 0;
                      const paid = Number(d.paidValue) || 0;
                      const offset = Number(d.guaranteeOffsetValue) || 0;
                      const rem = Number(d.remainingToCollect) != null ? Number(d.remainingToCollect) : (val - paid - offset);
                      const bDebt = Number(d.buyerDebtToCustomer) || 0;
                      const isOverdue = rem > 0 && d.dueDate && new Date(d.dueDate) < new Date();

                      return (
                        <tr
                          key={d.id}
                          style={{
                            borderBottom: '1px solid rgba(255,255,255,0.05)',
                            background: isOverdue ? 'rgba(239, 68, 68, 0.05)' : 'transparent',
                          }}
                          className="hover:bg-white/5"
                        >
                          <td style={{ padding: 8, color: 'var(--text-muted)' }}>{idx + 1}</td>
                          <td style={{ padding: 8, whiteSpace: 'nowrap' }}>
                            {d.recordingDate ? new Date(d.recordingDate).toLocaleDateString('vi-VN') : '—'}
                          </td>
                          <td style={{ padding: 8, fontWeight: 600 }}>
                            {d.agencyName || `Đại lý #${d.agencyId}`}
                          </td>
                          <td style={{ padding: 8, fontWeight: 600 }}>
                            <div>{d.debtCode || `#${d.id}`}</div>
                            {d.orderId && (
                              <span style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>Đơn #{d.orderId}</span>
                            )}
                          </td>
                          <td style={{ padding: 8, whiteSpace: 'nowrap' }}>
                            {d.dueDate ? (
                              <span style={{ color: isOverdue ? '#ef4444' : 'var(--text-primary)', fontWeight: isOverdue ? 700 : 400 }}>
                                {new Date(d.dueDate).toLocaleDateString('vi-VN')}
                                {isOverdue && <span style={{ marginLeft: 4, fontSize: '0.72rem' }}>(Quá hạn)</span>}
                              </span>
                            ) : '—'}
                          </td>
                          <td style={{ padding: 8, textAlign: 'right', fontWeight: 600 }}>
                            {val.toLocaleString('vi-VN')}đ
                          </td>
                          <td style={{ padding: 8, textAlign: 'right', color: '#34d399' }}>
                            {paid.toLocaleString('vi-VN')}đ
                          </td>
                          <td style={{ padding: 8, textAlign: 'right', color: offset > 0 ? '#f59e0b' : 'var(--text-muted)' }}>
                            {offset.toLocaleString('vi-VN')}đ
                          </td>
                          <td style={{
                            padding: 8, textAlign: 'right', fontWeight: 700,
                            color: rem > 0 ? (isOverdue ? '#ef4444' : '#f87171') : '#34d399'
                          }}>
                            {rem.toLocaleString('vi-VN')}đ
                          </td>
                          <td style={{
                            padding: 8, textAlign: 'right', fontWeight: 600,
                            color: bDebt > 0 ? '#a78bfa' : 'var(--text-muted)'
                          }}>
                            {bDebt > 0 ? `${bDebt.toLocaleString('vi-VN')}đ` : '—'}
                          </td>
                          <td style={{ padding: 8 }}>
                            <Badge
                              label={d.agencyTypeSnapshot || 'WHOLESALE'}
                              type={d.agencyTypeSnapshot === 'RETAIL' ? 'warning' : 'info'}
                              style={{ fontSize: '0.72rem' }}
                            />
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </GlassCard>
        </div>
      )}
    </div>
  );
}

