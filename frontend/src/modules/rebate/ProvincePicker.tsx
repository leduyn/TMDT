'use client';

import React, { useState, useMemo } from 'react';
import { MapPin, Search, X, Check, Globe } from 'lucide-react';
import { removeVietnameseTones } from '@/components/ui/SearchableSelect';

const VIETNAM_PROVINCES = [
  'An Giang', 'Bà Rịa - Vũng Tàu', 'Bắc Giang', 'Bắc Kạn', 'Bạc Liêu', 'Bắc Ninh',
  'Bến Tre', 'Bình Định', 'Bình Dương', 'Bình Phước', 'Bình Thuận', 'Cà Mau',
  'Cần Thơ', 'Cao Bằng', 'Đà Nẵng', 'Đắk Lắk', 'Đắk Nông', 'Điện Biên',
  'Đồng Nai', 'Đồng Tháp', 'Gia Lai', 'Hà Giang', 'Hà Nam', 'Hà Nội',
  'Hà Tĩnh', 'Hải Dương', 'Hải Phòng', 'Hậu Giang', 'Hòa Bình', 'Hưng Yên',
  'Khánh Hòa', 'Kiên Giang', 'Kon Tum', 'Lai Châu', 'Lâm Đồng', 'Lạng Sơn',
  'Lào Cai', 'Long An', 'Nam Định', 'Nghệ An', 'Ninh Bình', 'Ninh Thuận',
  'Phú Thọ', 'Phú Yên', 'Quảng Bình', 'Quảng Nam', 'Quảng Ngãi', 'Quảng Ninh',
  'Quảng Trị', 'Sóc Trăng', 'Sơn La', 'Tây Ninh', 'Thái Bình', 'Thái Nguyên',
  'Thanh Hóa', 'Thừa Thiên Huế', 'Tiền Giang', 'TP. Hồ Chí Minh', 'Trà Vinh',
  'Tuyên Quang', 'Vĩnh Long', 'Vĩnh Phúc', 'Yên Bái'
];

interface ProvincePickerProps {
  value: string; // 'ALL' or comma-separated
  onChange: (value: string) => void;
}

export default function ProvincePicker({ value, onChange }: ProvincePickerProps) {
  const isAll = !value || value === 'ALL';
  const selectedList = useMemo(() => {
    if (isAll) return [];
    return value.split(',').map((s) => s.trim()).filter(Boolean);
  }, [value, isAll]);

  const [search, setSearch] = useState('');
  const [isOpen, setIsOpen] = useState(false);

  const filteredProvinces = useMemo(() => {
    const q = removeVietnameseTones(search.trim());
    if (!q) return VIETNAM_PROVINCES;
    return VIETNAM_PROVINCES.filter((p) =>
      removeVietnameseTones(p).includes(q)
    );
  }, [search]);

  const handleToggleProvince = (province: string) => {
    if (isAll) {
      // Switching from ALL to single selected province
      onChange(province);
      return;
    }

    if (selectedList.includes(province)) {
      const next = selectedList.filter((p) => p !== province);
      onChange(next.length === 0 ? 'ALL' : next.join(', '));
    } else {
      const next = [...selectedList, province];
      onChange(next.join(', '));
    }
  };

  const handleSelectAll = () => {
    onChange('ALL');
  };

  const handleClearSelected = () => {
    onChange('ALL');
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <label className="text-xs font-semibold text-slate-300 flex items-center space-x-1.5">
          <MapPin className="w-3.5 h-3.5 text-indigo-400" />
          <span>Khu vực / Tỉnh thành áp dụng</span>
        </label>

        <div className="flex items-center space-x-2">
          <button
            type="button"
            onClick={handleSelectAll}
            className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all flex items-center space-x-1 ${
              isAll
                ? 'bg-indigo-600 text-white'
                : 'bg-slate-800 text-slate-400 hover:text-white'
            }`}
          >
            <Globe className="w-3 h-3" />
            <span>Toàn quốc (63 tỉnh thành)</span>
          </button>
        </div>
      </div>

      {/* Selected tags */}
      {!isAll && selectedList.length > 0 && (
        <div className="flex flex-wrap gap-1.5 p-2 bg-slate-950/80 border border-slate-800 rounded-xl max-h-32 overflow-y-auto">
          {selectedList.map((province) => (
            <span
              key={province}
              className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-md text-xs font-medium bg-indigo-500/10 text-indigo-300 border border-indigo-500/30"
            >
              <span>{province}</span>
              <button
                type="button"
                onClick={() => handleToggleProvince(province)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          ))}
          <button
            type="button"
            onClick={handleClearSelected}
            className="text-[11px] text-slate-400 hover:text-rose-400 px-1.5 py-0.5"
          >
            Đặt lại (Về Toàn quốc)
          </button>
        </div>
      )}

      {/* Province selector search & dropdown toggle */}
      <div className="relative">
        <div className="flex items-center space-x-2">
          <div className="relative flex-1">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onFocus={() => setIsOpen(true)}
              placeholder="Tìm và chọn tỉnh thành (Hà Nội, TP.HCM, Đà Nẵng...)"
              className="w-full pl-8 pr-4 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500/60"
            />
          </div>

          <button
            type="button"
            onClick={() => setIsOpen(!isOpen)}
            className="px-3 py-2 bg-slate-850 hover:bg-slate-800 border border-slate-800 rounded-xl text-xs text-slate-300 whitespace-nowrap"
          >
            {isOpen ? 'Thu gọn' : 'Xem danh sách 63 tỉnh'}
          </button>
        </div>

        {isOpen && (
          <div className="mt-2 p-3 bg-slate-900 border border-slate-700/80 rounded-xl shadow-2xl space-y-2 max-h-56 overflow-y-auto">
            <div className="flex items-center justify-between text-xs text-slate-400 pb-1 border-b border-slate-800">
              <span>Bấm vào tỉnh thành để thêm/bỏ:</span>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="text-slate-400 hover:text-white text-[11px]"
              >
                Đóng
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-1">
              {filteredProvinces.map((prov) => {
                const selected = !isAll && selectedList.includes(prov);
                return (
                  <button
                    key={prov}
                    type="button"
                    onClick={() => handleToggleProvince(prov)}
                    className={`px-2 py-1.5 rounded-lg text-xs text-left transition-colors flex items-center justify-between ${
                      selected
                        ? 'bg-indigo-600/30 text-indigo-200 border border-indigo-500/40 font-semibold'
                        : 'hover:bg-slate-800 text-slate-300'
                    }`}
                  >
                    <span className="truncate">{prov}</span>
                    {selected && <Check className="w-3 h-3 text-indigo-400 shrink-0 ml-1" />}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
