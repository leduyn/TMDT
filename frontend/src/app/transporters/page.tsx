'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Navbar from '@/components/Navbar';
import Main from '@/components/Main';
import { transporterApi, TransporterDTO } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import { Search, Truck, Plus, Phone, MapPin, AlertTriangle } from 'lucide-react';
import TransporterFormModal from '@/components/TransporterFormModal';
import TransporterQuickCreateModal from '@/components/TransporterQuickCreateModal';
import Badge, { BadgeType } from '@/components/ui/Badge';

export default function TransportersPage() {
  const router = useRouter();
  const [transporters, setTransporters] = useState<TransporterDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const { user } = useAuth();

  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<TransporterDTO | null>(null);
  const [quickCreateOpen, setQuickCreateOpen] = useState(false);

  const loadTransporters = () => {
    setLoading(true);
    transporterApi.getAll()
      .then(setTransporters)
      .catch((err: any) => setError(err.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadTransporters();
  }, []);

  const handleDelete = async (t: TransporterDTO) => {
    if (!confirm(`Xóa chành xe "${t.name}"? Thao tác này không thể hoàn tác.`)) return;
    try {
      await transporterApi.delete(t.id);
      loadTransporters();
    } catch (err: any) {
      alert(err.message || 'Xóa thất bại');
    }
  };

  const isAuthorized = user?.roles.some(r => ['ROLE_ADMIN', 'ROLE_COMPANY'].includes(r));
  const statusBadge = (status: string) => {
    const type: BadgeType = status === 'ACTIVE' ? 'success' : 'error';
    const label = status === 'ACTIVE' ? 'Hoạt động' : 'Ngừng hoạt động';
    return <Badge label={label} type={type} />;
  };

  const filtered = transporters.filter(t => {
    const q = search.toLowerCase();
    return (
      !q ||
      t.name.toLowerCase().includes(q) ||
      t.code.toLowerCase().includes(q) ||
      (t.phone || '').toLowerCase().includes(q) ||
      (t.shortName || '').toLowerCase().includes(q) ||
      (t.provinceName || '').toLowerCase().includes(q)
    );
  });

  return (
    <>
      <Navbar />
      <Main>
        <div className="fade-in-up" style={{ marginBottom: 28, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: 16 }}>
          <div>
            <h1 style={{ margin: 0, fontSize: '2rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 12 }}>
              <Truck size={28} style={{ color: 'var(--accent-light)' }} />
              <span className="gradient-text">Quản lý chành xe</span>
            </h1>
            <p style={{ marginTop: 8, color: 'var(--text-secondary)' }}>
              Danh sách chành xe vận chuyển, tuyến đường, xe và tài xế
            </p>
          </div>
          {isAuthorized && (
            <div style={{ display: 'flex', gap: 10 }}>
              <button
                onClick={() => setQuickCreateOpen(true)}
                className="btn-outline"
                style={{ height: 42, whiteSpace: 'nowrap', display: 'flex', alignItems: 'center', gap: 8 }}
              >
                <Plus size={18} /> Tạo nhanh chành xe
              </button>
              <button
                onClick={() => { setEditing(null); setShowForm(true); }}
                className="btn-primary"
                style={{ height: 42, whiteSpace: 'nowrap', display: 'flex', alignItems: 'center', gap: 8 }}
              >
                <Plus size={18} /> Thêm chành xe
              </button>
            </div>
          )}
        </div>

        {!isAuthorized && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '24px', border: '1px dashed var(--border)', borderRadius: 16, background: 'rgba(255,255,255,0.02)', marginBottom: 20 }}>
            <AlertTriangle size={22} style={{ color: 'var(--warning)' }} />
            <div>
              <strong>Bạn không có quyền quản lý chành xe.</strong>
              <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>Chỉ tài khoản ROLE_COMPANY / ROLE_ADMIN mới được truy cập trang này.</div>
            </div>
          </div>
        )}

        <div style={{ position: 'relative', marginBottom: 20 }}>
          <span style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }}>
            <Search size={18} />
          </span>
          <input
            type="text"
            placeholder="Tìm theo mã, tên, SĐT, địa chỉ..."
            className="input-field"
            style={{ paddingLeft: 42 }}
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>

        {loading && <p>Đang tải...</p>}
        {error && <div className="alert-error">{error}</div>}

        {!loading && !error && (
          <div className="glass-card fade-in-up" style={{ padding: 0, overflow: 'hidden' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead style={{ background: 'rgba(255,255,255,0.05)' }}>
                <tr>
                  <th style={{ padding: '16px 20px', textAlign: 'left', color: 'var(--text-muted)', fontSize: '0.85rem' }}>MÃ</th>
                  <th style={{ padding: '16px 20px', textAlign: 'left', color: 'var(--text-muted)', fontSize: '0.85rem' }}>CHÀNH XE</th>
                  <th style={{ padding: '16px 20px', textAlign: 'left', color: 'var(--text-muted)', fontSize: '0.85rem' }}>SĐT</th>
                  <th style={{ padding: '16px 20px', textAlign: 'left', color: 'var(--text-muted)', fontSize: '0.85rem' }}>ĐỊA CHỈ</th>
                  <th style={{ padding: '16px 20px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.85rem' }}>TRẠNG THÁI</th>
                  {isAuthorized && <th style={{ padding: '16px 20px', textAlign: 'right', color: 'var(--text-muted)', fontSize: '0.85rem' }}>THAO TÁC</th>}
                </tr>
              </thead>
              <tbody>
                {filtered.map(t => (
                  <tr key={t.id} style={{ borderTop: '1px solid var(--border)', cursor: 'pointer' }} onClick={() => router.push('/transporters/' + t.id)}>
                    <td style={{ padding: '16px 20px', fontFamily: 'monospace', fontWeight: 600 }}>{t.code}</td>
                    <td style={{ padding: '16px 20px' }}>
                      <div style={{ fontWeight: 600 }}>{t.name}</div>
                      <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                        {t.shortName || '—'}{t.contactPerson ? ` • LH: ${t.contactPerson}` : ''}
                      </div>
                    </td>
                    <td style={{ padding: '16px 20px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <Phone size={13} style={{ color: 'var(--text-muted)' }} /> {t.phone || '—'}
                      </div>
                    </td>
                    <td style={{ padding: '16px 20px', fontSize: 13, color: 'var(--text-secondary)' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <MapPin size={13} style={{ color: 'var(--text-muted)' }} />
                        {[t.wardName, t.provinceName].filter(Boolean).join(', ') || '—'}
                      </div>
                    </td>
                    <td style={{ padding: '16px 20px', textAlign: 'center' }}>{statusBadge(t.status)}</td>
                    {isAuthorized && (
                      <td style={{ padding: '16px 20px', textAlign: 'right' }} onClick={(e) => e.stopPropagation()}>
                        <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
                          <button
                            className="btn-outline"
                            style={{ padding: '6px 12px', fontSize: '0.8rem' }}
                            onClick={() => router.push('/transporters/' + t.id)}
                          >
                            Chi tiết
                          </button>
                          <button
                            className="btn-outline"
                            style={{ padding: '6px 12px', fontSize: '0.8rem' }}
                            onClick={() => { setEditing(t); setShowForm(true); }}
                          >
                            Sửa
                          </button>
                          <button
                            className="btn-outline"
                            style={{ padding: '6px 12px', fontSize: '0.8rem', borderColor: 'rgba(239, 68, 68, 0.5)', color: '#ef4444' }}
                            onClick={() => handleDelete(t)}
                          >
                            Xóa
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={6} style={{ padding: 40, textAlign: 'center', color: 'var(--text-muted)' }}>
                      {transporters.length === 0 ? 'Chưa có chành xe nào. Nhấn "Thêm chành xe" để bắt đầu.' : 'Không tìm thấy chành xe phù hợp'}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </Main>

      <TransporterFormModal
        isOpen={showForm}
        onClose={() => setShowForm(false)}
        onSuccess={loadTransporters}
        transporter={editing}
      />

      <TransporterQuickCreateModal
        isOpen={quickCreateOpen}
        onClose={() => setQuickCreateOpen(false)}
        onCreated={(res) => { setQuickCreateOpen(false); loadTransporters(); router.push('/transporters/' + res.transporter.id); }}
      />
    </>
  );
}