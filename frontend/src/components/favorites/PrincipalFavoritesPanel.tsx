'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { Heart, Layers, Package, Search, Star } from 'lucide-react';
import type { PrincipalFavoriteStatsDTO } from '@/lib/api';
import { resolveImageUrl } from '@/lib/utils';

interface PrincipalFavoritesPanelProps {
  stats: PrincipalFavoriteStatsDTO | null;
  loading?: boolean;
  error?: string;
  showActorColumn?: boolean;
  title?: string;
}

const formatPrice = (price?: number | null) => {
  if (price === undefined || price === null) return '---';
  return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(price);
};

export default function PrincipalFavoritesPanel({
  stats,
  loading = false,
  error = '',
  showActorColumn = false,
  title = 'Thống kê sản phẩm yêu thích',
}: PrincipalFavoritesPanelProps) {
  const [search, setSearch] = useState('');

  const filteredItems = useMemo(() => {
    const items = stats?.items || [];
    const q = search.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (item) =>
        item.productName?.toLowerCase().includes(q) ||
        item.productCode?.toLowerCase().includes(q) ||
        item.categoryName?.toLowerCase().includes(q) ||
        item.actorLabel?.toLowerCase().includes(q)
    );
  }, [stats, search]);

  if (loading) {
    return (
      <div className="glass-card" style={{ padding: 32, textAlign: 'center' }}>
        <div className="loading-spinner" style={{ margin: '0 auto 12px' }} />
        <p style={{ color: 'var(--text-muted)', margin: 0 }}>Đang tải thống kê yêu thích...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="glass-card" style={{ padding: 32, textAlign: 'center', borderColor: 'rgba(239,68,68,0.4)' }}>
        <p style={{ color: 'var(--danger)', margin: 0 }}>{error}</p>
      </div>
    );
  }

  const items = stats?.items || [];
  const topCategories = stats?.topCategories || [];

  return (
    <div className="glass-card" style={{ padding: 28, display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{
            width: 36, height: 36, borderRadius: 10,
            background: 'rgba(244, 63, 94, 0.14)', border: '1px solid rgba(244, 63, 94, 0.3)',
            display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fb7185'
          }}>
            <Heart size={18} />
          </div>
          <div>
            <h3 style={{ margin: 0, fontSize: '1.15rem' }}>{title}</h3>
            {stats?.targetName && (
              <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginTop: 2 }}>
                Đối tượng: {stats.targetName}
              </div>
            )}
          </div>
        </div>

        {items.length > 0 && (
          <div style={{ position: 'relative', minWidth: 240 }}>
            <Search size={15} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm tên, mã SP, danh mục..."
              style={{
                width: '100%', padding: '8px 12px 8px 34px', borderRadius: 10,
                border: '1px solid var(--border)', background: 'rgba(255,255,255,0.04)',
                color: 'var(--text-primary)', fontSize: '0.88rem'
              }}
            />
          </div>
        )}
      </div>

      {/* KPI Summary */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 14 }}>
        <div style={{ padding: 16, borderRadius: 14, background: 'rgba(244, 63, 94, 0.08)', border: '1px solid rgba(244, 63, 94, 0.2)' }}>
          <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: 6 }}>Tổng lượt yêu thích</div>
          <div style={{ fontSize: '1.6rem', fontWeight: 800, color: '#fb7185' }}>{stats?.totalFavorites ?? 0}</div>
        </div>
        <div style={{ padding: 16, borderRadius: 14, background: 'rgba(99, 102, 241, 0.08)', border: '1px solid rgba(99, 102, 241, 0.2)' }}>
          <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: 6 }}>Sản phẩm quan tâm</div>
          <div style={{ fontSize: '1.6rem', fontWeight: 800, color: 'var(--accent-light)' }}>{stats?.uniqueProductCount ?? 0}</div>
        </div>
        <div style={{ padding: 16, borderRadius: 14, background: 'rgba(16, 185, 129, 0.08)', border: '1px solid rgba(16, 185, 129, 0.2)' }}>
          <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: 6 }}>Danh mục quan tâm nhất</div>
          <div style={{ fontSize: '1.05rem', fontWeight: 700, color: '#34d399', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {topCategories[0] ? `${topCategories[0].categoryName} (${topCategories[0].count})` : 'Chưa có'}
          </div>
        </div>
      </div>

      {/* Category Breakdown */}
      {topCategories.length > 0 && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
            <Layers size={14} /> Theo danh mục:
          </span>
          {topCategories.map((cat) => (
            <span
              key={`${cat.categoryId ?? 'none'}-${cat.categoryName}`}
              style={{
                fontSize: '0.8rem', padding: '4px 10px', borderRadius: 999,
                background: 'rgba(255,255,255,0.06)', border: '1px solid var(--border)',
                color: 'var(--text-secondary)'
              }}
            >
              {cat.categoryName}: <strong style={{ color: '#fb7185' }}>{cat.count}</strong>
            </span>
          ))}
        </div>
      )}

      {/* Items Table */}
      {filteredItems.length > 0 ? (
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.92rem' }}>
            <thead>
              <tr style={{ textAlign: 'left', borderBottom: '1px solid var(--border)' }}>
                <th style={{ padding: '10px 8px', color: 'var(--text-muted)', fontWeight: 600 }}>Sản phẩm</th>
                <th style={{ padding: '10px 8px', color: 'var(--text-muted)', fontWeight: 600 }}>Danh mục</th>
                <th style={{ padding: '10px 8px', color: 'var(--text-muted)', fontWeight: 600 }}>Giá niêm yết</th>
                <th style={{ padding: '10px 8px', color: 'var(--text-muted)', fontWeight: 600 }}>Độ quan tâm chung</th>
                {showActorColumn && (
                  <th style={{ padding: '10px 8px', color: 'var(--text-muted)', fontWeight: 600 }}>Tài khoản lưu</th>
                )}
                <th style={{ padding: '10px 8px', color: 'var(--text-muted)', fontWeight: 600 }}>Ngày yêu thích</th>
              </tr>
            </thead>
            <tbody>
              {filteredItems.map((item, idx) => (
                <tr key={`${item.productId}-${item.actorLabel}-${idx}`} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                  <td style={{ padding: '12px 8px' }}>
                    <Link href={`/products/${item.productId}`} style={{ display: 'flex', alignItems: 'center', gap: 10, textDecoration: 'none', color: 'inherit' }}>
                      {item.imageUrl ? (
                        <img
                          src={resolveImageUrl(item.imageUrl)}
                          alt={item.productName}
                          style={{ width: 42, height: 42, objectFit: 'cover', borderRadius: 8, border: '1px solid var(--border)', flexShrink: 0 }}
                        />
                      ) : (
                        <div style={{
                          width: 42, height: 42, borderRadius: 8, background: 'rgba(255,255,255,0.05)',
                          display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)', flexShrink: 0
                        }}>
                          <Package size={18} />
                        </div>
                      )}
                      <div>
                        <div style={{ fontWeight: 600, color: 'var(--accent-light)' }}>{item.productName}</div>
                        <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Mã: {item.productCode}</div>
                      </div>
                    </Link>
                  </td>
                  <td style={{ padding: '12px 8px', color: 'var(--text-secondary)' }}>
                    {item.categoryName || '---'}
                  </td>
                  <td style={{ padding: '12px 8px', fontWeight: 600, color: 'var(--accent)' }}>
                    {formatPrice(item.basePrice)}
                  </td>
                  <td style={{ padding: '12px 8px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: '0.84rem' }}>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: '#fb7185', fontWeight: 600 }}>
                        <Heart size={13} /> {item.favoriteCount ?? 0}
                      </span>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3, color: '#f59e0b' }}>
                        <Star size={13} /> {(item.averageRating ?? 0).toFixed(1)} ({item.reviewCount ?? 0})
                      </span>
                    </div>
                  </td>
                  {showActorColumn && (
                    <td style={{ padding: '12px 8px' }}>
                      <span style={{
                        padding: '3px 10px', borderRadius: 999, fontSize: '0.78rem', fontWeight: 600,
                        background: 'rgba(99,102,241,0.12)', color: 'var(--accent-light)'
                      }}>
                        {item.actorLabel}
                      </span>
                    </td>
                  )}
                  <td style={{ padding: '12px 8px', color: 'var(--text-muted)', fontSize: '0.84rem' }}>
                    {item.favoritedAt ? new Date(item.favoritedAt).toLocaleString('vi-VN') : '---'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div style={{ textAlign: 'center', padding: '44px 16px', border: '1px dashed var(--border)', borderRadius: 12 }}>
          <Heart size={36} style={{ margin: '0 auto 12px', opacity: 0.25, color: '#fb7185' }} />
          <p style={{ color: 'var(--text-muted)', margin: 0 }}>
            {stats?.sourceScope === 'NO_USER_LINK'
              ? 'Khách hàng này chưa liên kết tài khoản đăng nhập nên chưa ghi nhận lượt yêu thích.'
              : search
                ? 'Không tìm thấy sản phẩm yêu thích phù hợp.'
                : 'Chưa có sản phẩm yêu thích nào được ghi nhận.'}
          </p>
        </div>
      )}
    </div>
  );
}

