'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { agencyDebtApi, AgencyDebtDTO } from '@/modules/credit/creditApi';
import { CustomerDTO } from '@/lib/api';
import GlassCard from '@/components/ui/GlassCard';
import Badge from '@/components/ui/Badge';
import {
  Search,
  Filter,
  RefreshCw,
  TrendingUp,
  AlertTriangle,
  Clock,
  CheckCircle,
  Users,
  FileText,
  DollarSign
} from 'lucide-react';

interface AgencyDebtTabProps {
  agencyId: number;
  agencyName: string;
  agencyType: string;
  customers: CustomerDTO[];
}

export default function AgencyDebtTab({ agencyId, agencyName, agencyType, customers }: AgencyDebtTabProps) {
  const [subTab, setSubTab] = useState<'summary' | 'details'>('summary');
  const [debts, setDebts] = useState<AgencyDebtDTO[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters for Details sub-tab
  const [search, setSearch] = useState('');
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>('all');
  const [paymentStatusFilter, setPaymentStatusFilter] = useState<string>('all');
  const [buyerDebtFilter, setBuyerDebtFilter] = useState<string>('all');
  const [debtTypeFilter, setDebtTypeFilter] = useState<string>('all');

  const customerMap = useMemo(() => {
    const map = new Map<number, string>();
    customers.forEach(c => map.set(c.id, c.organizationName || c.receiverName || `NM #${c.id}`));
    return map;
  }, [customers]);

  const loadData = async () => {
    setLoading(true);
    try {
      const data = await agencyDebtApi.getByAgencyId(agencyId);
      setDebts(data || []);
    } catch (err) {
      console.error('Error fetching agency debts:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (agencyId) {
      loadData();
    }
  }, [agencyId]);

  // Aggregate KPI metrics
  const metrics = useMemo(() => {
    const now = new Date();
    const todayStr = now.toISOString().slice(0, 10);

    let totalRevenue = 0;
    let revenueSelf = 0;
    let revenueOthers = 0;
    let totalCollected = 0;
    let totalRemaining = 0;
    let overdueDebt = 0;
    let inTermDebt = 0;
    let dueTodayDebt = 0;
    let buyerDebtToCust = 0;
    let excessPayment = 0;

    debts.forEach(d => {
      const val = Number(d.value) || 0;
      const paid = Number(d.paidValue) || 0;
      const offset = Number(d.guaranteeOffsetValue) || 0;
      const rem = Number(d.remainingToCollect) != null ? Number(d.remainingToCollect) : (val - paid - offset);
      const bDebt = Number(d.buyerDebtToCustomer) || 0;

      totalRevenue += val;
      if (!d.customerId) {
        revenueSelf += val;
      } else {
        revenueOthers += val;
      }

      totalCollected += (paid + offset);
      buyerDebtToCust += bDebt;

      if (rem > 0) {
        totalRemaining += rem;
        const due = d.dueDate ? new Date(d.dueDate) : null;
        if (due) {
          const dueStr = due.toISOString().slice(0, 10);
          if (dueStr === todayStr) {
            dueTodayDebt += rem;
            inTermDebt += rem;
          } else if (due < now) {
            overdueDebt += rem;
          } else {
            inTermDebt += rem;
          }
        } else {
          inTermDebt += rem;
        }
      } else if (rem < 0) {
        excessPayment += Math.abs(rem);
      }
    });

    return {
      totalRevenue,
      revenueSelf,
      revenueOthers,
      totalCollected,
      totalRemaining,
      overdueDebt,
      inTermDebt,
      dueTodayDebt,
      buyerDebtToCust,
      excessPayment,
    };
  }, [debts]);

  // SubTab 1: Group by Customer (Summary)
  const customerSummaries = useMemo(() => {
    // Group 1: Chính khách hàng (Tôi mua: customerId == null)
    let selfRev = 0;
    let selfCollected = 0;
    let selfRem = 0;
    let selfBuyerDebt = 0;

    // Group 2..N: Map by customerId
    const otherMap = new Map<number, {
      customerId: number;
      name: string;
      revenue: number;
      collected: number;
      remaining: number;
      buyerDebt: number;
    }>();

    debts.forEach(d => {
      const val = Number(d.value) || 0;
      const paid = Number(d.paidValue) || 0;
      const offset = Number(d.guaranteeOffsetValue) || 0;
      const rem = Number(d.remainingToCollect) != null ? Number(d.remainingToCollect) : (val - paid - offset);
      const bDebt = Number(d.buyerDebtToCustomer) || 0;

      if (!d.customerId) {
        selfRev += val;
        selfCollected += (paid + offset);
        if (rem > 0) selfRem += rem;
        selfBuyerDebt += bDebt;
      } else {
        const cid = d.customerId;
        const existing = otherMap.get(cid) || {
          customerId: cid,
          name: customerMap.get(cid) || `Người mua #${cid}`,
          revenue: 0,
          collected: 0,
          remaining: 0,
          buyerDebt: 0,
        };
        existing.revenue += val;
        existing.collected += (paid + offset);
        if (rem > 0) existing.remaining += rem;
        existing.buyerDebt += bDebt;
        otherMap.set(cid, existing);
      }
    });

    const list: Array<{
      customerId: number | null;
      name: string;
      isSelf: boolean;
      revenue: number;
      collected: number;
      remaining: number;
      buyerDebt: number;
    }> = [];

    // Luôn đưa chính Khách hàng (Tôi mua) lên dòng đầu tiên
    list.push({
      customerId: null,
      name: `${agencyName} (Tôi mua - Chính KH)`,
      isSelf: true,
      revenue: selfRev,
      collected: selfCollected,
      remaining: selfRem,
      buyerDebt: selfBuyerDebt,
    });

    otherMap.forEach(v => {
      list.push({
        customerId: v.customerId,
        name: v.name,
        isSelf: false,
        revenue: v.revenue,
        collected: v.collected,
        remaining: v.remaining,
        buyerDebt: v.buyerDebt,
      });
    });

    return list;
  }, [debts, agencyName, customerMap]);

  // SubTab 2: Filtered debts list
  const filteredDebts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return debts.filter(d => {
      // Customer filter
      if (selectedCustomerId !== 'all') {
        if (selectedCustomerId === 'self') {
          if (d.customerId != null) return false;
        } else if (String(d.customerId) !== selectedCustomerId) {
          return false;
        }
      }

      // Debt Type filter
      if (debtTypeFilter !== 'all' && d.debtType !== debtTypeFilter) {
        return false;
      }

      // Payment Status filter
      const val = Number(d.value) || 0;
      const paid = Number(d.paidValue) || 0;
      const offset = Number(d.guaranteeOffsetValue) || 0;
      const rem = Number(d.remainingToCollect) != null ? Number(d.remainingToCollect) : (val - paid - offset);

      if (paymentStatusFilter === 'PAID' && rem > 0) return false;
      if (paymentStatusFilter === 'UNPAID' && rem <= 0) return false;

      // Buyer debt to customer filter
      const bDebt = Number(d.buyerDebtToCustomer) || 0;
      if (buyerDebtFilter === 'YES' && bDebt <= 0) return false;
      if (buyerDebtFilter === 'NO' && bDebt > 0) return false;

      // Text search
      if (!q) return true;
      const codeMatch = (d.debtCode || '').toLowerCase().includes(q);
      const orderMatch = d.orderId ? String(d.orderId).includes(q) : false;
      const custName = d.customerId ? (customerMap.get(d.customerId) || '') : agencyName;
      const custMatch = custName.toLowerCase().includes(q);
      const noteMatch = (d.jobCategory || d.debtType || '').toLowerCase().includes(q);

      return codeMatch || orderMatch || custMatch || noteMatch;
    });
  }, [debts, search, selectedCustomerId, debtTypeFilter, paymentStatusFilter, buyerDebtFilter, customerMap, agencyName]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* 1. KHỐI THỐNG KÊ CHỈ SỐ CÔNG NỢ TOÀN DIỆN (KPI CARDS) */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14 }}>
        <GlassCard style={{ padding: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#38bdf8', marginBottom: 4 }}>
            <TrendingUp size={16} />
            <span style={{ fontSize: '0.8rem', fontWeight: 600 }}>Tổng Doanh thu</span>
          </div>
          <div style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--text-primary)' }}>
            {metrics.totalRevenue.toLocaleString('vi-VN')}đ
          </div>
          <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: 4, display: 'flex', justifyContent: 'space-between' }}>
            <span>Tôi mua: {metrics.revenueSelf.toLocaleString('vi-VN')}đ</span>
            <span>Tôi bán: {metrics.revenueOthers.toLocaleString('vi-VN')}đ</span>
          </div>
        </GlassCard>

        <GlassCard style={{ padding: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#34d399', marginBottom: 4 }}>
            <DollarSign size={16} />
            <span style={{ fontSize: '0.8rem', fontWeight: 600 }}>Tiền thu (Đã TT + Cấn trừ)</span>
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
            <span style={{ fontSize: '0.8rem', fontWeight: 600 }}>Tổng Công nợ (Còn phải thu)</span>
          </div>
          <div style={{ fontSize: '1.25rem', fontWeight: 700, color: metrics.totalRemaining > 0 ? '#f87171' : '#34d399' }}>
            {metrics.totalRemaining.toLocaleString('vi-VN')}đ
          </div>
          <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: 4 }}>
            Trong hạn: {metrics.inTermDebt.toLocaleString('vi-VN')}đ
          </div>
        </GlassCard>

        <GlassCard style={{ padding: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#ef4444', marginBottom: 4 }}>
            <AlertTriangle size={16} />
            <span style={{ fontSize: '0.8rem', fontWeight: 600 }}>Nợ quá hạn</span>
          </div>
          <div style={{ fontSize: '1.25rem', fontWeight: 700, color: metrics.overdueDebt > 0 ? '#ef4444' : 'var(--text-muted)' }}>
            {metrics.overdueDebt.toLocaleString('vi-VN')}đ
          </div>
          <div style={{ fontSize: '0.72rem', color: '#f59e0b', marginTop: 4 }}>
            Đến hạn hôm nay: {metrics.dueTodayDebt.toLocaleString('vi-VN')}đ
          </div>
        </GlassCard>

        <GlassCard style={{ padding: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#a78bfa', marginBottom: 4 }}>
            <Users size={16} />
            <span style={{ fontSize: '0.8rem', fontWeight: 600 }}>Khoản NM nợ KH</span>
          </div>
          <div style={{ fontSize: '1.25rem', fontWeight: 700, color: '#a78bfa' }}>
            {metrics.buyerDebtToCust.toLocaleString('vi-VN')}đ
          </div>
          <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: 4 }}>
            (Đã dùng TBL cấn trừ thay NM)
          </div>
        </GlassCard>
      </div>

      {/* 2. CHUYỂN ĐỔI SUB-TAB: TỔNG CÔNG NỢ vs CHI TIẾT CÔNG NỢ */}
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
          <Users size={15} /> Tổng công nợ theo Người mua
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
          <FileText size={15} /> Chi tiết công nợ theo Người mua ({debts.length})
        </button>
      </div>

      {/* SUB-TAB 1: TỔNG CÔNG NỢ THEO NGƯỜI MUA */}
      {subTab === 'summary' && (
        <GlassCard style={{ padding: 20 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <h4 style={{ margin: 0, fontSize: '1.05rem', color: 'var(--accent-light)' }}>
              Danh sách Tổng hợp Công nợ theo Người mua ({customerSummaries.length})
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
                  <th style={{ padding: 10 }}>Mã NM</th>
                  <th style={{ padding: 10 }}>Tên Người mua / Đơn vị</th>
                  <th style={{ padding: 10, textAlign: 'right' }}>Doanh thu</th>
                  <th style={{ padding: 10, textAlign: 'right' }}>Tiền thu</th>
                  <th style={{ padding: 10, textAlign: 'right' }}>Công nợ (Còn phải thu)</th>
                  <th style={{ padding: 10, textAlign: 'right' }}>Khoản NM nợ KH</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={7} style={{ textAlign: 'center', padding: 36, color: 'var(--text-muted)' }}>
                      Đang tải danh sách tổng hợp công nợ...
                    </td>
                  </tr>
                ) : customerSummaries.length === 0 ? (
                  <tr>
                    <td colSpan={7} style={{ textAlign: 'center', padding: 36, color: 'var(--text-muted)' }}>
                      Chưa có dữ liệu công nợ nào.
                    </td>
                  </tr>
                ) : (
                  customerSummaries.map((item, idx) => (
                    <tr
                      key={item.customerId ?? 'self'}
                      style={{
                        borderBottom: '1px solid rgba(255,255,255,0.05)',
                        background: item.isSelf ? 'rgba(56, 189, 248, 0.05)' : 'transparent',
                      }}
                      className="hover:bg-white/5"
                    >
                      <td style={{ padding: 10, color: 'var(--text-muted)' }}>{idx + 1}</td>
                      <td style={{ padding: 10, fontWeight: 600 }}>
                        {item.customerId ? `#${item.customerId}` : <Badge label="Tôi mua" type="info" />}
                      </td>
                      <td style={{ padding: 10, fontWeight: item.isSelf ? 700 : 500 }}>
                        {item.name}
                      </td>
                      <td style={{ padding: 10, textAlign: 'right', fontWeight: 600 }}>
                        {item.revenue.toLocaleString('vi-VN')}đ
                      </td>
                      <td style={{ padding: 10, textAlign: 'right', color: '#34d399', fontWeight: 600 }}>
                        {item.collected.toLocaleString('vi-VN')}đ
                      </td>
                      <td style={{
                        padding: 10, textAlign: 'right', fontWeight: 700,
                        color: item.remaining > 0 ? '#f87171' : '#34d399'
                      }}>
                        {item.remaining.toLocaleString('vi-VN')}đ
                      </td>
                      <td style={{
                        padding: 10, textAlign: 'right', fontWeight: 600,
                        color: item.buyerDebt > 0 ? '#a78bfa' : 'var(--text-muted)'
                      }}>
                        {item.isSelf ? (
                          <span style={{ color: 'var(--text-muted)', fontStyle: 'italic' }}>—</span>
                        ) : (
                          `${item.buyerDebt.toLocaleString('vi-VN')}đ`
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </GlassCard>
      )}

      {/* SUB-TAB 2: CHI TIẾT CÔNG NỢ THEO NGƯỜI MUA */}
      {subTab === 'details' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {/* Thanh lọc chi tiết */}
          <GlassCard style={{ padding: 16 }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
              <div style={{ flex: 1, minWidth: 240, position: 'relative' }}>
                <Search size={16} style={{ position: 'absolute', left: 12, top: 12, color: 'var(--text-muted)' }} />
                <input
                  className="form-input"
                  style={{ paddingLeft: 36, width: '100%' }}
                  placeholder="Tìm mã công nợ, mã đơn, tên NM, nội dung..."
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                />
              </div>

              <select
                className="form-input"
                style={{ width: 190 }}
                value={selectedCustomerId}
                onChange={e => setSelectedCustomerId(e.target.value)}
              >
                <option value="all">Tất cả Người mua</option>
                <option value="self">Chính KH (Tôi mua)</option>
                {customers.map(c => (
                  <option key={c.id} value={c.id}>
                    {c.organizationName || c.receiverName || `NM #${c.id}`}
                  </option>
                ))}
              </select>

              <select
                className="form-input"
                style={{ width: 170 }}
                value={paymentStatusFilter}
                onChange={e => setPaymentStatusFilter(e.target.value)}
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

          {/* Bảng chi tiết từng khoản nợ */}
          <GlassCard style={{ padding: 20 }}>
            <h4 style={{ margin: '0 0 16px 0', fontSize: '1.05rem', color: 'var(--accent-light)' }}>
              Bảng Chi tiết Công nợ ({filteredDebts.length} dòng)
            </h4>

            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.84rem' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border)', textAlign: 'left', color: 'var(--text-muted)' }}>
                    <th style={{ padding: 8 }}>STT</th>
                    <th style={{ padding: 8 }}>Ngày ghi nhận</th>
                    <th style={{ padding: 8 }}>Người mua</th>
                    <th style={{ padding: 8 }}>Mã CN / Đơn</th>
                    <th style={{ padding: 8 }}>Loại CN</th>
                    <th style={{ padding: 8 }}>Hạn TT</th>
                    <th style={{ padding: 8, textAlign: 'right' }}>Giá trị</th>
                    <th style={{ padding: 8, textAlign: 'right' }}>Đã TT</th>
                    <th style={{ padding: 8, textAlign: 'right' }}>Cấn trừ TBL</th>
                    <th style={{ padding: 8, textAlign: 'right' }}>Khôi phục TBL</th>
                    <th style={{ padding: 8, textAlign: 'right' }}>Còn phải thu</th>
                    <th style={{ padding: 8, textAlign: 'right' }}>NM nợ KH</th>
                    <th style={{ padding: 8 }}>Loại KH</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan={13} style={{ textAlign: 'center', padding: 36, color: 'var(--text-muted)' }}>
                        Đang tải chi tiết công nợ...
                      </td>
                    </tr>
                  ) : filteredDebts.length === 0 ? (
                    <tr>
                      <td colSpan={13} style={{ textAlign: 'center', padding: 36, color: 'var(--text-muted)' }}>
                        Không có khoản công nợ nào khớp với bộ lọc.
                      </td>
                    </tr>
                  ) : (
                    filteredDebts.map((d, idx) => {
                      const val = Number(d.value) || 0;
                      const paid = Number(d.paidValue) || 0;
                      const offset = Number(d.guaranteeOffsetValue) || 0;
                      const restored = Number(d.guaranteeRestoredValue) || 0;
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
                          <td style={{ padding: 8 }}>
                            {d.customerId ? (
                              <div>
                                <span style={{ fontWeight: 600 }}>{customerMap.get(d.customerId) || `NM #${d.customerId}`}</span>
                                <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginLeft: 4 }}>(Tôi bán)</span>
                              </div>
                            ) : (
                              <span style={{ color: '#38bdf8', fontWeight: 600 }}>Tôi mua (Chính KH)</span>
                            )}
                          </td>
                          <td style={{ padding: 8, fontWeight: 600 }}>
                            <div>{d.debtCode || `#${d.id}`}</div>
                            {d.orderId && (
                              <span style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>Đơn #{d.orderId}</span>
                            )}
                          </td>
                          <td style={{ padding: 8 }}>
                            <span style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                              {d.debtType || 'ORDER_DEBT'}
                            </span>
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
                          <td style={{ padding: 8, textAlign: 'right', color: restored > 0 ? '#34d399' : 'var(--text-muted)' }}>
                            {restored.toLocaleString('vi-VN')}đ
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
                              label={d.agencyTypeSnapshot || agencyType || 'WHOLESALE'}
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
