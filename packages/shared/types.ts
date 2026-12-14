export enum UserRole {
  PUBLIC_VISITOR = 'public_visitor',
  PENDING_BUSINESS = 'pending_business',
  VERIFIED_BUSINESS = 'verified_business',
  PENDING_OPTOMETRIST = 'pending_optometrist',
  VERIFIED_OPTOMETRIST = 'verified_optometrist',
  SALES_EXECUTIVE = 'sales_executive',
  WAREHOUSE_OPERATOR = 'warehouse_operator',
  BILLING_EXECUTIVE = 'billing_executive',
  ADMIN = 'admin',
  SUPER_ADMIN = 'super_admin',
}

export type ReplacementSchedule =
  | 'Daily Disposable'
  | 'Biweekly Disposable'
  | 'Monthly Disposable'
  | 'Yearly'
  | 'Care Solution'
  | 'Accessory';

export type LensType =
  | 'Spherical'
  | 'Toric'
  | 'Multifocal'
  | 'Colour'
  | 'Specialty'
  | 'Solution'
  | 'Accessory';

export type ProductStatus = 'active' | 'low_stock' | 'discontinued';

export interface Brand {
  id: string;
  slug: string;
  name: string;
  manufacturer: string;
  countryOfOrigin: string;
  summary: string;
  portfolioFocus: string;
  isFeatured: boolean;
  isDemoSample: true;
}

export interface Category {
  id: string;
  slug: string;
  name: string;
  group: 'schedule' | 'modality' | 'care';
  description: string;
  sortOrder: number;
}

export interface ChildSkuVariantInternal {
  id: string;
  parentProductId: string;
  manufacturerSku: string;
  barcode: string;
  packSize: string;
  baseCurve: string;
  diameter: string;
  spherePower?: string;
  cylinderPower?: string;
  axis?: string;
  additionPower?: string;
  colour?: string;
  sampleMrp: number;
  purchaseCost: number; // Strictly server-internal; never exposed to client UI
  wholesalePrice: number;
  optometristPrice: number;
  taxClassification: string; // e.g., "HSN 90013000 · GST 12%"
  availableStock: number;
  batchNumber: string;
  expiryDate: string; // YYYY-MM-DD
  status: ProductStatus;
}

export interface ChildSkuVariantDTO {
  id: string;
  parentProductId: string;
  manufacturerSku: string;
  barcode: string;
  packSize: string;
  baseCurve: string;
  diameter: string;
  spherePower?: string;
  cylinderPower?: string;
  axis?: string;
  additionPower?: string;
  colour?: string;
  sampleMrp: number;
  wholesalePrice?: number; // Present ONLY for authorized B2B / staff roles
  optometristPrice?: number; // Present ONLY for authorized Optom / staff roles
  taxClassification: string;
  availableStock: number;
  batchNumber: string;
  expiryDate: string;
  status: ProductStatus;
  isExpired: boolean;
}

export interface ParentProductInternal {
  id: string;
  slug: string;
  name: string;
  brandId: string;
  brandName: string;
  brandSlug: string;
  categorySlugs: string[];
  primaryCategory: string;
  description: string;
  clinicalOverview: string;
  images: string[];
  manufacturer: string;
  material: string;
  waterContent: string;
  oxygenTransmissibility: string; // Dk/t
  replacementSchedule: ReplacementSchedule;
  lensType: LensType;
  isFeatured: boolean;
  isNewArrival: boolean;
  status: ProductStatus;
  variants: ChildSkuVariantInternal[];
  isDemoSample: true;
}

export interface ParentProductDTO {
  id: string;
  slug: string;
  name: string;
  brandId: string;
  brandName: string;
  brandSlug: string;
  categorySlugs: string[];
  primaryCategory: string;
  description: string;
  clinicalOverview: string;
  images: string[];
  manufacturer: string;
  material: string;
  waterContent: string;
  oxygenTransmissibility: string;
  replacementSchedule: ReplacementSchedule;
  lensType: LensType;
  isFeatured: boolean;
  isNewArrival: boolean;
  status: ProductStatus;
  variants: ChildSkuVariantDTO[];
  sampleMrpMin: number;
  sampleMrpMax: number;
  wholesalePriceMin?: number;
  optometristPriceMin?: number;
  canViewTradePrices: boolean;
  totalAvailableStock: number;
  isDemoSample: true;
}

export interface CatalogueFilters {
  query?: string;
  brand?: string;
  category?: string;
  schedule?: string;
  lensType?: string;
  packSize?: string;
  baseCurve?: string;
  diameter?: string;
  power?: string;
  inStockOnly?: boolean;
  sortBy?: 'featured' | 'name_asc' | 'mrp_asc' | 'mrp_desc' | 'newest';
}

export interface AuthUser {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
  organizationId?: string;
  organizationName?: string;
  state?: string;
  district?: string;
  priceTier?: string;
  creditLimit?: number;
  paymentTerms?: string;
  isDemoAccount?: boolean;
}

export interface CartItem {
  variantId: string;
  parentProductId: string;
  productSlug: string;
  productName: string;
  brandName: string;
  manufacturerSku: string;
  packSize: string;
  parameterSummary: string;
  image: string;
  quantity: number;
  sampleMrp: number;
  tradeUnitPrice?: number;
  taxClassification: string;
}

export interface PurchaseRequestRecord {
  id: string;
  requestNumber: string;
  organizationId: string;
  organizationName: string;
  submittedByName: string;
  status:
    | 'Draft'
    | 'Submitted'
    | 'Under Review'
    | 'Approved'
    | 'Awaiting Payment'
    | 'Approved Credit'
    | 'Invoiced'
    | 'Packed'
    | 'Dispatched'
    | 'Delivered';
  items: CartItem[];
  estimatedTradeTotal: number;
  deliveryNotes?: string;
  createdAt: string;
}

export interface BusinessRegistrationSubmission {
  id: string;
  businessName: string;
  ownerName: string;
  mobile: string;
  email: string;
  businessType: string;
  gstin?: string;
  address: string;
  state: string;
  district: string;
  pinCode: string;
  documentNames: string[];
  status: 'pending_verification';
  submittedAt: string;
}

export interface OptomInterestSubmission {
  id: string;
  fullName: string;
  mobile: string;
  email: string;
  qualification: string;
  practiceName: string;
  registrationNumber?: string;
  experienceYears: string;
  practiceAddress: string;
  city: string;
  state: string;
  status: 'pending_review';
  submittedAt: string;
}
