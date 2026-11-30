'use client';

import React, { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import {
  activationIncentiveApi,
  ProgramResponse,
} from '@/modules/activationincentive/activationIncentiveApi';
import { ArrowLeft, History, Calendar, User, FileText } from 'lucide-react';

export default function ProgramHistoryPage() {
  const params = useParams();
  const programId = Number(params?.id);

  const [program, setProgram] = useState<ProgramResponse | null>(null);
  const [histories, setHistories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!programId) return;
    setLoading(true);
    Promise.all([
      activationIncentiveApi.getProgramById(programId),
      activationIncentiveApi.getProgramHistories(programId),
    ])
      .then(([p, h]) => {
        setProgram(p);
        setHistories(h || []);
      })
      .finally(() => setLoading(false));
  }, [programId]);

  return (
    <div className="p-6 max-w-4xl mx-auto space-y-6">
      <div className="flex items-center gap-3">
        <Link
          href={`/dashboard/promotions/activation/${programId}`}
          className="p-2.5 rounded-xl bg-slate-800 text-slate-300 hover:bg-slate-700 transition-colors"
        >
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight flex items-center gap-2">
            <History className="w-6 h-6 text-indigo-400" />
            Lịch Sử Điều Chỉnh: <span className="font-mono text-indigo-400">[{program?.code}]</span>
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Các phiên bản điều chỉnh và lý do thay đổi được ghi nhận
          </p>
        </div>
      </div>

      <div className="space-y-4">
        {loading ? (
          <div className="p-12 text-center text-slate-500">Đang tải lịch sử...</div>
        ) : histories.length === 0 ? (
          <div className="p-12 text-center text-slate-500 bg-slate-900/40 rounded-2xl border border-slate-800">
            Chưa có lịch sử điều chỉnh nào.
          </div>
        ) : (
          histories.map((h, idx) => (
            <div
              key={h.id || idx}
              className="p-5 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-3"
            >
              <div className="flex items-center justify-between border-b border-slate-800/60 pb-2">
                <span className="font-semibold text-white text-sm flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-300 text-xs">
                    Phiên bản #{h.versionNumber || histories.length - idx}
                  </span>
                  {h.action || 'Điều chỉnh'}
                </span>
                <span className="text-xs text-slate-400 flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5" />
                  {new Date(h.createdAt).toLocaleString('vi-VN')}
                </span>
              </div>

              <div className="text-xs text-slate-300 flex items-center gap-2">
                <User className="w-3.5 h-3.5 text-slate-400" />
                Người cập nhật: <strong className="text-white">{h.updatedByName || 'Admin'}</strong>
              </div>

              {h.notes && (
                <div className="p-3 bg-slate-800/40 rounded-xl text-xs text-amber-300/90 border border-slate-700/40 flex items-start gap-2">
                  <FileText className="w-4 h-4 flex-shrink-0 text-amber-400 mt-0.5" />
                  <div>
                    <span className="font-semibold block mb-0.5">Ghi chú điều chỉnh:</span>
                    {h.notes}
                  </div>
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
