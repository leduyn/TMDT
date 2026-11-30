'use client';

import React, { useState, useRef, useEffect, useMemo, useCallback, useDeferredValue } from 'react';
import { ChevronDown, Search, X } from 'lucide-react';

export interface SearchableSelectOption {
  value: string | number;
  label: string;
  subLabel?: string;
}

interface SearchableSelectProps {
  options: SearchableSelectOption[];
  value?: string | number;
  onChange: (value: string | number | undefined) => void;
  placeholder?: string;
  disabled?: boolean;
  isClearable?: boolean;
  required?: boolean;
  className?: string;
  style?: React.CSSProperties;
  size?: 'sm' | 'md';
}

interface IndexedOption extends SearchableSelectOption {
  _searchKey: string;
}

export function removeVietnameseTones(str: string): string {
  return str
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim();
}

const MAX_RENDER_ITEMS = 60;

function SearchableSelectComponent({
  options,
  value,
  onChange,
  placeholder = '-- Chọn --',
  disabled = false,
  isClearable = true,
  className,
  style,
  size = 'md',
}: SearchableSelectProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  // Pre-compute normalized search strings once per options change
  const indexedOptions = useMemo<IndexedOption[]>(() => {
    return options.map(o => ({
      ...o,
      _searchKey: removeVietnameseTones(`${o.label || ''} ${o.subLabel || ''}`),
    }));
  }, [options]);

  const selectedOption = useMemo(
    () => options.find(o => String(o.value) === String(value)),
    [options, value]
  );

  // Deferred search to keep keystrokes running at 60fps with 0 input lag
  const deferredSearch = useDeferredValue(search);

  const filteredOptions = useMemo(() => {
    const q = deferredSearch.trim();
    if (!q) return indexedOptions;
    const normalizedQ = removeVietnameseTones(q);
    return indexedOptions.filter(o => o._searchKey.includes(normalizedQ));
  }, [indexedOptions, deferredSearch]);

  // Slice to render max 60 DOM items to avoid DOM explosion & layout blocking
  const visibleOptions = useMemo(() => {
    return filteredOptions.slice(0, MAX_RENDER_ITEMS);
  }, [filteredOptions]);

  // Reset highlight index when filtered list changes
  useEffect(() => {
    setHighlightedIndex(visibleOptions.length > 0 ? 0 : -1);
  }, [visibleOptions.length]);

  // Scroll highlighted option into view when navigating via keyboard
  useEffect(() => {
    if (!isOpen || highlightedIndex < 0) return;
    const el = listRef.current?.children[highlightedIndex] as HTMLElement | undefined;
    el?.scrollIntoView({ block: 'nearest' });
  }, [highlightedIndex, isOpen]);

  // Close on click outside
  useEffect(() => {
    if (!isOpen) return;
    const handle = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
        setSearch('');
      }
    };
    document.addEventListener('mousedown', handle);
    return () => document.removeEventListener('mousedown', handle);
  }, [isOpen]);

  const handleSelect = useCallback(
    (opt: SearchableSelectOption) => {
      setIsOpen(false);
      setSearch('');
      onChange(opt.value);
    },
    [onChange]
  );

  const handleClear = useCallback(() => {
    setIsOpen(false);
    setSearch('');
    onChange(undefined);
  }, [onChange]);

  const openDropdown = useCallback(() => {
    if (disabled) return;
    setIsOpen(true);
    requestAnimationFrame(() => inputRef.current?.focus());
  }, [disabled]);

  const handleTriggerClick = useCallback(() => {
    if (disabled) return;
    if (isOpen) {
      setIsOpen(false);
      setSearch('');
    } else {
      openDropdown();
    }
  }, [disabled, isOpen, openDropdown]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (!isOpen) {
        if (e.key === 'Enter' || e.key === 'ArrowDown' || e.key === ' ') {
          e.preventDefault();
          openDropdown();
        }
        return;
      }

      switch (e.key) {
        case 'ArrowDown':
          e.preventDefault();
          setHighlightedIndex(prev =>
            prev < visibleOptions.length - 1 ? prev + 1 : 0
          );
          break;
        case 'ArrowUp':
          e.preventDefault();
          setHighlightedIndex(prev =>
            prev > 0 ? prev - 1 : visibleOptions.length - 1
          );
          break;
        case 'Enter':
          e.preventDefault();
          if (highlightedIndex >= 0 && highlightedIndex < visibleOptions.length) {
            handleSelect(visibleOptions[highlightedIndex]);
          }
          break;
        case 'Escape':
          e.preventDefault();
          setIsOpen(false);
          setSearch('');
          break;
      }
    },
    [isOpen, openDropdown, visibleOptions, highlightedIndex, handleSelect]
  );

  const hasValue = value !== undefined && value !== null && value !== '';
  const triggerText = selectedOption ? selectedOption.label : placeholder;
  const isSm = size === 'sm';

  return (
    <div
      ref={containerRef}
      className={className}
      style={{
        position: 'relative',
        width: '100%',
        ...style,
      }}
      onKeyDown={handleKeyDown}
    >
      {/* Trigger Button */}
      <div
        role="combobox"
        aria-expanded={isOpen}
        aria-haspopup="listbox"
        tabIndex={disabled ? -1 : 0}
        onClick={handleTriggerClick}
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: isSm ? '6px 10px' : '9px 12px',
          borderRadius: 10,
          border: `1px solid ${isOpen ? 'var(--accent)' : 'var(--border)'}`,
          background: 'var(--input-bg)',
          color: selectedOption ? 'var(--text-primary)' : 'var(--text-muted)',
          fontSize: isSm ? '0.85rem' : '0.92rem',
          cursor: disabled ? 'not-allowed' : 'pointer',
          opacity: disabled ? 0.5 : 1,
          minHeight: isSm ? 34 : 40,
          userSelect: 'none',
          transition: 'border-color 0.15s ease, box-shadow 0.15s ease',
          outline: 'none',
          boxShadow: isOpen ? '0 0 0 3px var(--accent-glow)' : 'none',
        }}
        onMouseEnter={e => {
          if (!disabled && !isOpen) {
            e.currentTarget.style.borderColor = 'var(--accent)';
          }
        }}
        onMouseLeave={e => {
          if (!disabled && !isOpen) {
            e.currentTarget.style.borderColor = 'var(--border)';
          }
        }}
      >
        <span
          style={{
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
            flex: 1,
            lineHeight: 1.3,
          }}
        >
          {triggerText}
        </span>

        <div style={{ display: 'flex', alignItems: 'center', flexShrink: 0, marginLeft: 6 }}>
          {isClearable && hasValue && !disabled && (
            <span
              role="button"
              tabIndex={-1}
              onClick={e => {
                e.stopPropagation();
                handleClear();
              }}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: 2,
                marginRight: 4,
                borderRadius: 4,
                color: 'var(--text-muted)',
                cursor: 'pointer',
                transition: 'color 0.15s',
              }}
              onMouseEnter={e => (e.currentTarget.style.color = 'var(--danger)')}
              onMouseLeave={e => (e.currentTarget.style.color = 'var(--text-muted)')}
              title="Xóa lựa chọn"
            >
              <X size={14} />
            </span>
          )}

          <ChevronDown
            size={16}
            style={{
              color: 'var(--text-muted)',
              transform: isOpen ? 'rotate(180deg)' : 'none',
              transition: 'transform 0.15s ease',
            }}
          />
        </div>
      </div>

      {/* Dropdown Menu */}
      {isOpen && (
        <div
          style={{
            position: 'absolute',
            top: 'calc(100% + 4px)',
            left: 0,
            right: 0,
            background: 'var(--bg-card)',
            border: '1px solid var(--border)',
            borderRadius: 10,
            zIndex: 1050,
            overflow: 'hidden',
            boxShadow: 'var(--card-shadow, 0 10px 25px rgba(0,0,0,0.3))',
            animation: 'fadeIn 0.12s ease-out',
          }}
        >
          {/* Search Bar inside Dropdown */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              padding: '8px 10px',
              borderBottom: '1px solid var(--border)',
              background: 'var(--bg-card-hover)',
            }}
          >
            <Search size={15} style={{ color: 'var(--text-muted)', flexShrink: 0 }} />
            <input
              ref={inputRef}
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Tìm kiếm..."
              style={{
                width: '100%',
                border: 'none',
                background: 'transparent',
                color: 'var(--text-primary)',
                fontSize: '0.85rem',
                outline: 'none',
                padding: 0,
              }}
            />
            {search && (
              <X
                size={14}
                style={{ color: 'var(--text-muted)', cursor: 'pointer', flexShrink: 0 }}
                onClick={() => setSearch('')}
              />
            )}
          </div>

          {/* List of Options */}
          <div
            ref={listRef}
            role="listbox"
            style={{ maxHeight: 220, overflowY: 'auto', padding: '4px 0' }}
          >
            {visibleOptions.length === 0 ? (
              <div
                style={{
                  padding: '16px',
                  color: 'var(--text-muted)',
                  fontSize: '0.85rem',
                  textAlign: 'center',
                }}
              >
                Không tìm thấy kết quả
              </div>
            ) : (
              visibleOptions.map((opt, idx) => {
                const isSelected = String(opt.value) === String(value);
                const isHighlighted = idx === highlightedIndex;
                return (
                  <div
                    key={opt.value}
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => handleSelect(opt)}
                    style={{
                      padding: '8px 12px',
                      cursor: 'pointer',
                      fontSize: '0.86rem',
                      color: isSelected ? 'var(--accent-light, var(--accent))' : 'var(--text-primary)',
                      background: isHighlighted
                        ? 'rgba(99, 102, 241, 0.12)'
                        : isSelected
                        ? 'rgba(99, 102, 241, 0.08)'
                        : 'transparent',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 2,
                    }}
                    onMouseEnter={e => {
                      if (!isHighlighted && !isSelected) {
                        e.currentTarget.style.background = 'rgba(99, 102, 241, 0.06)';
                      }
                    }}
                    onMouseLeave={e => {
                      if (!isHighlighted && !isSelected) {
                        e.currentTarget.style.background = 'transparent';
                      }
                    }}
                  >
                    <span style={{ fontWeight: isSelected ? 600 : 400 }}>{opt.label}</span>
                    {opt.subLabel && (
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                        {opt.subLabel}
                      </span>
                    )}
                  </div>
                );
              })
            )}

            {filteredOptions.length > MAX_RENDER_ITEMS && (
              <div
                style={{
                  padding: '7px 12px',
                  fontSize: '0.76rem',
                  color: 'var(--text-muted)',
                  textAlign: 'center',
                  borderTop: '1px dashed var(--border)',
                  background: 'var(--bg-card-hover)',
                }}
              >
                Hiển thị {MAX_RENDER_ITEMS} / {filteredOptions.length} kết quả (gõ thêm để thu hẹp)
              </div>
            )}
          </div>

          {/* Bottom Clear Option if has value */}
          {isClearable && hasValue && (
            <div style={{ padding: '6px 8px', borderTop: '1px solid var(--border)' }}>
              <button
                type="button"
                onClick={handleClear}
                style={{
                  width: '100%',
                  padding: '5px 8px',
                  borderRadius: 6,
                  border: 'none',
                  background: 'transparent',
                  color: 'var(--danger)',
                  cursor: 'pointer',
                  fontSize: '0.8rem',
                  textAlign: 'center',
                  transition: 'background 0.15s',
                }}
                onMouseEnter={e => (e.currentTarget.style.background = 'rgba(239, 68, 68, 0.1)')}
                onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
              >
                Xoá lựa chọn
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

const SearchableSelect = React.memo(SearchableSelectComponent);
export default SearchableSelect;
