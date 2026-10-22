'use client';

import { useEffect, useState, useCallback } from 'react';
import { ProductTierPriceDTO, productApi } from '../productApi';

interface TierPriceEditorProps {
  productId: number;
}

const ALLOWED_QUANTITIES = [1, 3, 5, 10, 20, 100];

export default function TierPriceEditor({ productId }: TierPriceEditorProps) {
  const [tierPrices, setTierPrices] = useState<ProductTierPriceDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [editingRow, setEditingRow] = useState<number | null>(null);
  const [editPrice, setEditPrice] = useState<number>(0);

  // New row state
  const [showNewRow, setShowNewRow] = useState(false);
  const [newQuantity, setNewQuantity] = useState<number>(0);
  const [newPrice, setNewPrice] = useState<number>(0);

  const fetchTierPrices = useCallback(async () => {
    try {
      setLoading(true);
      const data = await productApi.getTierPrices(productId);
      // Sort by quantity ascending
      setTierPrices(data.sort((a, b) => a.quantity - b.quantity));
    } catch (err: any) {
      setError('Không thể tải dữ liệu giá gói');
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [productId]);

  useEffect(() => {
    if (productId > 0) {
      fetchTierPrices();
    }
  }, [productId, fetchTierPrices]);

  // Auto-clear success message
  useEffect(() => {
    if (success) {
      const t = setTimeout(() => setSuccess(''), 3000);
      return () => clearTimeout(t);
    }
  }, [success]);

  const availableQuantities = ALLOWED_QUANTITIES.filter(
    q => !tierPrices.some(tp => tp.quantity === q)
  );

  const handleSaveRow = async (index: number) => {
    if (editPrice <= 0) {
      setError('Giá phải lớn hơn 0');
      return;
    }
    setError('');
    setSaving(true);
    try {
      const updated = [...tierPrices];
      updated[index] = { ...updated[index], price: editPrice };
      await productApi.saveTierPrices(productId, updated);
      setSuccess('Đã cập nhật giá gói thành công');
      setEditingRow(null);
      await fetchTierPrices();
    } catch (err: any) {
      setError(err.message || 'Lỗi khi cập nhật giá gói');
    } finally {
      setSaving(false);
    }
  };

  const handleAddRow = async () => {
    if (newQuantity <= 0) {
      setError('Vui lòng chọn số lượng');
      return;
    }
    if (newPrice <= 0) {
      setError('Giá phải lớn hơn 0');
      return;
    }
    setError('');
    setSaving(true);
    try {
      const newTier: ProductTierPriceDTO = {
        productId,
        quantity: newQuantity,
        price: newPrice,
      };
      await productApi.saveTierPrices(productId, [...tierPrices, newTier]);
      setSuccess('Đã thêm mức giá gói thành công');
      setShowNewRow(false);
      setNewQuantity(0);
      setNewPrice(0);
      await fetchTierPrices();
    } catch (err: any) {
      setError(err.message || 'Lỗi khi thêm giá gói');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteRow = async (tier: ProductTierPriceDTO) => {
    if (!tier.id) return;
    if (!confirm(`Xóa mức giá gói ${tier.quantity} sản phẩm?`)) return;
    setError('');
    setSaving(true);
    try {
      await productApi.deleteTierPrice(tier.id);
      setSuccess('Đã xóa mức giá gói');
      await fetchTierPrices();
    } catch (err: any) {
      setError(err.message || 'Lỗi khi xóa giá gói');
    } finally {
      setSaving(false);
    }
  };

  const startEditing = (index: number) => {
    setEditingRow(index);
    setEditPrice(tierPrices[index].price);
    setError('');
  };

  const cancelEditing = () => {
    setEditingRow(null);
    setEditPrice(0);
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('vi-VN').format(value) + ' ₫';
  };

  if (loading) {
    return (
      <div style={sectionStyle}>
        <h3 style={headerStyle}>📦 Bảng giá gói cố định</h3>
        <div style={{ textAlign: 'center', padding: '24px 0', color: 'var(--text-muted)' }}>
          Đang tải dữ liệu...
        </div>
      </div>
    );
  }

  return (
    <div style={sectionStyle}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <h3 style={headerStyle}>📦 Bảng giá gói cố định</h3>
        {availableQuantities.length > 0 && !showNewRow && (
          <button
            type="button"
            onClick={() => {
              setShowNewRow(true);
              setNewQuantity(availableQuantities[0]);
              setNewPrice(0);
              setError('');
            }}
            disabled={saving}
            style={addBtnStyle}
          >
            + Thêm mức giá
          </button>
        )}
      </div>

      {/* Description */}
      <p style={{ margin: '0 0 16px', fontSize: '0.82rem', color: 'var(--text-muted)', lineHeight: 1.5 }}>
        Thiết lập giá cố định theo số lượng mua. Các mức số lượng cho phép: {ALLOWED_QUANTITIES.join(', ')}.
      </p>

      {/* Messages */}
      {error && (
        <div style={errorStyle}>
          <span>⚠️</span> {error}
        </div>
      )}
      {success && (
        <div style={successStyle}>
          <span>✅</span> {success}
        </div>
      )}

      {/* Table */}
      {tierPrices.length === 0 && !showNewRow ? (
        <div style={emptyStyle}>
          <div style={{ fontSize: '2rem', marginBottom: 8 }}>📋</div>
          <div style={{ fontWeight: 500 }}>Chưa có mức giá gói nào</div>
          <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginTop: 4 }}>
            Nhấn &quot;Thêm mức giá&quot; để bắt đầu thiết lập bảng giá gói
          </div>
        </div>
      ) : (
        <div style={{ borderRadius: 10, overflow: 'hidden', border: '1px solid var(--border)' }}>
          <table style={tableStyle}>
            <thead>
              <tr>
                <th style={{ ...thStyle, width: '5%' }}>#</th>
                <th style={{ ...thStyle, width: '30%' }}>Số lượng</th>
                <th style={{ ...thStyle, width: '40%' }}>Giá (VND)</th>
                <th style={{ ...thStyle, width: '25%', textAlign: 'center' }}>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {tierPrices.map((tier, index) => (
                <tr
                  key={tier.id || `tier-${tier.quantity}`}
                  style={{
                    background: index % 2 === 0 ? 'transparent' : 'rgba(255,255,255,0.015)',
                    transition: 'background 0.15s',
                  }}
                  onMouseEnter={e => { e.currentTarget.style.background = 'rgba(99,102,241,0.04)'; }}
                  onMouseLeave={e => { e.currentTarget.style.background = index % 2 === 0 ? 'transparent' : 'rgba(255,255,255,0.015)'; }}
                >
                  <td style={tdStyle}>{index + 1}</td>
                  <td style={tdStyle}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span style={qtyBadgeStyle}>{tier.quantity}</span>
                      <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>sản phẩm</span>
                    </div>
                  </td>
                  <td style={tdStyle}>
                    {editingRow === index ? (
                      <input
                        type="number"
                        className="input-field"
                        value={editPrice}
                        onChange={e => setEditPrice(Number(e.target.value))}
                        onKeyDown={e => {
                          if (e.key === 'Enter') handleSaveRow(index);
                          if (e.key === 'Escape') cancelEditing();
                        }}
                        autoFocus
                        style={{ margin: 0, padding: '6px 10px', fontSize: '0.9rem' }}
                      />
                    ) : (
                      <span style={{ fontWeight: 600, color: 'var(--accent-light)', fontSize: '0.95rem' }}>
                        {formatCurrency(tier.price)}
                      </span>
                    )}
                  </td>
                  <td style={{ ...tdStyle, textAlign: 'center' }}>
                    {editingRow === index ? (
                      <div style={{ display: 'flex', gap: 6, justifyContent: 'center' }}>
                        <button
                          type="button"
                          onClick={() => handleSaveRow(index)}
                          disabled={saving}
                          style={saveBtnStyle}
                          title="Lưu"
                        >
                          {saving ? '...' : '💾'}
                        </button>
                        <button
                          type="button"
                          onClick={cancelEditing}
                          style={cancelBtnStyle}
                          title="Hủy"
                        >
                          ✕
                        </button>
                      </div>
                    ) : (
                      <div style={{ display: 'flex', gap: 6, justifyContent: 'center' }}>
                        <button
                          type="button"
                          onClick={() => startEditing(index)}
                          disabled={saving}
                          style={editBtnStyle}
                          title="Sửa giá"
                        >
                          ✏️
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteRow(tier)}
                          disabled={saving}
                          style={deleteBtnStyle}
                          title="Xóa"
                        >
                          🗑️
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}

              {/* New row */}
              {showNewRow && (
                <tr style={{ background: 'rgba(99,102,241,0.06)' }}>
                  <td style={tdStyle}>
                    <span style={{ color: 'var(--accent-light)', fontWeight: 700 }}>+</span>
                  </td>
                  <td style={tdStyle}>
                    <select
                      className="input-field"
                      value={newQuantity}
                      onChange={e => setNewQuantity(Number(e.target.value))}
                      style={{ margin: 0, padding: '6px 10px', fontSize: '0.9rem' }}
                    >
                      {availableQuantities.map(q => (
                        <option key={q} value={q}>{q} sản phẩm</option>
                      ))}
                    </select>
                  </td>
                  <td style={tdStyle}>
                    <input
                      type="number"
                      className="input-field"
                      value={newPrice || ''}
                      onChange={e => setNewPrice(Number(e.target.value))}
                      onKeyDown={e => {
                        if (e.key === 'Enter') handleAddRow();
                        if (e.key === 'Escape') setShowNewRow(false);
                      }}
                      placeholder="Nhập giá..."
                      autoFocus
                      style={{ margin: 0, padding: '6px 10px', fontSize: '0.9rem' }}
                    />
                  </td>
                  <td style={{ ...tdStyle, textAlign: 'center' }}>
                    <div style={{ display: 'flex', gap: 6, justifyContent: 'center' }}>
                      <button
                        type="button"
                        onClick={handleAddRow}
                        disabled={saving || newPrice <= 0}
                        style={saveBtnStyle}
                        title="Thêm"
                      >
                        {saving ? '...' : '✓'}
                      </button>
                      <button
                        type="button"
                        onClick={() => { setShowNewRow(false); setError(''); }}
                        style={cancelBtnStyle}
                        title="Hủy"
                      >
                        ✕
                      </button>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Summary */}
      {tierPrices.length > 0 && (
        <div style={{ marginTop: 12, display: 'flex', gap: 12, flexWrap: 'wrap' }}>
          {tierPrices.map(tp => (
            <div key={tp.id || tp.quantity} style={chipStyle}>
              <strong>{tp.quantity}</strong> SP = <span style={{ color: 'var(--accent-light)' }}>{formatCurrency(tp.price)}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ---- Styles ----

const sectionStyle: React.CSSProperties = {
  gridColumn: 'span 2',
  padding: 20,
  background: 'rgba(255,255,255,0.02)',
  borderRadius: 12,
  border: '1px solid var(--border)',
};

const headerStyle: React.CSSProperties = {
  fontSize: '1rem',
  fontWeight: 600,
  margin: 0,
  color: 'var(--accent-light)',
};

const addBtnStyle: React.CSSProperties = {
  fontSize: '0.82rem',
  padding: '7px 14px',
  borderRadius: 8,
  border: '1px solid var(--accent)',
  background: 'rgba(99,102,241,0.1)',
  color: 'var(--accent-light)',
  cursor: 'pointer',
  fontWeight: 600,
  transition: 'all 0.15s',
};

const tableStyle: React.CSSProperties = {
  width: '100%',
  borderCollapse: 'collapse',
  fontSize: '0.9rem',
};

const thStyle: React.CSSProperties = {
  padding: '10px 14px',
  textAlign: 'left',
  fontSize: '0.8rem',
  fontWeight: 600,
  textTransform: 'uppercase',
  letterSpacing: '0.5px',
  color: 'var(--text-muted)',
  background: 'rgba(255,255,255,0.03)',
  borderBottom: '1px solid var(--border)',
};

const tdStyle: React.CSSProperties = {
  padding: '10px 14px',
  borderBottom: '1px solid rgba(255,255,255,0.04)',
  verticalAlign: 'middle',
};

const qtyBadgeStyle: React.CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  minWidth: 36,
  height: 28,
  borderRadius: 6,
  background: 'rgba(99,102,241,0.12)',
  color: 'var(--accent-light)',
  fontWeight: 700,
  fontSize: '0.9rem',
};

const editBtnStyle: React.CSSProperties = {
  background: 'rgba(99,102,241,0.08)',
  border: '1px solid rgba(99,102,241,0.2)',
  borderRadius: 6,
  cursor: 'pointer',
  padding: '4px 8px',
  fontSize: '0.85rem',
  transition: 'all 0.15s',
};

const deleteBtnStyle: React.CSSProperties = {
  background: 'rgba(239,68,68,0.08)',
  border: '1px solid rgba(239,68,68,0.2)',
  borderRadius: 6,
  cursor: 'pointer',
  padding: '4px 8px',
  fontSize: '0.85rem',
  transition: 'all 0.15s',
};

const saveBtnStyle: React.CSSProperties = {
  background: 'rgba(34,197,94,0.1)',
  border: '1px solid rgba(34,197,94,0.3)',
  borderRadius: 6,
  cursor: 'pointer',
  padding: '4px 10px',
  fontSize: '0.85rem',
  color: '#22c55e',
  fontWeight: 700,
  transition: 'all 0.15s',
};

const cancelBtnStyle: React.CSSProperties = {
  background: 'rgba(255,255,255,0.05)',
  border: '1px solid var(--border)',
  borderRadius: 6,
  cursor: 'pointer',
  padding: '4px 10px',
  fontSize: '0.85rem',
  color: 'var(--text-muted)',
  transition: 'all 0.15s',
};

const errorStyle: React.CSSProperties = {
  padding: '10px 14px',
  borderRadius: 8,
  background: 'rgba(239,68,68,0.1)',
  border: '1px solid rgba(239,68,68,0.2)',
  color: '#f87171',
  fontSize: '0.85rem',
  marginBottom: 12,
  display: 'flex',
  alignItems: 'center',
  gap: 8,
};

const successStyle: React.CSSProperties = {
  padding: '10px 14px',
  borderRadius: 8,
  background: 'rgba(34,197,94,0.1)',
  border: '1px solid rgba(34,197,94,0.2)',
  color: '#4ade80',
  fontSize: '0.85rem',
  marginBottom: 12,
  display: 'flex',
  alignItems: 'center',
  gap: 8,
};

const emptyStyle: React.CSSProperties = {
  textAlign: 'center',
  padding: '32px 20px',
  color: 'var(--text-secondary)',
  background: 'rgba(255,255,255,0.02)',
  borderRadius: 10,
  border: '1px dashed var(--border)',
};

const chipStyle: React.CSSProperties = {
  padding: '5px 12px',
  borderRadius: 20,
  background: 'rgba(99,102,241,0.06)',
  border: '1px solid rgba(99,102,241,0.15)',
  fontSize: '0.8rem',
  color: 'var(--text-secondary)',
};
