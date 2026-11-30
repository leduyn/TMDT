'use client';

import React, { useState, useMemo, useRef, useEffect } from 'react';
import { AgencyDTO } from '@/modules/agency/agencyApi';
import { Search, X, Check, Building2, UserX, Plus } from 'lucide-react';
import { removeVietnameseTones } from '@/components/ui/SearchableSelect';

interface AgencyPickerProps {
  label: string;
  description?: string;
  placeholder?: string;
  selectedIds: number[];
  onChange: (ids: number[]) => void;
  agencies: AgencyDTO[];
  variant?: 'whitelist' | 'blacklist';
}

export default function AgencyPicker({
  label,
  description,
  placeholder = 'Tìm đại lý theo tên, mã, SĐT, biệt danh...',
  selectedIds,
  onChange,
  agencies,
  variant = 'whitelist',
}: AgencyPickerProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Map of all agencies by ID for fast lookup
  const agencyMap = useMemo(() => {
    const map = new Map<number, AgencyDTO>();
    for (const a of agencies) {
      map.set(a.id, a);
    }
    return map;
  }, [agencies]);

  // Selected agency objects
  const selectedAgencies = useMemo(() => {
    return selectedIds
      .map((id) => agencyMap.get(id))
      .filter((a): a is AgencyDTO => a !== undefined);
  }, [selectedIds, agencyMap]);

  // Filtered agencies based on search term
  const filteredAgencies = useMemo(() => {
    const q = removeVietnameseTones(searchTerm.trim());
    const unselected = agencies.filter((a) => !selectedIds.includes(a.id));
    if (!q) {
      return unselected.slice(0, 30);
    }
    return unselected
      .filter((a) => {
        const fullStr = `${a.code || ''} ${a.name || ''} ${a.nickname || ''} ${a.phone || ''} ${a.representativeName || ''}`;
        return removeVietnameseTones(fullStr).includes(q);
      })
      .slice(0, 30);
  }, [agencies, selectedIds, searchTerm]);

  const handleSelect = (id: number) => {
    if (!selectedIds.includes(id)) {
      onChange([...selectedIds, id]);
    }
  };

  const handleRemove = (id: number) => {
    onChange(selectedIds.filter((item) => item !== id));
  };

  const handleClearAll = () => {
    onChange([]);
  };

  const isWhitelist = variant === 'whitelist';

  return (
    <div className="space-y-2" ref={containerRef}>
      <div className="flex items-center justify-between">
        <label className="text-xs font-semibold text-slate-300 flex items-center space-x-1.5">
          {isWhitelist ? (
            <Building2 className="w-3.5 h-3.5 text-amber-400" />
          ) : (
            <UserX className="w-3.5 h-3.5 text-rose-400" />
          )}
          <span>{label}</span>
          <span className="text-[11px] font-normal text-slate-500">
            ({selectedIds.length} đại lý đã chọn)
          </span>
        </label>

        {selectedIds.length > 0 && (
          <button
            type="button"
            onClick={handleClearAll}
            className="text-[11px] text-slate-400 hover:text-rose-400 transition-colors"
          >
            Xóa tất cả
          </button>
        )}
      </div>

      {description && <p className="text-[11px] text-slate-500">{description}</p>}

      {/* Selected tags */}
      {selectedAgencies.length > 0 && (
        <div className="flex flex-wrap gap-1.5 p-2 bg-slate-950/80 border border-slate-800 rounded-xl max-h-36 overflow-y-auto">
          {selectedAgencies.map((agency) => (
            <span
              key={agency.id}
              className={`inline-flex items-center space-x-1 pl-2 pr-1.5 py-1 rounded-lg text-xs font-medium border ${
                isWhitelist
                  ? 'bg-amber-500/10 text-amber-300 border-amber-500/30'
                  : 'bg-rose-500/10 text-rose-300 border-rose-500/30'
              }`}
            >
              <span className="font-mono text-[11px] font-bold opacity-80 mr-1">
                {agency.code}
              </span>
              <span className="max-w-[160px] truncate">{agency.name}</span>
              <button
                type="button"
                onClick={() => handleRemove(agency.id)}
                className="p-0.5 hover:bg-slate-800 rounded transition-colors text-slate-400 hover:text-white"
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          ))}
        </div>
      )}

      {/* Search Input & Dropdown */}
      <div className="relative">
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setIsOpen(true);
            }}
            onFocus={() => setIsOpen(true)}
            placeholder={placeholder}
            className="w-full pl-8 pr-4 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-500/60"
          />
        </div>

        {/* Dropdown list */}
        {isOpen && (
          <div className="absolute z-30 left-0 right-0 mt-1 bg-slate-900 border border-slate-700/80 rounded-xl shadow-2xl max-h-56 overflow-y-auto">
            {filteredAgencies.length === 0 ? (
              <div className="p-3 text-center text-xs text-slate-500">
                {agencies.length === 0
                  ? 'Đang tải danh sách đại lý...'
                  : 'Không tìm thấy đại lý phù hợp'}
              </div>
            ) : (
              <div className="py-1 divide-y divide-slate-800/60">
                {filteredAgencies.map((agency) => (
                  <button
                    key={agency.id}
                    type="button"
                    onClick={() => {
                      handleSelect(agency.id);
                      setSearchTerm('');
                    }}
                    className="w-full text-left px-3 py-2 hover:bg-slate-800/80 transition-colors flex items-center justify-between group"
                  >
                    <div>
                      <div className="flex items-center space-x-2">
                        <span className="font-mono text-xs font-bold text-amber-400">
                          {agency.code}
                        </span>
                        <span className="text-xs font-medium text-white group-hover:text-amber-300">
                          {agency.name}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-400 mt-0.5 flex items-center space-x-2">
                        {agency.phone && <span>SĐT: {agency.phone}</span>}
                        {agency.type && <span>• {agency.type}</span>}
                        {agency.representativeName && (
                          <span>• ĐD: {agency.representativeName}</span>
                        )}
                      </div>
                    </div>

                    <div className="p-1 rounded-md bg-slate-800 group-hover:bg-amber-500 group-hover:text-black text-slate-400 transition-colors">
                      <Plus className="w-3.5 h-3.5" />
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
