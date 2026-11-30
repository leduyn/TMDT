'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import Navbar from '@/components/Navbar';
import Main from '@/components/Main';
import PageHeader from '@/components/ui/PageHeader';
import SearchableSelect, { SearchableSelectOption } from '@/components/ui/SearchableSelect';
import Badge from '@/components/ui/Badge';
import {
  customerCreditSettingApi,
  agencyApi,
  CustomerCreditSettingDTO,
  CustomerCreditSettingRequest,
  CreditSettingStatus,
  AgencyDTO,
} from '@/lib/api';
import {
  Plus,
  Check,
  X,
  Trash2,
  Upload,
  Search,
  Filter,
  FileSpreadsheet,
  Edit2,
  Calendar,
  AlertCircle,
  FileText
} from 'lucide-react';

const fmt = (n?: number | null) =>
  new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(n ?? 0);

const fmtDate = (s?: string) =>
  s ? new Date(s).toLocaleString('vi-VN') : '—';

export default function CreditSettingsPage() {
  const [settings, setSettings] = useState<CustomerCreditSettingDTO[]>([]);
  const [agencies, setAgencies] = useState<AgencyDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [selectedIds, setSelectedIds] = useState<number[]>([]);

  // Modal states
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [createTab, setCreateTab] = useState<'MANUAL' | 'EXCEL'>('MANUAL');
  const [editSetting, setEditSetting] = useState<CustomerCreditSettingDTO | null>(null);

  // Form states
  const [formAgencyId, setFormAgencyId] = useState<string>('');
  const [formCreditLimit, setFormCreditLimit] = useState<string>('0');
  const [formDebtTermDays, setFormDebtTermDays] = useState<string>('0');
  const [formEffectiveFrom, setFormEffectiveFrom] = useState<string>('');
  const [formNote, setFormNote] = useState<string>('');
  const [importFile, setImportFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  const agencyOptions: SearchableSelectOption[] = useMemo(() => {
    return agencies.map(a => ({
      value: String(a.id),
      label: `${a.code || 'KH' + a.id} - ${a.name}`,
      subLabel: a.type === 'WHOLESALE' ? 'Khách bán Sỉ' : 'Khách bán Lẻ',
    }));
  }, [agencies]);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [settingsData, agenciesData] = await Promise.all([
        customerCreditSettingApi.getAll(),
        agencyApi.getAll().catch(() => []),
      ]);
      setSettings(settingsData);
      setAgencies(agenciesData);
    } catch (err: any) {
      setMessage({ text: err.message || 'Lỗi tải dữ liệu thiết lập công nợ', type: 'error' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Set default datetime to now (YYYY-MM-DDTHH:mm)
  const getNowLocalDateTime = () => {
    const d = new Date(Date.now() - new Date().getTimezoneOffset() * 60000);
    return d.toISOString().slice(0, 16);
  };

  const openCreateModal = () => {
    setFormAgencyId('');
    setFormCreditLimit('0');
    setFormDebtTermDays('0');
    setFormEffectiveFrom(getNowLocalDateTime());
    setFormNote('');
    setImportFile(null);
    setCreateTab('MANUAL');
    setCreateModalOpen(true);
  };

  const openEditModal = (s: CustomerCreditSettingDTO) => {
    if (s.status !== 'DRAFT') {
      alert('Chỉ được điều chỉnh thiết lập ở trạng thái Nháp');
      return;
    }
    setEditSetting(s);
    setFormCreditLimit(String(s.creditLimit));
    setFormDebtTermDays(String(s.debtTermDays));
    setFormEffectiveFrom(s.effectiveFrom ? s.effectiveFrom.slice(0, 16) : getNowLocalDateTime());
    setFormNote(s.note || '');
  };

  const handleCreateManual = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formAgencyId) {
      alert('Vui lòng chọn Khách hàng');
      return;
    }
    const khn = parseInt(formDebtTermDays, 10);
    const hmn = parseFloat(formCreditLimit);
    if (isNaN(khn) || khn < 0) {
      alert('Kỳ hạn nợ phải >= 0');
      return;
    }
    if (isNaN(hmn) || hmn < 0) {
      alert('Hạn mức nợ phải >= 0');
      return;
    }
    // Ràng buộc: nếu KHN = 0 thì HMN = 0 [BR-CN-TL-003]
    if (khn === 0 && hmn > 0) {
      alert('Kỳ hạn nợ = 0 thì Hạn mức nợ bắt buộc phải bằng 0');
      return;
    }

    setSubmitting(true);
    try {
      await customerCreditSettingApi.createDraft({
        agencyId: Number(formAgencyId),
        creditLimit: khn === 0 ? 0 : hmn,
        debtTermDays: khn,
        effectiveFrom: formEffectiveFrom.length === 16 ? `${formEffectiveFrom}:00` : formEffectiveFrom,
        note: formNote.trim() || undefined,
      });
      setMessage({ text: 'Tạo mới thiết lập công nợ (Nháp) thành công', type: 'success' });
      setCreateModalOpen(false);
      loadData();
    } catch (err: any) {
      alert('Tạo thiết lập thất bại: ' + err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleImportExcel = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!importFile) {
      alert('Vui lòng chọn file Excel (.xlsx)');
      return;
    }

    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('file', importFile);
      if (formEffectiveFrom) {
        formData.append('effectiveFrom', formEffectiveFrom.length === 16 ? `${formEffectiveFrom}:00` : formEffectiveFrom);
      }
      if (formNote) {
        formData.append('note', formNote.trim());
      }

      const res = await customerCreditSettingApi.importExcel(formData);
      setMessage({ text: `Import thành công ${res.length} dòng thiết lập công nợ (Nháp)`, type: 'success' });
      setCreateModalOpen(false);
      loadData();
    } catch (err: any) {
      alert('Import file thất bại: ' + err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editSetting) return;
    const khn = parseInt(formDebtTermDays, 10);
    const hmn = parseFloat(formCreditLimit);
    if (khn === 0 && hmn > 0) {
      alert('Kỳ hạn nợ = 0 thì Hạn mức nợ bắt buộc phải bằng 0');
      return;
    }

    setSubmitting(true);
    try {
      await customerCreditSettingApi.updateDraft(editSetting.id, {
        agencyId: editSetting.agencyId,
        creditLimit: khn === 0 ? 0 : hmn,
        debtTermDays: khn,
        effectiveFrom: formEffectiveFrom.length === 16 ? `${formEffectiveFrom}:00` : formEffectiveFrom,
        note: formNote.trim() || undefined,
      });
      setMessage({ text: 'Cập nhật thiết lập thành công', type: 'success' });
      setEditSetting(null);
      loadData();
    } catch (err: any) {
      alert('Cập nhật thất bại: ' + err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleApprove = async () => {
    const drafts = settings.filter(s => selectedIds.includes(s.id) && s.status === 'DRAFT');
    if (drafts.length === 0) {
      alert('Vui lòng chọn ít nhất 1 thiết lập ở trạng thái Nháp để duyệt');
      return;
    }
    if (!confirm(`Bạn có chắc chắn muốn Duyệt ${drafts.length} thiết lập đã chọn?`)) return;

    try {
      await customerCreditSettingApi.approve(drafts.map(d => d.id));
      setMessage({ text: `Đã duyệt thành công ${drafts.length} thiết lập công nợ`, type: 'success' });
      setSelectedIds([]);
      loadData();
    } catch (err: any) {
      alert('Duyệt thất bại: ' + err.message);
    }
  };

  const handleCancel = async () => {
    const pendings = settings.filter(s => selectedIds.includes(s.id) && s.status === 'PENDING_EFFECTIVE');
    if (pendings.length === 0) {
      alert('Vui lòng chọn ít nhất 1 thiết lập ở trạng thái Chờ áp dụng để hủy');
      return;
    }
    if (!confirm(`Bạn có chắc chắn muốn Hủy ${pendings.length} thiết lập Chờ áp dụng đã chọn?`)) return;

    try {
      await customerCreditSettingApi.cancel(pendings.map(p => p.id));
      setMessage({ text: `Đã hủy ${pendings.length} thiết lập công nợ`, type: 'success' });
      setSelectedIds([]);
      loadData();
    } catch (err: any) {
      alert('Hủy thất bại: ' + err.message);
    }
  };

  const handleDelete = async () => {
    const drafts = settings.filter(s => selectedIds.includes(s.id) && s.status === 'DRAFT');
    if (drafts.length === 0) {
      alert('Chỉ có thể Xóa các thiết lập ở trạng thái Nháp');
      return;
    }
    if (!confirm(`Bạn có chắc chắn muốn Xóa vĩnh viễn ${drafts.length} thiết lập Nháp đã chọn?`)) return;

    try {
      await customerCreditSettingApi.delete(drafts.map(d => d.id));
      setMessage({ text: `Đã xóa ${drafts.length} thiết lập Nháp`, type: 'success' });
      setSelectedIds([]);
      loadData();
    } catch (err: any) {
      alert('Xóa thất bại: ' + err.message);
    }
  };

  const toggleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedIds(filteredSettings.map(s => s.id));
    } else {
      setSelectedIds([]);
    }
  };

  const toggleSelect = (id: number) => {
    setSelectedIds(prev => prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]);
  };

  // Filtered settings
  const filteredSettings = useMemo(() => {
    return settings.filter(s => {
      if (statusFilter !== 'ALL' && s.status !== statusFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const code = (s.agencyCode || '').toLowerCase();
        const name = (s.agencyName || '').toLowerCase();
        const note = (s.note || '').toLowerCase();
        return code.includes(q) || name.includes(q) || note.includes(q);
      }
      return true;
    });
  }, [settings, statusFilter, searchQuery]);

  const renderStatusBadge = (st: CreditSettingStatus) => {
    switch (st) {
      case 'DRAFT':
        return <span style={{ padding: '3px 8px', borderRadius: 6, background: 'rgba(148, 163, 184, 0.15)', color: '#94a3b8', fontWeight: 600, fontSize: '0.8rem' }}>Nháp</span>;
      case 'PENDING_EFFECTIVE':
        return <span style={{ padding: '3px 8px', borderRadius: 6, background: 'rgba(234, 179, 8, 0.15)', color: '#eab308', fontWeight: 600, fontSize: '0.8rem' }}>Chờ áp dụng</span>;
      case 'ACTIVE':
        return <span style={{ padding: '3px 8px', borderRadius: 6, background: 'rgba(34, 197, 94, 0.15)', color: '#22c55e', fontWeight: 600, fontSize: '0.8rem' }}>Đang áp dụng</span>;
      case 'INACTIVE':
        return <span style={{ padding: '3px 8px', borderRadius: 6, background: 'rgba(100, 116, 139, 0.15)', color: '#64748b', fontWeight: 600, fontSize: '0.8rem' }}>Ngưng áp dụng</span>;
      case 'CANCELLED':
        return <span style={{ padding: '3px 8px', borderRadius: 6, background: 'rgba(239, 68, 68, 0.15)', color: '#ef4444', fontWeight: 600, fontSize: '0.8rem' }}>Hủy</span>;
      default:
        return st;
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
                Thiết lập Công nợ Khách hàng
              </h1>
              <p style={{ margin: '4px 0 0', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                Quản lý Hạn mức nợ (HMN) và Kỳ hạn nợ (KHN) theo từng đối tượng khách hàng (Nhận từ Bravo / Tạo mới)
              </p>
            </div>

            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <button type="button" className="btn-primary" onClick={openCreateModal}>
                <Plus size={16} /> Tạo mới
              </button>
              <button
                type="button"
                className="btn-secondary"
                onClick={handleApprove}
                disabled={selectedIds.length === 0}
                style={{ color: '#22c55e', borderColor: 'rgba(34, 197, 94, 0.3)' }}
              >
                <Check size={16} /> Duyệt ({selectedIds.length})
              </button>
              <button
                type="button"
                className="btn-secondary"
                onClick={handleCancel}
                disabled={selectedIds.length === 0}
                style={{ color: '#eab308', borderColor: 'rgba(234, 179, 8, 0.3)' }}
              >
                <X size={16} /> Hủy ({selectedIds.length})
              </button>
              <button
                type="button"
                className="btn-secondary"
                onClick={handleDelete}
                disabled={selectedIds.length === 0}
                style={{ color: '#ef4444', borderColor: 'rgba(239, 68, 68, 0.3)' }}
              >
                <Trash2 size={16} /> Xóa ({selectedIds.length})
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
                placeholder="Tìm theo Mã KH, Tên KH, Ghi chú..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
              />
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Filter size={16} color="var(--text-muted)" />
              <select
                className="form-input"
                value={statusFilter}
                onChange={e => setStatusFilter(e.target.value)}
                style={{ minWidth: 160 }}
              >
                <option value="ALL">Tất cả trạng thái</option>
                <option value="DRAFT">Nháp</option>
                <option value="PENDING_EFFECTIVE">Chờ áp dụng</option>
                <option value="ACTIVE">Đang áp dụng</option>
                <option value="INACTIVE">Ngưng áp dụng</option>
                <option value="CANCELLED">Hủy</option>
              </select>
            </div>
          </div>

          {/* Table */}
          <div className="glass-card" style={{ padding: 0, overflow: 'hidden' }}>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.86rem' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border)', background: 'rgba(255,255,255,0.02)', textAlign: 'left', color: 'var(--text-muted)' }}>
                    <th style={{ padding: '12px 14px', width: 40, textAlign: 'center' }}>
                      <input
                        type="checkbox"
                        checked={filteredSettings.length > 0 && selectedIds.length === filteredSettings.length}
                        onChange={e => toggleSelectAll(e.target.checked)}
                      />
                    </th>
                    <th style={{ padding: '12px 14px' }}>Mã KH</th>
                    <th style={{ padding: '12px 14px' }}>Tên Khách hàng</th>
                    <th style={{ padding: '12px 14px', textAlign: 'right' }}>Hạn mức nợ (HMN)</th>
                    <th style={{ padding: '12px 14px', textAlign: 'center' }}>Kỳ hạn nợ (KHN)</th>
                    <th style={{ padding: '12px 14px' }}>Ngày áp dụng</th>
                    <th style={{ padding: '12px 14px' }}>Ngày kết thúc</th>
                    <th style={{ padding: '12px 14px' }}>Ghi chú</th>
                    <th style={{ padding: '12px 14px', textAlign: 'center' }}>Trạng thái</th>
                    <th style={{ padding: '12px 14px' }}>Người / Ngày cập nhật</th>
                    <th style={{ padding: '12px 14px', textAlign: 'center' }}>Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan={11} style={{ padding: 32, textAlign: 'center', color: 'var(--text-muted)' }}>
                        Đang tải danh sách thiết lập công nợ...
                      </td>
                    </tr>
                  ) : filteredSettings.length === 0 ? (
                    <tr>
                      <td colSpan={11} style={{ padding: 32, textAlign: 'center', color: 'var(--text-muted)' }}>
                        Chưa có thiết lập công nợ nào phù hợp bộ lọc.
                      </td>
                    </tr>
                  ) : (
                    filteredSettings.map(s => {
                      const isSelected = selectedIds.includes(s.id);
                      return (
                        <tr
                          key={s.id}
                          style={{
                            borderBottom: '1px solid var(--border)',
                            background: isSelected ? 'rgba(59, 130, 246, 0.08)' : 'transparent',
                          }}
                        >
                          <td style={{ padding: '12px 14px', textAlign: 'center' }}>
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onChange={() => toggleSelect(s.id)}
                            />
                          </td>
                          <td style={{ padding: '12px 14px', fontWeight: 600 }}>{s.agencyCode || `KH#${s.agencyId}`}</td>
                          <td style={{ padding: '12px 14px', fontWeight: 600 }}>{s.agencyName || '—'}</td>
                          <td style={{ padding: '12px 14px', textAlign: 'right', fontWeight: 700, color: s.creditLimit > 0 ? '#38bdf8' : 'var(--text-muted)' }}>
                            {fmt(s.creditLimit)}
                          </td>
                          <td style={{ padding: '12px 14px', textAlign: 'center' }}>
                            <span style={{ fontWeight: 600, color: s.debtTermDays > 0 ? '#a78bfa' : '#f87171' }}>
                              {s.debtTermDays} ngày
                            </span>
                          </td>
                          <td style={{ padding: '12px 14px', color: 'var(--text-secondary)' }}>{fmtDate(s.effectiveFrom)}</td>
                          <td style={{ padding: '12px 14px', color: 'var(--text-muted)' }}>{fmtDate(s.effectiveTo)}</td>
                          <td style={{ padding: '12px 14px', color: 'var(--text-muted)', maxWidth: 180 }}>{s.note || '—'}</td>
                          <td style={{ padding: '12px 14px', textAlign: 'center' }}>{renderStatusBadge(s.status)}</td>
                          <td style={{ padding: '12px 14px', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                            <div>{s.updatedBy || s.createdBy || 'SYSTEM'}</div>
                            <div>{fmtDate(s.updatedAt || s.createdAt)}</div>
                          </td>
                          <td style={{ padding: '12px 14px', textAlign: 'center' }}>
                            {s.status === 'DRAFT' ? (
                              <button
                                type="button"
                                className="icon-btn"
                                title="Chỉnh sửa bản nháp"
                                onClick={() => openEditModal(s)}
                              >
                                <Edit2 size={16} color="#38bdf8" />
                              </button>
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

        {/* Modal Tạo mới */}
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
                maxWidth: 680,
                maxHeight: '90vh',
                overflowY: 'auto',
                padding: 24,
                borderRadius: 16,
                background: 'var(--bg-card)',
                border: '1px solid var(--border)',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                <h3 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 800 }}>Tạo mới Thiết lập Công nợ Khách hàng</h3>
                <button type="button" className="icon-btn" onClick={() => setCreateModalOpen(false)}>
                  <X size={20} />
                </button>
              </div>

              {/* Tabs */}
              <div style={{ display: 'flex', gap: 8, marginBottom: 20 }}>
                <button
                  type="button"
                  className={createTab === 'MANUAL' ? 'btn-primary' : 'btn-secondary'}
                  style={{ flex: 1 }}
                  onClick={() => setCreateTab('MANUAL')}
                >
                  <FileText size={16} /> Thêm Khách hàng trực tiếp
                </button>
                <button
                  type="button"
                  className={createTab === 'EXCEL' ? 'btn-primary' : 'btn-secondary'}
                  style={{ flex: 1 }}
                  onClick={() => setCreateTab('EXCEL')}
                >
                  <FileSpreadsheet size={16} /> Import file Excel (.xlsx)
                </button>
              </div>

              {createTab === 'MANUAL' ? (
                <form onSubmit={handleCreateManual} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                  <div>
                    <label className="form-label">Chọn Khách hàng *</label>
                    <SearchableSelect
                      options={agencyOptions}
                      value={formAgencyId}
                      onChange={val => setFormAgencyId(val ? String(val) : '')}
                      placeholder="-- Tìm theo mã hoặc tên KH --"
                      isClearable={false}
                    />
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                    <div>
                      <label className="form-label">Kỳ hạn nợ (ngày) *</label>
                      <input
                        type="number"
                        min="0"
                        className="form-input"
                        value={formDebtTermDays}
                        onChange={e => {
                          const val = e.target.value;
                          setFormDebtTermDays(val);
                          if (val === '0') setFormCreditLimit('0');
                        }}
                        placeholder="VD: 30"
                        required
                      />
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                        Nếu = 0: Khách phải thanh toán trước khi xác nhận đơn
                      </span>
                    </div>

                    <div>
                      <label className="form-label">Hạn mức nợ (VNĐ) *</label>
                      <input
                        type="number"
                        min="0"
                        step="any"
                        className="form-input"
                        value={formCreditLimit}
                        onChange={e => setFormCreditLimit(e.target.value)}
                        placeholder="VD: 50000000"
                        disabled={formDebtTermDays === '0'}
                        required
                      />
                      {formDebtTermDays === '0' && (
                        <span style={{ fontSize: '0.75rem', color: '#f87171' }}>
                          KHN = 0 thì HMN mặc định = 0
                        </span>
                      )}
                    </div>
                  </div>

                  <div>
                    <label className="form-label">Ngày áp dụng (HH:mm dd/MM/yyyy) *</label>
                    <input
                      type="datetime-local"
                      className="form-input"
                      value={formEffectiveFrom}
                      onChange={e => setFormEffectiveFrom(e.target.value)}
                      required
                    />
                  </div>

                  <div>
                    <label className="form-label">Ghi chú</label>
                    <textarea
                      className="form-input"
                      rows={3}
                      value={formNote}
                      onChange={e => setFormNote(e.target.value)}
                      placeholder="Ghi chú lý do thiết lập, căn cứ hợp đồng..."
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
              ) : (
                <form onSubmit={handleImportExcel} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                  <div
                    style={{
                      border: '2px dashed var(--border)',
                      borderRadius: 12,
                      padding: 24,
                      textAlign: 'center',
                      background: 'rgba(255,255,255,0.02)',
                    }}
                  >
                    <Upload size={32} color="#38bdf8" style={{ margin: '0 auto 8px' }} />
                    <div style={{ fontWeight: 600, marginBottom: 4 }}>Chọn file Excel danh sách thiết lập công nợ (.xlsx)</div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: 12 }}>
                      Cấu trúc cột yêu cầu: STT | Mã KH* | Tên KH* | Hạn mức nợ | Kỳ hạn nợ
                    </div>
                    <input
                      type="file"
                      accept=".xlsx, application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                      onChange={e => setImportFile(e.target.files?.[0] || null)}
                      required
                    />
                  </div>

                  <div>
                    <label className="form-label">Ngày áp dụng chung *</label>
                    <input
                      type="datetime-local"
                      className="form-input"
                      value={formEffectiveFrom}
                      onChange={e => setFormEffectiveFrom(e.target.value)}
                      required
                    />
                  </div>

                  <div>
                    <label className="form-label">Ghi chú đợt import</label>
                    <textarea
                      className="form-input"
                      rows={2}
                      value={formNote}
                      onChange={e => setFormNote(e.target.value)}
                      placeholder="VD: Import đợt duyệt chính sách Q4/2026..."
                    />
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 10 }}>
                    <button type="button" className="btn-secondary" onClick={() => setCreateModalOpen(false)}>
                      Hủy bỏ
                    </button>
                    <button type="submit" className="btn-primary" disabled={submitting || !importFile}>
                      {submitting ? 'Đang import...' : 'Tiến hành Import'}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        )}

        {/* Modal Điều chỉnh Nháp */}
        {editSetting && (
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
                <h3 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 800 }}>Điều chỉnh Thiết lập (Nháp)</h3>
                <button type="button" className="icon-btn" onClick={() => setEditSetting(null)}>
                  <X size={20} />
                </button>
              </div>

              <div style={{ padding: 12, borderRadius: 8, background: 'rgba(255,255,255,0.03)', marginBottom: 16 }}>
                <div style={{ fontWeight: 700 }}>{editSetting.agencyName}</div>
                <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>Mã KH: {editSetting.agencyCode}</div>
              </div>

              <form onSubmit={handleUpdate} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                  <div>
                    <label className="form-label">Kỳ hạn nợ (ngày) *</label>
                    <input
                      type="number"
                      min="0"
                      className="form-input"
                      value={formDebtTermDays}
                      onChange={e => {
                        const val = e.target.value;
                        setFormDebtTermDays(val);
                        if (val === '0') setFormCreditLimit('0');
                      }}
                      required
                    />
                  </div>

                  <div>
                    <label className="form-label">Hạn mức nợ (VNĐ) *</label>
                    <input
                      type="number"
                      min="0"
                      step="any"
                      className="form-input"
                      value={formCreditLimit}
                      onChange={e => setFormCreditLimit(e.target.value)}
                      disabled={formDebtTermDays === '0'}
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="form-label">Ngày áp dụng *</label>
                  <input
                    type="datetime-local"
                    className="form-input"
                    value={formEffectiveFrom}
                    onChange={e => setFormEffectiveFrom(e.target.value)}
                    required
                  />
                </div>

                <div>
                  <label className="form-label">Ghi chú</label>
                  <textarea
                    className="form-input"
                    rows={3}
                    value={formNote}
                    onChange={e => setFormNote(e.target.value)}
                  />
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 10 }}>
                  <button type="button" className="btn-secondary" onClick={() => setEditSetting(null)}>
                    Hủy bỏ
                  </button>
                  <button type="submit" className="btn-primary" disabled={submitting}>
                    {submitting ? 'Đang lưu...' : 'Lưu điều chỉnh'}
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

