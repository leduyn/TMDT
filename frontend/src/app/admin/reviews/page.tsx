'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Navbar from '@/components/Navbar';
import { useAuth } from '@/context/AuthContext';
import {
  adminReviewApi,
  ProductReviewDTO,
  ReviewStatus,
} from '@/lib/api';
import { resolveImageUrl } from '@/lib/utils';
import PageHeader from '@/components/ui/PageHeader';
import SearchActionHeader from '@/components/ui/SearchActionHeader';
import DataTable, { Column } from '@/components/ui/DataTable';
import Badge from '@/components/ui/Badge';
import { Eye, EyeOff, MessageSquare, Trash2, CheckCircle2, Star } from 'lucide-react';

export default function AdminReviewsPage() {
  const { user } = useAuth();
  const [reviews, setReviews] = useState<ProductReviewDTO[]>([]);
  const [totalElements, setTotalElements] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [page, setPage] = useState(0);
  const [isLoading, setIsLoading] = useState(true);

  const [searchQuery, setSearchQuery] = useState('');
  const [ratingFilter, setRatingFilter] = useState<number | undefined>(undefined);
  const [statusFilter, setStatusFilter] = useState<ReviewStatus | 'ALL'>('ALL');
  const [unrepliedOnly, setUnrepliedOnly] = useState(false);

  const [replyModalReview, setReplyModalReview] = useState<ProductReviewDTO | null>(null);
  const [replyText, setReplyText] = useState('');
  const [savingReply, setSavingReply] = useState(false);

  const isAdmin = user?.roles?.some(r => ['ROLE_COMPANY', 'ROLE_ADMIN'].includes(r));

  const loadData = async (targetPage = page) => {
    setIsLoading(true);
    try {
      const res = await adminReviewApi.list({
        rating: ratingFilter,
        status: statusFilter === 'ALL' ? undefined : statusFilter,
        unrepliedOnly,
        search: searchQuery,
        page: targetPage,
        size: 20,
      });
      setReviews(res.content || []);
      setTotalElements(res.totalElements || 0);
      setTotalPages(res.totalPages || 0);
    } catch (err) {
      console.error('Lỗi tải danh sách đánh giá:', err);
      setReviews([]);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    setPage(0);
    loadData(0);
  }, [ratingFilter, statusFilter, unrepliedOnly]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setPage(0);
      loadData(0);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const handleToggleStatus = async (rev: ProductReviewDTO) => {
    const nextStatus: ReviewStatus = rev.status === 'HIDDEN' ? 'VISIBLE' : 'HIDDEN';
    try {
      const updated = await adminReviewApi.updateStatus(rev.id, nextStatus);
      setReviews(prev => prev.map(r => (r.id === rev.id ? updated : r)));
    } catch (err: any) {
      alert(err?.message || 'Không thể cập nhật trạng thái đánh giá');
    }
  };

  const handleDelete = async (rev: ProductReviewDTO) => {
    if (!confirm(`Xóa vĩnh viễn đánh giá #${rev.id} của "${rev.customerName || 'Khách hàng'}"?`)) return;
    try {
      await adminReviewApi.delete(rev.id);
      loadData(page);
    } catch (err: any) {
      alert(err?.message || 'Không thể xóa đánh giá');
    }
  };

  const handleSaveReply = async () => {
    if (!replyModalReview) return;
    setSavingReply(true);
    try {
      const updated = await adminReviewApi.reply(replyModalReview.id, replyText.trim());
      setReviews(prev => prev.map(r => (r.id === replyModalReview.id ? updated : r)));
      setReplyModalReview(null);
      setReplyText('');
    } catch (err: any) {
      alert(err?.message || 'Không thể lưu phản hồi');
    } finally {
      setSavingReply(false);
    }
  };

  const columns: Column<ProductReviewDTO>[] = [
    {
      header: 'Sản phẩm',
      key: 'product',
      width: '22%',
      render: (r) => (
        <div className="flex items-center gap-2.5">
          {r.productImageUrl ? (
            <img
              src={resolveImageUrl(r.productImageUrl)}
              alt={r.productName || ''}
              className="w-10 h-10 rounded-lg object-cover border border-white/10 shrink-0"
            />
          ) : (
            <div className="w-10 h-10 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center text-xs text-[var(--text-secondary)] shrink-0">
              SP
            </div>
          )}
          <div className="min-w-0">
            <Link
              href={r.productId ? `/products/${r.productId}` : '/products'}
              className="text-xs font-semibold text-white hover:text-indigo-300 line-clamp-2"
            >
              {r.productName || `Sản phẩm #${r.productId}`}
            </Link>
            <div className="text-[11px] text-[var(--text-secondary)]">ID: #{r.productId}</div>
          </div>
        </div>
      ),
    },
    {
      header: 'Người đánh giá',
      key: 'reviewer',
      width: '18%',
      render: (r) => (
        <div className="flex flex-col gap-1">
          <span className="text-xs font-semibold text-white">
            {r.customerName || r.agencyName || 'Người mua'}
          </span>
          <div className="flex flex-wrap gap-1">
            {r.verifiedPurchase && (
              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-300 text-[10px] font-medium">
                <CheckCircle2 size={10} /> Đã mua hàng
              </span>
            )}
            {r.reviewerType && (
              <span className="px-1.5 py-0.5 rounded bg-white/5 text-[var(--text-secondary)] text-[10px]">
                {r.reviewerType}
              </span>
            )}
          </div>
        </div>
      ),
    },
    {
      header: 'Nội dung & Ảnh',
      key: 'comment',
      width: '32%',
      render: (r) => (
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center gap-1 text-amber-400 text-xs font-bold">
            <Star size={13} className="fill-amber-400" />
            <span>{r.rating}/5</span>
            {r.createdAt && (
              <span className="text-[11px] text-[var(--text-secondary)] font-normal ml-2">
                {new Date(r.createdAt).toLocaleString('vi-VN')}
              </span>
            )}
          </div>
          <p className="text-xs text-[var(--text-secondary)] leading-relaxed">{r.comment}</p>
          {r.mediaUrls && r.mediaUrls.length > 0 && (
            <div className="flex flex-wrap gap-1.5 mt-1">
              {r.mediaUrls.map((url, idx) => (
                <a key={`${url}-${idx}`} href={resolveImageUrl(url)} target="_blank" rel="noreferrer">
                  <img
                    src={resolveImageUrl(url)}
                    alt="review"
                    className="w-10 h-10 rounded object-cover border border-white/10 hover:opacity-80"
                  />
                </a>
              ))}
            </div>
          )}
          {r.adminReply && (
            <div className="mt-1 px-2.5 py-1.5 rounded bg-indigo-500/10 border-l-2 border-indigo-400 text-[11px]">
              <span className="font-semibold text-indigo-300">Shop phản hồi: </span>
              <span className="text-white/90">{r.adminReply}</span>
            </div>
          )}
        </div>
      ),
    },
    {
      header: 'Trạng thái',
      key: 'status',
      align: 'center',
      width: '12%',
      render: (r) => (
        <Badge
          label={r.status === 'HIDDEN' ? 'Đang ẩn' : 'Hiển thị'}
          type={r.status === 'HIDDEN' ? 'error' : 'success'}
          icon={r.status === 'HIDDEN' ? 'EyeOff' : 'Eye'}
        />
      ),
    },
    {
      header: 'Thao tác',
      key: 'actions',
      align: 'right',
      width: '16%',
      render: (r) => (
        <div className="flex justify-end gap-1.5">
          <button
            className="btn-outline px-2.5 py-1.5 text-xs flex items-center gap-1"
            title="Phản hồi đánh giá"
            onClick={() => {
              setReplyModalReview(r);
              setReplyText(r.adminReply || '');
            }}
          >
            <MessageSquare size={14} /> {r.adminReply ? 'Sửa' : 'Trả lời'}
          </button>
          <button
            className="btn-outline px-2 py-1.5 text-xs"
            title={r.status === 'HIDDEN' ? 'Hiện lại' : 'Ẩn đánh giá'}
            onClick={() => handleToggleStatus(r)}
          >
            {r.status === 'HIDDEN' ? <Eye size={14} /> : <EyeOff size={14} />}
          </button>
          <button
            className="btn-outline px-2 py-1.5 text-xs text-rose-400 border-rose-500/30 hover:bg-rose-500/10"
            title="Xóa đánh giá"
            onClick={() => handleDelete(r)}
          >
            <Trash2 size={14} />
          </button>
        </div>
      ),
    },
  ];

  if (!isAdmin) {
    return (
      <>
        <Navbar />
        <div className="flex items-center justify-center min-h-[80vh] text-[var(--text-secondary)] text-sm">
          Bạn không có quyền truy cập module này.
        </div>
      </>
    );
  }

  return (
    <>
      <Navbar />
      <main className="main-content bg-grid">
        <PageHeader
          title="Quản lý Đánh giá Sản phẩm"
          subtitle={`Kiểm duyệt, phản hồi đánh giá khách hàng và theo dõi trải nghiệm sản phẩm (${totalElements} đánh giá)`}
          icon="Star"
        />

        <div className="flex flex-wrap items-center gap-2 mb-4">
          {[
            { label: 'Tất cả sao', value: undefined },
            { label: '5 ★', value: 5 },
            { label: '4 ★', value: 4 },
            { label: '3 ★', value: 3 },
            { label: '2 ★', value: 2 },
            { label: '1 ★', value: 1 },
          ].map(opt => (
            <button
              key={String(opt.value)}
              onClick={() => setRatingFilter(opt.value)}
              className={`px-3 py-1.5 rounded-full text-xs font-medium transition border ${
                ratingFilter === opt.value
                  ? 'bg-amber-500/20 text-amber-300 border-amber-500/50'
                  : 'bg-white/5 text-[var(--text-secondary)] border-white/10 hover:bg-white/10'
              }`}
            >
              {opt.label}
            </button>
          ))}

          <span className="mx-1 text-white/20">|</span>

          {(['ALL', 'VISIBLE', 'HIDDEN'] as const).map(st => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded-full text-xs font-medium transition border ${
                statusFilter === st
                  ? 'bg-indigo-500/20 text-indigo-300 border-indigo-500/50'
                  : 'bg-white/5 text-[var(--text-secondary)] border-white/10 hover:bg-white/10'
              }`}
            >
              {st === 'ALL' ? 'Mọi trạng thái' : st === 'VISIBLE' ? 'Đang hiển thị' : 'Đang ẩn'}
            </button>
          ))}

          <button
            onClick={() => setUnrepliedOnly(prev => !prev)}
            className={`px-3 py-1.5 rounded-full text-xs font-medium transition border ${
              unrepliedOnly
                ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/50'
                : 'bg-white/5 text-[var(--text-secondary)] border-white/10 hover:bg-white/10'
            }`}
          >
            Chưa phản hồi
          </button>
        </div>

        <SearchActionHeader
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          placeholder="Tìm theo tên sản phẩm, người đánh giá hoặc nội dung..."
        />

        <DataTable
          data={reviews}
          columns={columns}
          loading={isLoading}
          emptyMessage="Chưa có đánh giá nào phù hợp bộ lọc"
        />

        {totalPages > 1 && (
          <div className="flex justify-center items-center gap-3 mt-5">
            <button
              className="btn-outline px-3 py-1.5 text-xs"
              disabled={page <= 0}
              onClick={() => {
                const prev = Math.max(0, page - 1);
                setPage(prev);
                loadData(prev);
              }}
            >
              Trang trước
            </button>
            <span className="text-xs text-[var(--text-secondary)]">
              Trang {page + 1} / {totalPages}
            </span>
            <button
              className="btn-outline px-3 py-1.5 text-xs"
              disabled={page + 1 >= totalPages}
              onClick={() => {
                const next = page + 1;
                setPage(next);
                loadData(next);
              }}
            >
              Trang sau
            </button>
          </div>
        )}

        {replyModalReview && (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="glass-card w-full max-w-lg p-6">
              <h3 className="text-base font-bold text-white mb-1">
                Phản hồi đánh giá #{replyModalReview.id}
              </h3>
              <p className="text-xs text-[var(--text-secondary)] mb-3">
                {replyModalReview.productName} • {replyModalReview.customerName || 'Người mua'} ({replyModalReview.rating}★)
              </p>
              <div className="p-3 rounded-lg bg-white/5 text-xs text-[var(--text-secondary)] mb-4">
                “{replyModalReview.comment}”
              </div>
              <textarea
                rows={4}
                value={replyText}
                onChange={e => setReplyText(e.target.value)}
                placeholder="Nhập nội dung phản hồi của Shop..."
                className="w-full rounded-lg bg-slate-900/70 border border-white/15 p-3 text-sm text-white focus:outline-none focus:border-indigo-400"
              />
              <div className="flex justify-end gap-2 mt-4">
                <button
                  className="btn-outline px-4 py-2 text-xs"
                  onClick={() => setReplyModalReview(null)}
                  disabled={savingReply}
                >
                  Hủy
                </button>
                <button
                  className="btn-primary px-4 py-2 text-xs"
                  onClick={handleSaveReply}
                  disabled={savingReply}
                >
                  {savingReply ? 'Đang lưu...' : 'Lưu phản hồi'}
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
    </>
  );
}

