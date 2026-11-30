'use client';

import React, { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { agencyRebateApi, AgencyRebateProgramDTO } from '@/modules/rebate/agencyRebateApi';
import AgencyRebateForm from '@/modules/rebate/AgencyRebateForm';
import { AlertCircle } from 'lucide-react';

export default function EditRebateProgramPage() {
  const params = useParams();
  const id = Number(params?.id);
  const [data, setData] = useState<AgencyRebateProgramDTO | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    agencyRebateApi
      .getProgramById(id)
      .then((res) => setData(res))
      .catch((err) => setError(err.message || 'Không thể tải chi tiết chương trình'))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <div className="p-12 text-center text-slate-400">
        <div className="inline-block animate-spin rounded-full h-8 w-8 border-2 border-amber-500 border-t-transparent mb-3"></div>
        <p className="text-sm">Đang tải thông tin chương trình chiết khấu...</p>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="p-12 text-center text-rose-400 flex flex-col items-center">
        <AlertCircle className="w-10 h-10 mb-2 opacity-80" />
        <p className="text-sm font-medium">{error || 'Không tìm thấy chương trình'}</p>
      </div>
    );
  }

  return <AgencyRebateForm initialData={data} isEdit={true} />;
}
