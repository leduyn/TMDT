'use client';

import { useState, useEffect } from 'react';
import { addressApi, CurrentRegionDTO } from './addressApi';
import { ChevronDown, Loader2 } from 'lucide-react';

interface CascadeAddressSelectProps {
  onAddressChange: (address: {
    province: string;
    ward: string;
    detail: string;
    provinceCode: number | undefined;
    wardCode: number | undefined;
  }) => void;
  defaultValues?: {
    province?: string;
    ward?: string;
    detail?: string;
  };
}

export default function CascadeAddressSelect({ onAddressChange, defaultValues }: CascadeAddressSelectProps) {
  const [provinces, setProvinces] = useState<CurrentRegionDTO[]>([]);
  const [wards, setWards] = useState<CurrentRegionDTO[]>([]);

  const [selectedProvince, setSelectedProvince] = useState<CurrentRegionDTO | null>(null);
  const [selectedWard, setSelectedWard] = useState<CurrentRegionDTO | null>(null);
  const [addressDetail, setAddressDetail] = useState('');

  const [loadingProvinces, setLoadingProvinces] = useState(true);
  const [loadingWards, setLoadingWards] = useState(false);

  useEffect(() => {
    setLoadingProvinces(true);
    addressApi.getCurrentProvinces()
      .then(setProvinces)
      .catch(() => {})
      .finally(() => setLoadingProvinces(false));
  }, []);

  useEffect(() => {
    if (defaultValues?.detail) setAddressDetail(defaultValues.detail);
  }, [defaultValues?.detail]);

  const handleProvinceChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const val = e.target.value;
    if (!val) {
      setSelectedProvince(null);
      setWards([]);
      setSelectedWard(null);
      emitChange(null, null, addressDetail);
      return;
    }
    const prov = provinces.find(p => p.name === val) || null;
    setSelectedProvince(prov);
    setSelectedWard(null);

    if (prov) {
      setLoadingWards(true);
      addressApi.getCurrentWards(prov.code)
        .then(setWards)
        .catch(() => setWards([]))
        .finally(() => setLoadingWards(false));
    }
    emitChange(prov, null, addressDetail);
  };

  const handleWardChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const val = e.target.value;
    const ward = val ? wards.find(w => w.name === val) || null : null;
    setSelectedWard(ward);
    emitChange(selectedProvince, ward, addressDetail);
  };

  const handleDetailChange = (val: string) => {
    setAddressDetail(val);
    emitChange(selectedProvince, selectedWard, val);
  };

  const emitChange = (
    prov: CurrentRegionDTO | null,
    ward: CurrentRegionDTO | null,
    detail: string,
  ) => {
    onAddressChange({
      province: prov?.name || '',
      ward: ward?.name || '',
      detail,
      provinceCode: prov?.code,
      wardCode: ward?.code,
    });
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div className="form-group">
        <label className="form-label">Tỉnh/Thành phố</label>
        <div style={{ position: 'relative' }}>
          <select
            className="input-field"
            value={selectedProvince?.name || ''}
            onChange={handleProvinceChange}
            style={{ width: '100%', appearance: 'none' }}
          >
            <option value="">-- Chọn Tỉnh/Thành phố --</option>
            {provinces.map(p => (
              <option key={p.code} value={p.name}>{p.name}</option>
            ))}
          </select>
          <ChevronDown size={16} style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)', pointerEvents: 'none' }} />
          {loadingProvinces && <Loader2 size={16} className="spinner" style={{ position: 'absolute', right: 36, top: '50%', transform: 'translateY(-50%)' }} />}
        </div>
      </div>

      {loadingWards ? (
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--text-muted)', fontSize: '0.85rem' }}>
          <Loader2 size={14} className="spinner" /> Đang tải phường/xã...
        </div>
      ) : selectedProvince && (
        <div className="form-group">
          <label className="form-label">Phường/Xã</label>
          <div style={{ position: 'relative' }}>
            <select
              className="input-field"
              value={selectedWard?.name || ''}
              onChange={handleWardChange}
              style={{ width: '100%', appearance: 'none' }}
            >
              <option value="">-- Chọn Phường/Xã --</option>
              {wards.map(w => (
                <option key={w.code} value={w.name}>{w.name}</option>
              ))}
            </select>
            <ChevronDown size={16} style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)', pointerEvents: 'none' }} />
          </div>
        </div>
      )}

      <div className="form-group">
        <label className="form-label">Số nhà, đường, thôn/xóm</label>
        <input
          type="text"
          className="input-field"
          value={addressDetail}
          onChange={e => handleDetailChange(e.target.value)}
          placeholder="VD: 123 đường ABC"
        />
      </div>
    </div>
  );
}
