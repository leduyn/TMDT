'use client';

import { ChevronLeft, ChevronRight } from 'lucide-react';

interface PaginationProps {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}

export default function Pagination({ currentPage, totalPages, onPageChange }: PaginationProps) {
  if (totalPages <= 1) return null;

  const pages: number[] = [];
  const maxVisible = 5;
  let start = Math.max(0, currentPage - Math.floor(maxVisible / 2));
  let end = Math.min(totalPages, start + maxVisible);
  if (end - start < maxVisible) {
    start = Math.max(0, end - maxVisible);
  }

  for (let i = start; i < end; i++) {
    pages.push(i);
  }

  return (
    <div style={{
      display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4,
      padding: '16px 0',
    }}>
      <button
        onClick={() => onPageChange(currentPage - 1)}
        disabled={currentPage === 0}
        style={{
          padding: '8px 12px', borderRadius: 6, cursor: currentPage === 0 ? 'not-allowed' : 'pointer',
          border: '1.5px solid var(--border)', background: 'var(--bg-card)',
          color: currentPage === 0 ? 'var(--text-muted)' : 'var(--text-primary)',
          display: 'flex', alignItems: 'center', gap: 4, fontSize: '0.85rem',
          opacity: currentPage === 0 ? 0.5 : 1,
        }}
      >
        <ChevronLeft size={16} />
        <span>Trước</span>
      </button>

      {start > 0 && (
        <>
          <button
            onClick={() => onPageChange(0)}
            style={{
              width: 36, height: 36, borderRadius: 6, cursor: 'pointer',
              border: '1.5px solid var(--border)', background: 'var(--bg-card)',
              color: 'var(--text-primary)', fontSize: '0.85rem', fontWeight: 500,
            }}
          >
            1
          </button>
          {start > 1 && <span style={{ color: 'var(--text-muted)', padding: '0 4px' }}>...</span>}
        </>
      )}

      {pages.map(i => (
        <button
          key={i}
          onClick={() => onPageChange(i)}
          style={{
            width: 36, height: 36, borderRadius: 6, cursor: 'pointer',
            border: i === currentPage ? '1.5px solid var(--accent)' : '1.5px solid var(--border)',
            background: i === currentPage ? 'rgba(99,102,241,0.12)' : 'var(--bg-card)',
            color: i === currentPage ? 'var(--accent)' : 'var(--text-primary)',
            fontSize: '0.85rem', fontWeight: i === currentPage ? 700 : 500,
          }}
        >
          {i + 1}
        </button>
      ))}

      {end < totalPages && (
        <>
          {end < totalPages - 1 && <span style={{ color: 'var(--text-muted)', padding: '0 4px' }}>...</span>}
          <button
            onClick={() => onPageChange(totalPages - 1)}
            style={{
              width: 36, height: 36, borderRadius: 6, cursor: 'pointer',
              border: '1.5px solid var(--border)', background: 'var(--bg-card)',
              color: 'var(--text-primary)', fontSize: '0.85rem', fontWeight: 500,
            }}
          >
            {totalPages}
          </button>
        </>
      )}

      <button
        onClick={() => onPageChange(currentPage + 1)}
        disabled={currentPage >= totalPages - 1}
        style={{
          padding: '8px 12px', borderRadius: 6, cursor: currentPage >= totalPages - 1 ? 'not-allowed' : 'pointer',
          border: '1.5px solid var(--border)', background: 'var(--bg-card)',
          color: currentPage >= totalPages - 1 ? 'var(--text-muted)' : 'var(--text-primary)',
          display: 'flex', alignItems: 'center', gap: 4, fontSize: '0.85rem',
          opacity: currentPage >= totalPages - 1 ? 0.5 : 1,
        }}
      >
        <span>Sau</span>
        <ChevronRight size={16} />
      </button>
    </div>
  );
}
