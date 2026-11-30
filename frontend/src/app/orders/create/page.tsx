'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { orderApi, agencyApi, AgencyDTO, ProductDTO, UserDTO, CustomerDTO, orderApi as api, creditApi, CreditDetail, salesPolicyApi, customerApi, transporterApi, TransporterDTO, TransporterRouteDTO, TransporterRecommendationDTO, TripDTO } from '@/lib/api';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import GlassCard from '@/components/ui/GlassCard';
import { Plus, Trash2, ChevronRight, Check, AlertTriangle, Search, Building, User, Package, Tag, ShoppingCart } from 'lucide-react';
import ProductPickerModal from '@/components/ProductPickerModal';

interface CartItem {
  productId: number;
  productName: string;
  quantity: number;
  price: number;
  basePrice: number;       // giá gốc từ bảng giá
  policyPrice?: number;    // giá sau chính sách bán hàng
  resolvingPrice?: boolean; // đang gọi API resolve
}

export default function CreateOrderPage() {
  const router = useRouter();
  const { user, isStaff, canCreateOrder } = useAuth();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [agencies, setAgencies] = useState<AgencyDTO[]>([]);
  const [agencyCustomers, setAgencyCustomers] = useState<CustomerDTO[]>([]);


  const [selectedAgency, setSelectedAgency] = useState<AgencyDTO | null>(null);
  const [selectedCustomer, setSelectedCustomer] = useState<CustomerDTO | null>(null);
  const [shippingAddress, setShippingAddress] = useState('');
  const [deliveryFee, setDeliveryFee] = useState(0);
  const [creditDetail, setCreditDetail] = useState<CreditDetail | null>(null);
  const [orderDebtTerm, setOrderDebtTerm] = useState(30);
  const [paymentMethod, setPaymentMethod] = useState('');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [showProductPicker, setShowProductPicker] = useState(false);
  const [customerStep, setCustomerStep] = useState<'list' | 'check' | 'create'>('list');
  const [checkedCustomer, setCheckedCustomer] = useState<CustomerDTO | null>(null);
  const [checkLoading, setCheckLoading] = useState(false);
  const [checkPhone, setCheckPhone] = useState('');
  const [checkTaxCode, setCheckTaxCode] = useState('');
  const [newCustomerInfo, setNewCustomerInfo] = useState({
    name: '',
    phone: '',
    shippingAddress: '',
    receiverName: '',
    receiverPhone: '',
    invoiceName: '',
    invoiceTaxCode: '',
    invoiceAddress: '',
    invoiceEmail: ''
  });

  // Search and Filter States for UX enhancement with large datasets
  const [agencySearch, setAgencySearch] = useState('');
  const [customerSearch, setCustomerSearch] = useState('');


  useEffect(() => {
    loadAgencies();
  }, [user]);

  const loadAgencies = async () => {
    if (!user) return;
    if (user.roles.includes('ROLE_COMPANY') || user.roles.includes('ROLE_ADMIN')) {
      const data = await agencyApi.getAll();
      setAgencies(data.filter((a: AgencyDTO) => a.active));
    } else if (user.roles.includes('ROLE_AGENCY') && user.agencyId) {
      const agency = await agencyApi.getMe();
      setAgencies([agency]);

      if (agency.type === 'WHOLESALE') {
        await handleSelectAgency(agency);
      } else {
        setSelectedAgency(agency);
        loadAgencyCustomers(agency.id);
      }
    }
  };

  const loadAgencyCustomers = async (agencyId: number) => {
    const data = await customerApi.getAll(agencyId);
    setAgencyCustomers(data);
  };

  const handleSelectAgency = async (agency: AgencyDTO) => {
    setSelectedAgency(agency);
    await loadAgencyCustomers(agency.id);
    try {
      const detail = await creditApi.getDetail(agency.id);
      setCreditDetail(detail);
      setOrderDebtTerm(detail.debtTermDays || 30);
    } catch (e) {
      console.error('Failed to load credit info', e);
    }
    // Reset search queries and selections when customer changes to avoid state leaks
    setCustomerSearch('');
    setSelectedCustomer(null);
    setCustomerStep('list');
    setCheckedCustomer(null);
    setCheckPhone('');
    setCheckTaxCode('');
    setCart([]); // Clear cart to prevent cross-agency price lists or inventory conflicts
    if (agency.type === 'RETAIL') {
      setShippingAddress(agency.shippingAddress || agency.address || '');
      setStep(3);
    } else {
      setStep(2);
    }
  };

  const handleSelectCustomer = (customer: CustomerDTO | null) => {
    setSelectedCustomer(customer);
    if (customer) {
      setShippingAddress(customer.shippingAddress || '');
    }
    setStep(3);
  };

  // Debounce timer refs for quantity-based re-resolve
  const resolvePriceTimers = useRef<Record<number, NodeJS.Timeout>>({});

  const resolvePriceForItem = useCallback(async (productId: number, quantity: number, basePrice: number) => {
    if (!selectedAgency) return;
    try {
      setCart(prev => prev.map(item =>
        item.productId === productId ? { ...item, resolvingPrice: true } : item
      ));
      const resolved = await salesPolicyApi.resolvePrice(productId, selectedAgency.id, quantity);
      setCart(prev => prev.map(item => {
        if (item.productId !== productId) return item;
        const hasPolicyDiscount = resolved !== null && resolved !== undefined && resolved !== basePrice;
        return {
          ...item,
          price: resolved ?? basePrice,
          policyPrice: hasPolicyDiscount ? resolved : undefined,
          resolvingPrice: false
        };
      }));
    } catch (e) {
      console.error('Failed to resolve sales policy price', e);
      setCart(prev => prev.map(item =>
        item.productId === productId ? { ...item, resolvingPrice: false } : item
      ));
    }
  }, [selectedAgency]);

  const handleAddToCart = (product: ProductDTO) => {
    const existing = cart.find(item => item.productId === product.id);
    const basePrice = product.appliedPrice || product.basePrice || 0;
    if (existing) {
      const newQty = existing.quantity + 1;
      setCart(cart.map(item =>
        item.productId === product.id
          ? { ...item, quantity: newQty }
          : item
      ));
      // Re-resolve price with new quantity
      resolvePriceForItem(product.id, newQty, existing.basePrice);
    } else {
      setCart([...cart, {
        productId: product.id,
        productName: product.name,
        quantity: 1,
        price: basePrice,
        basePrice: basePrice,
      }]);
      // Resolve price for the new item
      resolvePriceForItem(product.id, 1, basePrice);
    }
  };

  const updateCartQuantity = (productId: number, quantity: number) => {
    if (quantity <= 0) {
      setCart(cart.filter(item => item.productId !== productId));
      return;
    }
    setCart(cart.map(item =>
      item.productId === productId ? { ...item, quantity } : item
    ));
    // Debounce re-resolve when quantity changes rapidly
    if (resolvePriceTimers.current[productId]) {
      clearTimeout(resolvePriceTimers.current[productId]);
    }
    const item = cart.find(i => i.productId === productId);
    if (item) {
      resolvePriceTimers.current[productId] = setTimeout(() => {
        resolvePriceForItem(productId, quantity, item.basePrice);
      }, 300);
    }
  };

  const removeFromCart = (productId: number) => {
    setCart(cart.filter(item => item.productId !== productId));
  };

  const getTotalAmount = () => {
    return cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  };

  const handleSubmitOrder = async () => {
    if (!selectedAgency) {
      setError('Vui lòng chọn Khách hàng');
      return;
    }

    const totalAmount = getTotalAmount();
    if (creditDetail && totalAmount > creditDetail.hmkd) {
      if (!window.confirm('Hạn mức tín dụng không đủ (' + creditDetail.hmkd.toLocaleString() + 'đ). Đơn hàng sẽ được tạo ở trạng thái chờ thanh toán (PENDING_PAYMENT). Bạn có muốn tiếp tục?')) {
        return;
      }
    }
    if (cart.length === 0) {
      setError('Vui lòng chọn ít nhất 1 sản phẩm');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const orderSource = 'CMS';

      const orderData: any = {
        agencyId: selectedAgency.id,
        items: cart.map(item => ({
          productId: item.productId,
          quantity: item.quantity
        })),
        shippingAddress,
        deliveryFee,
        debtTermDays: orderDebtTerm,
        paymentMethod,
        orderSource
      };

      if (selectedCustomer) {
        orderData.customerId = selectedCustomer.id;
        orderData.invoiceName = selectedCustomer.organizationName || selectedCustomer.receiverName;
        orderData.invoiceTaxCode = selectedCustomer.taxCode;
        orderData.invoiceAddress = selectedCustomer.billingAddress || selectedCustomer.shippingAddress;
        orderData.invoiceEmail = selectedCustomer.email;
        orderData.buyerEmail = selectedCustomer.email;
      } else if (newCustomerInfo.name) {
        orderData.newCustomerInfo = newCustomerInfo;
        orderData.invoiceName = newCustomerInfo.invoiceName;
        orderData.invoiceTaxCode = newCustomerInfo.invoiceTaxCode;
        orderData.invoiceAddress = newCustomerInfo.invoiceAddress;
        orderData.invoiceEmail = newCustomerInfo.invoiceEmail;
        orderData.buyerEmail = newCustomerInfo.invoiceEmail;
      }

      if (user?.roles.includes('ROLE_AGENCY')) {
        await api.createByAgency(orderData);
      } else {
        await api.createByEmployee(orderData);
      }

      router.push('/orders');
    } catch (err: any) {
      setError(err.message || 'Có lỗi xảy ra');
    } finally {
      setLoading(false);
    }
  };

  const canProceed = () => {
    switch (step) {
      case 1: return !!selectedAgency;
      case 2: return !!selectedCustomer || !!newCustomerInfo.name;
      case 3: return cart.length > 0;
      default: return false;
    }
  };

  if (isStaff && !canCreateOrder) {
    return (
      <div className="container">
        <div style={{ marginBottom: 24 }}>
          <h1 style={{ marginBottom: 4 }}>Tạo đơn hàng mới</h1>
          <p style={{ color: 'var(--text-secondary)' }}>Tạo đơn hàng cho Khách hàng hoặc Người mua</p>
        </div>
        <div style={{
          padding: '40px 24px', textAlign: 'center',
          border: '1px dashed var(--border)', borderRadius: 16, background: 'rgba(255,255,255,0.02)'
        }}>
          <AlertTriangle size={40} style={{ marginBottom: 16, color: 'var(--warning)', opacity: 0.7 }} />
          <h3 style={{ margin: '0 0 8px' }}>Không có quyền tạo đơn hàng</h3>
          <p style={{ color: 'var(--text-muted)', margin: 0 }}>
            Tài khoản của bạn chưa được phân quyền "Tạo đơn hàng". Vui lòng liên hệ quản trị viên.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="container">
      <div style={{ marginBottom: 24 }}>
        <h1 style={{ marginBottom: 4 }}>Tạo đơn hàng mới</h1>
        <p style={{ color: 'var(--text-secondary)' }}>Tạo đơn hàng cho Khách hàng hoặc Người mua</p>
      </div>

      {selectedAgency && (
        <GlassCard style={{ padding: '16px 20px', marginBottom: 24 }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24 }}>
            <div style={{ borderRight: '1px solid var(--border)', paddingRight: 24 }}>
              <div style={{ fontSize: 12, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--text-muted)', marginBottom: 8, fontWeight: 600 }}>Khách hàng</div>
              <div style={{ fontWeight: 600, fontSize: 16, marginBottom: 8 }}>{selectedAgency.name}</div>
              <div style={{ display: 'flex', gap: 16 }}>
                <div style={{ fontSize: 13 }}>
                  <span style={{ color: 'var(--text-secondary)' }}>HM khả dụng: </span>
                  <strong style={{ color: (creditDetail?.hmkd || 0) > 0 ? '#10b981' : '#ef4444' }}>{(creditDetail?.hmkd || 0).toLocaleString()}đ</strong>
                </div>
                {creditDetail && creditDetail.overdueDebts.filter(d => d.status === 'ACTIVE').length > 0 && (
                  <div style={{ fontSize: 13 }}>
                    <span style={{ color: 'var(--text-secondary)' }}>Nợ quá hạn: </span>
                    <strong style={{ color: '#ef4444' }}>
                      {creditDetail.overdueDebts.filter(d => d.status === 'ACTIVE').reduce((sum, d) => sum + d.principalAmount, 0).toLocaleString()}đ
                    </strong>
                  </div>
                )}
              </div>
            </div>

            <div>
              <div style={{ fontSize: 12, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--text-muted)', marginBottom: 8, fontWeight: 600 }}>Người mua</div>
              {selectedCustomer || newCustomerInfo.name ? (
                <>
                  <div style={{ fontWeight: 600, fontSize: 16, marginBottom: 8 }}>{selectedCustomer?.organizationName || selectedCustomer?.receiverName || newCustomerInfo.name}</div>
                  {selectedCustomer && (
                    <div style={{ display: 'flex', gap: 16 }}>
                      <div style={{ fontSize: 13 }}>
                        <span style={{ color: 'var(--text-secondary)' }}>Dư nợ KH: </span>
                        <strong style={{ color: (creditDetail?.customerDebts.find(d => d.customerId === selectedCustomer.id)?.totalDebt || 0) > 0 ? '#ef4444' : 'inherit' }}>
                          {(creditDetail?.customerDebts.find(d => d.customerId === selectedCustomer.id)?.totalDebt || 0).toLocaleString()}đ
                        </strong>
                      </div>
                      {creditDetail && creditDetail.overdueDebts.filter(d => d.customerId === selectedCustomer.id && d.status === 'ACTIVE').length > 0 && (
                        <div style={{ fontSize: 13 }}>
                          <span style={{ color: 'var(--text-secondary)' }}>Nợ quá hạn: </span>
                          <strong style={{ color: '#ef4444' }}>
                            {creditDetail.overdueDebts.filter(d => d.customerId === selectedCustomer.id && d.status === 'ACTIVE').reduce((sum, d) => sum + d.principalAmount, 0).toLocaleString()}đ
                          </strong>
                        </div>
                      )}
                    </div>
                  )}
                </>
              ) : (
                <div style={{ height: '100%', display: 'flex', alignItems: 'center', color: 'var(--text-muted)', fontStyle: 'italic', fontSize: 14 }}>
                  Chưa chọn Người mua
                </div>
              )}
            </div>
          </div>
        </GlassCard>
      )}

      <div style={{ display: 'flex', gap: 24, marginBottom: 24 }}>
        {[1, 2, 3, 4].map(s => (
          <div key={s} style={{
            display: 'flex',
            alignItems: 'center',
            color: step >= s ? 'var(--primary)' : 'var(--text-muted)'
          }}>
            <div style={{
              width: 32,
              height: 32,
              borderRadius: '50%',
              background: step >= s ? 'var(--success)' : 'var(--border)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: step >= s ? 'var(--text-primary)' : 'var(--text-muted)',
              fontWeight: 600,
              fontSize: 14
            }}>
              {step > s ? <Check size={16} style={{ marginLeft: 8, color: 'var(--primary)' }} /> : s}
            </div>
            <span style={{ marginLeft: 8, fontSize: 14 }}>
              {s === 1 ? 'Chọn Khách hàng' : s === 2 ? 'Chọn Người mua' : s === 3 ? 'Chọn Sản phẩm' : 'Xác nhận'}
            </span>
            {s < 4 && <ChevronRight size={16} style={{ marginLeft: 8, color: 'var(--primary)' }} />}
          </div>
        ))}
      </div>

      {error && (
        <div className="error-message" style={{ marginBottom: 16, padding: 12, background: '#fee2e2', borderRadius: 8, color: '#dc2626' }}>
          {error}
        </div>
      )}

      <GlassCard style={{ padding: 24 }}>
        {step === 1 && (
          <div>
            <h3 style={{ marginBottom: 16 }}>Chọn Khách hàng</h3>
            <div style={{ position: 'relative', marginBottom: 20 }}>
              <span style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }}>
                <Search size={18} />
              </span>
              <input
                type="text"
                placeholder="Tìm khách hàng theo tên, số điện thoại, địa chỉ..."
                className="input-field"
                style={{ paddingLeft: 42 }}
                value={agencySearch}
                onChange={e => setAgencySearch(e.target.value)}
              />
            </div>

            <div style={{ 
              maxHeight: '400px', 
              overflowY: 'auto', 
              paddingRight: 8,
              display: 'grid', 
              gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', 
              gap: 16 
            }}>
              {agencies.filter(agency => {
                const query = agencySearch.toLowerCase();
                return (
                  agency.name.toLowerCase().includes(query) ||
                  (agency.phone && agency.phone.toLowerCase().includes(query)) ||
                  (agency.billingAddress && agency.billingAddress.toLowerCase().includes(query))
                );
              }).length > 0 ? (
                agencies.filter(agency => {
                  const query = agencySearch.toLowerCase();
                  return (
                    agency.name.toLowerCase().includes(query) ||
                    (agency.phone && agency.phone.toLowerCase().includes(query)) ||
(agency.billingAddress && agency.billingAddress.toLowerCase().includes(query))
                  );
                }).map(agency => (
                  <div
                    key={agency.id}
                    className="agency-card glass-card"
                    onClick={() => handleSelectAgency(agency)}
                    style={{
                      padding: 16,
                      border: selectedAgency?.id === agency.id ? '2px solid var(--accent)' : '1px solid var(--border)',
                      borderRadius: 12,
                      cursor: 'pointer',
                      background: selectedAgency?.id === agency.id ? 'var(--accent-glow)' : 'transparent',
                      display: 'flex',
                      gap: 12,
                      alignItems: 'flex-start',
                      transition: 'all 0.2s ease'
                    }}
                  >
                    <div style={{ 
                      background: selectedAgency?.id === agency.id ? 'var(--accent)' : 'rgba(255, 255, 255, 0.05)', 
                      padding: 8, 
                      borderRadius: 8,
                      color: selectedAgency?.id === agency.id ? 'white' : 'var(--accent-light)' 
                    }}>
                      <Building size={20} />
                    </div>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{agency.name}</div>
                      <div style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 4 }}>SĐT: {agency.phone || 'N/A'}</div>
                      <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{agency.shippingAddress || agency.billingAddress || 'N/A'}</div>
                    </div>
                  </div>
                ))
              ) : (
                <div style={{ gridColumn: '1 / -1', textAlign: 'center', padding: '40px 0', color: 'var(--text-secondary)' }}>
                  Không tìm thấy khách hàng nào phù hợp
                </div>
              )}
            </div>
          </div>
        )}

        {step === 2 && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, flexWrap: 'wrap', gap: 12 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <h3 style={{ margin: 0 }}>Chọn Người mua</h3>
                {customerStep === 'list' && (
                  <>
                    <button
                      onClick={() => { setCustomerStep('check'); setCheckedCustomer(null); setCheckPhone(''); setCheckTaxCode(''); }}
                      className="btn-outline"
                      style={{ padding: '6px 12px', fontSize: 13, display: 'flex', alignItems: 'center', gap: 6, borderRadius: 8 }}
                    >
                      <Search size={14} /> Kiểm tra khách hàng
                    </button>
                    <button
                      onClick={() => { setCustomerStep('create'); setNewCustomerInfo({ name: '', phone: '', shippingAddress: '', receiverName: '', receiverPhone: '', invoiceName: '', invoiceTaxCode: '', invoiceAddress: '', invoiceEmail: '' }); }}
                      className="btn-outline"
                      style={{ padding: '6px 12px', fontSize: 13, display: 'flex', alignItems: 'center', gap: 6, borderRadius: 8 }}
                    >
                      <Plus size={14} /> Thêm Người mua mới
                    </button>
                  </>
                )}
              </div>
              {creditDetail && (
                <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
                  <div style={{
                    padding: '8px 12px',
                    background: getTotalAmount() > creditDetail.hmkd ? 'rgba(239, 68, 68, 0.1)' : 'rgba(16, 185, 129, 0.1)',
                    borderRadius: 8, fontSize: 12, color: getTotalAmount() > creditDetail.hmkd ? '#fca5a5' : '#6ee7b7',
                    border: '1px solid currentColor'
                  }}>
                    Khách hàng HMKD: <strong>{creditDetail.hmkd.toLocaleString()}đ</strong>
                  </div>
                  <div style={{
                    padding: '8px 12px', background: 'rgba(245, 158, 11, 0.1)', borderRadius: 8, fontSize: 12, color: '#fcd34d',
                    border: '1px solid currentColor'
                  }}>
                    Khách hàng NQH: <strong>{creditDetail.overdueDebts.filter(d => d.status === 'ACTIVE').reduce((sum, d) => sum + d.principalAmount, 0).toLocaleString()}đ</strong>
                  </div>
                </div>
              )}
            </div>

            {customerStep === 'list' && (
              <div>
                <div style={{ position: 'relative', marginBottom: 20 }}>
                  <span style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }}>
                    <Search size={18} />
                  </span>
                  <input
                    type="text"
                    placeholder="Tìm người mua theo tên, số điện thoại, username..."
                    className="input-field"
                    style={{ paddingLeft: 42 }}
                    value={customerSearch}
                    onChange={e => setCustomerSearch(e.target.value)}
                  />
                </div>

                <div style={{ 
                  maxHeight: '400px', 
                  overflowY: 'auto', 
                  paddingRight: 8,
                  display: 'grid', 
                  gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', 
                  gap: 16 
                }}>
                  {agencyCustomers.filter(customer => {
                    const query = customerSearch.toLowerCase();
                    return (
                      (customer.organizationName || '').toLowerCase().includes(query) ||
                      (customer.receiverName || '').toLowerCase().includes(query) ||
                      (customer.receiverPhone && customer.receiverPhone.toLowerCase().includes(query))
                    );
                  }).length > 0 ? (
                    agencyCustomers.filter(customer => {
                      const query = customerSearch.toLowerCase();
                      return (
                        (customer.organizationName || '').toLowerCase().includes(query) ||
                        (customer.receiverName || '').toLowerCase().includes(query) ||
                        (customer.receiverPhone && customer.receiverPhone.toLowerCase().includes(query))
                      );
                    }).map(customer => {
                      const debtInfo = creditDetail?.customerDebts.find(d => d.customerId === customer.id);
                      const overdueDebt = creditDetail?.overdueDebts.filter(d => d.customerId === customer.id && d.status === 'ACTIVE').reduce((sum, d) => sum + d.principalAmount, 0) || 0;
                      const isSelected = selectedCustomer?.id === customer.id;

                      return (
                        <div key={customer.id} className="agency-card glass-card" onClick={() => handleSelectCustomer(customer)} style={{
                          padding: 16, border: isSelected ? '2px solid var(--accent)' : '1px solid var(--border)',
                          borderRadius: 12, cursor: 'pointer', background: isSelected ? 'var(--accent-glow)' : 'transparent',
                          display: 'flex', gap: 12, alignItems: 'flex-start', transition: 'all 0.2s ease'
                        }}>
                          <div style={{ background: isSelected ? 'var(--accent)' : 'rgba(255,255,255,0.05)', padding: 8, borderRadius: 8, color: isSelected ? 'white' : 'var(--accent-light)' }}>
                            <User size={20} />
                          </div>
                          <div style={{ flex: 1 }}>
                            <div style={{ fontWeight: 600 }}>{customer.organizationName || customer.receiverName || `#${customer.id}`}</div>
                            <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 4 }}>
                              Dư nợ: <span style={{ color: (debtInfo?.totalDebt || 0) > 0 ? 'var(--danger)' : 'inherit', fontWeight: (debtInfo?.totalDebt || 0) > 0 ? 600 : 400 }}>{(debtInfo?.totalDebt || 0).toLocaleString()}đ</span>
                            </div>
                            {overdueDebt > 0 && <div style={{ fontSize: 11, color: 'var(--danger)', fontWeight: 600, marginTop: 2 }}>Nợ quá hạn: {overdueDebt.toLocaleString()}đ</div>}
                            <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 8 }}>SĐT: {customer.receiverPhone || 'N/A'}</div>
                          </div>
                        </div>
                      );
                    })
                  ) : (
                    customerSearch.length > 0 && (
                      <div style={{ gridColumn: '1 / -1', textAlign: 'center', padding: '40px 0', color: 'var(--text-secondary)' }}>
                        Không tìm thấy người mua nào phù hợp
                      </div>
                    )
                  )}
                </div>
              </div>
            )}

            {customerStep === 'check' && (
              <div className="glass-card" style={{ padding: 24, maxWidth: 500, margin: '0 auto' }}>
                <button onClick={() => setCustomerStep('list')} className="btn-secondary" style={{ marginBottom: 16 }}>
                  ← Quay lại danh sách
                </button>
                <h4 style={{ marginBottom: 16 }}>Kiểm tra thông tin khách hàng</h4>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <div>
                    <label className="form-label">Số điện thoại</label>
                    <input type="text" className="form-input" value={checkPhone} onChange={e => setCheckPhone(e.target.value)} placeholder="Nhập SĐT để tra cứu" />
                  </div>
                  <div style={{ textAlign: 'center', color: 'var(--text-muted)', fontSize: 13 }}>hoặc</div>
                  <div>
                    <label className="form-label">Mã số thuế</label>
                    <input type="text" className="form-input" value={checkTaxCode} onChange={e => setCheckTaxCode(e.target.value)} placeholder="Nhập MST để tra cứu" />
                  </div>
                  <button
                    onClick={async () => {
                      if (!checkPhone && !checkTaxCode) return;
                      setCheckLoading(true);
                      setCheckedCustomer(null);
                      try {
                        const result = await customerApi.check({ phone: checkPhone || undefined, taxCode: checkTaxCode || undefined, agencyId: selectedAgency?.id });
                        setCheckedCustomer(result);
                      } finally {
                        setCheckLoading(false);
                      }
                    }}
                    disabled={(!checkPhone && !checkTaxCode) || checkLoading}
                    className="btn-primary"
                    style={{ marginTop: 8 }}
                  >
                    {checkLoading ? 'Đang kiểm tra...' : 'Kiểm tra'}
                  </button>
                </div>

                {checkedCustomer && (
                  <div className="glass-card" style={{ padding: 16, marginTop: 16, border: '1px solid var(--accent)', background: 'var(--accent-glow)' }}>
                    <div style={{ fontWeight: 600, marginBottom: 8 }}>Tìm thấy khách hàng:</div>
                    <div><strong>{checkedCustomer.organizationName || checkedCustomer.receiverName}</strong></div>
                    <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>SĐT: {checkedCustomer.receiverPhone || 'N/A'} | MST: {checkedCustomer.taxCode || 'N/A'}</div>
                    {!checkedCustomer.assigned && (
                      <div style={{ fontSize: 12, color: 'var(--warning)', marginTop: 4 }}>Chưa được gán cho khách hàng này. Nhấn "Chọn" để thêm.</div>
                    )}
                    <button
                      onClick={() => handleSelectCustomer(checkedCustomer)}
                      className="btn-primary"
                      style={{ marginTop: 12 }}
                    >
                      <Check size={16} style={{ marginRight: 6 }} /> Chọn người mua này
                    </button>
                  </div>
                )}

                {checkedCustomer === null && !checkLoading && (checkPhone || checkTaxCode) && (
                  <div style={{ marginTop: 16, textAlign: 'center' }}>
                    <div style={{ color: 'var(--text-muted)', marginBottom: 12 }}>Không tìm thấy khách hàng với thông tin trên</div>
                    <button
                      onClick={() => {
                        setNewCustomerInfo({
                          name: '',
                          phone: checkPhone,
                          shippingAddress: '',
                          receiverName: '',
                          receiverPhone: checkPhone,
                          invoiceName: '',
                          invoiceTaxCode: checkTaxCode,
                          invoiceAddress: '',
                          invoiceEmail: ''
                        });
                        setCustomerStep('create');
                      }}
                      className="btn-outline"
                    >
                      <Plus size={14} style={{ marginRight: 6 }} /> Tạo người mua mới
                    </button>
                  </div>
                )}
              </div>
            )}

            {customerStep === 'create' && (
              <div style={{ maxWidth: 600, margin: '0 auto' }}>
                <button onClick={() => { setCustomerStep('list'); setCheckedCustomer(null); }} className="btn-secondary" style={{ marginBottom: 16 }}>
                  ← Quay lại chọn người mua có sẵn
                </button>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                  <div>
                    <label className="form-label">Tên Người mua</label>
                    <input type="text" className="form-input" value={newCustomerInfo.name} onChange={e => setNewCustomerInfo({ ...newCustomerInfo, name: e.target.value })} />
                  </div>
                  <div>
                    <label className="form-label">Số điện thoại</label>
                    <input type="text" className="form-input" value={newCustomerInfo.phone} onChange={e => setNewCustomerInfo({ ...newCustomerInfo, phone: e.target.value })} />
                  </div>
                  <div style={{ gridColumn: '1 / -1' }}>
                    <label className="form-label">Địa chỉ giao hàng</label>
                    <input type="text" className="form-input" value={newCustomerInfo.shippingAddress} onChange={e => setNewCustomerInfo({ ...newCustomerInfo, shippingAddress: e.target.value })} />
                  </div>
                  <div>
                    <label className="form-label">Người nhận hàng</label>
                    <input type="text" className="form-input" value={newCustomerInfo.receiverName} onChange={e => setNewCustomerInfo({ ...newCustomerInfo, receiverName: e.target.value })} />
                  </div>
                  <div>
                    <label className="form-label">SĐT người nhận</label>
                    <input type="text" className="form-input" value={newCustomerInfo.receiverPhone} onChange={e => setNewCustomerInfo({ ...newCustomerInfo, receiverPhone: e.target.value })} />
                  </div>
                  <div>
                    <label className="form-label">Tên xuất hóa đơn</label>
                    <input type="text" className="form-input" value={newCustomerInfo.invoiceName} onChange={e => setNewCustomerInfo({ ...newCustomerInfo, invoiceName: e.target.value })} />
                  </div>
                  <div>
                    <label className="form-label">Mã số thuế</label>
                    <input type="text" className="form-input" value={newCustomerInfo.invoiceTaxCode} onChange={e => setNewCustomerInfo({ ...newCustomerInfo, invoiceTaxCode: e.target.value })} />
                  </div>
                  <div style={{ gridColumn: '1 / -1' }}>
                    <label className="form-label">Email nhận hóa đơn điện tử (E-Invoice)</label>
                    <input type="email" className="form-input" placeholder="ketoan@congty.com" value={newCustomerInfo.invoiceEmail} onChange={e => setNewCustomerInfo({ ...newCustomerInfo, invoiceEmail: e.target.value })} />
                  </div>
                  <div style={{ gridColumn: '1 / -1' }}>
                    <label className="form-label">Địa chỉ xuất hóa đơn</label>
                    <input type="text" className="form-input" value={newCustomerInfo.invoiceAddress} onChange={e => setNewCustomerInfo({ ...newCustomerInfo, invoiceAddress: e.target.value })} />
                  </div>
                  <div style={{ gridColumn: '1 / -1', marginTop: 8 }}>
                    <button onClick={() => handleSelectCustomer(null)} disabled={!newCustomerInfo.name || !newCustomerInfo.phone} className="btn-primary">
                      Tiếp tục
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {step === 3 && (
          <div>
            <h3 style={{ marginBottom: 16 }}>Chọn sản phẩm</h3>

            <button
              onClick={() => setShowProductPicker(true)}
              style={{
                display: 'flex', alignItems: 'center', gap: 10,
                padding: '14px 24px', borderRadius: 12,
                background: 'linear-gradient(135deg, var(--accent) 0%, rgba(99,102,241,0.7) 100%)',
                color: 'white', border: 'none', cursor: 'pointer',
                fontSize: 15, fontWeight: 600,
                boxShadow: '0 4px 16px var(--accent-glow)',
                transition: 'all 0.2s', marginBottom: 24,
                width: '100%', justifyContent: 'center',
              }}
              onMouseEnter={e => e.currentTarget.style.opacity = '0.9'}
              onMouseLeave={e => e.currentTarget.style.opacity = '1'}
            >
              <Plus size={20} />
              Chọn sản phẩm
              {cart.length > 0 && (
                <span style={{
                  background: 'rgba(255,255,255,0.2)', borderRadius: 20,
                  padding: '2px 10px', fontSize: 13, fontWeight: 500,
                }}>
                  {cart.length} sản phẩm
                </span>
              )}
            </button>

            {/* Cart Zone */}
            {cart.length > 0 && (
              <div style={{ borderTop: '1px solid var(--border)', paddingTop: 16 }}>
                <h4 style={{ marginBottom: 12, display: 'flex', alignItems: 'center', gap: 8 }}>
                  <ShoppingCart size={18} style={{ color: 'var(--accent-light)' }} /> Giỏ hàng ({cart.length} sản phẩm)
                </h4>
                <div style={{ maxHeight: '240px', overflowY: 'auto', paddingRight: 4 }}>
                  {cart.map(item => {
                    const hasPolicyDiscount = item.policyPrice !== undefined && item.policyPrice !== item.basePrice;
                    return (
                      <div key={item.productId} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 0', borderBottom: '1px solid rgba(255, 255, 255, 0.05)' }}>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ fontWeight: 500, fontSize: 13, display: 'flex', alignItems: 'center', gap: 6 }}>
                            {item.productName}
                            {hasPolicyDiscount && (
                              <span style={{
                                display: 'inline-flex', alignItems: 'center', gap: 3,
                                background: 'rgba(16, 185, 129, 0.15)', color: '#10b981',
                                fontSize: 10, fontWeight: 600, padding: '1px 6px', borderRadius: 4
                              }}>
                                <Tag size={10} /> CSBH
                              </span>
                            )}
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 2 }}>
                            {hasPolicyDiscount ? (
                              <>
                                <span style={{ color: 'var(--text-muted)', fontSize: 11, textDecoration: 'line-through' }}>
                                  {item.basePrice.toLocaleString()}đ
                                </span>
                                <span style={{ color: '#10b981', fontSize: 12, fontWeight: 600 }}>
                                  {item.policyPrice!.toLocaleString()}đ
                                </span>
                              </>
                            ) : (
                              <span style={{ color: 'var(--accent-light)', fontSize: 12 }}>
                                {item.price.toLocaleString()}đ
                              </span>
                            )}
                            {item.resolvingPrice && (
                              <span style={{ fontSize: 10, color: 'var(--text-muted)', fontStyle: 'italic' }}>đang cập nhật...</span>
                            )}
                          </div>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <button onClick={() => updateCartQuantity(item.productId, item.quantity - 1)} style={{ width: 28, height: 28, background: 'var(--bg-card-hover)', border: '1px solid var(--border)', borderRadius: 6, color: 'var(--text-primary)', cursor: 'pointer' }}>-</button>
                          <span style={{ minWidth: 24, textAlign: 'center', fontSize: 13 }}>{item.quantity}</span>
                          <button onClick={() => updateCartQuantity(item.productId, item.quantity + 1)} style={{ width: 28, height: 28, background: 'var(--bg-card-hover)', border: '1px solid var(--border)', borderRadius: 6, color: 'var(--text-primary)', cursor: 'pointer' }}>+</button>
                          <span style={{ minWidth: 70, textAlign: 'right', fontSize: 13, fontWeight: 600 }}>
                            {(item.price * item.quantity).toLocaleString()}đ
                          </span>
                          <button onClick={() => removeFromCart(item.productId)} style={{ marginLeft: 4, background: 'none', border: 'none', color: 'var(--danger)', cursor: 'pointer', display: 'flex', alignItems: 'center' }}>
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
                {cart.some(item => item.policyPrice !== undefined && item.policyPrice !== item.basePrice) && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 8, padding: '8px 12px', background: 'rgba(16, 185, 129, 0.08)', borderRadius: 8, border: '1px solid rgba(16, 185, 129, 0.2)' }}>
                    <Tag size={14} style={{ color: '#10b981' }} />
                    <span style={{ fontSize: 12, color: '#6ee7b7' }}>Chính sách bán hàng đã được áp dụng cho một số sản phẩm</span>
                  </div>
                )}
                <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 12, fontSize: 18, fontWeight: 600, color: 'var(--text-primary)' }}>
                  <span>Tổng tiền:</span>
                  <span style={{ color: 'var(--success)' }}>{getTotalAmount().toLocaleString()}đ</span>
                </div>
              </div>
            )}
          </div>
        )}

        {step === 4 && (
          <div>
            <h3 style={{ marginBottom: 16 }}>Xác nhận đơn hàng</h3>

            <div style={{ background: 'var(--bg-secondary)', padding: 16, borderRadius: 8, marginBottom: 16 }}>
              <div style={{ fontWeight: 600, marginBottom: 12, display: 'flex', justifyContent: 'space-between' }}>
                <span>Thông tin đơn</span>
                <span style={{ fontSize: 12, color: 'var(--primary)' }}>Kỳ hạn: {orderDebtTerm} ngày</span>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, fontSize: 13 }}>
                <div>Khách hàng: <strong>{selectedAgency?.name}</strong></div>
                <div>Người mua: <strong>{selectedCustomer?.organizationName || selectedCustomer?.receiverName || (customerStep === 'create' ? newCustomerInfo.name : 'Người mua #' + selectedCustomer?.id)}</strong></div>
                {creditDetail && (
                  <>
                    <div style={{ color: creditDetail.hmkd < getTotalAmount() ? '#ef4444' : 'inherit' }}>
                      HMKD Khách hàng: <strong>{creditDetail.hmkd.toLocaleString()}đ</strong>
                    </div>
                    {selectedCustomer && (
                      <div>
                        Nợ KH: <strong>{(creditDetail.customerDebts.find(d => d.customerId === selectedCustomer.id)?.totalDebt || 0).toLocaleString()}đ</strong>
                      </div>
                    )}
                  </>
                )}
                <div style={{ gridColumn: '1 / -1' }}>Địa chỉ giao: <strong>{shippingAddress || selectedAgency?.shippingAddress || selectedAgency?.billingAddress}</strong></div>
              </div>
            </div>

            <div style={{ background: 'var(--bg-secondary)', padding: 16, borderRadius: 8, marginBottom: 16 }}>
              <div style={{ fontWeight: 600, marginBottom: 8 }}>Sản phẩm ({cart.length})</div>
              {cart.map(item => {
                const hasPolicyDiscount = item.policyPrice !== undefined && item.policyPrice !== item.basePrice;
                return (
                  <div key={item.productId} style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', alignItems: 'center' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <span>{item.productName} x{item.quantity}</span>
                      {hasPolicyDiscount && (
                        <span style={{
                          display: 'inline-flex', alignItems: 'center', gap: 3,
                          background: 'rgba(16, 185, 129, 0.15)', color: '#10b981',
                          fontSize: 10, fontWeight: 600, padding: '1px 6px', borderRadius: 4
                        }}>
                          <Tag size={9} /> CSBH
                        </span>
                      )}
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      {hasPolicyDiscount && (
                        <span style={{ textDecoration: 'line-through', color: 'var(--text-muted)', fontSize: 12 }}>
                          {(item.basePrice * item.quantity).toLocaleString()}đ
                        </span>
                      )}
                      <span style={{ fontWeight: hasPolicyDiscount ? 600 : 400, color: hasPolicyDiscount ? '#10b981' : 'inherit' }}>
                        {(item.price * item.quantity).toLocaleString()}đ
                      </span>
                    </div>
                  </div>
                );
              })}
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0', marginTop: 8, borderTop: '1px solid var(--border)', color: 'var(--text-secondary)' }}>
                <span>Tạm tính:</span>
                <span>{getTotalAmount().toLocaleString()}đ</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0', color: 'var(--text-secondary)' }}>
                <span>Phí giao hàng:</span>
                <span>{deliveryFee.toLocaleString()}đ</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 8, paddingTop: 8, borderTop: '1px solid var(--border)', fontWeight: 600, fontSize: 18 }}>
                <span>Tổng cộng:</span>
                <span>{(getTotalAmount() + deliveryFee).toLocaleString()}đ</span>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16, marginBottom: 16 }}>
              <div>
                <label className="form-label">Kỳ hạn nợ (ngày)</label>
                <input
                  type="number"
                  className="form-input"
                  value={orderDebtTerm}
                  onChange={e => setOrderDebtTerm(Number(e.target.value))}
                  min="0"
                />
              </div>
              <div>
                <label className="form-label">Phí giao hàng (đ)</label>
                <input
                  type="number"
                  className="form-input"
                  value={deliveryFee}
                  onChange={e => setDeliveryFee(Number(e.target.value))}
                  min="0"
                />
              </div>
              <div>
                <label className="form-label">Phương thức thanh toán</label>
                <select className="form-input" value={paymentMethod} onChange={e => setPaymentMethod(e.target.value)}>
                  <option value="">-- Chọn --</option>
                  <option value="Tiền mặt">Tiền mặt</option>
                  <option value="Chuyển khoản">Chuyển khoản</option>
                  <option value="Thẻ tín dụng">Thẻ tín dụng</option>
                </select>
              </div>
              <div>
                <label className="form-label">Địa chỉ giao hàng</label>
                <input
                  type="text"
                  className="form-input"
                  value={shippingAddress}
                  onChange={e => setShippingAddress(e.target.value)}
                  placeholder="Nhập địa chỉ giao hàng..."
                />
              </div>
            </div>

            <button
              onClick={handleSubmitOrder}
              disabled={loading}
              className="btn-primary"
              style={{ width: '100%', padding: 14, fontSize: 16 }}
            >
              {loading ? 'Đang xử lý...' : 'Xác nhận tạo đơn'}
            </button>
          </div>
        )}

        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 24 }}>
          {step > 1 && step < 4 && (
            <button onClick={() => setStep(step - 1)} className="btn-secondary">
              Quay lại
            </button>
          )}
          {step === 3 && cart.length > 0 && (
            <button onClick={() => setStep(4)} className="btn-primary" style={{ marginLeft: 'auto' }}>
              Tiếp tục
            </button>
          )}
          {step === 4 && (
            <button onClick={() => setStep(3)} className="btn-secondary">
              Quay lại
            </button>
          )}
        </div>
      </GlassCard>

      <style jsx>{`
        .form-label {
          display: block;
          font-size: 13;
          font-weight: 500;
          margin-bottom: 6px;
          color: var(--text-secondary);
        }
        .form-input {
          width: 100%;
          padding: 10px 12px;
          background: var(--bg-secondary);
          border: 1px solid var(--border);
          border-radius: 6px;
          color: var(--text-primary);
          font-size: 14;
        }
        .form-input:focus {
          outline: none;
          border-color: var(--primary);
        }
        /* .btn-primary {
          padding: 10px 20px;
          background: var(--primary);
          color: var(--text-primary);
          border: 1px solid var(--border);
          border-radius: 6px;
          font-weight: 500;
          cursor: pointer;
          transition: all 0.2s;
        } */
        .btn-primary:hover:not(:disabled) {
          background: var(--primary-dark);
        }
        .btn-primary:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }
        .btn-secondary {
          padding: 10px 20px;
          background: var(--bg-secondary);
          color: var(--text-primary);
          border: 1px solid var(--border);
          border-radius: 6px;
          font-weight: 500;
          cursor: pointer;
        }
      `}</style>

      {selectedAgency && (
        <ProductPickerModal
          isOpen={showProductPicker}
          onClose={() => setShowProductPicker(false)}
          agencyId={selectedAgency.id}
          onAddToCart={handleAddToCart}
        />
      )}
    </div>
  );
}
