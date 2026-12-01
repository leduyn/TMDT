export interface LoginRequest {
  username: string;
  password: string;
}

export interface AgencyLoginRequest {
  phone: string;
  password: string;
}

export interface RegisterRequest {
  username: string;
  email: string;
  password: string;
  phone?: string;
  taxCode?: string;
  organizationName?: string;
  shippingAddress?: string;
  billingAddress?: string;
  representativeName?: string;
  referralCode?: string;
  role?: string;
}

export interface AgencyRegisterRequest {
  code: string;
  name: string;
  email: string;
  phone: string;
  password: string;
  representativeName?: string;
  taxCode?: string;
  billingAddress?: string;
  shippingAddress?: string;
  referralCode?: string;
  oldProvinceName?: string;
  oldDistrictName?: string;
  oldWardName?: string;
  oldAddressDetail?: string;
}

export interface TaxLookupResponse {
  taxCode: string;
  companyName: string;
  shortName?: string;
  address: string;
  provinceName?: string;
  districtName?: string;
  wardName?: string;
  addressDetail?: string;
  status?: string;
  valid: boolean;
  message?: string;
}

export interface JwtResponse {
  token: string;
  id: number;
  username: string;
  email: string;
  roles: string[];
  agencyId?: number;
  shippingAddress?: string;
  phone?: string;
  name?: string;
  code?: string;
  agencyStatus?: string;
  agencyType?: string;
  avatarUrl?: string;
  staff?: boolean;
  canCreateOrder?: boolean;
  canViewPrices?: boolean;
  canViewPromotions?: boolean;
}

export interface UserDTO {
  id: number;
  username: string;
  email: string;
  role: string;
  customerGroupId?: number;
  customerGroupName?: string;
  agencyIds?: number[];
  agencyNames?: string[];
  active?: boolean;
  agencyId?: number;
  organizationName?: string;
  shippingAddress?: string;
  billingAddress?: string;
  taxCode?: string;
  phone?: string;
  approved?: boolean;
  displayName?: string;
  customName?: string;
  customShippingAddress?: string;
  customPhone?: string;
  totalDebt?: number;
  avatarUrl?: string;
  staff?: boolean;
  canCreateOrder?: boolean;
  canViewPrices?: boolean;
  canViewPromotions?: boolean;
}

export interface CategoryDTO {
  id: number;
  name: string;
  imageUrl?: string;
  parentId?: number;
  parentName?: string;
  level?: number;
  levelName?: string;
}

export interface BrandDTO {
  id: number;
  code: string;
  name: string;
  logoUrl?: string;
}

export interface ProductDTO {
  id: number;
  name: string;
  description: string;
  price: number;
  stock: number;
  categoryId?: number;
  categoryName?: string;
  basePrice?: number;
  dropshipPrice?: number;
  stockQuantity?: number;
  isDropship?: boolean;
  imageUrl?: string;
  imageUrls?: string[];
  brand?: BrandDTO;
  isAppVisible?: boolean;
  tags?: string;
  unit?: string;
  minPurchaseQuantity?: number;
  quantityStep?: number;
  appliedPrice?: number;
  appliedPriceListName?: string;
  oldAppliedPrice?: number;
  priceChangeRatio?: number;
  sku?: string;
  userManual?: string;
  productCode?: string;
  retailWarrantyPeriod?: string;
  wholesaleWarrantyPeriod?: string;
  status?: string;
  otherName?: string;
  shortName?: string;
  specification?: string;
  feature1?: string;
  feature2?: string;
  tierPrices?: ProductTierPriceDTO[];
  averageRating?: number;
  reviewCount?: number;
  favoriteCount?: number;
  favorited?: boolean;
}

export interface ProductTierPriceDTO {
  id?: number;
  productId?: number;
  quantity: number;
  price: number;
}

export interface AttributeValueDTO {
  id: number;
  value: string;
  attributeId: number;
}

export interface AttributeDTO {
  id: number;
  name: string;
  displayName: string;
  categoryId?: number;
  categoryName?: string;
  isVariant?: boolean;
  values: AttributeValueDTO[];
}

export interface OrderDTO {
  id: number;
  orderCode?: string;
  customerId: number;
  customerCode?: string;
  customerName: string;
  agencyId?: number;
  agencyName?: string;
  totalAmount: number;
  discountAmount: number;
  deliveryFee: number;
  status: OrderStatus;
  orderType?: string;
  shippingAddress?: string;
  promotionCode?: string;
  pointsRedeemed?: number;
  orderDate: string;
  items: OrderItemDTO[];
  priceListId?: number;
  paymentMethod?: string;
  orderSource?: string;
  createdByName?: string;
  updatedDate?: string;
  invoiceName?: string;
  invoiceTaxCode?: string;
  invoiceAddress?: string;
  invoiceEmail?: string;
  desiredDeliveryDate?: string;
  debtTermDays?: number;
  transporter?: OrderTransporterDTO;

  // V10 Fields
  blockingReasons?: string;
  primaryCase?: string;
  overdueAmountSnapshot?: number;
  overLimitAmountSnapshot?: number;
  debtTermDaysSnapshot?: number;
  isShippingFeeSupported?: boolean;
  shippingFee?: number;
  shippingRefundAmount?: number;
  shippingRefundPolicyId?: number;
  shippingRefundNote?: string;
  autoCancelAt?: string;
  appCancellableUntil?: string;

  buyerName?: string;
  buyerTaxCode?: string;
  buyerAddress?: string;
  buyerEmail?: string;

  deliveryAddressName?: string;
  deliveryContactName?: string;
  deliveryPhone?: string;
  deliveryType?: string;
  deliveryNote?: string;
  internalNote?: string;
  appNote?: string;
  cancelReason?: string;

  currentAvailableLimit?: number;
  currentOverLimitAmount?: number;
  paymentNotified?: boolean;
  paymentNotifiedAmount?: number;
  paymentNotifiedAt?: string;
  paymentNoticeNote?: string;
  customerStatus?: string;
  warehouseId?: number;
  warehouseName?: string;
}

export type OrderStatus =
  | 'DRAFT'
  | 'PENDING_APPROVAL'
  | 'PENDING_CONFIRMATION'
  | 'CONFIRMED'
  | 'PACKING'
  | 'DELIVERING'
  | 'DELIVERED'
  | 'COMPLETED'
  | 'CANCELLED'
  | 'NEW'
  | 'PENDING'
  | 'PROCESSING'
  | 'SHIPPING'
  | 'PENDING_PAYMENT'
  | 'RETURNED';

export interface OrderItemDTO {
  id: number;
  productId: number;
  productName: string;
  productImageUrl?: string;
  quantity: number;
  price: number;
  adjustedPrice?: number;
}

export interface OrderRequest {
  agencyId?: number;
  customerId?: number;
  shippingAddress?: string;
  items: { productId: number; quantity: number; adjustedPrice?: number }[];
  orderType?: 'DROPSHIP' | 'MARKETPLACE' | 'HEN_GIAO';
  promotionCode?: string;
  pointsToRedeem?: number;
  deliveryFee?: number;
  paymentMethod?: string;
  orderSource?: string;
  invoiceName?: string;
  invoiceTaxCode?: string;
  invoiceAddress?: string;
  invoiceEmail?: string;
  buyerEmail?: string;
  desiredDeliveryDate?: string;
  debtTermDays?: number;
  transporterId?: number;
  transporterRouteId?: number;
  vehicleId?: number;
  driverId?: number;
  deliveryContactName?: string;
  deliveryPhone?: string;
  deliveryNote?: string;
  deliveryType?: 'TRANSPORTER' | 'STANDARD' | string;
  deliveryAddressName?: string;
}

export interface PromotionDTO {
  id: number;
  name: string;
  description?: string;
  discountType: string;
  discountValue: number;
  startDate: string;
  endDate: string;
  code?: string;
  minOrderValue?: number;
  maxDiscount?: number;
  usageLimit?: number;
  usageCount?: number;
}

export interface AgencyDebtDTO {
  id: number;
  agencyId: number;
  orderId?: number;
  agencyCode?: string;
  agencyName?: string;
  customerCode?: string;
  customerName?: string;
  customerLevel?: string;
  debtCode: string;
  debtType?: string;
  jobCategory?: string;
  debtTermDays?: number;
  value: number;
  paidValue: number;
  guaranteeOffsetValue?: number;
  guaranteeRestoredValue?: number;
  buyerDebtToCustomer?: number;
  agencyTypeSnapshot?: string;
  paymentDate?: string;
  recordingDate?: string;
  dueDate?: string;
  remainingToCollect: number;
  status?: string;
  aCoin?: number;
}

export interface DashboardDTO {
  totalRevenue: number;
  totalOrders: number;
  totalProducts: number;
  totalAgencies: number;
  pendingOrders: number;
  recentOrders: OrderDTO[];
}

export interface NotificationDTO {
  id: number;
  campaignId?: number;
  category?: 'REGISTRATION' | 'ORDER' | 'DEBT' | 'PROMOTION' | 'SYSTEM' | string;
  eventCode?: string;
  title: string;
  body: string;
  type: string;
  imageUrl?: string;
  hasRichContent?: boolean;
  referenceType?: string;
  referenceId?: number;
  deepLinkScreen?: string;
  metadata?: Record<string, any>;
  read: boolean;
  readAt?: string;
  createdAt: string;
}

export interface NotificationPageResponse {
  content: NotificationDTO[];
  unreadCount: number;
  totalElements: number;
  page: number;
  size: number;
  hasMore: boolean;
}

export interface NotificationAttachedCategoryDTO {
  id: number;
  name: string;
  imageUrl?: string;
}

export interface NotificationLinkedPromotionDTO {
  type: 'PROMOTION' | 'REBATE' | 'ACTIVATION_INCENTIVE' | string;
  id: number;
  code?: string;
  name: string;
  description?: string;
  startDate?: string;
  endDate?: string;
  deepLinkScreen?: string;
}

export interface NotificationDetailDTO {
  id: number;
  campaignId?: number;
  category: string;
  eventCode: string;
  title: string;
  body: string;
  detailContent?: string;
  imageUrl?: string;
  actionType?: string;
  actionTarget?: string;
  referenceType?: string;
  referenceId?: number;
  deepLinkScreen?: string;
  read: boolean;
  createdAt: string;
  attachedProducts: ProductDTO[];
  attachedCategories: NotificationAttachedCategoryDTO[];
  linkedPromotion?: NotificationLinkedPromotionDTO | null;
}

export interface CreditDetailResponse {
  agencyId: number;
  creditLimit: number;
  totalDebt: number;
  guaranteeDebt: number;
  vtcAvailable: number;
  vtcHold: number;
  hmkd: number;
  pendingOrdersAmount?: number;
  totalDepositedAmount?: number;
  debtTermDays: number;
  updatedAt?: string;
  overdueDebts: OverdueDebtInfo[];
  ledgerHistory: LedgerEntry[];
  customerDebts: CustomerDebtInfo[];
}

export interface OverdueDebtInfo {
  id: number;
  orderId?: number;
  customerId?: number;
  customerName?: string;
  principalAmount: number;
  interestAccrued: number;
  status: string;
  startDate?: string;
  lastCalculatedAt?: string;
}

export interface LedgerEntry {
  id: number;
  type: string;
  amount: number;
  referenceId?: string;
  receiverType?: string;
  createdAt: string;
}

export interface CustomerDebtInfo {
  customerId: number;
  customerName: string;
  customerCode?: string;
  customerPhone?: string;
  totalDebt: number;
}

export interface PageDTO<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  size: number;
  number: number;
}

export interface CartItem {
  product: ProductDTO;
  quantity: number;
  selectedTier?: ProductTierPriceDTO;
  selected?: boolean; // Trạng thái checkbox chọn để thanh toán
  addedAt: number;    // Timestamp thời điểm thêm vào giỏ hàng
}

export interface BuyerCart {
  buyerId: number | null;     // null hoặc 0 đại diện cho Khách lẻ / Đơn tự mua của Đại lý
  buyerName: string;          // Tên hiển thị người mua
  buyerCode?: string;         // Mã người mua
  buyerTaxCode?: string;      // Mã số thuế
  buyerPhone?: string;        // Số điện thoại
  buyerAddress?: string;      // Địa chỉ giao hàng
  items: CartItem[];          // Danh sách sản phẩm trong giỏ của người mua này
  updatedAt: number;          // Timestamp cập nhật gần nhất
}

export type CartsByBuyerMap = Record<string, BuyerCart>;

export interface SurveyOption {
  id?: number;
  label: string;
  value: string;
  sortOrder: number;
}

export interface SurveyQuestion {
  id: number;
  code: string;
  title: string;
  description?: string;
  type: string;
  required: boolean;
  sortOrder: number;
  status: string;
  options: SurveyOption[];
}

export interface CustomerDTO {
  id: number;
  agencyId?: number;
  userId?: number;
  customerCode?: string;
  code?: string;
  organizationName?: string;
  taxCode?: string;
  email?: string;
  shippingAddress?: string;
  billingAddress?: string;
  receiverName?: string;
  receiverPhone?: string;
  note?: string;
  status?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface TransporterDTO {
  id: number;
  code: string;
  name: string;
  shortName?: string;
  phone?: string;
  email?: string;
  contactPerson?: string;
  note?: string;
  addressId?: number;
  provinceCode?: number;
  wardCode?: number;
  provinceName?: string;
  wardName?: string;
  status: 'ACTIVE' | 'INACTIVE';
  createdAt?: string;
  updatedAt?: string;
  contacts?: TransporterContactDTO[];
  routes?: TransporterRouteDTO[];
  vehicles?: VehicleDTO[];
  drivers?: DriverDTO[];
}

export interface TransporterContactDTO {
  id: number;
  transporterId?: number;
  name: string;
  phone?: string;
  position?: string;
  isPrimary?: boolean;
}

export interface TransporterRouteDTO {
  id: number;
  transporterId?: number;
  routeName?: string;
  originAddressId?: number;
  originProvinceCode?: number;
  originProvinceName?: string;
  originWardCode?: number;
  originWardName?: string;
  destAddressId?: number;
  destProvinceCode?: number;
  destProvinceName?: string;
  destWardCode?: number;
  destWardName?: string;
  deliveryDays?: number;
  active?: boolean;
}

export interface VehicleDTO {
  id: number;
  transporterId?: number;
  plateNumber?: string;
  vehicleType?: string;
  capacity?: number;
  isActive?: boolean;
  driverId?: number;
  notes?: string;
  routeId?: number;
  routeName?: string;
}

export interface DriverDTO {
  id: number;
  transporterId?: number;
  name: string;
  phone?: string;
  licenseNumber?: string;
  isActive?: boolean;
  routeId?: number;
  routeName?: string;
}

export interface OrderTransporterDTO {
  id: number;
  orderId?: number;
  transporterId?: number;
  transporterCode?: string;
  transporterName?: string;
  transporterPhone?: string;
  contactName?: string;
  contactPhone?: string;
  routeId?: number;
  routeName?: string;
  originProvinceName?: string;
  originWardName?: string;
  destProvinceName?: string;
  destWardName?: string;
  plateNumber?: string;
  driverName?: string;
  driverPhone?: string;
  status?: string;
  notes?: string;
}

export interface TransporterRecommendationDTO {
  transporter: TransporterDTO;
  score: number;
  reasonCodes?: string[];
  usageCount?: number;
  completedCount?: number;
  lastUsedAt?: string;
  matchedRoute?: TransporterRouteDTO;
}

export interface TransporterSearchResultDTO {
  transporter: TransporterDTO;
  routes: TransporterRouteDTO[];
  matchesDestinationWard: boolean;
}

export interface PickupConfigDTO {
  provinceCode?: number;
  wardCode?: number;
}

export interface TransporterQuickCreateRequest {
  name: string;
  phone?: string;
  email?: string;
  contactPerson?: string;
  provinceCode?: number;
  provinceName?: string;
  wardCode?: number;
  wardName?: string;
  routeName?: string;
  originProvinceCode?: number;
  originProvinceName?: string;
  originWardCode?: number;
  originWardName?: string;
  destProvinceCode?: number;
  destProvinceName?: string;
  destWardCode?: number;
  destWardName?: string;
  deliveryDays?: number;
  contactName?: string;
  contactPhone?: string;
  contactPosition?: string;
  driverName?: string;
  driverPhone?: string;
  driverLicense?: string;
  plateNumber?: string;
  vehicleType?: string;
  capacity?: number;
}

export interface TransporterQuickCreateResult {
  transporter: TransporterDTO;
  route: TransporterRouteDTO;
}

export interface CurrentRegionDTO {
  id?: number;
  code?: number;
  name?: string;
  codename?: string;
  divisionType?: string;
  nameSearch?: string;
}

export type ReviewStatus = 'VISIBLE' | 'HIDDEN';

export interface ReviewDTO {
  id: number;
  productId?: number;
  productName?: string;
  productImageUrl?: string;
  customerId?: number;
  customerName?: string;
  reviewerType?: string;
  reviewerId?: number;
  agencyId?: number;
  agencyName?: string;
  orderId?: number;
  rating: number;
  comment: string;
  mediaUrls?: string[];
  verifiedPurchase?: boolean;
  status?: ReviewStatus;
  adminReply?: string;
  repliedAt?: string;
  repliedBy?: string;
  createdAt?: string;
  updatedAt?: string;
  mine?: boolean;
}

export interface ReviewStarBreakdownDTO {
  star: number;
  count: number;
  percent: number;
}

export interface ProductReviewSummaryDTO {
  productId: number;
  averageRating: number;
  totalReviews: number;
  verifiedCount: number;
  withMediaCount: number;
  breakdown: ReviewStarBreakdownDTO[];
  myReview?: ReviewDTO | null;
  canReview: boolean;
  hasVerifiedPurchase: boolean;
}

export interface FavoriteToggleResponse {
  productId: number;
  favorited: boolean;
  favoriteCount: number;
}
