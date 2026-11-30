'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { guaranteeDepositApi, GuaranteeTransactionDTO } from '@/modules/credit/creditApi';
import GlassCard from '@/components/ui/GlassCard';
import Badge from '@/components/ui/Badge';
import { Search, ShieldCheck, ArrowDownRight, ArrowUpRight, Filter, RefreshCw } from 'lucide-react';

interface AgencyGuaranteeTabProps {
  agencyId: number;
  agencyType: string;
}

export default function AgencyGuaranteeTab({ agencyId, agencyType }: AgencyGuaranteeTabProps) {
  const [transactions, setTransactions] = useState<GuaranteeTransactionDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [jobFilter, setJobFilter] = useState('');

  const isRetail = agencyType === 'RETAIL';

  const loadData = async () => {
    setLoading(true);
    try {
      const data = await guaranteeDepositApi.getAll(agencyId);
      setTransactions(data || []);
    } catch (err) {
      console.error('Error fetching guarantee transactions:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (agencyId) {
      loadData();
    }
  }, [agencyId]);

  // Calculations
  const confirmedList = useMemo(
    () => transactions.filter(t => t.status === 'CONFIRMED'),
    [transactions]
  );

  const totalDeposited = useMemo(() => {
    return confirmedList
      .filter(t => t.jobCategory === 'DEPOSIT')
      .reduce((sum, t) => sum + (Number(t.amount) || 0), 0);
  }, [confirmedList]);

  const currentBalance = useMemo(() => {
    return confirmedList.reduce((bal, t) => {
      const amt = Number(t.amount) || 0;
      if (t.transactionType === 'INCREASE_TBL') {
        return bal + amt;
      } else {
        return bal - amt;
      }
    }, 0);
  }, [confirmedList]);

  const filteredTransactions = useMemo(() => {
    const q = search.trim().toLowerCase();
    return transactions.filter(t => {
      if (typeFilter && t.transactionType !== typeFilter) return false;
      if (jobFilter && t.jobCategory !== jobFilter) return false;
      if (!q) return true;
      const codeMatch = (t.transactionCode || '').toLowerCase().includes(q);
      const noteMatch = (t.content || '').toLowerCase().includes(q);
      const debtMatch = (t.debtCode || '').toLowerCase().includes(q);
      const custMatch = (t.customerName || '').toLowerCase().includes(q);
      return codeMatch || noteMatch || debtMatch || custMatch;
    });
  }, [transactions, search, typeFilter, jobFilter]);

  const getJobLabel = (job: string) => {
    switch (job) {
      case 'DEPOSIT': return 'Nộp TBL';
      case 'RESTORE': return 'Khôi phục TBL';
      case 'ADJUST_DECREASE': return 'Điều chỉnh giảm TBL';
      case 'REFUND': return 'Chi trả lại TBL';
      case 'OFFSET': return 'Cấn trừ TBL';
      default: return job;
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Thẻ Thống kê Tổng quan TBL */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 16 }}>
        <GlassCard style={{ padding: 20, opacity: isRetail ? 0.6 : 1 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 8 }}>
            <div style={{
              width: 40, height: 40, borderRadius: 10,
              background: 'rgba(56, 189, 248, 0.15)',
              display: 'flex', alignItems: 'center', justifyContent: 'center'
            }}>
              <ShieldCheck size={22} color="#38bdf8" />
            </div>
            <div>
              <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Tiền bảo lãnh đã nộp</div>
              <div style={{ fontSize: '1.4rem', fontWeight: 700, color: '#38bdf8' }}>
                {totalDeposited.toLocaleString('vi-VN')}đ
              </div>
            </div>
          </div>
          {isRetail && (
            <div style={{ fontSize: '0.75rem', color: '#f59e0b', fontStyle: 'italic' }}>
              * Khách bán Lẻ: Không áp dụng bảo lãnh (hiển thị mờ)
            </div>
          )}
        </GlassCard>

        <GlassCard style={{ padding: 20, opacity: isRetail ? 0.6 : 1 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 8 }}>
            <div style={{
              width: 40, height: 40, borderRadius: 10,
              background: currentBalance > 0 ? 'rgba(52, 211, 153, 0.15)' : 'rgba(239, 68, 68, 0.15)',
              display: 'flex', alignItems: 'center', justifyContent: 'center'
            }}>
              <ShieldCheck size={22} color={currentBalance > 0 ? '#34d399' : '#ef4444'} />
            </div>
            <div>
              <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Số dư Tiền bảo lãnh (hiện có)</div>
              <div style={{ fontSize: '1.4rem', fontWeight: 700, color: currentBalance > 0 ? '#34d399' : '#ef4444' }}>
                {currentBalance.toLocaleString('vi-VN')}đ
              </div>
            </div>
          </div>
          {isRetail && (
            <div style={{ fontSize: '0.75rem', color: '#f59e0b', fontStyle: 'italic' }}>
              * Số dư TBL không được dùng cấn trừ công nợ khách bán lẻ
            </div>
          )}
        </GlassCard>
      </div>

      {/* Thanh bộ lọc */}
      <GlassCard style={{ padding: 18 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', gap: 10, flex: 1, minWidth: 260, position: 'relative' }}>
            <Search size={16} style={{ position: 'absolute', left: 12, top: 12, color: 'var(--text-muted)' }} />
            <input
              className="form-input"
              style={{ paddingLeft: 36, width: '100%' }}
              placeholder="Tìm theo mã giao dịch, chứng từ, người mua, ghi chú..."
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>

          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <select
              className="form-input"
              style={{ width: 170 }}
              value={typeFilter}
              onChange={e => setTypeFilter(e.target.value)}
            >
              <option value="">Tất cả loại GD</option>
              <option value="INCREASE_TBL">Tăng TBL</option>
              <option value="DECREASE_TBL">Giảm TBL</option>
            </select>

            <select
              className="form-input"
              style={{ width: 190 }}
              value={jobFilter}
              onChange={e => setJobFilter(e.target.value)}
            >
              <option value="">Tất cả HM công việc</option>
              <option value="DEPOSIT">Nộp TBL</option>
              <option value="RESTORE">Khôi phục TBL</option>
              <option value="ADJUST_DECREASE">Điều chỉnh giảm</option>
              <option value="REFUND">Chi trả lại TBL</option>
              <option value="OFFSET">Cấn trừ nợ</option>
            </select>

            <button type="button" className="btn-secondary" onClick={loadData} title="Tải lại">
              <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
            </button>
          </div>
        </div>
      </GlassCard>

      {/* Bảng Danh sách Tăng/Giảm Tiền bảo lãnh */}
      <GlassCard style={{ padding: 20 }}>
        <h4 style={{ margin: '0 0 16px 0', fontSize: '1.05rem', color: 'var(--accent-light)' }}>
          Lịch sử Biến động Tiền bảo lãnh ({filteredTransactions.length})
        </h4>

        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.86rem' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border)', textAlign: 'left', color: 'var(--text-muted)' }}>
                <th style={{ padding: 10 }}>STT</th>
                <th style={{ padding: 10 }}>Ngày ghi nhận</th>
                <th style={{ padding: 10 }}>Mã GD</th>
                <th style={{ padding: 10 }}>Người mua liên quan</th>
                <th style={{ padding: 10 }}>Loại GD</th>
                <th style={{ padding: 10 }}>HM công việc</th>
                <th style={{ padding: 10, textAlign: 'right' }}>Giá trị</th>
                <th style={{ padding: 10, textAlign: 'center' }}>Trạng thái</th>
                <th style={{ padding: 10 }}>Nội dung / Ghi chú</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={9} style={{ textAlign: 'center', padding: 36, color: 'var(--text-muted)' }}>
                    Đang tải lịch sử tiền bảo lãnh...
                  </td>
                </tr>
              ) : filteredTransactions.length === 0 ? (
                <tr>
                  <td colSpan={9} style={{ textAlign: 'center', padding: 36, color: 'var(--text-muted)' }}>
                    Chưa có giao dịch tiền bảo lãnh nào cho khách hàng này.
                  </td>
                </tr>
              ) : (
                filteredTransactions.map((t, idx) => {
                  const isInc = t.transactionType === 'INCREASE_TBL';
                  return (
                    <tr
                      key={t.id}
                      style={{
                        borderBottom: '1px solid rgba(255,255,255,0.05)',
                        transition: 'background 0.2s',
                      }}
                      className="hover:bg-white/5"
                    >
                      <td style={{ padding: 10, color: 'var(--text-muted)' }}>{idx + 1}</td>
                      <td style={{ padding: 10, whiteSpace: 'nowrap' }}>
                        {t.createdAt ? new Date(t.createdAt).toLocaleString('vi-VN') : '—'}
                      </td>
                      <td style={{ padding: 10, fontWeight: 600 }}>{t.transactionCode || `#${t.id}`}</td>
                      <td style={{ padding: 10 }}>
                        {t.customerName ? (
                          <div>
                            <span style={{ fontWeight: 600 }}>{t.customerName}</span>
                            {t.customerId && (
                              <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginLeft: 4 }}>
                                (#{t.customerId})
                              </span>
                            )}
                          </div>
                        ) : (
                          <span style={{ color: 'var(--text-muted)' }}>Chính khách hàng (Tôi mua)</span>
                        )}
                      </td>
                      <td style={{ padding: 10 }}>
                        {isInc ? (
                          <span style={{ color: '#34d399', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                            <ArrowUpRight size={14} /> TĂNG TBL
                          </span>
                        ) : (
                          <span style={{ color: '#f87171', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                            <ArrowDownRight size={14} /> GIẢM TBL
                          </span>
                        )}
                      </td>
                      <td style={{ padding: 10 }}>
                        <span style={{
                          padding: '2px 8px', borderRadius: 6, fontSize: '0.78rem',
                          background: t.jobCategory === 'DEPOSIT' ? 'rgba(56, 189, 248, 0.15)'
                            : t.jobCategory === 'RESTORE' ? 'rgba(52, 211, 153, 0.15)'
                            : t.jobCategory === 'OFFSET' ? 'rgba(239, 68, 68, 0.15)'
                            : 'rgba(245, 158, 11, 0.15)',
                          color: t.jobCategory === 'DEPOSIT' ? '#38bdf8'
                            : t.jobCategory === 'RESTORE' ? '#34d399'
                            : t.jobCategory === 'OFFSET' ? '#f87171'
                            : '#f59e0b',
                          fontWeight: 600,
                        }}>
                          {getJobLabel(t.jobCategory)}
                        </span>
                      </td>
                      <td style={{
                        padding: 10, textAlign: 'right', fontWeight: 700,
                        color: isInc ? '#34d399' : '#f87171'
                      }}>
                        {isInc ? '+' : '-'}{Number(t.amount || 0).toLocaleString('vi-VN')}đ
                      </td>
                      <td style={{ padding: 10, textAlign: 'center' }}>
                        {t.status === 'CONFIRMED' ? (
                          <Badge label="Đã xác nhận" type="success" style={{ fontSize: '0.75rem' }} />
                        ) : t.status === 'REJECTED' ? (
                          <Badge label="Từ chối" type="error" style={{ fontSize: '0.75rem' }} />
                        ) : (
                          <Badge label="Bản nháp" type="warning" style={{ fontSize: '0.75rem' }} />
                        )}
                      </td>
                      <td style={{ padding: 10, color: 'var(--text-secondary)', maxWidth: 260 }}>
                        {t.content || '—'}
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
  );
}
