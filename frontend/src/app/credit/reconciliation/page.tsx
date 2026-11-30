'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import Navbar from '@/components/Navbar';
import Main from '@/components/Main';
import SearchableSelect, { SearchableSelectOption } from '@/components/ui/SearchableSelect';
import {
  reconciliationApi,
  agencyApi,
  customerApi,
  FinancialAuditLedgerDTO,
  ReconciliationSummaryDTO,
  AgencyDTO,
  CustomerDTO,
} from '@/lib/api';
import {
  TrendingUp,
  DollarSign,
  CreditCard,
  AlertTriangle,
  RefreshCw,
  Search,
  Filter,
  CheckCircle2,
  Clock,
  ArrowUpRight,
  ArrowDownRight,
  Layers,
  FileCheck2,
  Database,
  Building2,
  Calendar
} from 'lucide-react';

const fmt = (n?: number | null) =>
  new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(n ?? 0);

const fmtDate = (s?: string) =>
  s ? new Date(s).toLocaleString('vi-VN') : '—';

export default function FinancialReconciliationPage() {
  const [activeTab, setActiveTab] = useState<'ledger' | 'threeWay' | 'sources'>('ledger');
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [message, setMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  // Filters
  const [agencies, setAgencies] = useState<AgencyDTO[]>([]);
  const [customers, setCustomers] = useState<CustomerDTO[]>([]);
  const [selectedAgencyId, setSelectedAgencyId] = useState<string>('');
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>('');
  const [fromDate, setFromDate] = useState<string>('');
  const [toDate, setToDate] = useState<string>('');

  // Data states
  const [summary, setSummary] = useState<ReconciliationSummaryDTO>({
    netRevenue: 0,
    cashInflow: 0,
    nonCashOffset: 0,
    debtChange: 0,
    uncollectedGap: 0,
  });

  const [ledgerPage, setLedgerPage] = useState<{
    content: FinancialAuditLedgerDTO[];
    totalElements: number;
    totalPages: number;
    number: number;
  }>({ content: [], totalElements: 0, totalPages: 0, number: 0 });

  const [threeWayData, setThreeWayData] = useState<any[]>([]);
  const [threeWayStatusFilter, setThreeWayStatusFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  const agencyOptions: SearchableSelectOption[] = useMemo(() => {
    return [
      { value: '', label: '-- Tất cả Khách hàng / Đại lý --' },
      ...agencies.map(a => ({
        value: String(a.id),
        label: `${a.code || 'KH' + a.id} - ${a.name}`,
        subLabel: a.type === 'WHOLESALE' ? 'Khách bán Sỉ' : 'Khách bán Lẻ',
      })),
    ];
  }, [agencies]);

  const customerOptions: SearchableSelectOption[] = useMemo(() => {
    return [
      { value: '', label: '-- Tất cả Người mua --' },
      ...customers.map(c => ({
        value: String(c.id),
        label: `${c.taxCode || 'NM' + c.id} - ${c.organizationName || c.receiverName || 'Người mua'}`,
      })),
    ];
  }, [customers]);

  const loadData = useCallback(async () => {
    setLoading(true);
    setMessage(null);
    try {
      const aid = selectedAgencyId ? Number(selectedAgencyId) : undefined;
      const cid = selectedCustomerId ? Number(selectedCustomerId) : undefined;
      const f = fromDate ? `${fromDate}T00:00:00` : undefined;
      const t = toDate ? `${toDate}T23:59:59` : undefined;

      const [sumRes, ledRes, threeRes] = await Promise.all([
        reconciliationApi.getSummary({ agencyId: aid, customerId: cid, from: f, to: t }),
        reconciliationApi.getLedger({ agencyId: aid, customerId: cid, from: f, to: t, page: ledgerPage.number, size: 20 }),
        reconciliationApi.getThreeWay({ agencyId: aid, from: f, to: t }),
      ]);

      setSummary(sumRes);
      setLedgerPage(ledRes);
      setThreeWayData(threeRes || []);
    } catch (err: any) {
      setMessage({ text: err.message || 'Lỗi tải dữ liệu đối soát', type: 'error' });
    } finally {
      setLoading(false);
    }
  }, [selectedAgencyId, selectedCustomerId, fromDate, toDate, ledgerPage.number]);

  useEffect(() => {
    Promise.all([
      agencyApi.getAll().catch(() => []),
      customerApi.getAll().catch(() => []),
    ]).then(([ags, csts]) => {
      setAgencies(ags);
      setCustomers(csts);
    });
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSyncHistorical = async () => {
    if (!confirm('Hệ thống sẽ rà soát và tạo các bản ghi sổ cái kiểm toán cho các đơn hàng & giao dịch lịch sử chưa có. Tiếp tục?')) return;
    setSyncing(true);
    try {
      const res = await reconciliationApi.syncHistorical();
      setMessage({
        text: `Đồng bộ hoàn tất: ${res.syncedDebts ?? 0} khoản nợ, ${res.syncedTransactions ?? 0} giao dịch được ghi sổ.`,
        type: 'success',
      });
      loadData();
    } catch (err: any) {
      setMessage({ text: 'Đồng bộ thất bại: ' + err.message, type: 'error' });
    } finally {
      setSyncing(false);
    }
  };

  // Filter three way
  const filteredThreeWay = useMemo(() => {
    return threeWayData.filter(item => {
      if (threeWayStatusFilter !== 'ALL' && item.reconciliationStatus !== threeWayStatusFilter) {
        return false;
      }
      if (searchQuery) {
        const q = searchQuery.toLowerCase();
        const code = (item.debtCode || '').toLowerCase();
        const aname = (item.agencyName || '').toLowerCase();
        const cname = (item.customerName || '').toLowerCase();
        const oid = String(item.orderId || '');
        if (!code.includes(q) && !aname.includes(q) && !cname.includes(q) && !oid.includes(q)) {
          return false;
        }
      }
      return true;
    });
  }, [threeWayData, threeWayStatusFilter, searchQuery]);

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-main, #0b0f19)', color: 'var(--text-primary, #f1f5f9)' }}>
      <Navbar />
      <Main>
        <div style={{ maxWidth: 1440, margin: '0 auto', padding: '24px 20px' }}>

          {/* Header */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24, flexWrap: 'wrap', gap: 16 }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div style={{ background: 'linear-gradient(135deg, #3b82f6, #8b5cf6)', borderRadius: 12, padding: 10, display: 'flex' }}>
                  <FileCheck2 size={24} color="#fff" />
                </div>
                <div>
                  <h1 style={{ fontSize: 24, fontWeight: 700, margin: 0 }}>Đối Soát Doanh Thu Thuần & Dòng Tiền</h1>
                  <p style={{ margin: '4px 0 0', fontSize: 13, color: '#94a3b8' }}>
                    Theo dõi nguồn tiền thanh toán công nợ và biến động Doanh thu (Accrual) vs Dòng tiền thu (Cash Flow)
                  </p>
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', gap: 12 }}>
              <button
                onClick={handleSyncHistorical}
                disabled={syncing}
                style={{
                  display: 'flex', alignItems: 'center', gap: 8,
                  background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.15)',
                  borderRadius: 10, padding: '10px 16px', color: '#cbd5e1', cursor: 'pointer',
                  fontSize: 13, fontWeight: 600
                }}
              >
                <Database size={16} />
                {syncing ? 'Đang đồng bộ...' : 'Đồng bộ hồi tố'}
              </button>
              <button
                onClick={loadData}
                disabled={loading}
                style={{
                  display: 'flex', alignItems: 'center', gap: 8,
                  background: '#2563eb', border: 'none',
                  borderRadius: 10, padding: '10px 18px', color: '#fff', cursor: 'pointer',
                  fontSize: 13, fontWeight: 600
                }}
              >
                <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
                Làm mới
              </button>
            </div>
          </div>

          {/* Message Alert */}
          {message && (
            <div style={{
              padding: '12px 16px', borderRadius: 10, marginBottom: 20,
              background: message.type === 'success' ? 'rgba(34,197,94,0.1)' : 'rgba(239,68,68,0.1)',
              border: `1px solid ${message.type === 'success' ? '#22c55e' : '#ef4444'}`,
              color: message.type === 'success' ? '#4ade80' : '#f87171',
              fontSize: 14, display: 'flex', alignItems: 'center', gap: 8
            }}>
              {message.type === 'success' ? <CheckCircle2 size={18} /> : <AlertTriangle size={18} />}
              {message.text}
            </div>
          )}

          {/* Filter Bar */}
          <div style={{
            background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)',
            borderRadius: 16, padding: '18px 20px', marginBottom: 24,
            display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 16, alignItems: 'end'
          }}>
            <div>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#94a3b8', marginBottom: 6 }}>
                Khách hàng (Đại lý)
              </label>
              <SearchableSelect
                options={agencyOptions}
                value={selectedAgencyId}
                onChange={val => setSelectedAgencyId(val != null ? String(val) : '')}
                placeholder="-- Tất cả Khách hàng --"
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#94a3b8', marginBottom: 6 }}>
                Người mua (nếu có)
              </label>
              <SearchableSelect
                options={customerOptions}
                value={selectedCustomerId}
                onChange={val => setSelectedCustomerId(val != null ? String(val) : '')}
                placeholder="-- Tất cả Người mua --"
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#94a3b8', marginBottom: 6 }}>
                Từ ngày
              </label>
              <input
                type="date"
                value={fromDate}
                onChange={e => setFromDate(e.target.value)}
                style={{
                  width: '100%', padding: '10px 14px', borderRadius: 8,
                  background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.15)',
                  color: '#fff', fontSize: 13, outline: 'none'
                }}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#94a3b8', marginBottom: 6 }}>
                Đến ngày
              </label>
              <input
                type="date"
                value={toDate}
                onChange={e => setToDate(e.target.value)}
                style={{
                  width: '100%', padding: '10px 14px', borderRadius: 8,
                  background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.15)',
                  color: '#fff', fontSize: 13, outline: 'none'
                }}
              />
            </div>
          </div>

          {/* 4 KPI Summary Cards */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 16, marginBottom: 28 }}>
            
            {/* Card 1: Doanh thu thuần */}
            <div style={{
              background: 'linear-gradient(135deg, rgba(59,130,246,0.12), rgba(37,99,235,0.04))',
              border: '1px solid rgba(59,130,246,0.3)', borderRadius: 16, padding: '20px 22px'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                <span style={{ fontSize: 13, color: '#93c5fd', fontWeight: 600 }}>DOANH THU THUẦN (Accrual)</span>
                <div style={{ background: 'rgba(59,130,246,0.2)', borderRadius: 8, padding: 6 }}>
                  <TrendingUp size={18} color="#60a5fa" />
                </div>
              </div>
              <div style={{ fontSize: 26, fontWeight: 700, color: '#60a5fa', marginBottom: 4 }}>
                {fmt(summary.netRevenue)}
              </div>
              <div style={{ fontSize: 12, color: '#94a3b8' }}>
                Đơn hàng hoàn tất trừ hàng trả/chiết khấu
              </div>
            </div>

            {/* Card 2: Tiền thu thực tế */}
            <div style={{
              background: 'linear-gradient(135deg, rgba(34,197,94,0.12), rgba(22,163,74,0.04))',
              border: '1px solid rgba(34,197,94,0.3)', borderRadius: 16, padding: '20px 22px'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                <span style={{ fontSize: 13, color: '#86efac', fontWeight: 600 }}>TIỀN THỰC THU (Cash Inflow)</span>
                <div style={{ background: 'rgba(34,197,94,0.2)', borderRadius: 8, padding: 6 }}>
                  <DollarSign size={18} color="#4ade80" />
                </div>
              </div>
              <div style={{ fontSize: 26, fontWeight: 700, color: '#4ade80', marginBottom: 4 }}>
                {fmt(summary.cashInflow)}
              </div>
              <div style={{ fontSize: 12, color: '#94a3b8' }}>
                Chuyển khoản ngân hàng & Tiền mặt đã thu
              </div>
            </div>

            {/* Card 3: Cấn trừ phi tiền mặt */}
            <div style={{
              background: 'linear-gradient(135deg, rgba(168,85,247,0.12), rgba(147,51,234,0.04))',
              border: '1px solid rgba(168,85,247,0.3)', borderRadius: 16, padding: '20px 22px'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                <span style={{ fontSize: 13, color: '#d8b4fe', fontWeight: 600 }}>CẤN TRỪ PHI TIỀN MẶT</span>
                <div style={{ background: 'rgba(168,85,247,0.2)', borderRadius: 8, padding: 6 }}>
                  <CreditCard size={18} color="#c084fc" />
                </div>
              </div>
              <div style={{ fontSize: 26, fontWeight: 700, color: '#c084fc', marginBottom: 4 }}>
                {fmt(summary.nonCashOffset)}
              </div>
              <div style={{ fontSize: 12, color: '#94a3b8' }}>
                Cấn trừ Tiền bảo lãnh (TBL) & Trừ dư nạp
              </div>
            </div>

            {/* Card 4: Chênh lệch chưa thu */}
            <div style={{
              background: summary.uncollectedGap > 0
                ? 'linear-gradient(135deg, rgba(239,68,68,0.12), rgba(220,38,38,0.04))'
                : 'linear-gradient(135deg, rgba(100,116,139,0.12), rgba(71,85,105,0.04))',
              border: `1px solid ${summary.uncollectedGap > 0 ? 'rgba(239,68,68,0.3)' : 'rgba(100,116,139,0.3)'}`,
              borderRadius: 16, padding: '20px 22px'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                <span style={{ fontSize: 13, color: summary.uncollectedGap > 0 ? '#fca5a5' : '#cbd5e1', fontWeight: 600 }}>
                  CHÊNH LỆCH CHƯA THU
                </span>
                <div style={{ background: summary.uncollectedGap > 0 ? 'rgba(239,68,68,0.2)' : 'rgba(100,116,139,0.2)', borderRadius: 8, padding: 6 }}>
                  <AlertTriangle size={18} color={summary.uncollectedGap > 0 ? '#f87171' : '#94a3b8'} />
                </div>
              </div>
              <div style={{ fontSize: 26, fontWeight: 700, color: summary.uncollectedGap > 0 ? '#f87171' : '#e2e8f0', marginBottom: 4 }}>
                {fmt(summary.uncollectedGap)}
              </div>
              <div style={{ fontSize: 12, color: '#94a3b8' }}>
                {summary.uncollectedGap > 0 ? 'Công nợ đọng cần thu hồi' : 'Dòng tiền đã cân bằng / thu vượt'}
              </div>
            </div>
          </div>

          {/* Sub-Tabs */}
          <div style={{ display: 'flex', borderBottom: '1px solid rgba(255,255,255,0.1)', marginBottom: 20 }}>
            <button
              onClick={() => setActiveTab('ledger')}
              style={{
                padding: '12px 20px', background: 'none', border: 'none', cursor: 'pointer',
                fontSize: 14, fontWeight: 600,
                color: activeTab === 'ledger' ? '#38bdf8' : '#94a3b8',
                borderBottom: activeTab === 'ledger' ? '2px solid #38bdf8' : '2px solid transparent'
              }}
            >
              📖 Sổ Cái Nhật Ký Biến Động (Financial Ledger)
            </button>
            <button
              onClick={() => setActiveTab('threeWay')}
              style={{
                padding: '12px 20px', background: 'none', border: 'none', cursor: 'pointer',
                fontSize: 14, fontWeight: 600,
                color: activeTab === 'threeWay' ? '#38bdf8' : '#94a3b8',
                borderBottom: activeTab === 'threeWay' ? '2px solid #38bdf8' : '2px solid transparent'
              }}
            >
              ⚖️ Đối Soát 3 Bên (Đơn Hàng ↔ Công Nợ ↔ Nguồn Tiền)
            </button>
          </div>

          {/* TAB 1: SỔ CÁI NHẬT KÝ BIẾN ĐỘNG */}
          {activeTab === 'ledger' && (
            <div style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.06)', borderRadius: 16, overflow: 'hidden' }}>
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13, textAlign: 'left' }}>
                  <thead>
                    <tr style={{ background: 'rgba(255,255,255,0.05)', color: '#94a3b8', borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
                      <th style={{ padding: '14px 16px' }}>Ngày ghi nhận</th>
                      <th style={{ padding: '14px 16px' }}>Mã chứng từ</th>
                      <th style={{ padding: '14px 16px' }}>Khách hàng (Đại lý)</th>
                      <th style={{ padding: '14px 16px' }}>Người mua</th>
                      <th style={{ padding: '14px 16px' }}>Nghiệp vụ / Hạng mục</th>
                      <th style={{ padding: '14px 16px', textAlign: 'right' }}>Doanh thu thuần</th>
                      <th style={{ padding: '14px 16px', textAlign: 'right' }}>Tiền thực thu</th>
                      <th style={{ padding: '14px 16px', textAlign: 'right' }}>Cấn trừ phi TM</th>
                      <th style={{ padding: '14px 16px', textAlign: 'right' }}>Biến động nợ</th>
                      <th style={{ padding: '14px 16px', textAlign: 'right' }}>Số dư nợ lũy kế</th>
                    </tr>
                  </thead>
                  <tbody>
                    {loading ? (
                      <tr>
                        <td colSpan={10} style={{ textAlign: 'center', padding: 40, color: '#94a3b8' }}>
                          Đang tải sổ cái đối soát...
                        </td>
                      </tr>
                    ) : ledgerPage.content.length === 0 ? (
                      <tr>
                        <td colSpan={10} style={{ textAlign: 'center', padding: 40, color: '#94a3b8' }}>
                          Chưa có phát sinh nào trong kỳ đối soát này. Nhấn nút <strong>Đồng bộ hồi tố</strong> nếu muốn nạp dữ liệu cũ.
                        </td>
                      </tr>
                    ) : (
                      ledgerPage.content.map(row => (
                        <tr key={row.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                          <td style={{ padding: '12px 16px', whiteSpace: 'nowrap' }}>{fmtDate(row.postingDate)}</td>
                          <td style={{ padding: '12px 16px', fontWeight: 600, color: '#38bdf8' }}>
                            <code>{row.refCode || `#${row.refId}`}</code>
                          </td>
                          <td style={{ padding: '12px 16px' }}>
                            <div style={{ fontWeight: 500 }}>{row.agencyName}</div>
                            <div style={{ fontSize: 11, color: '#64748b' }}>{row.agencyCode}</div>
                          </td>
                          <td style={{ padding: '12px 16px' }}>
                            <div>{row.customerName || '— (Chính KH)'}</div>
                            {row.customerCode && <div style={{ fontSize: 11, color: '#64748b' }}>{row.customerCode}</div>}
                          </td>
                          <td style={{ padding: '12px 16px' }}>
                            <span style={{
                              display: 'inline-block', padding: '3px 8px', borderRadius: 6, fontSize: 12, fontWeight: 500,
                              background: row.refType === 'ORDER' ? 'rgba(59,130,246,0.15)' :
                                          row.refType === 'DEBT_PAYMENT' ? 'rgba(34,197,94,0.15)' :
                                          row.refType === 'GUARANTEE_OFFSET' ? 'rgba(168,85,247,0.15)' : 'rgba(255,255,255,0.08)',
                              color: row.refType === 'ORDER' ? '#60a5fa' :
                                     row.refType === 'DEBT_PAYMENT' ? '#4ade80' :
                                     row.refType === 'GUARANTEE_OFFSET' ? '#c084fc' : '#e2e8f0'
                            }}>
                              {row.jobCategory}
                            </span>
                            {row.notes && <div style={{ fontSize: 11, color: '#94a3b8', marginTop: 2 }}>{row.notes}</div>}
                          </td>
                          <td style={{ padding: '12px 16px', textAlign: 'right', fontWeight: 600, color: row.netRevenueDelta > 0 ? '#60a5fa' : (row.netRevenueDelta < 0 ? '#f87171' : '#64748b') }}>
                            {row.netRevenueDelta !== 0 ? (row.netRevenueDelta > 0 ? `+${fmt(row.netRevenueDelta)}` : fmt(row.netRevenueDelta)) : '—'}
                          </td>
                          <td style={{ padding: '12px 16px', textAlign: 'right', fontWeight: 600, color: row.cashInflowDelta > 0 ? '#4ade80' : (row.cashInflowDelta < 0 ? '#f87171' : '#64748b') }}>
                            {row.cashInflowDelta !== 0 ? (row.cashInflowDelta > 0 ? `+${fmt(row.cashInflowDelta)}` : fmt(row.cashInflowDelta)) : '—'}
                          </td>
                          <td style={{ padding: '12px 16px', textAlign: 'right', fontWeight: 600, color: row.nonCashOffsetDelta > 0 ? '#c084fc' : '#64748b' }}>
                            {row.nonCashOffsetDelta > 0 ? `+${fmt(row.nonCashOffsetDelta)}` : '—'}
                          </td>
                          <td style={{ padding: '12px 16px', textAlign: 'right', fontWeight: 600, color: row.debtDelta > 0 ? '#f87171' : (row.debtDelta < 0 ? '#4ade80' : '#64748b') }}>
                            {row.debtDelta !== 0 ? (row.debtDelta > 0 ? `+${fmt(row.debtDelta)}` : fmt(row.debtDelta)) : '—'}
                          </td>
                          <td style={{ padding: '12px 16px', textAlign: 'right', fontWeight: 600, color: '#f1f5f9' }}>
                            {fmt(row.accumulatedDebtBalance)}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              {/* Pagination */}
              {ledgerPage.totalPages > 1 && (
                <div style={{ display: 'flex', justifyContent: 'flex-end', padding: '12px 16px', gap: 8, borderTop: '1px solid rgba(255,255,255,0.08)' }}>
                  <button
                    disabled={ledgerPage.number === 0}
                    onClick={() => setLedgerPage(p => ({ ...p, number: p.number - 1 }))}
                    style={{ padding: '6px 12px', borderRadius: 6, background: 'rgba(255,255,255,0.05)', color: '#fff', border: 'none', cursor: 'pointer' }}
                  >
                    Trước
                  </button>
                  <span style={{ fontSize: 13, color: '#94a3b8', alignSelf: 'center' }}>
                    Trang {ledgerPage.number + 1} / {ledgerPage.totalPages}
                  </span>
                  <button
                    disabled={ledgerPage.number >= ledgerPage.totalPages - 1}
                    onClick={() => setLedgerPage(p => ({ ...p, number: p.number + 1 }))}
                    style={{ padding: '6px 12px', borderRadius: 6, background: 'rgba(255,255,255,0.05)', color: '#fff', border: 'none', cursor: 'pointer' }}
                  >
                    Sau
                  </button>
                </div>
              )}
            </div>
          )}

          {/* TAB 2: ĐỐI SOÁT 3 BÊN */}
          {activeTab === 'threeWay' && (
            <div>
              {/* Filter controls */}
              <div style={{ display: 'flex', gap: 12, marginBottom: 16, flexWrap: 'wrap', alignItems: 'center' }}>
                <div style={{ position: 'relative', flex: '1', minWidth: 260 }}>
                  <Search size={16} style={{ position: 'absolute', left: 12, top: 12, color: '#64748b' }} />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={e => setSearchQuery(e.target.value)}
                    placeholder="Tìm theo Mã nợ, Mã ĐH, Khách hàng, Người mua..."
                    style={{
                      width: '100%', padding: '10px 14px 10px 38px', borderRadius: 8,
                      background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.15)',
                      color: '#fff', fontSize: 13, outline: 'none'
                    }}
                  />
                </div>

                <div style={{ display: 'flex', gap: 8 }}>
                  {['ALL', 'MATCHED', 'PARTIAL', 'UNPAID'].map(st => (
                    <button
                      key={st}
                      onClick={() => setThreeWayStatusFilter(st)}
                      style={{
                        padding: '8px 14px', borderRadius: 8, border: 'none', cursor: 'pointer',
                        fontSize: 12, fontWeight: 600,
                        background: threeWayStatusFilter === st ? '#2563eb' : 'rgba(255,255,255,0.06)',
                        color: threeWayStatusFilter === st ? '#fff' : '#94a3b8'
                      }}
                    >
                      {st === 'ALL' ? 'Tất cả' :
                       st === 'MATCHED' ? '✅ Khớp 100%' :
                       st === 'PARTIAL' ? '⚠️ Thu một phần' : '❌ Chưa thu'}
                    </button>
                  ))}
                </div>
              </div>

              {/* Three Way Table */}
              <div style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.06)', borderRadius: 16, overflow: 'hidden' }}>
                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13, textAlign: 'left' }}>
                    <thead>
                      <tr style={{ background: 'rgba(255,255,255,0.05)', color: '#94a3b8', borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
                        <th style={{ padding: '14px 16px' }}>Mã nợ / Đơn hàng</th>
                        <th style={{ padding: '14px 16px' }}>Khách hàng & Người mua</th>
                        <th style={{ padding: '14px 16px', textAlign: 'right' }}>Giá trị nợ</th>
                        <th style={{ padding: '14px 16px', textAlign: 'right' }}>Đã thu (CK/TM)</th>
                        <th style={{ padding: '14px 16px', textAlign: 'right' }}>Cấn trừ TBL</th>
                        <th style={{ padding: '14px 16px', textAlign: 'right' }}>Còn phải thu</th>
                        <th style={{ padding: '14px 16px' }}>Nguồn tiền chi tiết (Allocations)</th>
                        <th style={{ padding: '14px 16px', textAlign: 'center' }}>Trạng thái</th>
                      </tr>
                    </thead>
                    <tbody>
                      {loading ? (
                        <tr>
                          <td colSpan={8} style={{ textAlign: 'center', padding: 40, color: '#94a3b8' }}>
                            Đang kiểm tra đối soát 3 bên...
                          </td>
                        </tr>
                      ) : filteredThreeWay.length === 0 ? (
                        <tr>
                          <td colSpan={8} style={{ textAlign: 'center', padding: 40, color: '#94a3b8' }}>
                            Không có khoản nợ nào phù hợp với bộ lọc
                          </td>
                        </tr>
                      ) : (
                        filteredThreeWay.map(item => (
                          <tr key={item.debtId} style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                            <td style={{ padding: '12px 16px' }}>
                              <div style={{ fontWeight: 600, color: '#38bdf8' }}>{item.debtCode}</div>
                              {item.orderId ? (
                                <div style={{ fontSize: 11, color: '#94a3b8' }}>Đơn hàng #{item.orderId}</div>
                              ) : (
                                <div style={{ fontSize: 11, color: '#64748b' }}>Phát sinh ngoài đơn</div>
                              )}
                            </td>
                            <td style={{ padding: '12px 16px' }}>
                              <div style={{ fontWeight: 500 }}>{item.agencyName}</div>
                              {item.customerName && (
                                <div style={{ fontSize: 11, color: '#94a3b8' }}>NM: {item.customerName}</div>
                              )}
                            </td>
                            <td style={{ padding: '12px 16px', textAlign: 'right', fontWeight: 600 }}>
                              {fmt(item.debtValue)}
                            </td>
                            <td style={{ padding: '12px 16px', textAlign: 'right', fontWeight: 600, color: '#4ade80' }}>
                              {fmt(item.paidValue)}
                            </td>
                            <td style={{ padding: '12px 16px', textAlign: 'right', fontWeight: 600, color: '#c084fc' }}>
                              {fmt(item.guaranteeOffsetValue)}
                            </td>
                            <td style={{ padding: '12px 16px', textAlign: 'right', fontWeight: 700, color: item.remainingToCollect > 0 ? '#f87171' : '#4ade80' }}>
                              {fmt(item.remainingToCollect)}
                            </td>
                            <td style={{ padding: '12px 16px' }}>
                              {item.allocations && item.allocations.length > 0 ? (
                                <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                                  {item.allocations.map((a: any) => (
                                    <div key={a.id} style={{ fontSize: 11, background: 'rgba(255,255,255,0.04)', padding: '2px 6px', borderRadius: 4 }}>
                                      <span style={{ color: a.paymentSourceType === 'GUARANTEE_OFFSET' ? '#c084fc' : '#4ade80', fontWeight: 600 }}>
                                        {fmt(a.allocatedAmount)}
                                      </span>
                                      {' '} qua {a.paymentSourceType === 'BANK_TRANSFER' ? `CK (${a.bankName || 'Ngân hàng'})` :
                                               a.paymentSourceType === 'CASH' ? 'Tiền mặt' :
                                               a.paymentSourceType === 'GUARANTEE_OFFSET' ? 'Cấn trừ TBL' : a.paymentSourceType}
                                      {a.bankReferenceCode && ` - Ref: ${a.bankReferenceCode}`}
                                    </div>
                                  ))}
                                </div>
                              ) : (
                                <span style={{ fontSize: 11, color: '#64748b' }}>
                                  {item.paidValue > 0 || item.guaranteeOffsetValue > 0 ? 'Thanh toán trực tiếp' : 'Chưa có phân bổ'}
                                </span>
                              )}
                            </td>
                            <td style={{ padding: '12px 16px', textAlign: 'center' }}>
                              <span style={{
                                padding: '4px 10px', borderRadius: 8, fontSize: 11, fontWeight: 600,
                                background: item.reconciliationStatus === 'MATCHED' ? 'rgba(34,197,94,0.15)' :
                                            item.reconciliationStatus === 'PARTIAL' ? 'rgba(234,179,8,0.15)' : 'rgba(239,68,68,0.15)',
                                color: item.reconciliationStatus === 'MATCHED' ? '#4ade80' :
                                       item.reconciliationStatus === 'PARTIAL' ? '#facc15' : '#f87171'
                              }}>
                                {item.reconciliationStatus === 'MATCHED' ? 'Đã khớp' :
                                 item.reconciliationStatus === 'PARTIAL' ? 'Thu một phần' : 'Chưa thu'}
                              </span>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

        </div>
      </Main>
    </div>
  );
}
