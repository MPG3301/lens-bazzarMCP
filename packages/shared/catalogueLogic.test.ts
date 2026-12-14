import test from 'node:test';
import assert from 'node:assert/strict';
import {
  canRolePlacePurchaseRequest,
  canRoleViewOptometristPrice,
  canRoleViewWholesalePrice,
  filterProducts,
  findMatchingVariants,
  sanitizeProductForRole,
  validateOrderQuantity,
} from './catalogueLogic';
import { ParentProductInternal, UserRole } from './types';

const sampleInternalProduct: ParentProductInternal = {
  id: 'prod-1',
  slug: 'sample-toric-monthly',
  name: 'Sample Bio-Silicone Toric',
  brandId: 'brand-cv',
  brandName: 'CooperVision',
  brandSlug: 'coopervision',
  categorySlugs: ['monthly-disposable', 'toric-lenses'],
  primaryCategory: 'Toric Lenses',
  description: 'Sample toric monthly silicone hydrogel lens for astigmatism.',
  clinicalOverview: 'Balanced prism ballast geometry for stable orientation.',
  images: ['/src/assets/images/product_toric_astigmatism_1797285017602.jpg'],
  manufacturer: 'Sample Optical Manufacturing',
  material: 'Comfilcon A',
  waterContent: '48%',
  oxygenTransmissibility: '116 Dk/t',
  replacementSchedule: 'Monthly Disposable',
  lensType: 'Toric',
  isFeatured: true,
  isNewArrival: false,
  status: 'active',
  isDemoSample: true,
  variants: [
    {
      id: 'sku-1',
      parentProductId: 'prod-1',
      manufacturerSku: 'CV-TOR-200-075-180',
      barcode: '890100000101',
      packSize: '6 Lenses / Box',
      baseCurve: '8.7 mm',
      diameter: '14.5 mm',
      spherePower: '-2.00',
      cylinderPower: '-0.75',
      axis: '180°',
      sampleMrp: 2450,
      purchaseCost: 1100,
      wholesalePrice: 1580,
      optometristPrice: 1620,
      taxClassification: 'HSN 90013000 · GST 12%',
      availableStock: 24,
      batchNumber: 'B-2026-09A',
      expiryDate: '2028-09-30',
      status: 'active',
    },
    {
      id: 'sku-2',
      parentProductId: 'prod-1',
      manufacturerSku: 'CV-TOR-300-125-090',
      barcode: '890100000102',
      packSize: '6 Lenses / Box',
      baseCurve: '8.7 mm',
      diameter: '14.5 mm',
      spherePower: '-3.00',
      cylinderPower: '-1.25',
      axis: '090°',
      sampleMrp: 2450,
      purchaseCost: 1100,
      wholesalePrice: 1580,
      optometristPrice: 1620,
      taxClassification: 'HSN 90013000 · GST 12%',
      availableStock: 5,
      batchNumber: 'B-2025-01X',
      expiryDate: '2026-01-15',
      status: 'active',
    },
  ],
};

test('unauthorized public visitors and pending applicants never receive wholesale or optometrist prices', () => {
  for (const role of [
    UserRole.PUBLIC_VISITOR,
    UserRole.PENDING_BUSINESS,
    UserRole.PENDING_OPTOMETRIST,
  ]) {
    assert.equal(canRoleViewWholesalePrice(role), false);
    assert.equal(canRoleViewOptometristPrice(role), false);
    assert.equal(canRolePlacePurchaseRequest(role), false);

    const dto = sanitizeProductForRole(sampleInternalProduct, role);
    assert.equal(dto.canViewTradePrices, false);
    assert.equal(dto.wholesalePriceMin, undefined);
    assert.equal(dto.optometristPriceMin, undefined);
    assert.equal(dto.variants[0].wholesalePrice, undefined);
    assert.equal(dto.variants[0].optometristPrice, undefined);
    assert.equal('purchaseCost' in dto.variants[0], false);
  }
});

test('verified business partner sees wholesale price only and never purchaseCost', () => {
  const dto = sanitizeProductForRole(sampleInternalProduct, UserRole.VERIFIED_BUSINESS);
  assert.equal(dto.canViewTradePrices, true);
  assert.equal(dto.wholesalePriceMin, 1580);
  assert.equal(dto.optometristPriceMin, undefined);
  assert.equal(dto.variants[0].wholesalePrice, 1580);
  assert.equal(dto.variants[0].optometristPrice, undefined);
  assert.equal('purchaseCost' in dto.variants[0], false);
});

test('verified optometrist sees optometrist price only and never purchaseCost', () => {
  const dto = sanitizeProductForRole(sampleInternalProduct, UserRole.VERIFIED_OPTOMETRIST);
  assert.equal(dto.canViewTradePrices, true);
  assert.equal(dto.optometristPriceMin, 1620);
  assert.equal(dto.wholesalePriceMin, undefined);
  assert.equal(dto.variants[0].optometristPrice, 1620);
  assert.equal('purchaseCost' in dto.variants[0], false);
});

test('manufacturer SKU matcher rejects invalid Cartesian parameter combinations', () => {
  const dto = sanitizeProductForRole(sampleInternalProduct, UserRole.VERIFIED_BUSINESS);
  // Valid combination
  const validMatches = findMatchingVariants(dto.variants, {
    spherePower: '-2.00',
    cylinderPower: '-0.75',
    axis: '180°',
  });
  assert.equal(validMatches.length, 1);
  assert.equal(validMatches[0].manufacturerSku, 'CV-TOR-200-075-180');

  // Invalid Cartesian combination (-2.00 with -1.25 doesn't exist in SKU catalogue)
  const invalidMatches = findMatchingVariants(dto.variants, {
    spherePower: '-2.00',
    cylinderPower: '-1.25',
  });
  assert.equal(invalidMatches.length, 0);
});

test('order quantity validation prevents expired batches and overselling stock', () => {
  const dto = sanitizeProductForRole(sampleInternalProduct, UserRole.VERIFIED_BUSINESS);
  const activeSku = dto.variants[0];
  const expiredSku = dto.variants[1];

  assert.equal(validateOrderQuantity(activeSku, 10).valid, true);
  assert.equal(validateOrderQuantity(activeSku, 25).valid, false);
  assert.equal(validateOrderQuantity(activeSku, 0).valid, false);
  assert.equal(validateOrderQuantity(expiredSku, 1).valid, false);
});

test('filterProducts filters by brand, lensType, power, and search SKU', () => {
  const dto = sanitizeProductForRole(sampleInternalProduct, UserRole.PUBLIC_VISITOR);
  assert.equal(filterProducts([dto], { brand: 'coopervision' }).length, 1);
  assert.equal(filterProducts([dto], { brand: 'alcon' }).length, 0);
  assert.equal(filterProducts([dto], { query: 'CV-TOR-200' }).length, 1);
  assert.equal(filterProducts([dto], { power: '-2.00' }).length, 1);
  assert.equal(filterProducts([dto], { power: '-5.00' }).length, 0);
});
