'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { addressApi, AddressSearchResponse, OsmSuggestionDTO, AddressEnrichResult } from './addressApi';
import { MapPin, Search, X, Loader2, Home, Sparkles, Building2, Map as MapIcon, Layers } from 'lucide-react';

interface AddressSearchInputProps {
  value: string;
  onChange: (address: string) => void;
  placeholder?: string;
  provinceCode?: number;
  onAddressSelect?: (selected: AddressSearchResponse | OsmSuggestionDTO) => void;
  onEnrichResult?: (result: AddressEnrichResult) => void;
  label?: string;
  osmSearch?: boolean;
  lat?: number;
  lon?: number;
  radius?: number;
}

export default function AddressSearchInput({
  value,
  onChange,
  placeholder = 'Nhập địa chỉ để tìm kiếm...',
  provinceCode,
  onAddressSelect,
  onEnrichResult,
  label,
  osmSearch = false,
  lat,
  lon,
  radius = 5,
}: AddressSearchInputProps) {
  const [query, setQuery] = useState(value);
  const [results, setResults] = useState<(AddressSearchResponse | OsmSuggestionDTO)[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(-1);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const debounceRef = useRef<NodeJS.Timeout | null>(null);

  const typeIcon = (type: string) => {
    switch (type) {
      case 'PROVINCE': return <Building2 size={18} />;
      case 'DISTRICT': return <MapIcon size={18} />;
      case 'WARD': return <Layers size={18} />;
      default: return <MapPin size={18} />;
    }
  };

  useEffect(() => {
    setQuery(value);
  }, [value]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const doSearch = useCallback(async (q: string) => {
    if (!q.trim() || q.trim().length < 2) {
      setResults([]);
      setIsOpen(false);
      return;
    }
    setLoading(true);
    try {
      if (osmSearch) {
        const data = await addressApi.osmSuggestions({
          q,
          provinceCode,
          lat,
          lon,
          radius,
          size: 10,
        });
        setResults(data.content || []);
      } else {
        const data = provinceCode
          ? await addressApi.autocomplete(q, provinceCode)
          : await addressApi.search(q);
        setResults(data || []);
      }
      setIsOpen(true);
      setSelectedIndex(-1);
    } catch {
      setResults([]);
    } finally {
      setLoading(false);
    }
  }, [provinceCode, osmSearch, lat, lon, radius]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setQuery(val);
    onChange(val);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => doSearch(val), 300);
  };

  const handleSelect = (item: AddressSearchResponse | OsmSuggestionDTO) => {
    if ('type' in item) {
      const full = item.parentName ? `${item.name}, ${item.parentName}` : item.name;
      setQuery(full);
      onChange(full);
      setIsOpen(false);
      onAddressSelect?.(item);
      return;
    }

    setQuery(item.displayName);
    onChange(item.displayName);
    setIsOpen(false);
    onAddressSelect?.(item);

    // Call enrich API with OSM suggestion data
    if (onEnrichResult && (item.latitude || item.longitude || item.displayName)) {
      addressApi.enrichAddress({
        addressText: item.displayName,
        latitude: item.latitude,
        longitude: item.longitude,
        hintProvinceCode: item.provinceCode,
      }).then(onEnrichResult).catch(() => {});
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!isOpen || results.length === 0) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex(prev => Math.min(prev + 1, results.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex(prev => Math.max(prev - 1, 0));
    } else if (e.key === 'Enter' && selectedIndex >= 0) {
      e.preventDefault();
      handleSelect(results[selectedIndex]);
    } else if (e.key === 'Escape') {
      setIsOpen(false);
    }
  };

  const clearInput = () => {
    setQuery('');
    onChange('');
    setResults([]);
    setIsOpen(false);
    inputRef.current?.focus();
  };

  const isOsmItem = (item: AddressSearchResponse | OsmSuggestionDTO): item is OsmSuggestionDTO => {
    return !('type' in item);
  };

  return (
    <div ref={containerRef} style={{ position: 'relative', width: '100%' }}>
      {label && <label className="form-label">{label}</label>}
      <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
        <Search size={16} style={{ position: 'absolute', left: 12, color: 'var(--text-muted)', pointerEvents: 'none' }} />
        <input
          ref={inputRef}
          type="text"
          className="input-field"
          value={query}
          onChange={handleInputChange}
          onKeyDown={handleKeyDown}
          onFocus={() => { if (results.length > 0) setIsOpen(true); }}
          placeholder={placeholder}
          style={{ width: '100%', paddingLeft: 36, paddingRight: query ? 36 : 12 }}
        />
        {query && (
          <button
            onClick={clearInput}
            style={{
              position: 'absolute', right: 8, background: 'none', border: 'none',
              color: 'var(--text-muted)', cursor: 'pointer', padding: 4, display: 'flex',
            }}
          >
            {loading ? <Loader2 size={16} className="spinner" /> : <X size={16} />}
          </button>
        )}
      </div>

      {isOpen && results.length > 0 && (
        <div
          style={{
            position: 'absolute', top: '100%', left: 0, right: 0, zIndex: 100,
            marginTop: 4, borderRadius: 12, background: 'var(--surface)', border: '1px solid var(--border)',
            boxShadow: '0 8px 32px rgba(0,0,0,0.3)', maxHeight: 280, overflowY: 'auto',
          }}
        >
          {results.map((item, idx) => {
            if (isOsmItem(item)) {
              return (
                <div
                  key={`osm-${item.id}`}
                  onClick={() => handleSelect(item)}
                  onMouseEnter={() => setSelectedIndex(idx)}
                  style={{
                    display: 'flex', alignItems: 'center', gap: 10, padding: '10px 14px',
                    cursor: 'pointer', transition: 'background 0.1s',
                    background: idx === selectedIndex ? 'rgba(99,102,241,0.1)' : 'transparent',
                    borderBottom: idx < results.length - 1 ? '1px solid var(--border-light)' : 'none',
                  }}
                >
                  <Home size={16} style={{ color: 'var(--accent)', flexShrink: 0 }} />
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>{item.displayName}</div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                      {item.street && <span>{item.street} • </span>}
                      {item.city && <span>{item.city}</span>}
                    </div>
                  </div>
                  <MapPin size={14} style={{ color: 'var(--text-muted)', flexShrink: 0 }} />
                </div>
              );
            }
            return (
              <div
                key={`${item.type}-${item.code}`}
                onClick={() => handleSelect(item)}
                onMouseEnter={() => setSelectedIndex(idx)}
                style={{
                  display: 'flex', alignItems: 'center', gap: 10, padding: '10px 14px',
                  cursor: 'pointer', transition: 'background 0.1s',
                  background: idx === selectedIndex ? 'rgba(99,102,241,0.1)' : 'transparent',
                  borderBottom: idx < results.length - 1 ? '1px solid var(--border-light)' : 'none',
                }}
              >
                <span style={{ fontSize: '1.1rem' }}>{typeIcon(item.type)}</span>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>{item.name}</div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                    {item.parentName && <>{item.parentName} • </>}
                    <span style={{
                      padding: '1px 6px', borderRadius: 4, fontSize: '0.7rem',
                      background: 'rgba(99,102,241,0.1)', color: 'var(--accent)',
                    }}>
                      {item.type === 'PROVINCE' ? 'Tỉnh/TP' : item.type === 'DISTRICT' ? 'Quận/Huyện' : 'Phường/Xã'}
                    </span>
                  </div>
                </div>
                <MapPin size={14} style={{ color: 'var(--text-muted)', flexShrink: 0 }} />
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
