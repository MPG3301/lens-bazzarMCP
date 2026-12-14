import {
  CatalogueFilters,
  ChildSkuVariantDTO,
  ChildSkuVariantInternal,
  ParentProductDTO,
  ParentProductInternal,
  UserRole,
} from './types';

const BUSINESS_PRICE_ROLES = new Set<UserRole>([
  UserRole.VERIFIED_BUSINESS,
  UserRole.SALES_EXECUTIVE,
  UserRole.BILLING_EXECUTIVE,
  UserRole.ADMIN,
  UserRole.SUPER_ADMIN,
]);

const OPTOM_PRICE_ROLES = new Set<UserRole>([
  UserRole.VERIFIED_OPTOMETRIST,
  UserRole.SALES_EXECUTIVE,
  UserRole.BILLING_EXECUTIVE,
  UserRole.ADMIN,
  UserRole.SUPER_ADMIN,
]);

export function canRoleViewWholesalePrice(role: UserRole): boolean {
  return BUSINESS_PRICE_ROLES.has(role);
}

export function canRoleViewOptometristPrice(role: UserRole): boolean {
  return OPTOM_PRICE_ROLES.has(role);
}

export function canRolePlacePurchaseRequest(role: UserRole): boolean {
  return (
    role === UserRole.VERIFIED_BUSINESS ||
    role === UserRole.VERIFIED_OPTOMETRIST ||
    role === UserRole.SALES_EXECUTIVE ||
    role === UserRole.ADMIN ||
    role === UserRole.SUPER_ADMIN
  );
}

export function isBatchExpired(expiryDate: string, referenceDate = '2026-12-14'): boolean {
  return expiryDate <= referenceDate;
}

export function sanitizeVariantForRole(
  variant: ChildSkuVariantInternal,
  role: UserRole,
  referenceDate = '2026-12-14'
): ChildSkuVariantDTO {
  const showWholesale = canRoleViewWholesalePrice(role);
  const showOptom = canRoleViewOptometristPrice(role);

  return {
    id: variant.id,
    parentProductId: variant.parentProductId,
    manufacturerSku: variant.manufacturerSku,
    barcode: variant.barcode,
    packSize: variant.packSize,
    baseCurve: variant.baseCurve,
    diameter: variant.diameter,
    spherePower: variant.spherePower,
    cylinderPower: variant.cylinderPower,
    axis: variant.axis,
    additionPower: variant.additionPower,
    colour: variant.colour,
    sampleMrp: variant.sampleMrp,
    ...(showWholesale ? { wholesalePrice: variant.wholesalePrice } : {}),
    ...(showOptom ? { optometristPrice: variant.optometristPrice } : {}),
    taxClassification: variant.taxClassification,
    availableStock: variant.availableStock,
    batchNumber: variant.batchNumber,
    expiryDate: variant.expiryDate,
    status: variant.status,
    isExpired: isBatchExpired(variant.expiryDate, referenceDate),
  };
}

export function sanitizeProductForRole(
  product: ParentProductInternal,
  role: UserRole,
  referenceDate = '2026-12-14'
): ParentProductDTO {
  const showWholesale = canRoleViewWholesalePrice(role);
  const showOptom = canRoleViewOptometristPrice(role);
  const variants = product.variants.map((v) => sanitizeVariantForRole(v, role, referenceDate));

  const mrps = variants.map((v) => v.sampleMrp);
  const sampleMrpMin = mrps.length ? Math.min(...mrps) : 0;
  const sampleMrpMax = mrps.length ? Math.max(...mrps) : 0;

  const wholesaleValues = variants
    .map((v) => v.wholesalePrice)
    .filter((v): v is number => typeof v === 'number');
  const optomValues = variants
    .map((v) => v.optometristPrice)
    .filter((v): v is number => typeof v === 'number');

  const totalAvailableStock = variants.reduce(
    (sum, v) => sum + (v.isExpired ? 0 : Math.max(0, v.availableStock)),
    0
  );

  return {
    id: product.id,
    slug: product.slug,
    name: product.name,
    brandId: product.brandId,
    brandName: product.brandName,
    brandSlug: product.brandSlug,
    categorySlugs: product.categorySlugs,
    primaryCategory: product.primaryCategory,
    description: product.description,
    clinicalOverview: product.clinicalOverview,
    images: product.images,
    manufacturer: product.manufacturer,
    material: product.material,
    waterContent: product.waterContent,
    oxygenTransmissibility: product.oxygenTransmissibility,
    replacementSchedule: product.replacementSchedule,
    lensType: product.lensType,
    isFeatured: product.isFeatured,
    isNewArrival: product.isNewArrival,
    status: product.status,
    variants,
    sampleMrpMin,
    sampleMrpMax,
    ...(showWholesale && wholesaleValues.length
      ? { wholesalePriceMin: Math.min(...wholesaleValues) }
      : {}),
    ...(showOptom && optomValues.length
      ? { optometristPriceMin: Math.min(...optomValues) }
      : {}),
    canViewTradePrices: showWholesale || showOptom,
    totalAvailableStock,
    isDemoSample: true,
  };
}

export function filterProducts(
  products: ParentProductDTO[],
  filters: CatalogueFilters
): ParentProductDTO[] {
  const q = filters.query?.trim().toLowerCase();

  let result = products.filter((product) => {
    if (filters.brand && product.brandSlug !== filters.brand) return false;
    if (filters.category && !product.categorySlugs.includes(filters.category)) return false;
    if (filters.schedule && product.replacementSchedule !== filters.schedule) return false;
    if (filters.lensType && product.lensType !== filters.lensType) return false;

    if (filters.inStockOnly && product.totalAvailableStock <= 0) return false;

    if (filters.packSize) {
      const hasPack = product.variants.some((v) => v.packSize === filters.packSize);
      if (!hasPack) return false;
    }

    if (filters.baseCurve) {
      const hasBc = product.variants.some((v) => v.baseCurve === filters.baseCurve);
      if (!hasBc) return false;
    }

    if (filters.diameter) {
      const hasDia = product.variants.some((v) => v.diameter === filters.diameter);
      if (!hasDia) return false;
    }

    if (filters.power) {
      const hasPower = product.variants.some((v) => v.spherePower === filters.power);
      if (!hasPower) return false;
    }

    if (q) {
      const matchesParent =
        product.name.toLowerCase().includes(q) ||
        product.brandName.toLowerCase().includes(q) ||
        product.primaryCategory.toLowerCase().includes(q) ||
        product.material.toLowerCase().includes(q) ||
        product.replacementSchedule.toLowerCase().includes(q) ||
        product.lensType.toLowerCase().includes(q) ||
        product.description.toLowerCase().includes(q);

      const matchesSku = product.variants.some(
        (v) =>
          v.manufacturerSku.toLowerCase().includes(q) ||
          v.barcode.toLowerCase().includes(q) ||
          (v.colour && v.colour.toLowerCase().includes(q)) ||
          (v.spherePower && v.spherePower.toLowerCase().includes(q))
      );

      if (!matchesParent && !matchesSku) return false;
    }

    return true;
  });

  switch (filters.sortBy) {
    case 'name_asc':
      result = [...result].sort((a, b) => a.name.localeCompare(b.name));
      break;
    case 'mrp_asc':
      result = [...result].sort((a, b) => a.sampleMrpMin - b.sampleMrpMin);
      break;
    case 'mrp_desc':
      result = [...result].sort((a, b) => b.sampleMrpMin - a.sampleMrpMin);
      break;
    case 'newest':
      result = [...result].sort((a, b) => Number(b.isNewArrival) - Number(a.isNewArrival));
      break;
    case 'featured':
    default:
      result = [...result].sort((a, b) => Number(b.isFeatured) - Number(a.isFeatured));
      break;
  }

  return result;
}

export interface VariantParameterSelection {
  baseCurve?: string;
  diameter?: string;
  spherePower?: string;
  cylinderPower?: string;
  axis?: string;
  additionPower?: string;
  colour?: string;
  packSize?: string;
}

/**
 * Ensures only manufacturer-supported Child SKU variants can be selected.
 * Never fabricates arbitrary Cartesian parameter combinations.
 */
export function findMatchingVariants(
  variants: ChildSkuVariantDTO[],
  selection: VariantParameterSelection
): ChildSkuVariantDTO[] {
  return variants.filter((v) => {
    if (selection.packSize && v.packSize !== selection.packSize) return false;
    if (selection.baseCurve && v.baseCurve !== selection.baseCurve) return false;
    if (selection.diameter && v.diameter !== selection.diameter) return false;
    if (selection.spherePower && v.spherePower !== selection.spherePower) return false;
    if (selection.cylinderPower && v.cylinderPower !== selection.cylinderPower) return false;
    if (selection.axis && v.axis !== selection.axis) return false;
    if (selection.additionPower && v.additionPower !== selection.additionPower) return false;
    if (selection.colour && v.colour !== selection.colour) return false;
    return true;
  });
}

export function validateOrderQuantity(
  variant: ChildSkuVariantDTO,
  requestedQty: number,
  referenceDate = '2026-12-14'
): { valid: boolean; reason?: string } {
  if (!Number.isInteger(requestedQty) || requestedQty <= 0) {
    return { valid: false, reason: 'Quantity must be a positive whole number.' };
  }
  if (isBatchExpired(variant.expiryDate, referenceDate)) {
    return { valid: false, reason: 'This batch has expired and cannot be ordered.' };
  }
  if (variant.availableStock <= 0 || variant.status === 'discontinued') {
    return { valid: false, reason: 'This SKU is currently unavailable.' };
  }
  if (requestedQty > variant.availableStock) {
    return {
      valid: false,
      reason: `Only ${variant.availableStock} units available in active batch.`,
    };
  }
  return { valid: true };
}

export function formatVariantParameters(v: ChildSkuVariantDTO): string {
  const parts: string[] = [];
  if (v.spherePower) parts.push(`SPH ${v.spherePower}`);
  if (v.cylinderPower) parts.push(`CYL ${v.cylinderPower}`);
  if (v.axis) parts.push(`AXIS ${v.axis}`);
  if (v.additionPower) parts.push(`ADD ${v.additionPower}`);
  if (v.colour) parts.push(v.colour);
  if (v.baseCurve && v.baseCurve !== 'N/A') parts.push(`BC ${v.baseCurve}`);
  if (v.diameter && v.diameter !== 'N/A') parts.push(`DIA ${v.diameter}`);
  return parts.length ? parts.join(' · ') : v.packSize;
}

export function formatInr(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}
