'use client';

import { useState, useEffect } from 'react';
import { addressApi, AddressConvertResponse, CandidateLegacyWard, CurrentRegionDTO, EntityAddressMappingRequest } from './addressApi';
import { customerApi, CustomerDTO } from '@/modules/customer/customerApi';
import { agencyApi, AgencyDTO } from '@/modules/agency/agencyApi';
import { ArrowLeftRight, Loader2, CheckCircle, XCircle, ChevronDown, Save, Building2, Users, Search, MapPin } from 'lucide-react';

export default function AddressConvertTool() {
  const [inputAddress, setInputAddress] = useState('');
  const [direction, setDirection] = useState<'LEGACY_TO_CURRENT' | 'CURRENT_TO_LEGACY'>('LEGACY_TO_CURRENT');
  const [result, setResult] = useState<AddressConvertResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [selectedLegacyWard, setSelectedLegacyWard] = useState<CandidateLegacyWard | null>(null);
  const [selectedCurrentWard, setSelectedCurrentWard] = useState<CurrentRegionDTO | null>(null);

  // Search suggestions state
  const [suggestions, setSuggestions] = useState<import('./addressApi').UnifiedSuggestionDTO[]>([]);
  const [searchingSuggestions, setSearchingSuggestions] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);

  // Simple save state (no entity mapping)
  const [savingAddress, setSavingAddress] = useState(false);
  const [saveAddressError, setSaveAddressError] = useState('');
  const [saveAddressSuccess, setSaveAddressSuccess] = useState(false);

  const extractStreet = (input: string, namesToRemove: (string | null)[]): string => {
    let street = input;
    for (const name of namesToRemove) {
      if (name) {
        const parts = street.split(',').map(s => s.trim());
        const filtered = parts.filter(p => p.toLowerCase() !== name.toLowerCase());
        street = filtered.join(', ');
      }
    }
    return street || input;
  };

  const handleSearchSuggestions = async () => {
    const q = inputAddress.trim();
    if (!q) return;
    setSearchingSuggestions(true);
    setShowSuggestions(true);
    try {
      const results = await addressApi.suggestAll(q);
      setSuggestions(results);
    } catch {
      setSuggestions([]);
    } finally {
      setSearchingSuggestions(false);
    }
  };

  const handleSelectSuggestion = (s: import('./addressApi').UnifiedSuggestionDTO) => {
    setShowSuggestions(false);
    // Fill the input with structured address (housenumber, street, subdistrict, district, province)
    if (s.source === 'geojson' && s.structuredAddress) {
      setInputAddress(s.structuredAddress);
    } else {
      setInputAddress(s.fullAddress);
    }
    // If it has direct conversion result, skip convert and go straight to save
    setResult({
      originalAddress: s.fullAddress,
      convertedAddress: s.fullAddress,
      success: true,
      message: '',
      targetProvince: s.provinceName || null,
      targetDistrict: s.districtName || null,
      targetWard: s.wardName || null,
      targetProvinceCode: s.provinceCode || null,
      targetDistrictCode: s.districtCode || null,
      targetWardCode: s.wardCode || null,
      originalProvince: null,
      originalDistrict: null,
      originalWard: null,
      originalProvinceCode: null,
      originalDistrictCode: null,
      originalWardCode: null,
      candidateLegacyWards: undefined,
    });
    // Set lat/lon from GeoJSON if available
    if (s.latitude) setSelectedLat(s.latitude);
    if (s.longitude) setSelectedLon(s.longitude);
  };

  const [selectedLat, setSelectedLat] = useState<number | null>(null);
  const [selectedLon, setSelectedLon] = useState<number | null>(null);

  // Check GeoJSON status on mount
  const [geoJsonStatus, setGeoJsonStatus] = useState<{ loaded: boolean; featureCount: number; loadError: string } | null>(null);
  useEffect(() => {
    addressApi.getGeoJsonStatus().then(setGeoJsonStatus).catch(() => {});
  }, []);

  const handleSaveAddress = async () => {
    if (!result || !result.success) return;
    setSaveAddressError('');
    setSaveAddressSuccess(false);
    setSavingAddress(true);
    try {
      const isC2L = direction === 'CURRENT_TO_LEGACY';

      // LEGACY_TO_CURRENT: target = current, original = legacy
      // CURRENT_TO_LEGACY: target = legacy, original = current
      const street = extractStreet(result.originalAddress, [
        isC2L ? result.originalWard : result.targetWard,
        isC2L ? result.originalDistrict : result.targetDistrict,
        isC2L ? result.originalProvince : result.targetProvince,
        !isC2L ? result.originalWard : result.targetWard,
        !isC2L ? result.originalDistrict : result.targetDistrict,
        !isC2L ? result.originalProvince : result.targetProvince,
      ]);
      const dto: import('./addressApi').AddressDTO = {
        id: 0,
        fullAddress: isC2L ? result.originalAddress : (result.convertedAddress || result.originalAddress),
        streetAddress: street || null,
        wardName: isC2L ? (result.originalWard || null) : (result.targetWard || null),
        wardCode: isC2L ? (result.originalWardCode || null) : (result.targetWardCode || null),
        districtName: isC2L ? (result.originalDistrict || null) : (result.targetDistrict || null),
        districtCode: isC2L ? (result.originalDistrictCode || null) : (result.targetDistrictCode || null),
        provinceName: isC2L ? (result.originalProvince || null) : (result.targetProvince || null),
        provinceCode: isC2L ? (result.originalProvinceCode || null) : (result.targetProvinceCode || null),
        legacyFullAddress: isC2L ? (result.convertedAddress || null) : result.originalAddress,
        legacyWardName: isC2L ? (result.targetWard || null) : (result.originalWard || null),
        legacyWardCode: isC2L ? (result.targetWardCode || null) : (result.originalWardCode || null),
        legacyDistrictName: isC2L ? (result.targetDistrict || null) : (result.originalDistrict || null),
        legacyDistrictCode: isC2L ? (result.targetDistrictCode || null) : (result.originalDistrictCode || null),
        legacyProvinceName: isC2L ? (result.targetProvince || null) : (result.originalProvince || null),
        legacyProvinceCode: isC2L ? (result.targetProvinceCode || null) : (result.originalProvinceCode || null),
        latitude: selectedLat || null,
        longitude: selectedLon || null,
      };
      await addressApi.saveAddress(dto);
      setSaveAddressSuccess(true);
      setSaveAddressError('');
    } catch (err: any) {
      setSaveAddressError(err.message || 'Lỗi khi lưu địa chỉ');
    } finally {
      setSavingAddress(false);
    }
  };

  // Save & Map state
  const [entityType, setEntityType] = useState<'CUSTOMER' | 'AGENCY'>('CUSTOMER');
  const [customers, setCustomers] = useState<CustomerDTO[]>([]);
  const [agencies, setAgencies] = useState<AgencyDTO[]>([]);
  const [selectedEntityId, setSelectedEntityId] = useState<number | ''>('');
  const [addressType, setAddressType] = useState<'SHIPPING' | 'BILLING' | 'GENERAL'>('SHIPPING');
  const [receiverName, setReceiverName] = useState('');
  const [receiverPhone, setReceiverPhone] = useState('');
  const [isDefault, setIsDefault] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [saveSuccess, setSaveSuccess] = useState(false);

  useEffect(() => {
    if (entityType === 'CUSTOMER') {
      customerApi.getAll().then(setCustomers).catch(() => setCustomers([]));
    } else {
      agencyApi.getAll().then(setAgencies).catch(() => setAgencies([]));
    }
    setSelectedEntityId('');
  }, [entityType]);

  const handleSaveMap = async () => {
    if (!result || !result.success) return;
    if (!selectedEntityId) {
      setSaveError('Vui lòng chọn đối tượng');
      return;
    }
    setSaveError('');
    setSaveSuccess(false);
    setSaving(true);
    try {
      const isC2L = direction === 'CURRENT_TO_LEGACY';

      // LEGACY_TO_CURRENT: target = current, original = legacy
      // CURRENT_TO_LEGACY: target = legacy, original = current
      const street = extractStreet(result.originalAddress, [
        isC2L ? result.originalWard : result.targetWard,
        isC2L ? result.originalDistrict : result.targetDistrict,
        isC2L ? result.originalProvince : result.targetProvince,
        !isC2L ? result.originalWard : result.targetWard,
        !isC2L ? result.originalDistrict : result.targetDistrict,
        !isC2L ? result.originalProvince : result.targetProvince,
      ]);
      const request: EntityAddressMappingRequest = {
        entityType,
        entityId: Number(selectedEntityId),
        addressType,
        receiverName,
        receiverPhone,
        isDefault,
        fullAddress: isC2L ? result.originalAddress : (result.convertedAddress || result.originalAddress),
        streetAddress: street || undefined,
        wardName: isC2L ? (result.originalWard || undefined) : (result.targetWard || undefined),
        wardCode: isC2L ? (result.originalWardCode || undefined) : (result.targetWardCode || undefined),
        districtName: isC2L ? (result.originalDistrict || undefined) : (result.targetDistrict || undefined),
        districtCode: isC2L ? (result.originalDistrictCode || undefined) : (result.targetDistrictCode || undefined),
        provinceName: isC2L ? (result.originalProvince || undefined) : (result.targetProvince || undefined),
        provinceCode: isC2L ? (result.originalProvinceCode || undefined) : (result.targetProvinceCode || undefined),
        legacyFullAddress: isC2L ? (result.convertedAddress || undefined) : result.originalAddress,
        legacyWardName: isC2L ? (result.targetWard || undefined) : (result.originalWard || undefined),
        legacyWardCode: isC2L ? (result.targetWardCode || undefined) : (result.originalWardCode || undefined),
        legacyDistrictName: isC2L ? (result.targetDistrict || undefined) : (result.originalDistrict || undefined),
        legacyDistrictCode: isC2L ? (result.targetDistrictCode || undefined) : (result.originalDistrictCode || undefined),
        legacyProvinceName: isC2L ? (result.targetProvince || undefined) : (result.originalProvince || undefined),
        legacyProvinceCode: isC2L ? (result.targetProvinceCode || undefined) : (result.originalProvinceCode || undefined),
        latitude: selectedLat || undefined,
        longitude: selectedLon || undefined,
      };
      await addressApi.mapAddressToEntity(request);
      setSaveSuccess(true);
      setSaveError('');
    } catch (err: any) {
      setSaveError(err.message || 'Lỗi khi lưu địa chỉ');
    } finally {
      setSaving(false);
    }
  };

  const handleConvert = async () => {
    if (!inputAddress.trim()) {
      setError('Vui lòng nhập địa chỉ');
      return;
    }
    setError('');
    setLoading(true);
    setSelectedLegacyWard(null);
    setSelectedCurrentWard(null);
    try {
      const res = await addressApi.convert({ address: inputAddress, direction });
      setResult(res);
      // Auto-select first candidate if available
      if (res.candidateLegacyWards && res.candidateLegacyWards.length > 0) {
        setSelectedLegacyWard(res.candidateLegacyWards[0]);
      }
    } catch (err: any) {
      setError(err.message || 'Lỗi khi chuyển đổi');
      setResult(null);
    } finally {
      setLoading(false);
    }
  };

  const swapDirection = () => {
    setDirection(prev => prev === 'LEGACY_TO_CURRENT' ? 'CURRENT_TO_LEGACY' : 'LEGACY_TO_CURRENT');
    setResult(null);
    setSelectedLegacyWard(null);
    setSelectedCurrentWard(null);
  };

  const handleSelectLegacyWard = (ward: CandidateLegacyWard) => {
    setSelectedLegacyWard(ward);
    if (result) {
      setResult({
        ...result,
        targetWard: ward.name,
        targetWardCode: ward.code,
        targetDistrict: ward.districtName,
        targetDistrictCode: ward.districtCode,
        convertedAddress: buildConvertedAddress(result.originalAddress, ward),
      });
    }
  };

  const handleSelectCurrentWard = (ward: CurrentRegionDTO) => {
    setSelectedCurrentWard(ward);
    if (result) {
      setResult({
        ...result,
        targetWard: ward.name,
        targetWardCode: ward.code,
        convertedAddress: buildConvertedAddressFromCurrentWard(result.originalAddress, ward),
      });
    }
  };

  const buildConvertedAddress = (originalAddress: string, ward: CandidateLegacyWard): string => {
    // Rebuild: street + ward + district + province
    const parts: string[] = [];
    // Try to extract street from original address (everything before ward/district/province)
    if (result?.convertedAddress) {
      const existing = result.convertedAddress;
      const commaIdx = existing.indexOf(',');
      if (commaIdx > 0) {
        parts.push(existing.substring(0, commaIdx).trim());
      }
    }
    parts.push(ward.name);
    if (ward.districtName) parts.push(ward.districtName);
    if (ward.provinceName) parts.push(ward.provinceName);
    return parts.join(', ');
  };

  const buildConvertedAddressFromCurrentWard = (originalAddress: string, ward: CurrentRegionDTO): string => {
    // Current system has no district: street + ward + province
    const parts: string[] = [];
    if (result?.convertedAddress) {
      const existing = result.convertedAddress;
      const commaIdx = existing.indexOf(',');
      if (commaIdx > 0) {
        parts.push(existing.substring(0, commaIdx).trim());
      }
    }
    parts.push(ward.name);
    if (result?.targetProvince) parts.push(result.targetProvince);
    return parts.join(', ');
  };

  const hasCandidates = direction === 'CURRENT_TO_LEGACY' &&
    result?.success &&
    result.candidateLegacyWards &&
    result.candidateLegacyWards.length > 1;

  const hasCurrentCandidates = direction === 'LEGACY_TO_CURRENT' &&
    result?.success &&
    result.candidateCurrentWards &&
    result.candidateCurrentWards.length > 0;

  return (
    <div>
      <div style={{ marginBottom: 20 }}>
        <label className="form-label" style={{ marginBottom: 8 }}>Địa chỉ cần chuyển đổi</label>
        <textarea
          className="input-field"
          rows={3}
          value={inputAddress}
          onChange={e => setInputAddress(e.target.value)}
          placeholder="VD: 12 Nguyen Hue, Phuong Ben Nghe, Quan 1, TP. HCM"
          style={{ width: '100%', resize: 'vertical' }}
        />
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 20 }}>
        <div style={{ flex: 1 }}>
          <label className="form-label" style={{ marginBottom: 6 }}>Hướng chuyển đổi</label>
          <div
            onClick={swapDirection}
            style={{
              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 12,
              padding: '10px 16px', borderRadius: 12,
              border: '1px solid var(--border)', cursor: 'pointer',
              background: 'rgba(99,102,241,0.05)',
              transition: 'all 0.2s',
            }}
          >
            <span style={{
              fontWeight: 600, fontSize: '0.9rem',
              color: direction === 'LEGACY_TO_CURRENT' ? 'var(--accent)' : 'var(--text-muted)',
            }}>Cũ → Mới</span>
            <ArrowLeftRight size={18} style={{ color: 'var(--accent)' }} />
            <span style={{
              fontWeight: 600, fontSize: '0.9rem',
              color: direction === 'CURRENT_TO_LEGACY' ? 'var(--accent)' : 'var(--text-muted)',
            }}>Mới → Cũ</span>
          </div>
        </div>
        <button
          onClick={handleConvert}
          className="btn-primary"
          disabled={loading}
          style={{ marginTop: 22, height: 42, display: 'flex', alignItems: 'center', gap: 8 }}
        >
          {loading ? <Loader2 size={16} className="spinner" /> : <ArrowLeftRight size={16} />}
          Chuyển đổi
        </button>
        <button
          onClick={handleSearchSuggestions}
          disabled={searchingSuggestions || !inputAddress.trim()}
          style={{
            marginTop: 22, height: 42,
            display: 'flex', alignItems: 'center', gap: 8,
            padding: '10px 20px', borderRadius: 12, border: '1px solid var(--border)',
            background: 'rgba(16,185,129,0.08)', cursor: 'pointer',
            color: 'var(--text)', fontWeight: 600,
            transition: 'all 0.15s',
          }}
        >
          {searchingSuggestions ? <Loader2 size={16} className="spinner" /> : <Search size={16} />}
          Tìm kiếm
        </button>
      </div>

      {/* GeoJSON status indicator */}
      {geoJsonStatus && !geoJsonStatus.loaded && (
        <div style={{
          marginBottom: 16, padding: '8px 12px', borderRadius: 8,
          background: 'rgba(245,158,11,0.1)', color: '#f59e0b',
          fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: 6,
        }}>
          <span>⚠</span>
          <span>Dữ liệu bản đồ (GeoJSON) chưa được tải: {geoJsonStatus.loadError || `Đã tải ${geoJsonStatus.featureCount} mục`}</span>
        </div>
      )}

      {/* Suggestions list */}
      {showSuggestions && (
        <div style={{ marginBottom: 16 }}>
          <div style={{ fontSize: '0.85rem', fontWeight: 600, marginBottom: 8, color: 'var(--text-muted)' }}>
            Kết quả tìm kiếm ({suggestions.length})
          </div>
          {suggestions.length === 0 ? (
            <div style={{
              padding: 16, borderRadius: 12,
              background: 'rgba(255,255,255,0.03)',
              textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.9rem',
            }}>
              {searchingSuggestions ? 'Đang tìm...' : (
                <div>
                  <div>Không tìm thấy kết quả</div>
                  {geoJsonStatus && !geoJsonStatus.loaded && (
                    <div style={{ marginTop: 8, fontSize: '0.8rem', color: '#f59e0b' }}>
                      ⚠ GeoJSON chưa được tải ({geoJsonStatus.featureCount} entries, lỗi: {geoJsonStatus.loadError || 'không rõ'})
                    </div>
                  )}
                </div>
              )}
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {suggestions.map((s, i) => (
                <div
                  key={i}
                  onClick={() => handleSelectSuggestion(s)}
                  style={{
                    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                    padding: '12px 16px', borderRadius: 12, cursor: 'pointer',
                    background: s.source === 'geojson' ? 'rgba(16,185,129,0.04)' : 'rgba(99,102,241,0.04)',
                    border: '1px solid ' + (s.source === 'geojson' ? 'rgba(16,185,129,0.15)' : 'rgba(99,102,241,0.15)'),
                    transition: 'all 0.15s',
                  }}
                >
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{
                      display: 'flex', alignItems: 'center', gap: 6, marginBottom: 2,
                    }}>
                      <span style={{
                        fontSize: '0.7rem', fontWeight: 700, textTransform: 'uppercase',
                        padding: '1px 6px', borderRadius: 4,
                        background: s.source === 'geojson' ? 'rgba(16,185,129,0.15)' : 'rgba(99,102,241,0.15)',
                        color: s.source === 'geojson' ? '#10b981' : 'var(--accent)',
                      }}>
                        {s.source === 'geojson' ? 'Bản đồ' : 'Address'}
                      </span>
                      {s.name && (
                        <span style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text)' }}>
                          {s.name}
                        </span>
                      )}
                    </div>
                    <div style={{ fontWeight: 500, fontSize: '0.9rem', color: 'var(--text)' }}>
                      {s.fullAddress}
                    </div>
                    <div style={{ display: 'flex', gap: 12, marginTop: 2, fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                      {s.latitude && s.longitude && (
                        <span>📍 {s.latitude.toFixed(4)}, {s.longitude.toFixed(4)}</span>
                      )}
                      {s.wardName && <span>Phường: {s.wardName}</span>}
                      {s.districtName && <span>Quận: {s.districtName}</span>}
                    </div>
                  </div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--accent)', fontWeight: 600, whiteSpace: 'nowrap', marginLeft: 12 }}>
                    Chọn →
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {error && (
        <div style={{ padding: 12, borderRadius: 8, background: 'rgba(239,68,68,0.1)', color: '#ef4444', fontSize: '0.9rem', marginBottom: 16 }}>
          {error}
        </div>
      )}

      {result && (
        <div style={{
          padding: 20, borderRadius: 16,
          background: result.success ? 'rgba(16,185,129,0.05)' : 'rgba(239,68,68,0.05)',
          border: `1px solid ${result.success ? 'rgba(16,185,129,0.2)' : 'rgba(239,68,68,0.2)'}`,
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
            {result.success ? (
              <CheckCircle size={20} style={{ color: '#10b981' }} />
            ) : (
              <XCircle size={20} style={{ color: '#ef4444' }} />
            )}
            <span style={{ fontWeight: 600, color: result.success ? '#10b981' : '#ef4444' }}>
              {result.success ? 'Chuyển đổi thành công' : 'Chuyển đổi thất bại'}
            </span>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, fontSize: '0.9rem' }}>
            <div>
              <div style={{ color: 'var(--text-muted)', marginBottom: 2, fontSize: '0.8rem' }}>Địa chỉ gốc</div>
              <div style={{ fontWeight: 500 }}>{result.originalAddress}</div>
            </div>
            {result.convertedAddress && (
              <div>
                <div style={{ color: 'var(--text-muted)', marginBottom: 2, fontSize: '0.8rem' }}>Địa chỉ sau chuyển đổi</div>
                <div style={{ fontWeight: 600, color: 'var(--accent)' }}>{result.convertedAddress}</div>
              </div>
            )}
            {result.targetProvince && (
              <div>
                <div style={{ color: 'var(--text-muted)', marginBottom: 2, fontSize: '0.8rem' }}>Tỉnh/TP</div>
                <div>{result.targetProvince} {result.targetProvinceCode && <span style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>(code: {result.targetProvinceCode})</span>}</div>
              </div>
            )}
            {result.targetDistrict && (
              <div>
                <div style={{ color: 'var(--text-muted)', marginBottom: 2, fontSize: '0.8rem' }}>Quận/Huyện</div>
                <div>{result.targetDistrict} {result.targetDistrictCode && <span style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>(code: {result.targetDistrictCode})</span>}</div>
              </div>
            )}
            {result.targetWard && (
              <div>
                <div style={{ color: 'var(--text-muted)', marginBottom: 2, fontSize: '0.8rem' }}>Phường/Xã</div>
                <div>{result.targetWard} {result.targetWardCode && <span style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>(code: {result.targetWardCode})</span>}</div>
              </div>
            )}
            {result.message && (
              <div style={{ gridColumn: 'span 2' }}>
                <div style={{ color: 'var(--text-muted)', marginBottom: 2, fontSize: '0.8rem' }}>Ghi chú</div>
                <div style={{ fontStyle: 'italic' }}>{result.message}</div>
              </div>
            )}
          </div>

          {/* Candidate Current Ward Selector */}
          {hasCurrentCandidates && (
            <div style={{
              marginTop: 16, padding: 16, borderRadius: 12,
              background: 'rgba(16,185,129,0.06)',
              border: '1px solid rgba(16,185,129,0.15)',
            }}>
              <div style={{
                display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10,
                fontWeight: 600, fontSize: '0.9rem', color: '#10b981',
              }}>
                <ChevronDown size={16} />
                Chọn phường mới (có {result.candidateCurrentWards!.length} phường tương ứng)
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {result.candidateCurrentWards!.map((ward) => (
                  <div
                    key={ward.code}
                    onClick={() => handleSelectCurrentWard(ward)}
                    style={{
                      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                      padding: '10px 14px', borderRadius: 10, cursor: 'pointer',
                      background: selectedCurrentWard?.code === ward.code
                        ? 'rgba(16,185,129,0.15)'
                        : 'rgba(255,255,255,0.6)',
                      border: selectedCurrentWard?.code === ward.code
                        ? '2px solid #10b981'
                        : '1px solid var(--border)',
                      transition: 'all 0.15s ease',
                    }}
                  >
                    <div>
                      <div style={{
                        fontWeight: selectedCurrentWard?.code === ward.code ? 700 : 500,
                        fontSize: '0.9rem',
                        color: selectedCurrentWard?.code === ward.code ? '#10b981' : 'var(--text)',
                      }}>
                        {ward.name}
                      </div>
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: 2 }}>
                        {ward.divisionType || 'Phường'} • code: {ward.code}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Candidate Legacy Ward Selector */}
          {hasCandidates && (
            <div style={{
              marginTop: 16, padding: 16, borderRadius: 12,
              background: 'rgba(99,102,241,0.06)',
              border: '1px solid rgba(99,102,241,0.15)',
            }}>
              <div style={{
                display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10,
                fontWeight: 600, fontSize: '0.9rem', color: 'var(--accent)',
              }}>
                <ChevronDown size={16} />
                Chọn phường cũ (có {result.candidateLegacyWards!.length} phường tương ứng)
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {result.candidateLegacyWards!.map((ward) => (
                  <div
                    key={ward.code}
                    onClick={() => handleSelectLegacyWard(ward)}
                    style={{
                      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                      padding: '10px 14px', borderRadius: 10, cursor: 'pointer',
                      background: selectedLegacyWard?.code === ward.code
                        ? 'rgba(99,102,241,0.15)'
                        : 'rgba(255,255,255,0.6)',
                      border: selectedLegacyWard?.code === ward.code
                        ? '2px solid var(--accent)'
                        : '1px solid var(--border)',
                      transition: 'all 0.15s ease',
                    }}
                  >
                    <div>
                      <div style={{
                        fontWeight: selectedLegacyWard?.code === ward.code ? 700 : 500,
                        fontSize: '0.9rem',
                        color: selectedLegacyWard?.code === ward.code ? 'var(--accent)' : 'var(--text)',
                      }}>
                        {ward.name}
                      </div>
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: 2 }}>
                        {ward.districtName} • {ward.provinceName}
                      </div>
                    </div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                      code: {ward.code}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Simple Save Address Section */}
      {result?.success && (
        <div style={{
          marginTop: 24, padding: 20, borderRadius: 16,
          background: 'rgba(16,185,129,0.04)',
          border: '1px solid rgba(16,185,129,0.15)',
        }}>
          <h4 style={{ margin: '0 0 8px', display: 'flex', alignItems: 'center', gap: 8, fontSize: '1rem' }}>
            <Save size={18} style={{ color: '#10b981' }} />
            Lưu địa chỉ vào danh mục
          </h4>
          <p style={{ margin: '0 0 12px', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
            Lưu địa chỉ sau chuyển đổi vào bảng <code>addresses</code> để sử dụng lại sau này
          </p>

          {saveAddressError && (
            <div style={{
              marginBottom: 12, padding: '10px 14px', borderRadius: 8,
              background: 'rgba(239,68,68,0.1)', color: '#ef4444', fontSize: '0.85rem',
              display: 'flex', alignItems: 'center', gap: 6,
            }}>
              <XCircle size={14} /> {saveAddressError}
            </div>
          )}

          {saveAddressSuccess && (
            <div style={{
              marginBottom: 12, padding: '10px 14px', borderRadius: 8,
              background: 'rgba(16,185,129,0.1)', color: '#10b981', fontSize: '0.85rem',
              display: 'flex', alignItems: 'center', gap: 6,
            }}>
              <CheckCircle size={14} /> Đã lưu địa chỉ vào danh mục thành công!
            </div>
          )}

          <button
            onClick={handleSaveAddress}
            className="btn-primary"
            disabled={savingAddress}
            style={{
              padding: '10px 20px', display: 'flex', alignItems: 'center', gap: 8,
              background: '#10b981',
            }}
          >
            {savingAddress ? <Loader2 size={16} className="spinner" /> : <Save size={16} />}
            {savingAddress ? 'Đang lưu...' : 'Lưu địa chỉ'}
          </button>
        </div>
      )}

      {/* Save & Map Address Section */}
      {result?.success && (
        <div style={{
          marginTop: 16, padding: 20, borderRadius: 16,
          background: 'rgba(99,102,241,0.04)',
          border: '1px solid rgba(99,102,241,0.15)',
        }}>
          <h4 style={{ margin: '0 0 16px', display: 'flex', alignItems: 'center', gap: 8, fontSize: '1rem' }}>
            <Save size={18} style={{ color: 'var(--accent)' }} />
            Lưu & Ánh xạ Địa chỉ
          </h4>

          <div style={{ display: 'flex', gap: 12, marginBottom: 16 }}>
            <button
              onClick={() => setEntityType('CUSTOMER')}
              style={{
                flex: 1, padding: '10px 16px', borderRadius: 10, cursor: 'pointer',
                border: entityType === 'CUSTOMER' ? '2px solid var(--accent)' : '1px solid var(--border)',
                background: entityType === 'CUSTOMER' ? 'rgba(99,102,241,0.1)' : 'transparent',
                color: entityType === 'CUSTOMER' ? 'var(--accent)' : 'var(--text-muted)',
                fontWeight: 600, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                transition: 'all 0.15s',
              }}
            >
              <Users size={16} /> Khách hàng (Customer)
            </button>
            <button
              onClick={() => setEntityType('AGENCY')}
              style={{
                flex: 1, padding: '10px 16px', borderRadius: 10, cursor: 'pointer',
                border: entityType === 'AGENCY' ? '2px solid var(--accent)' : '1px solid var(--border)',
                background: entityType === 'AGENCY' ? 'rgba(99,102,241,0.1)' : 'transparent',
                color: entityType === 'AGENCY' ? 'var(--accent)' : 'var(--text-muted)',
                fontWeight: 600, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                transition: 'all 0.15s',
              }}
            >
              <Building2 size={16} /> Đại lý (Agency)
            </button>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div className="form-group">
              <label className="form-label">Chọn {entityType === 'CUSTOMER' ? 'Khách hàng' : 'Đại lý'}</label>
              <select
                className="input-field"
                value={selectedEntityId}
                onChange={e => setSelectedEntityId(e.target.value ? Number(e.target.value) : '')}
                style={{ width: '100%' }}
              >
                <option value="">-- Chọn --</option>
                {entityType === 'CUSTOMER'
                  ? customers.map(c => (
                      <option key={c.id} value={c.id}>
                        {c.organizationName || `KH #${c.id}`} {c.taxCode ? `(${c.taxCode})` : ''}
                      </option>
                    ))
                  : agencies.map(a => (
                      <option key={a.id} value={a.id}>
                        {a.name} ({a.code})
                      </option>
                    ))
                }
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Loại địa chỉ</label>
              <select
                className="input-field"
                value={addressType}
                onChange={e => setAddressType(e.target.value as 'SHIPPING' | 'BILLING' | 'GENERAL')}
                style={{ width: '100%' }}
              >
                <option value="SHIPPING">Giao hàng (SHIPPING)</option>
                <option value="BILLING">Hóa đơn (BILLING)</option>
                <option value="GENERAL">Chung (GENERAL)</option>
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Tên người nhận</label>
              <input
                type="text"
                className="input-field"
                value={receiverName}
                onChange={e => setReceiverName(e.target.value)}
                placeholder="Nhập tên người nhận"
                style={{ width: '100%' }}
              />
            </div>

            <div className="form-group">
              <label className="form-label">SĐT người nhận</label>
              <input
                type="text"
                className="input-field"
                value={receiverPhone}
                onChange={e => setReceiverPhone(e.target.value)}
                placeholder="Nhập số điện thoại"
                style={{ width: '100%' }}
              />
            </div>
          </div>

          <label style={{
            display: 'flex', alignItems: 'center', gap: 8, marginTop: 12, cursor: 'pointer',
            fontSize: '0.9rem',
          }}>
            <input
              type="checkbox"
              checked={isDefault}
              onChange={e => setIsDefault(e.target.checked)}
              style={{ width: 16, height: 16, cursor: 'pointer' }}
            />
            Đặt làm địa chỉ mặc định
          </label>

          {saveError && (
            <div style={{
              marginTop: 12, padding: '10px 14px', borderRadius: 8,
              background: 'rgba(239,68,68,0.1)', color: '#ef4444', fontSize: '0.85rem',
              display: 'flex', alignItems: 'center', gap: 6,
            }}>
              <XCircle size={14} /> {saveError}
            </div>
          )}

          {saveSuccess && (
            <div style={{
              marginTop: 12, padding: '10px 14px', borderRadius: 8,
              background: 'rgba(16,185,129,0.1)', color: '#10b981', fontSize: '0.85rem',
              display: 'flex', alignItems: 'center', gap: 6,
            }}>
              <CheckCircle size={14} /> Đã lưu và ánh xạ địa chỉ thành công!
            </div>
          )}

          <button
            onClick={handleSaveMap}
            className="btn-primary"
            disabled={saving || !selectedEntityId}
            style={{
              marginTop: 16, width: '100%', padding: '12px 20px',
              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
            }}
          >
            {saving ? <Loader2 size={16} className="spinner" /> : <Save size={16} />}
            {saving ? 'Đang lưu...' : 'Lưu & Ánh xạ Địa chỉ'}
          </button>
        </div>
      )}
    </div>
  );
}
