'use client';

import React, { useState, useEffect, useMemo, useCallback, useDeferredValue, useRef } from 'react';
import { X, Plus, Trash2 } from 'lucide-react';
import SearchableSelect, { SearchableSelectOption, removeVietnameseTones } from '@/components/ui/SearchableSelect';
import {
  visibilityApi,
  VisibilityProfileDTO,
  VisibilityScheduleDTO,
  VisibilityScheduleRequest,
  VisibilityScheduleItemRequest,
  VisibilityAction,
  VisibilityTargetType,
  CategoryDTO,
  ProductDTO,
} from '@/lib/api';

export interface CategoryTreeNode {
  cat: CategoryDTO;
  depth: number;
}

interface VisibilityScheduleModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  editingSchedule?: VisibilityScheduleDTO | null;
  preselectedProfileId?: number | null;
  profiles: VisibilityProfileDTO[];
  profileSelectOptions: SearchableSelectOption[];
  products: ProductDTO[];
  categoryTree: CategoryTreeNode[];
  productMap: Map<number, ProductDTO>;
  categoryMap: Map<number, CategoryDTO>;
}

// ─────────────────────────────────────────────────────────────────────────────
// Sub-component: Bộ chọn Danh mục / Sản phẩm (Tách biệt & Memoized hoàn toàn)
// Đảm bảo không bao giờ re-render khi người dùng gõ Tên phiếu hay Ghi chú ở trên
// ─────────────────────────────────────────────────────────────────────────────
interface ScheduleTargetPickerProps {
  categoryTree: CategoryTreeNode[];
  products: ProductDTO[];
  onAddTarget: (targetType: VisibilityTargetType, targetId: number) => void;
}

const ScheduleTargetPicker = React.memo(function ScheduleTargetPicker({
  categoryTree,
  products,
  onAddTarget,
}: ScheduleTargetPickerProps) {
  const [pickerType, setPickerType] = useState<VisibilityTargetType>('CATEGORY');
  const [pickerKeyword, setPickerKeyword] = useState('');
  const deferredPickerKeyword = useDeferredValue(pickerKeyword);

  // Filtered categories
  const filteredCategoryTree = useMemo(() => {
    const q = deferredPickerKeyword.trim();
    if (!q) return categoryTree;
    const normalizedQ = removeVietnameseTones(q);
    return categoryTree.filter(n => {
      const normName = removeVietnameseTones(n.cat.name || '');
      return normName.includes(normalizedQ);
    });
  }, [categoryTree, deferredPickerKeyword]);

  // Filtered products (slice to 60 items for lightweight DOM)
  const filteredProducts = useMemo(() => {
    const q = deferredPickerKeyword.trim();
    if (!q) return products.slice(0, 60);
    const normalizedQ = removeVietnameseTones(q);
    return products
      .filter(p => {
        const normName = removeVietnameseTones(p.name || '');
        const normCode = removeVietnameseTones(p.productCode || '');
        return normName.includes(normalizedQ) || normCode.includes(normalizedQ);
      })
      .slice(0, 60);
  }, [products, deferredPickerKeyword]);

  return (
    <div style={{ padding: 12, borderRadius: 12, border: '1px solid var(--border)', background: 'var(--bg-card-hover)' }}>
      <div style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
        <button
          type="button"
          className={pickerType === 'CATEGORY' ? 'btn-primary' : 'btn-secondary'}
          style={{ flex: 1, padding: '6px 10px' }}
          onClick={() => setPickerType('CATEGORY')}
        >
          Chọn Danh mục
        </button>
        <button
          type="button"
          className={pickerType === 'PRODUCT' ? 'btn-primary' : 'btn-secondary'}
          style={{ flex: 1, padding: '6px 10px' }}
          onClick={() => setPickerType('PRODUCT')}
        >
          Chọn Sản phẩm
        </button>
      </div>

      <input
        className="form-input"
        placeholder="Tìm nhanh..."
        value={pickerKeyword}
        onChange={e => setPickerKeyword(e.target.value)}
        style={{ marginBottom: 8 }}
      />

      <div
        style={{
          maxHeight: 240,
          overflowY: 'auto',
          border: '1px solid var(--border)',
          borderRadius: 8,
          padding: 6,
          background: 'var(--bg-card)',
        }}
      >
        {pickerType === 'CATEGORY' ? (
          filteredCategoryTree.slice(0, 100).map(({ cat, depth }) => (
            <div
              key={cat.id}
              onClick={() => onAddTarget('CATEGORY', cat.id)}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                paddingTop: 5,
                paddingBottom: 5,
                paddingRight: 8,
                paddingLeft: 8 + depth * 16,
                cursor: 'pointer',
                borderRadius: 6,
                fontSize: '0.85rem',
              }}
              className="hover:bg-white/5"
            >
              <span>
                {cat.name}{' '}
                <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                  ({cat.levelName || `Cấp ${cat.level ?? depth}`})
                </span>
              </span>
              <Plus size={14} color="#34d399" />
            </div>
          ))
        ) : (
          filteredProducts.map(p => (
            <div
              key={p.id}
              onClick={() => onAddTarget('PRODUCT', p.id)}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '5px 8px',
                cursor: 'pointer',
                borderRadius: 6,
                fontSize: '0.85rem',
              }}
              className="hover:bg-white/5"
            >
              <span>
                {p.name}{' '}
                <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                  ({p.productCode})
                </span>
              </span>
              <Plus size={14} color="#34d399" />
            </div>
          ))
        )}
      </div>
    </div>
  );
});

// ─────────────────────────────────────────────────────────────────────────────
// Sub-component: Danh sách các dòng trong phiếu (Memoized độc lập)
// Chỉ re-render khi mảng items thay đổi, không re-render khi gõ text
// ─────────────────────────────────────────────────────────────────────────────
interface ScheduleSelectedItemsListProps {
  items: VisibilityScheduleItemRequest[];
  categoryMap: Map<number, CategoryDTO>;
  productMap: Map<number, ProductDTO>;
  onUpdateAction: (idx: number, action: VisibilityAction) => void;
  onRemoveItem: (idx: number) => void;
}

const ScheduleSelectedItemsList = React.memo(function ScheduleSelectedItemsList({
  items,
  categoryMap,
  productMap,
  onUpdateAction,
  onRemoveItem,
}: ScheduleSelectedItemsListProps) {
  return (
    <div style={{ padding: 12, borderRadius: 12, border: '1px solid var(--border)', background: 'var(--bg-card-hover)' }}>
      <h4 style={{ margin: '0 0 10px' }}>Danh sách cập nhật trong phiếu ({items.length})</h4>
      {items.length === 0 ? (
        <div style={{ padding: 24, textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
          Bấm chọn Danh mục hoặc Sản phẩm bên trái để thêm vào phiếu.
        </div>
      ) : (
        <div style={{ maxHeight: 280, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 8 }}>
          {items.map((it, idx) => {
            const label =
              it.targetType === 'CATEGORY'
                ? `DM: ${categoryMap.get(it.targetId)?.name || `#${it.targetId}`}`
                : `SP: ${productMap.get(it.targetId)?.name || `#${it.targetId}`}`;
            return (
              <div
                key={`${it.targetType}-${it.targetId}`}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 8,
                  padding: '8px 10px',
                  borderRadius: 8,
                  border: '1px solid var(--border)',
                  background: 'var(--bg-card)',
                }}
              >
                <span style={{ fontSize: '0.86rem', fontWeight: 600, flex: 1 }}>{label}</span>
                <select
                  className="form-input"
                  style={{
                    width: 135,
                    padding: '4px 8px',
                    color: it.action === 'SHOW' ? '#34d399' : '#f87171',
                    fontWeight: 700,
                  }}
                  value={it.action}
                  onChange={e => onUpdateAction(idx, e.target.value as VisibilityAction)}
                >
                  <option value="HIDE">ẨN (HIDE)</option>
                  <option value="SHOW">HIỆN (SHOW)</option>
                </select>
                <button type="button" className="icon-btn" onClick={() => onRemoveItem(idx)}>
                  <Trash2 size={14} color="#f87171" />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
});

// ─────────────────────────────────────────────────────────────────────────────
// Component chính của Modal
// ─────────────────────────────────────────────────────────────────────────────
function VisibilityScheduleModalComponent({
  isOpen,
  onClose,
  onSuccess,
  editingSchedule,
  preselectedProfileId,
  profiles,
  profileSelectOptions,
  products,
  categoryTree,
  productMap,
  categoryMap,
}: VisibilityScheduleModalProps) {
  // Uncontrolled input refs for zero-lag native typing (avoids React re-rendering & IME diacritic dropping e.g. ânr)
  const nameInputRef = useRef<HTMLInputElement>(null);
  const noteInputRef = useRef<HTMLInputElement>(null);

  // Local form states (only for dropdown / datepicker / lists)
  const [profileId, setProfileId] = useState('');
  const [scheduledAt, setScheduledAt] = useState('');
  const [executeImmediately, setExecuteImmediately] = useState(false);
  const [items, setItems] = useState<VisibilityScheduleItemRequest[]>([]);
  const [saving, setSaving] = useState(false);

  // Initialize or reset form when modal opens or editing target changes
  useEffect(() => {
    if (!isOpen) return;

    if (editingSchedule) {
      if (nameInputRef.current) nameInputRef.current.value = editingSchedule.name || '';
      if (noteInputRef.current) noteInputRef.current.value = editingSchedule.note || '';
      setProfileId(editingSchedule.profileId ? String(editingSchedule.profileId) : '');
      setScheduledAt(editingSchedule.scheduledAt ? editingSchedule.scheduledAt.slice(0, 16) : '');
      setExecuteImmediately(false);
      setItems(
        (editingSchedule.items || []).map(i => ({
          targetType: i.targetType,
          targetId: i.targetId,
          action: i.action,
          note: i.note || '',
        }))
      );
    } else {
      if (nameInputRef.current) nameInputRef.current.value = '';
      if (noteInputRef.current) noteInputRef.current.value = '';
      const defaultProfileId = preselectedProfileId
        ? String(preselectedProfileId)
        : profiles[0]?.id
        ? String(profiles[0].id)
        : '';
      setProfileId(defaultProfileId);
      const nowLocal = new Date(Date.now() - new Date().getTimezoneOffset() * 60000)
        .toISOString()
        .slice(0, 16);
      setScheduledAt(nowLocal);
      setExecuteImmediately(false);
      setItems([]);
    }
    setSaving(false);
  }, [isOpen, editingSchedule, preselectedProfileId, profiles]);

  const handleProfileChange = useCallback((val: string | number | undefined) => {
    setProfileId(val ? String(val) : '');
  }, []);

  // Callbacks ổn định với useCallback để các sub-components Memoized không re-render
  const handleAddTarget = useCallback((targetType: VisibilityTargetType, targetId: number) => {
    setItems(prev => {
      if (prev.some(i => i.targetType === targetType && i.targetId === targetId)) return prev;
      return [...prev, { targetType, targetId, action: 'HIDE', note: '' }];
    });
  }, []);

  const handleUpdateItemAction = useCallback((idx: number, nextAction: VisibilityAction) => {
    setItems(prev => prev.map((it, i) => (i === idx ? { ...it, action: nextAction } : it)));
  }, []);

  const handleRemoveItem = useCallback((idx: number) => {
    setItems(prev => prev.filter((_, i) => i !== idx));
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const nameVal = nameInputRef.current?.value?.trim() || '';
    const noteVal = noteInputRef.current?.value?.trim() || '';

    if (!nameVal || !profileId || !scheduledAt) {
      alert('Vui lòng nhập đầy đủ Tên phiếu, Thiết lập đối tượng và Thời gian hẹn');
      return;
    }
    if (items.length === 0) {
      alert('Vui lòng chọn ít nhất 1 danh mục hoặc sản phẩm');
      return;
    }

    setSaving(true);
    try {
      const payload: VisibilityScheduleRequest = {
        name: nameVal,
        note: noteVal || undefined,
        profileId: Number(profileId),
        scheduledAt: scheduledAt.length === 16 ? `${scheduledAt}:00` : scheduledAt,
        executeImmediately,
        items,
      };

      if (editingSchedule) {
        await visibilityApi.updateSchedule(editingSchedule.id, payload);
      } else {
        await visibilityApi.createSchedule(payload);
      }

      onSuccess();
      onClose();
    } catch (err: unknown) {
      alert('Lưu phiếu hẹn giờ thất bại: ' + (err instanceof Error ? err.message : String(err)));
    } finally {
      setSaving(false);
    }
  };

  if (!isOpen) return null;

  return (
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
          maxWidth: 960,
          maxHeight: '92vh',
          overflowY: 'auto',
          padding: 24,
          borderRadius: 16,
          background: 'var(--bg-card)',
          border: '1px solid var(--border)',
          boxShadow: 'var(--card-shadow)',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <h2 style={{ margin: 0, fontSize: '1.2rem' }}>
            {editingSchedule ? 'Cập nhật Phiếu hẹn giờ' : 'Tạo Phiếu hẹn giờ cập nhật Ẩn/Hiện'}
          </h2>
          <button type="button" className="icon-btn" onClick={onClose}>
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1.5fr 1.5fr 1fr', gap: 12 }}>
            <div>
              <label className="form-label">Tên phiếu hẹn giờ *</label>
              <input
                ref={nameInputRef}
                defaultValue={editingSchedule?.name || ''}
                className="form-input"
                placeholder="VD: Cập nhật danh mục Q4"
                required
                autoFocus
              />
            </div>
            <div>
              <label className="form-label">Thiết lập đối tượng áp dụng *</label>
              <SearchableSelect
                options={profileSelectOptions}
                value={profileId}
                onChange={handleProfileChange}
                placeholder="-- Chọn thiết lập đối tượng --"
                isClearable={false}
              />
            </div>
            <div>
              <label className="form-label">Thời gian hẹn áp dụng *</label>
              <input
                type="datetime-local"
                className="form-input"
                value={scheduledAt}
                onChange={e => setScheduledAt(e.target.value)}
                required
              />
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
            <input
              ref={noteInputRef}
              defaultValue={editingSchedule?.note || ''}
              className="form-input"
              style={{ flex: 1 }}
              placeholder="Ghi chú phiếu..."
            />
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', whiteSpace: 'nowrap' }}>
              <input
                type="checkbox"
                checked={executeImmediately}
                onChange={e => setExecuteImmediately(e.target.checked)}
              />
              <span>Thực thi ngay sau khi lưu</span>
            </label>
          </div>

          {/* Bộ chọn Danh mục / Sản phẩm & Danh sách cập nhật trong phiếu */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.2fr', gap: 14 }}>
            <ScheduleTargetPicker
              categoryTree={categoryTree}
              products={products}
              onAddTarget={handleAddTarget}
            />

            <ScheduleSelectedItemsList
              items={items}
              categoryMap={categoryMap}
              productMap={productMap}
              onUpdateAction={handleUpdateItemAction}
              onRemoveItem={handleRemoveItem}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <button type="button" className="btn-secondary" onClick={onClose}>
              Hủy
            </button>
            <button type="submit" className="btn-primary" disabled={saving}>
              {saving ? 'Đang lưu...' : 'Lưu phiếu hẹn giờ'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

const VisibilityScheduleModal = React.memo(VisibilityScheduleModalComponent);
export default VisibilityScheduleModal;
