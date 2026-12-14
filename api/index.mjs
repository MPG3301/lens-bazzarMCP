// server/app.ts
import crypto2 from "node:crypto";
import express from "express";
import { z } from "zod";

// packages/shared/catalogueLogic.ts
var BUSINESS_PRICE_ROLES = /* @__PURE__ */ new Set([
  "verified_business" /* VERIFIED_BUSINESS */,
  "sales_executive" /* SALES_EXECUTIVE */,
  "billing_executive" /* BILLING_EXECUTIVE */,
  "admin" /* ADMIN */,
  "super_admin" /* SUPER_ADMIN */
]);
var OPTOM_PRICE_ROLES = /* @__PURE__ */ new Set([
  "verified_optometrist" /* VERIFIED_OPTOMETRIST */,
  "sales_executive" /* SALES_EXECUTIVE */,
  "billing_executive" /* BILLING_EXECUTIVE */,
  "admin" /* ADMIN */,
  "super_admin" /* SUPER_ADMIN */
]);
function canRoleViewWholesalePrice(role) {
  return BUSINESS_PRICE_ROLES.has(role);
}
function canRoleViewOptometristPrice(role) {
  return OPTOM_PRICE_ROLES.has(role);
}
function canRolePlacePurchaseRequest(role) {
  return role === "verified_business" /* VERIFIED_BUSINESS */ || role === "verified_optometrist" /* VERIFIED_OPTOMETRIST */ || role === "sales_executive" /* SALES_EXECUTIVE */ || role === "admin" /* ADMIN */ || role === "super_admin" /* SUPER_ADMIN */;
}
function isBatchExpired(expiryDate, referenceDate = "2026-12-14") {
  return expiryDate <= referenceDate;
}
function sanitizeVariantForRole(variant, role, referenceDate = "2026-12-14") {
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
    ...showWholesale ? { wholesalePrice: variant.wholesalePrice } : {},
    ...showOptom ? { optometristPrice: variant.optometristPrice } : {},
    taxClassification: variant.taxClassification,
    availableStock: variant.availableStock,
    batchNumber: variant.batchNumber,
    expiryDate: variant.expiryDate,
    status: variant.status,
    isExpired: isBatchExpired(variant.expiryDate, referenceDate)
  };
}
function sanitizeProductForRole(product, role, referenceDate = "2026-12-14") {
  const showWholesale = canRoleViewWholesalePrice(role);
  const showOptom = canRoleViewOptometristPrice(role);
  const variants = product.variants.map((v) => sanitizeVariantForRole(v, role, referenceDate));
  const mrps = variants.map((v) => v.sampleMrp);
  const sampleMrpMin = mrps.length ? Math.min(...mrps) : 0;
  const sampleMrpMax = mrps.length ? Math.max(...mrps) : 0;
  const wholesaleValues = variants.map((v) => v.wholesalePrice).filter((v) => typeof v === "number");
  const optomValues = variants.map((v) => v.optometristPrice).filter((v) => typeof v === "number");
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
    ...showWholesale && wholesaleValues.length ? { wholesalePriceMin: Math.min(...wholesaleValues) } : {},
    ...showOptom && optomValues.length ? { optometristPriceMin: Math.min(...optomValues) } : {},
    canViewTradePrices: showWholesale || showOptom,
    totalAvailableStock,
    isDemoSample: true
  };
}
function filterProducts(products, filters) {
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
      const matchesParent = product.name.toLowerCase().includes(q) || product.brandName.toLowerCase().includes(q) || product.primaryCategory.toLowerCase().includes(q) || product.material.toLowerCase().includes(q) || product.replacementSchedule.toLowerCase().includes(q) || product.lensType.toLowerCase().includes(q) || product.description.toLowerCase().includes(q);
      const matchesSku = product.variants.some(
        (v) => v.manufacturerSku.toLowerCase().includes(q) || v.barcode.toLowerCase().includes(q) || v.colour && v.colour.toLowerCase().includes(q) || v.spherePower && v.spherePower.toLowerCase().includes(q)
      );
      if (!matchesParent && !matchesSku) return false;
    }
    return true;
  });
  switch (filters.sortBy) {
    case "name_asc":
      result = [...result].sort((a, b) => a.name.localeCompare(b.name));
      break;
    case "mrp_asc":
      result = [...result].sort((a, b) => a.sampleMrpMin - b.sampleMrpMin);
      break;
    case "mrp_desc":
      result = [...result].sort((a, b) => b.sampleMrpMin - a.sampleMrpMin);
      break;
    case "newest":
      result = [...result].sort((a, b) => Number(b.isNewArrival) - Number(a.isNewArrival));
      break;
    case "featured":
    default:
      result = [...result].sort((a, b) => Number(b.isFeatured) - Number(a.isFeatured));
      break;
  }
  return result;
}
function validateOrderQuantity(variant, requestedQty, referenceDate = "2026-12-14") {
  if (!Number.isInteger(requestedQty) || requestedQty <= 0) {
    return { valid: false, reason: "Quantity must be a positive whole number." };
  }
  if (isBatchExpired(variant.expiryDate, referenceDate)) {
    return { valid: false, reason: "This batch has expired and cannot be ordered." };
  }
  if (variant.availableStock <= 0 || variant.status === "discontinued") {
    return { valid: false, reason: "This SKU is currently unavailable." };
  }
  if (requestedQty > variant.availableStock) {
    return {
      valid: false,
      reason: `Only ${variant.availableStock} units available in active batch.`
    };
  }
  return { valid: true };
}

// packages/shared/demoData.ts
var IMG_DAILY = "/src/assets/images/product_daily_hydrogel_1797285016692.jpg";
var IMG_TORIC = "/src/assets/images/product_toric_astigmatism_1797285017602.jpg";
var IMG_COLOUR = "/src/assets/images/product_colour_cosmetic_1797285015558.jpg";
var IMG_SOLUTION = "/src/assets/images/product_lens_solution_1797285016296.jpg";
var DEMO_BRANDS = [
  {
    id: "brand-coopervision",
    slug: "coopervision",
    name: "CooperVision",
    manufacturer: "CooperVision Manufacturing (Sample Demo Entry)",
    countryOfOrigin: "United Kingdom / USA",
    summary: "Sample catalogue range covering silicone hydrogel monthly, daily, toric, and multifocal designs.",
    portfolioFocus: "Biofinity, Clariti 1 Day, MyDay & Proclear ranges (Demo)",
    isFeatured: true,
    isDemoSample: true
  },
  {
    id: "brand-alcon",
    slug: "alcon",
    name: "Alcon",
    manufacturer: "Alcon Laboratories (Sample Demo Entry)",
    countryOfOrigin: "Germany / Singapore",
    summary: "Sample catalogue range featuring water-gradient daily lenses, breathable monthly optics, and care systems.",
    portfolioFocus: "Dailies Total1, Air Optix, Precision1 & Opti-Free (Demo)",
    isFeatured: true,
    isDemoSample: true
  },
  {
    id: "brand-bausch-lomb",
    slug: "bausch-lomb",
    name: "Bausch + Lomb",
    manufacturer: "Bausch + Lomb Incorporated (Sample Demo Entry)",
    countryOfOrigin: "Ireland / USA",
    summary: "Sample catalogue range spanning daily hydrogel comfort lenses, Ultra moisture-seal monthly lenses, and Biotrue solutions.",
    portfolioFocus: "SofLens, Ultra, Lacelle & Biotrue Care (Demo)",
    isFeatured: true,
    isDemoSample: true
  },
  {
    id: "brand-freshlook",
    slug: "freshlook",
    name: "FreshLook",
    manufacturer: "Alcon Vision Care (Sample Demo Entry)",
    countryOfOrigin: "Indonesia / Germany",
    summary: "Sample cosmetic and colour-enhancing soft contact lens line with 3-in-1 iris blending patterns.",
    portfolioFocus: "ColorBlends & One-Day Cosmetic Lenses (Demo)",
    isFeatured: true,
    isDemoSample: true
  },
  {
    id: "brand-clearcare-optics",
    slug: "specialty-care",
    name: "OptiCare & Specialty",
    manufacturer: "Regional Optical Care Labs (Sample Demo Entry)",
    countryOfOrigin: "India / EU",
    summary: "Sample clinical accessories, travel lens cases, and specialty optical care items for clinics.",
    portfolioFocus: "Sterile Cases, Applicators & Yearly Specialty (Demo)",
    isFeatured: false,
    isDemoSample: true
  }
];
var DEMO_CATEGORIES = [
  {
    id: "cat-daily",
    slug: "daily-disposable",
    name: "Daily Disposable",
    group: "schedule",
    description: "Single-use sterile lenses requiring no overnight disinfection.",
    sortOrder: 1
  },
  {
    id: "cat-biweekly",
    slug: "biweekly-disposable",
    name: "Biweekly Disposable",
    group: "schedule",
    description: "14-day planned replacement lenses balanced for comfort and value.",
    sortOrder: 2
  },
  {
    id: "cat-monthly",
    slug: "monthly-disposable",
    name: "Monthly Disposable",
    group: "schedule",
    description: "30-day silicone hydrogel and hydrogel lenses for regular wear.",
    sortOrder: 3
  },
  {
    id: "cat-yearly",
    slug: "yearly-lenses",
    name: "Yearly Lenses",
    group: "schedule",
    description: "Conventional annual replacement lenses for selected fittings.",
    sortOrder: 4
  },
  {
    id: "cat-spherical",
    slug: "spherical-lenses",
    name: "Spherical Lenses",
    group: "modality",
    description: "Myopia and hyperopia single-vision contact lens portfolios.",
    sortOrder: 5
  },
  {
    id: "cat-toric",
    slug: "toric-lenses",
    name: "Toric Lenses",
    group: "modality",
    description: "Astigmatism-correcting designs with cylinder and axis stability.",
    sortOrder: 6
  },
  {
    id: "cat-multifocal",
    slug: "multifocal-lenses",
    name: "Multifocal Lenses",
    group: "modality",
    description: "Presbyopia designs offering near, intermediate, and distance clarity.",
    sortOrder: 7
  },
  {
    id: "cat-colour",
    slug: "colour-lenses",
    name: "Colour Lenses",
    group: "modality",
    description: "Cosmetic and iris-enhancing lenses in plano and powered SKUs.",
    sortOrder: 8
  },
  {
    id: "cat-specialty",
    slug: "specialty-lenses",
    name: "Specialty Lenses",
    group: "modality",
    description: "Extended-parameter and clinical specialty lens SKUs.",
    sortOrder: 9
  },
  {
    id: "cat-solutions",
    slug: "lens-care-solutions",
    name: "Lens Care Solutions",
    group: "care",
    description: "Multi-purpose disinfecting and lubricating solutions.",
    sortOrder: 10
  },
  {
    id: "cat-accessories",
    slug: "accessories",
    name: "Accessories",
    group: "care",
    description: "Antimicrobial cases, suction tools, and clinic fitting kits.",
    sortOrder: 11
  }
];
var DEMO_PRODUCTS = [
  {
    id: "prod-biofinity-sphere",
    slug: "biofinity-monthly-spherical",
    name: "Biofinity Monthly Spherical",
    brandId: "brand-coopervision",
    brandName: "CooperVision",
    brandSlug: "coopervision",
    categorySlugs: ["monthly-disposable", "spherical-lenses"],
    primaryCategory: "Monthly Disposable",
    description: "Sample catalogue entry: Silicone hydrogel monthly contact lens engineered for high oxygen permeability and balanced water content.",
    clinicalOverview: "Aquaform Technology retains moisture naturally without surface coatings. Listed specifications and sample pricing are for demonstration only.",
    images: [IMG_DAILY],
    manufacturer: "CooperVision Manufacturing (Sample)",
    material: "Comfilcon A",
    waterContent: "48%",
    oxygenTransmissibility: "160 Dk/t",
    replacementSchedule: "Monthly Disposable",
    lensType: "Spherical",
    isFeatured: true,
    isNewArrival: false,
    status: "active",
    isDemoSample: true,
    variants: [
      {
        id: "sku-bio-100",
        parentProductId: "prod-biofinity-sphere",
        manufacturerSku: "CV-BIO-SPH-100",
        barcode: "8904101001001",
        packSize: "6 Lenses / Box",
        baseCurve: "8.6 mm",
        diameter: "14.0 mm",
        spherePower: "-1.00",
        sampleMrp: 1950,
        purchaseCost: 920,
        wholesalePrice: 1290,
        optometristPrice: 1340,
        taxClassification: "HSN 90013000 \xB7 GST 12%",
        availableStock: 85,
        batchNumber: "DEMO-BF-2601",
        expiryDate: "2029-04-30",
        status: "active"
      },
      {
        id: "sku-bio-200",
        parentProductId: "prod-biofinity-sphere",
        manufacturerSku: "CV-BIO-SPH-200",
        barcode: "8904101001002",
        packSize: "6 Lenses / Box",
        baseCurve: "8.6 mm",
        diameter: "14.0 mm",
        spherePower: "-2.00",
        sampleMrp: 1950,
        purchaseCost: 920,
        wholesalePrice: 1290,
        optometristPrice: 1340,
        taxClassification: "HSN 90013000 \xB7 GST 12%",
        availableStock: 120,
        batchNumber: "DEMO-BF-2602",
        expiryDate: "2029-06-30",
        status: "active"
      },
      {
        id: "sku-bio-300",
        parentProductId: "prod-biofinity-sphere",
        manufacturerSku: "CV-BIO-SPH-300",
        barcode: "8904101001003",
        packSize: "6 Lenses / Box",
        baseCurve: "8.6 mm",
        diameter: "14.0 mm",
        spherePower: "-3.00",
        sampleMrp: 1950,
        purchaseCost: 920,
        wholesalePrice: 1290,
        optometristPrice: 1340,
        taxClassification: "HSN 90013000 \xB7 GST 12%",
        availableStock: 64,
        batchNumber: "DEMO-BF-2603",
        expiryDate: "2029-06-30",
        status: "active"
      },
      {
        id: "sku-bio-p150",
        parentProductId: "prod-biofinity-sphere",
        manufacturerSku: "CV-BIO-SPH-P150",
        barcode: "8904101001004",
        packSize: "6 Lenses / Box",
        baseCurve: "8.6 mm",
        diameter: "14.0 mm",
        spherePower: "+1.50",
        sampleMrp: 1950,
        purchaseCost: 920,
        wholesalePrice: 1290,
        optometristPrice: 1340,
        taxClassification: "HSN 90013000 \xB7 GST 12%",
        availableStock: 18,
        batchNumber: "DEMO-BF-2604",
        expiryDate: "2028-11-30",
        status: "active"
      }
    ]
  },
  {
    id: "prod-dailies-total1",
    slug: "dailies-total1-water-gradient",
    name: "Dailies Total1 Daily Disposable",
    brandId: "brand-alcon",
    brandName: "Alcon",
    brandSlug: "alcon",
    categorySlugs: ["daily-disposable", "spherical-lenses"],
    primaryCategory: "Daily Disposable",
    description: "Sample catalogue entry: Water-gradient daily disposable silicone hydrogel lens designed for end-of-day ocular surface comfort.",
    clinicalOverview: "Transitions from 33% water content at the core to over 80% at the outer surface. Sample parameters for B2B workflow testing.",
    images: [IMG_DAILY],
    manufacturer: "Alcon Laboratories (Sample)",
    material: "Delefilcon A",
    waterContent: "33% Core / >80% Surface",
    oxygenTransmissibility: "156 Dk/t",
    replacementSchedule: "Daily Disposable",
    lensType: "Spherical",
    isFeatured: true,
    isNewArrival: true,
    status: "active",
    isDemoSample: true,
    variants: [
      {
        id: "sku-dt1-150-30",
        parentProductId: "prod-dailies-total1",
        manufacturerSku: "AL-DT1-30-150",
        barcode: "8904202001001",
        packSize: "30 Lenses / Box",
        baseCurve: "8.5 mm",
        diameter: "14.1 mm",
        spherePower: "-1.50",
        sampleMrp: 2850,
        purchaseCost: 1410,
        wholesalePrice: 1980,
        optometristPrice: 2040,
        taxClassification: "HSN 90013000 \xB7 GST 12%",
        availableStock: 95,
        batchNumber: "DEMO-DT-2610",
        expiryDate: "2029-03-31",
        status: "active"
      },
      {
        id: "sku-dt1-250-30",
        parentProductId: "prod-dailies-total1",
        manufacturerSku: "AL-DT1-30-250",
        barcode: "8904202001002",
        packSize: "30 Lenses / Box",
        baseCurve: "8.5 mm",
        diameter: "14.1 mm",
        spherePower: "-2.50",
        sampleMrp: 2850,
        purchaseCost: 1410,
        wholesalePrice: 1980,
        optometristPrice: 2040,
        taxClassification: "HSN 90013000 \xB7 GST 12%",
        availableStock: 72,
        batchNumber: "DEMO-DT-2611",
        expiryDate: "2029-05-31",
        status: "active"
      },
      {
        id: "sku-dt1-250-90",
        parentProductId: "prod-dailies-total1",
        manufacturerSku: "AL-DT1-90-250",
        barcode: "8904202001003",
        packSize: "90 Lenses / Box",
        baseCurve: "8.5 mm",
        diameter: "14.1 mm",
        spherePower: "-2.50",
        sampleMrp: 7600,
        purchaseCost: 3900,
        wholesalePrice: 5350,
        optometristPrice: 5490,
        taxClassification: "HSN 90013000 \xB7 GST 12%",
        availableStock: 30,
        batchNumber: "DEMO-DT-2612",
        expiryDate: "2029-05-31",
        status: "active"
      }
    ]
  },
  {
    id: "prod-biofinity-toric",
    slug: "biofinity-toric-astigmatism",
    name: "Biofinity Toric Astigmatism",
    brandId: "brand-coopervision",
    brandName: "CooperVision",
    brandSlug: "coopervision",
    categorySlugs: ["monthly-disposable", "toric-lenses"],
    primaryCategory: "Toric Lenses",
    description: "Sample catalogue entry: Monthly silicone hydrogel toric contact lens built for predictable orientation and astigmatic clarity.",
    clinicalOverview: "Optimized Toric Lens Geometry provides uniform horizontal ISO thickness. Only valid manufacturer SKU combinations are selectable.",
    images: [IMG_TORIC],
    manufacturer: "CooperVision Manufacturing (Sample)",
    material: "Comfilcon A",
    waterContent: "48%",
    oxygenTransmissibility: "116 Dk/t",
    replacementSchedule: "Monthly Disposable",
    lensType: "Toric",
    isFeatured: true,
    isNewArrival: false,
    status: "active",
    isDemoSample: true,
    variants: [
      {
        id: "sku-bt-200-075-180",
        parentProductId: "prod-biofinity-toric",
        manufacturerSku: "CV-BT-200-075-180",
        barcode: "8904101002001",
        packSize: "6 Lenses / Box",
        baseCurve: "8.7 mm",
        diameter: "14.5 mm",
        spherePower: "-2.00",
        cylinderPower: "-0.75",
        axis: "180\xB0",
        sampleMrp: 2790,
        purchaseCost: 1320,
        wholesalePrice: 1840,
        optometristPrice: 1890,
        taxClassification: "HSN 90013000 \xB7 GST 12%",
        availableStock: 42,
        batchNumber: "DEMO-BT-2601",
        expiryDate: "2029-01-31",
        status: "active"
      },
      {
        id: "sku-bt-200-125-090",
        parentProductId: "prod-biofinity-toric",
        manufacturerSku: "CV-BT-200-125-090",
        barcode: "8904101002002",
        packSize: "6 Lenses / Box",
        baseCurve: "8.7 mm",
        diameter: "14.5 mm",
        spherePower: "-2.00",
        cylinderPower: "-1.25",
        axis: "090\xB0",
        sampleMrp: 2790,
        purchaseCost: 1320,
        wholesalePrice: 1840,
        optometristPrice: 1890,
        taxClassification: "HSN 90013000 \xB7 GST 12%",
        availableStock: 29,
        batchNumber: "DEMO-BT-2602",
        expiryDate: "2029-01-31",
        status: "active"
      },
      {
        id: "sku-bt-300-175-170",
        parentProductId: "prod-biofinity-toric",
        manufacturerSku: "CV-BT-300-175-170",
        barcode: "8904101002003",
        packSize: "6 Lenses / Box",
        baseCurve: "8.7 mm",
        diameter: "14.5 mm",
        spherePower: "-3.00",
        cylinderPower: "-1.75",
        axis: "170\xB0",
        sampleMrp: 2790,
        purchaseCost: 1320,
        wholesalePrice: 1840,
        optometristPrice: 1890,
        taxClassification: "HSN 90013000 \xB7 GST 12%",
        availableStock: 14,
        batchNumber: "DEMO-BT-2603",
        expiryDate: "2028-10-31",
        status: "active"
      }
    ]
  },
  {
    id: "prod-air-optix-multifocal",
    slug: "air-optix-plus-hydraglyde-multifocal",
    name: "Air Optix Plus HydraGlyde Multifocal",
    brandId: "brand-alcon",
    brandName: "Alcon",
    brandSlug: "alcon",
    categorySlugs: ["monthly-disposable", "multifocal-lenses"],
    primaryCategory: "Multifocal Lenses",
    description: "Sample catalogue entry: Monthly silicone hydrogel multifocal lens with smooth near-to-distance focal transition for presbyopia.",
    clinicalOverview: "Precision Profile design across Low, Medium, and High addition powers with SmartShield surface technology.",
    images: [IMG_TORIC],
    manufacturer: "Alcon Laboratories (Sample)",
    material: "Lotrafilcon B",
    waterContent: "33%",
    oxygenTransmissibility: "138 Dk/t",
    replacementSchedule: "Monthly Disposable",
    lensType: "Multifocal",
    isFeatured: true,
    isNewArrival: true,
    status: "active",
    isDemoSample: true,
    variants: [
      {
        id: "sku-aomf-150-lo",
        parentProductId: "prod-air-optix-multifocal",
        manufacturerSku: "AL-AOMF-150-LO",
        barcode: "8904202002001",
        packSize: "6 Lenses / Box",
        baseCurve: "8.6 mm",
        diameter: "14.2 mm",
        spherePower: "-1.50",
        additionPower: "LOW (+1.25 max)",
        sampleMrp: 3150,
        purchaseCost: 1580,
        wholesalePrice: 2150,
        optometristPrice: 2210,
        taxClassification: "HSN 90013000 \xB7 GST 12%",
        availableStock: 22,
        batchNumber: "DEMO-AO-2601",
        expiryDate: "2029-02-28",
        status: "active"
      },
      {
        id: "sku-aomf-200-med",
        parentProductId: "prod-air-optix-multifocal",
        manufacturerSku: "AL-AOMF-200-MED",
        barcode: "8904202002002",
        packSize: "6 Lenses / Box",
        baseCurve: "8.6 mm",
        diameter: "14.2 mm",
        spherePower: "-2.00",
        additionPower: "MED (+2.00 max)",
        sampleMrp: 3150,
        purchaseCost: 1580,
        wholesalePrice: 2150,
        optometristPrice: 2210,
        taxClassification: "HSN 90013000 \xB7 GST 12%",
        availableStock: 19,
        batchNumber: "DEMO-AO-2602",
        expiryDate: "2029-02-28",
        status: "active"
      },
      {
        id: "sku-aomf-p100-hi",
        parentProductId: "prod-air-optix-multifocal",
        manufacturerSku: "AL-AOMF-P100-HI",
        barcode: "8904202002003",
        packSize: "6 Lenses / Box",
        baseCurve: "8.6 mm",
        diameter: "14.2 mm",
        spherePower: "+1.00",
        additionPower: "HIGH (+2.50 max)",
        sampleMrp: 3150,
        purchaseCost: 1580,
        wholesalePrice: 2150,
        optometristPrice: 2210,
        taxClassification: "HSN 90013000 \xB7 GST 12%",
        availableStock: 12,
        batchNumber: "DEMO-AO-2603",
        expiryDate: "2028-12-31",
        status: "active"
      }
    ]
  },
  {
    id: "prod-freshlook-colorblends",
    slug: "freshlook-colorblends-monthly",
    name: "FreshLook ColorBlends Cosmetic",
    brandId: "brand-freshlook",
    brandName: "FreshLook",
    brandSlug: "freshlook",
    categorySlugs: ["monthly-disposable", "colour-lenses"],
    primaryCategory: "Colour Lenses",
    description: "Sample catalogue entry: Monthly cosmetic contact lenses with 3-in-1 iris colour blending in plano and powered variants.",
    clinicalOverview: "Phemfilcon A hydrogel matrix available in curated shades for optical retail counters across Telangana and Andhra Pradesh.",
    images: [IMG_COLOUR],
    manufacturer: "Alcon Vision Care (Sample)",
    material: "Phemfilcon A",
    waterContent: "55%",
    oxygenTransmissibility: "22 Dk/t",
    replacementSchedule: "Monthly Disposable",
    lensType: "Colour",
    isFeatured: true,
    isNewArrival: false,
    status: "active",
    isDemoSample: true,
    variants: [
      {
        id: "sku-fl-hazel-000",
        parentProductId: "prod-freshlook-colorblends",
        manufacturerSku: "FL-CB-HAZEL-000",
        barcode: "8904401001001",
        packSize: "2 Lenses / Box",
        baseCurve: "8.6 mm",
        diameter: "14.5 mm",
        spherePower: "0.00 (Plano)",
        colour: "Pure Hazel",
        sampleMrp: 1150,
        purchaseCost: 520,
        wholesalePrice: 740,
        optometristPrice: 770,
        taxClassification: "HSN 90013000 \xB7 GST 12%",
        availableStock: 140,
        batchNumber: "DEMO-FL-2601",
        expiryDate: "2029-08-31",
        status: "active"
      },
      {
        id: "sku-fl-gray-200",
        parentProductId: "prod-freshlook-colorblends",
        manufacturerSku: "FL-CB-GRAY-200",
        barcode: "8904401001002",
        packSize: "2 Lenses / Box",
        baseCurve: "8.6 mm",
        diameter: "14.5 mm",
        spherePower: "-2.00",
        colour: "Sterling Gray",
        sampleMrp: 1150,
        purchaseCost: 520,
        wholesalePrice: 740,
        optometristPrice: 770,
        taxClassification: "HSN 90013000 \xB7 GST 12%",
        availableStock: 88,
        batchNumber: "DEMO-FL-2602",
        expiryDate: "2029-08-31",
        status: "active"
      },
      {
        id: "sku-fl-green-150",
        parentProductId: "prod-freshlook-colorblends",
        manufacturerSku: "FL-CB-GREEN-150",
        barcode: "8904401001003",
        packSize: "2 Lenses / Box",
        baseCurve: "8.6 mm",
        diameter: "14.5 mm",
        spherePower: "-1.50",
        colour: "Gemstone Green",
        sampleMrp: 1150,
        purchaseCost: 520,
        wholesalePrice: 740,
        optometristPrice: 770,
        taxClassification: "HSN 90013000 \xB7 GST 12%",
        availableStock: 62,
        batchNumber: "DEMO-FL-2603",
        expiryDate: "2029-08-31",
        status: "active"
      }
    ]
  },
  {
    id: "prod-bausch-ultra",
    slug: "bausch-lomb-ultra-monthly",
    name: "Bausch + Lomb Ultra Monthly",
    brandId: "brand-bausch-lomb",
    brandName: "Bausch + Lomb",
    brandSlug: "bausch-lomb",
    categorySlugs: ["monthly-disposable", "spherical-lenses"],
    primaryCategory: "Monthly Disposable",
    description: "Sample catalogue entry: Silicone hydrogel monthly lens formulated with MoistureSeal technology for digital device wearers.",
    clinicalOverview: "Samfilcon A polymer designed to retain 95% of moisture across a 16-hour wear window.",
    images: [IMG_DAILY],
    manufacturer: "Bausch + Lomb (Sample)",
    material: "Samfilcon A",
    waterContent: "46%",
    oxygenTransmissibility: "163 Dk/t",
    replacementSchedule: "Monthly Disposable",
    lensType: "Spherical",
    isFeatured: false,
    isNewArrival: true,
    status: "active",
    isDemoSample: true,
    variants: [
      {
        id: "sku-blu-200",
        parentProductId: "prod-bausch-ultra",
        manufacturerSku: "BL-ULT-200",
        barcode: "8904301001001",
        packSize: "6 Lenses / Box",
        baseCurve: "8.5 mm",
        diameter: "14.2 mm",
        spherePower: "-2.00",
        sampleMrp: 2200,
        purchaseCost: 1020,
        wholesalePrice: 1460,
        optometristPrice: 1510,
        taxClassification: "HSN 90013000 \xB7 GST 12%",
        availableStock: 58,
        batchNumber: "DEMO-BL-2601",
        expiryDate: "2029-07-31",
        status: "active"
      },
      {
        id: "sku-blu-350",
        parentProductId: "prod-bausch-ultra",
        manufacturerSku: "BL-ULT-350",
        barcode: "8904301001002",
        packSize: "6 Lenses / Box",
        baseCurve: "8.5 mm",
        diameter: "14.2 mm",
        spherePower: "-3.50",
        sampleMrp: 2200,
        purchaseCost: 1020,
        wholesalePrice: 1460,
        optometristPrice: 1510,
        taxClassification: "HSN 90013000 \xB7 GST 12%",
        availableStock: 44,
        batchNumber: "DEMO-BL-2602",
        expiryDate: "2029-07-31",
        status: "active"
      }
    ]
  },
  {
    id: "prod-clariti-1day-toric",
    slug: "clariti-1-day-toric",
    name: "Clariti 1 Day Toric",
    brandId: "brand-coopervision",
    brandName: "CooperVision",
    brandSlug: "coopervision",
    categorySlugs: ["daily-disposable", "toric-lenses"],
    primaryCategory: "Daily Disposable",
    description: "Sample catalogue entry: Daily disposable silicone hydrogel toric contact lens combining UV blocker and breathable comfort.",
    clinicalOverview: "Somofilcon A daily toric lens eliminating solution maintenance for astigmatic patients.",
    images: [IMG_TORIC],
    manufacturer: "CooperVision Manufacturing (Sample)",
    material: "Somofilcon A",
    waterContent: "56%",
    oxygenTransmissibility: "57 Dk/t",
    replacementSchedule: "Daily Disposable",
    lensType: "Toric",
    isFeatured: false,
    isNewArrival: true,
    status: "active",
    isDemoSample: true,
    variants: [
      {
        id: "sku-c1t-150-075-180",
        parentProductId: "prod-clariti-1day-toric",
        manufacturerSku: "CV-C1T-150-075-180",
        barcode: "8904101003001",
        packSize: "30 Lenses / Box",
        baseCurve: "8.6 mm",
        diameter: "14.3 mm",
        spherePower: "-1.50",
        cylinderPower: "-0.75",
        axis: "180\xB0",
        sampleMrp: 2350,
        purchaseCost: 1120,
        wholesalePrice: 1590,
        optometristPrice: 1640,
        taxClassification: "HSN 90013000 \xB7 GST 12%",
        availableStock: 36,
        batchNumber: "DEMO-C1T-2601",
        expiryDate: "2029-03-31",
        status: "active"
      },
      {
        id: "sku-c1t-250-125-090",
        parentProductId: "prod-clariti-1day-toric",
        manufacturerSku: "CV-C1T-250-125-090",
        barcode: "8904101003002",
        packSize: "30 Lenses / Box",
        baseCurve: "8.6 mm",
        diameter: "14.3 mm",
        spherePower: "-2.50",
        cylinderPower: "-1.25",
        axis: "090\xB0",
        sampleMrp: 2350,
        purchaseCost: 1120,
        wholesalePrice: 1590,
        optometristPrice: 1640,
        taxClassification: "HSN 90013000 \xB7 GST 12%",
        availableStock: 21,
        batchNumber: "DEMO-C1T-2602",
        expiryDate: "2029-03-31",
        status: "active"
      }
    ]
  },
  {
    id: "prod-avaira-biweekly",
    slug: "avaira-vitality-biweekly",
    name: "Avaira Vitality Biweekly",
    brandId: "brand-coopervision",
    brandName: "CooperVision",
    brandSlug: "coopervision",
    categorySlugs: ["biweekly-disposable", "spherical-lenses"],
    primaryCategory: "Biweekly Disposable",
    description: "Sample catalogue entry: 14-day silicone hydrogel replacement lens featuring Class 1 UV blocking and high water content.",
    clinicalOverview: "Fanfilcon A material offering 55% water content for practices serving biweekly replacement wearers.",
    images: [IMG_DAILY],
    manufacturer: "CooperVision Manufacturing (Sample)",
    material: "Fanfilcon A",
    waterContent: "55%",
    oxygenTransmissibility: "110 Dk/t",
    replacementSchedule: "Biweekly Disposable",
    lensType: "Spherical",
    isFeatured: false,
    isNewArrival: false,
    status: "active",
    isDemoSample: true,
    variants: [
      {
        id: "sku-av-200",
        parentProductId: "prod-avaira-biweekly",
        manufacturerSku: "CV-AV-200",
        barcode: "8904101004001",
        packSize: "6 Lenses / Box",
        baseCurve: "8.4 mm",
        diameter: "14.2 mm",
        spherePower: "-2.00",
        sampleMrp: 1650,
        purchaseCost: 780,
        wholesalePrice: 1120,
        optometristPrice: 1160,
        taxClassification: "HSN 90013000 \xB7 GST 12%",
        availableStock: 50,
        batchNumber: "DEMO-AV-2601",
        expiryDate: "2029-05-31",
        status: "active"
      },
      {
        id: "sku-av-400",
        parentProductId: "prod-avaira-biweekly",
        manufacturerSku: "CV-AV-400",
        barcode: "8904101004002",
        packSize: "6 Lenses / Box",
        baseCurve: "8.4 mm",
        diameter: "14.2 mm",
        spherePower: "-4.00",
        sampleMrp: 1650,
        purchaseCost: 780,
        wholesalePrice: 1120,
        optometristPrice: 1160,
        taxClassification: "HSN 90013000 \xB7 GST 12%",
        availableStock: 31,
        batchNumber: "DEMO-AV-2602",
        expiryDate: "2029-05-31",
        status: "active"
      }
    ]
  },
  {
    id: "prod-bausch-optima-yearly",
    slug: "optima-38-conventional-yearly",
    name: "Optima 38 Conventional Yearly",
    brandId: "brand-bausch-lomb",
    brandName: "Bausch + Lomb",
    brandSlug: "bausch-lomb",
    categorySlugs: ["yearly-lenses", "spherical-lenses", "specialty-lenses"],
    primaryCategory: "Yearly Lenses",
    description: "Sample catalogue entry: Conventional annual-replacement lathe-cut soft lens in sealed sterile glass vials.",
    clinicalOverview: "Polymacon non-ionic hydrogel design resistant to protein build-up for extended replacement schedules.",
    images: [IMG_TORIC],
    manufacturer: "Bausch + Lomb (Sample)",
    material: "Polymacon",
    waterContent: "38.6%",
    oxygenTransmissibility: "24 Dk/t",
    replacementSchedule: "Yearly",
    lensType: "Specialty",
    isFeatured: false,
    isNewArrival: false,
    status: "active",
    isDemoSample: true,
    variants: [
      {
        id: "sku-op38-300",
        parentProductId: "prod-bausch-optima-yearly",
        manufacturerSku: "BL-OPT38-300",
        barcode: "8904301002001",
        packSize: "1 Vial / Pack",
        baseCurve: "8.7 mm",
        diameter: "14.0 mm",
        spherePower: "-3.00",
        sampleMrp: 890,
        purchaseCost: 390,
        wholesalePrice: 590,
        optometristPrice: 620,
        taxClassification: "HSN 90013000 \xB7 GST 12%",
        availableStock: 75,
        batchNumber: "DEMO-OP-2601",
        expiryDate: "2029-11-30",
        status: "active"
      },
      {
        id: "sku-op38-600",
        parentProductId: "prod-bausch-optima-yearly",
        manufacturerSku: "BL-OPT38-600",
        barcode: "8904301002002",
        packSize: "1 Vial / Pack",
        baseCurve: "8.4 mm",
        diameter: "14.0 mm",
        spherePower: "-6.00",
        sampleMrp: 890,
        purchaseCost: 390,
        wholesalePrice: 590,
        optometristPrice: 620,
        taxClassification: "HSN 90013000 \xB7 GST 12%",
        availableStock: 26,
        batchNumber: "DEMO-OP-2602",
        expiryDate: "2029-11-30",
        status: "active"
      }
    ]
  },
  {
    id: "prod-biotrue-solution",
    slug: "biotrue-multi-purpose-solution-300ml",
    name: "Biotrue Multi-Purpose Solution",
    brandId: "brand-bausch-lomb",
    brandName: "Bausch + Lomb",
    brandSlug: "bausch-lomb",
    categorySlugs: ["lens-care-solutions"],
    primaryCategory: "Lens Care Solutions",
    description: "Sample catalogue entry: pH-balanced multi-purpose disinfecting solution formulated with hyaluronan lubricant and lens case.",
    clinicalOverview: "Dual disinfection system matched to the pH of healthy tears for soft and silicone hydrogel lenses.",
    images: [IMG_SOLUTION],
    manufacturer: "Bausch + Lomb (Sample)",
    material: "Isotonic Borate Buffer + HA",
    waterContent: "Sterile Aqueous",
    oxygenTransmissibility: "N/A",
    replacementSchedule: "Care Solution",
    lensType: "Solution",
    isFeatured: true,
    isNewArrival: false,
    status: "active",
    isDemoSample: true,
    variants: [
      {
        id: "sku-bt-300ml",
        parentProductId: "prod-biotrue-solution",
        manufacturerSku: "BL-BIOTRUE-300",
        barcode: "8904301003001",
        packSize: "300 ml Bottle + Case",
        baseCurve: "N/A",
        diameter: "N/A",
        sampleMrp: 580,
        purchaseCost: 270,
        wholesalePrice: 395,
        optometristPrice: 410,
        taxClassification: "HSN 33079090 \xB7 GST 18%",
        availableStock: 210,
        batchNumber: "DEMO-SOL-2601",
        expiryDate: "2028-12-31",
        status: "active"
      },
      {
        id: "sku-bt-120ml",
        parentProductId: "prod-biotrue-solution",
        manufacturerSku: "BL-BIOTRUE-120",
        barcode: "8904301003002",
        packSize: "120 ml Travel Pack",
        baseCurve: "N/A",
        diameter: "N/A",
        sampleMrp: 290,
        purchaseCost: 135,
        wholesalePrice: 195,
        optometristPrice: 205,
        taxClassification: "HSN 33079090 \xB7 GST 18%",
        availableStock: 165,
        batchNumber: "DEMO-SOL-2602",
        expiryDate: "2028-10-31",
        status: "active"
      }
    ]
  },
  {
    id: "prod-optifree-puremoist",
    slug: "opti-free-puremoist-solution",
    name: "Opti-Free PureMoist Disinfectant",
    brandId: "brand-alcon",
    brandName: "Alcon",
    brandSlug: "alcon",
    categorySlugs: ["lens-care-solutions"],
    primaryCategory: "Lens Care Solutions",
    description: "Sample catalogue entry: Multi-purpose disinfecting solution with HydraGlyde Moisture Matrix for 16-hour lens hydration.",
    clinicalOverview: "Polyquad and Aldox dual antimicrobial system suitable for silicone hydrogel monthly and biweekly lenses.",
    images: [IMG_SOLUTION],
    manufacturer: "Alcon Laboratories (Sample)",
    material: "Polyquad / Aldox Aqueous",
    waterContent: "Sterile Aqueous",
    oxygenTransmissibility: "N/A",
    replacementSchedule: "Care Solution",
    lensType: "Solution",
    isFeatured: false,
    isNewArrival: true,
    status: "active",
    isDemoSample: true,
    variants: [
      {
        id: "sku-ofpm-300",
        parentProductId: "prod-optifree-puremoist",
        manufacturerSku: "AL-OFPM-300",
        barcode: "8904202003001",
        packSize: "300 ml Bottle + Case",
        baseCurve: "N/A",
        diameter: "N/A",
        sampleMrp: 610,
        purchaseCost: 290,
        wholesalePrice: 415,
        optometristPrice: 430,
        taxClassification: "HSN 33079090 \xB7 GST 18%",
        availableStock: 150,
        batchNumber: "DEMO-OF-2601",
        expiryDate: "2029-01-31",
        status: "active"
      }
    ]
  },
  {
    id: "prod-clinic-accessory-kit",
    slug: "sterile-clinic-lens-case-pack",
    name: "Clinical Antimicrobial Lens Case Pack",
    brandId: "brand-clearcare-optics",
    brandName: "OptiCare & Specialty",
    brandSlug: "specialty-care",
    categorySlugs: ["accessories"],
    primaryCategory: "Accessories",
    description: "Sample catalogue entry: Bulk pack of medical-grade polypropylene screw-top lens cases and soft silicone insertion applicators.",
    clinicalOverview: "Packaged for optometry clinics and optical retail counters to bundle with planned-replacement lens dispensations.",
    images: [IMG_COLOUR],
    manufacturer: "Regional Optical Care Labs (Sample)",
    material: "Medical-Grade Polypropylene",
    waterContent: "N/A",
    oxygenTransmissibility: "N/A",
    replacementSchedule: "Accessory",
    lensType: "Accessory",
    isFeatured: false,
    isNewArrival: true,
    status: "active",
    isDemoSample: true,
    variants: [
      {
        id: "sku-acc-case-25",
        parentProductId: "prod-clinic-accessory-kit",
        manufacturerSku: "OC-CASE-BULK25",
        barcode: "8904501001001",
        packSize: "25 Cases / Carton",
        baseCurve: "N/A",
        diameter: "N/A",
        colour: "Aqua / White",
        sampleMrp: 1250,
        purchaseCost: 480,
        wholesalePrice: 750,
        optometristPrice: 780,
        taxClassification: "HSN 39231090 \xB7 GST 18%",
        availableStock: 90,
        batchNumber: "DEMO-ACC-2601",
        expiryDate: "2030-12-31",
        status: "active"
      }
    ]
  }
];

// server/session.ts
import crypto from "node:crypto";
var DEFAULT_SESSION_TTL_SECONDS = 60 * 60 * 24;
function resolveSessionSecret() {
  return process.env.SESSION_SECRET || "lens-bazzar-preview-hmac-session-key-v1";
}
function createSignedSessionToken(user, secret = resolveSessionSecret(), nowSeconds = Math.floor(Date.now() / 1e3), ttlSeconds = DEFAULT_SESSION_TTL_SECONDS) {
  const payload = {
    user,
    iat: nowSeconds,
    exp: nowSeconds + ttlSeconds
  };
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const sig = crypto.createHmac("sha256", secret).update(encoded).digest("base64url");
  return `${encoded}.${sig}`;
}
function verifySignedSessionToken(token, secret = resolveSessionSecret(), nowSeconds = Math.floor(Date.now() / 1e3)) {
  if (!token) return null;
  const dotIdx = token.lastIndexOf(".");
  if (dotIdx <= 0) return null;
  const encoded = token.slice(0, dotIdx);
  const sig = token.slice(dotIdx + 1);
  if (!encoded || !sig) return null;
  const expectedSig = crypto.createHmac("sha256", secret).update(encoded).digest("base64url");
  const sigBuf = Buffer.from(sig, "utf8");
  const expectedBuf = Buffer.from(expectedSig, "utf8");
  if (sigBuf.length !== expectedBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8"));
    if (!parsed || !parsed.user || typeof parsed.exp !== "number") return null;
    if (nowSeconds >= parsed.exp) return null;
    return parsed.user;
  } catch {
    return null;
  }
}

// server/app.ts
var COOKIE_NAME = "lb_session";
function hashPassword(password, salt = crypto2.randomBytes(16).toString("hex")) {
  const derived = crypto2.scryptSync(password, salt, 32).toString("hex");
  return `${salt}:${derived}`;
}
function verifyPassword(password, storedHash) {
  const [salt, expectedHex] = storedHash.split(":");
  if (!salt || !expectedHex) return false;
  const derived = crypto2.scryptSync(password, salt, 32);
  const expected = Buffer.from(expectedHex, "hex");
  if (derived.length !== expected.length) return false;
  return crypto2.timingSafeEqual(derived, expected);
}
var DEMO_ACCOUNTS = [
  {
    demoKey: "verified_business",
    passwordHash: hashPassword("Partner@123"),
    user: {
      id: "usr-biz-1",
      email: "partner@deccanoptics.example",
      fullName: "Ramesh Rao (Deccan Opticals)",
      role: "verified_business" /* VERIFIED_BUSINESS */,
      organizationId: "org-deccan",
      organizationName: "Deccan Opticals & Contact Lens Centre",
      state: "Telangana",
      district: "Hyderabad",
      priceTier: "Tier B2B-Standard (Sample)",
      creditLimit: 15e4,
      paymentTerms: "Net 15 Days (Sample)",
      isDemoAccount: true
    }
  },
  {
    demoKey: "pending_business",
    passwordHash: hashPassword("Pending@123"),
    user: {
      id: "usr-biz-pending",
      email: "pending@coastalvision.example",
      fullName: "Suresh Babu (Coastal Vision)",
      role: "pending_business" /* PENDING_BUSINESS */,
      organizationId: "org-coastal",
      organizationName: "Coastal Vision Care",
      state: "Andhra Pradesh",
      district: "Visakhapatnam",
      isDemoAccount: true
    }
  },
  {
    demoKey: "verified_optometrist",
    passwordHash: hashPassword("Optom@123"),
    user: {
      id: "usr-optom-1",
      email: "optom@jubileeeyeclinic.example",
      fullName: "Dr. Ananya Reddy, B.Optom",
      role: "verified_optometrist" /* VERIFIED_OPTOMETRIST */,
      organizationId: "org-jubilee",
      organizationName: "Jubilee Contact Lens & Optometry Clinic",
      state: "Telangana",
      district: "Hyderabad",
      priceTier: "Optom Network Practitioner (Sample)",
      creditLimit: 1e5,
      paymentTerms: "Net 15 Days (Sample)",
      isDemoAccount: true
    }
  },
  {
    demoKey: "admin",
    passwordHash: hashPassword("Admin@123"),
    user: {
      id: "usr-admin-1",
      email: "ops@lensbazzar.example",
      fullName: "Operations Administrator (Demo)",
      role: "admin" /* ADMIN */,
      organizationId: "org-lensbazzar",
      organizationName: "Lens Bazzar Distribution Hub \u2014 Hyderabad",
      state: "Telangana",
      district: "Hyderabad",
      isDemoAccount: true
    }
  }
];
var businessRegistrations = [];
var optomInterests = [];
var purchaseRequests = [
  {
    id: "pr-sample-1001",
    requestNumber: "LB-PR-2026-1001",
    organizationId: "org-deccan",
    organizationName: "Deccan Opticals & Contact Lens Centre",
    submittedByName: "Ramesh Rao (Deccan Opticals)",
    status: "Under Review",
    items: [
      {
        variantId: "sku-bio-200",
        parentProductId: "prod-biofinity-sphere",
        productSlug: "biofinity-monthly-spherical",
        productName: "Biofinity Monthly Spherical",
        brandName: "CooperVision",
        manufacturerSku: "CV-BIO-SPH-200",
        packSize: "6 Lenses / Box",
        parameterSummary: "SPH -2.00 \xB7 BC 8.6 mm \xB7 DIA 14.0 mm",
        image: DEMO_PRODUCTS[0].images[0],
        quantity: 6,
        sampleMrp: 1950,
        tradeUnitPrice: 1290,
        taxClassification: "HSN 90013000 \xB7 GST 12%"
      }
    ],
    estimatedTradeTotal: 7740,
    deliveryNotes: "Hyderabad Jubilee Hills counter delivery (Sample)",
    createdAt: "2026-12-12T10:15:00Z"
  }
];
var demoInvitations = [
  {
    code: "OPTOM-HYD-2026",
    intendedName: "Invited Optometrist Practitioner (Demo)",
    intendedEmail: "practitioner@clinic.example",
    practiceCity: "Hyderabad, Telangana",
    expiresAt: "2027-06-30",
    maxUses: 5,
    usedCount: 0,
    revoked: false
  },
  {
    code: "OPTOM-VJA-2026",
    intendedName: "Invited Optometrist Practitioner \u2014 AP (Demo)",
    intendedEmail: "ap.clinic@example",
    practiceCity: "Vijayawada, Andhra Pradesh",
    expiresAt: "2027-06-30",
    maxUses: 5,
    usedCount: 0,
    revoked: false
  }
];
var contactInquiries = [];
function parseCookies(req) {
  const raw = req.headers.cookie;
  if (!raw) return {};
  const out = {};
  for (const part of raw.split(";")) {
    const eq = part.indexOf("=");
    if (eq > 0) {
      try {
        out[part.slice(0, eq).trim()] = decodeURIComponent(part.slice(eq + 1).trim());
      } catch {
        out[part.slice(0, eq).trim()] = part.slice(eq + 1).trim();
      }
    }
  }
  return out;
}
function extractRawToken(req) {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith("Bearer ")) {
    const bearer = authHeader.slice(7).trim();
    if (bearer) return bearer;
  }
  const cookies = parseCookies(req);
  return cookies[COOKIE_NAME];
}
function getSessionUser(req) {
  const rawToken = extractRawToken(req);
  return verifySignedSessionToken(rawToken);
}
function getEffectiveRole(req) {
  return getSessionUser(req)?.role ?? "public_visitor" /* PUBLIC_VISITOR */;
}
function isHttpsRequest(req) {
  const forwarded = req.headers["x-forwarded-proto"];
  const proto = Array.isArray(forwarded) ? forwarded[0] : forwarded;
  return Boolean(req.secure || proto && proto.split(",")[0].trim() === "https");
}
function issueSessionToken(req, res, user) {
  const signed = createSignedSessionToken(user);
  const cookieAttrs = isHttpsRequest(req) ? "Path=/; HttpOnly; SameSite=None; Secure; Max-Age=86400" : "Path=/; HttpOnly; SameSite=Lax; Max-Age=86400";
  res.setHeader("Set-Cookie", `${COOKIE_NAME}=${encodeURIComponent(signed)}; ${cookieAttrs}`);
  return signed;
}
function clearSessionCookie(req, res) {
  const cookieAttrs = isHttpsRequest(req) ? "Path=/; HttpOnly; SameSite=None; Secure; Max-Age=0" : "Path=/; HttpOnly; SameSite=Lax; Max-Age=0";
  res.setHeader("Set-Cookie", `${COOKIE_NAME}=; ${cookieAttrs}`);
}
var businessRegistrationSchema = z.object({
  businessName: z.string().min(2, "Business name is required"),
  ownerName: z.string().min(2, "Owner or authorised signatory name is required"),
  mobile: z.string().regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit Indian mobile number"),
  email: z.string().email("Enter a valid business email address"),
  businessType: z.enum([
    "Optical Retail Store",
    "Eye Clinic / Optometry Practice",
    "Eye Hospital / Multi-Specialty",
    "Optical Retail Chain",
    "Sub-Distributor"
  ]),
  gstin: z.string().trim().optional().refine(
    (val) => !val || /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/.test(val),
    "GSTIN must follow the 15-character Indian format"
  ),
  address: z.string().min(5, "Complete business address is required"),
  state: z.enum(["Telangana", "Andhra Pradesh", "Other (India Expansion Waitlist)"]),
  district: z.string().min(2, "District is required"),
  pinCode: z.string().regex(/^\d{6}$/, "Enter a valid 6-digit PIN code"),
  documentNames: z.array(z.string()).min(1, "Attach at least one supporting business document")
});
var optomInterestSchema = z.object({
  fullName: z.string().min(2, "Full name is required"),
  mobile: z.string().regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit Indian mobile number"),
  email: z.string().email("Enter a valid email address"),
  qualification: z.string().min(2, "Optometry qualification is required"),
  practiceName: z.string().min(2, "Practice or clinic name is required"),
  registrationNumber: z.string().optional(),
  experienceYears: z.string().min(1, "Years of practice experience is required"),
  practiceAddress: z.string().min(5, "Practice address is required"),
  city: z.string().min(2, "City is required"),
  state: z.string().min(2, "State is required")
});
var inviteRedeemSchema = z.object({
  code: z.string().min(4, "Invitation code is required"),
  fullName: z.string().min(2, "Full name is required"),
  email: z.string().email("Valid email is required"),
  mobile: z.string().regex(/^[6-9]\d{9}$/, "Valid 10-digit mobile number is required"),
  qualification: z.string().min(2, "Qualification is required"),
  practiceName: z.string().min(2, "Practice name is required"),
  city: z.string().min(2, "City is required"),
  state: z.string().min(2, "State is required")
});
var purchaseRequestSchema = z.object({
  items: z.array(
    z.object({
      variantId: z.string().min(1),
      quantity: z.number().int().positive()
    })
  ).min(1, "At least one SKU line item is required"),
  deliveryNotes: z.string().max(400).optional(),
  asDraft: z.boolean().optional()
});
var contactSchema = z.object({
  name: z.string().min(2, "Name is required"),
  email: z.string().email("Valid email is required"),
  phone: z.string().min(8, "Phone number is required"),
  subject: z.string().min(3, "Subject is required"),
  message: z.string().min(10, "Message must be at least 10 characters")
});
var createSandboxLoginSchema = z.object({
  fullName: z.string().min(2, "Full name is required"),
  organizationName: z.string().min(2, "Business or clinic name is required"),
  email: z.string().email("Enter a valid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
  accountType: z.enum([
    "verified_business",
    "pending_business",
    "verified_optometrist"
  ]),
  state: z.enum(["Telangana", "Andhra Pradesh"]).default("Telangana"),
  district: z.string().min(2).default("Hyderabad")
});
function createApiApp() {
  const app2 = express();
  app2.set("trust proxy", 1);
  app2.use((req, _res, next) => {
    if (req.readableEnded && req.body && typeof req.body === "object" && !req._body) {
      req._body = true;
    }
    next();
  });
  app2.use(express.json({ limit: "1mb" }));
  app2.get("/api/health", (_req, res) => {
    res.json({ ok: true, service: "lens-bazzar-api", phase: 1, mode: "demo-sandbox" });
  });
  app2.get("/api/auth/me", (req, res) => {
    const user = getSessionUser(req);
    res.json({
      authenticated: Boolean(user),
      user,
      role: user?.role ?? "public_visitor" /* PUBLIC_VISITOR */
    });
  });
  app2.post("/api/auth/login", (req, res) => {
    const { demoKey, email, password } = req.body ?? {};
    if (demoKey) {
      const match2 = DEMO_ACCOUNTS.find((acc) => acc.demoKey === demoKey);
      if (!match2) {
        res.status(401).json({ error: "Unknown demo role." });
        return;
      }
      const sessionToken2 = issueSessionToken(req, res, match2.user);
      res.json({ authenticated: true, user: match2.user, sessionToken: sessionToken2 });
      return;
    }
    const normalizedEmail = String(email || "").trim().toLowerCase();
    const match = DEMO_ACCOUNTS.find(
      (acc) => acc.user.email.toLowerCase() === normalizedEmail
    );
    if (!match) {
      res.status(401).json({
        error: "Account not found. Use one of the demo credentials or create a sandbox login."
      });
      return;
    }
    if (typeof password === "string" && password.length > 0) {
      if (!verifyPassword(password, match.passwordHash)) {
        res.status(401).json({ error: "Incorrect password for this account." });
        return;
      }
    } else if (!match.user.isDemoAccount) {
      res.status(401).json({ error: "Password is required." });
      return;
    }
    const sessionToken = issueSessionToken(req, res, match.user);
    res.json({ authenticated: true, user: match.user, sessionToken });
  });
  app2.post("/api/auth/create-sandbox-login", (req, res) => {
    const parsed = createSandboxLoginSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: "Validation failed",
        fieldErrors: parsed.error.flatten().fieldErrors
      });
      return;
    }
    const emailLower = parsed.data.email.trim().toLowerCase();
    if (DEMO_ACCOUNTS.some((a) => a.user.email.toLowerCase() === emailLower)) {
      res.status(409).json({ error: "An account with this email already exists." });
      return;
    }
    const roleMap = {
      verified_business: "verified_business" /* VERIFIED_BUSINESS */,
      pending_business: "pending_business" /* PENDING_BUSINESS */,
      verified_optometrist: "verified_optometrist" /* VERIFIED_OPTOMETRIST */
    };
    const assignedRole = roleMap[parsed.data.accountType];
    const newAccount = {
      demoKey: `custom_${Date.now()}`,
      passwordHash: hashPassword(parsed.data.password),
      user: {
        id: `usr-${Date.now().toString().slice(-6)}`,
        email: emailLower,
        fullName: parsed.data.fullName.trim(),
        role: assignedRole,
        organizationId: `org-${Date.now().toString().slice(-6)}`,
        organizationName: parsed.data.organizationName.trim(),
        state: parsed.data.state,
        district: parsed.data.district,
        priceTier: assignedRole === "verified_business" /* VERIFIED_BUSINESS */ ? "Tier B2B-Standard (Sandbox)" : assignedRole === "verified_optometrist" /* VERIFIED_OPTOMETRIST */ ? "Optom Network Practitioner (Sandbox)" : void 0,
        creditLimit: assignedRole === "pending_business" /* PENDING_BUSINESS */ ? void 0 : 1e5,
        paymentTerms: assignedRole === "pending_business" /* PENDING_BUSINESS */ ? void 0 : "Net 15 Days (Sandbox)",
        isDemoAccount: true
      }
    };
    DEMO_ACCOUNTS.push(newAccount);
    const sessionToken = issueSessionToken(req, res, newAccount.user);
    res.status(201).json({
      authenticated: true,
      user: newAccount.user,
      sessionToken
    });
  });
  app2.post("/api/auth/logout", (req, res) => {
    clearSessionCookie(req, res);
    res.json({ ok: true });
  });
  app2.get("/api/catalogue/meta", (_req, res) => {
    const packSizes = Array.from(
      new Set(DEMO_PRODUCTS.flatMap((p) => p.variants.map((v) => v.packSize)))
    );
    const baseCurves = Array.from(
      new Set(
        DEMO_PRODUCTS.flatMap(
          (p) => p.variants.map((v) => v.baseCurve).filter((bc) => bc !== "N/A")
        )
      )
    );
    const diameters = Array.from(
      new Set(
        DEMO_PRODUCTS.flatMap(
          (p) => p.variants.map((v) => v.diameter).filter((d) => d !== "N/A")
        )
      )
    );
    const powers = Array.from(
      new Set(
        DEMO_PRODUCTS.flatMap(
          (p) => p.variants.map((v) => v.spherePower).filter((s) => Boolean(s))
        )
      )
    );
    res.json({
      brands: DEMO_BRANDS,
      categories: DEMO_CATEGORIES,
      facets: {
        packSizes,
        baseCurves,
        diameters,
        powers,
        schedules: [
          "Daily Disposable",
          "Biweekly Disposable",
          "Monthly Disposable",
          "Yearly",
          "Care Solution",
          "Accessory"
        ],
        lensTypes: [
          "Spherical",
          "Toric",
          "Multifocal",
          "Colour",
          "Specialty",
          "Solution",
          "Accessory"
        ]
      },
      isDemoSample: true
    });
  });
  app2.get("/api/products", (req, res) => {
    const role = getEffectiveRole(req);
    const sanitized = DEMO_PRODUCTS.map((p) => sanitizeProductForRole(p, role));
    const q = req.query;
    const filtered = filterProducts(sanitized, {
      query: q.query,
      brand: q.brand,
      category: q.category,
      schedule: q.schedule,
      lensType: q.lensType,
      packSize: q.packSize,
      baseCurve: q.baseCurve,
      diameter: q.diameter,
      power: q.power,
      inStockOnly: q.inStockOnly === "true",
      sortBy: q.sortBy || "featured"
    });
    res.json({
      products: filtered,
      total: filtered.length,
      role,
      canViewTradePrices: filtered[0]?.canViewTradePrices ?? false,
      isDemoSample: true
    });
  });
  app2.get("/api/products/:slug", (req, res) => {
    const role = getEffectiveRole(req);
    const found = DEMO_PRODUCTS.find((p) => p.slug === req.params.slug);
    if (!found) {
      res.status(404).json({ error: "Product not found" });
      return;
    }
    const product = sanitizeProductForRole(found, role);
    const related = DEMO_PRODUCTS.filter(
      (p) => p.id !== found.id && (p.lensType === found.lensType || p.brandSlug === found.brandSlug)
    ).slice(0, 3).map((p) => sanitizeProductForRole(p, role));
    res.json({ product, related, role });
  });
  app2.post("/api/registrations/business", (req, res) => {
    const parsed = businessRegistrationSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: "Validation failed",
        fieldErrors: parsed.error.flatten().fieldErrors
      });
      return;
    }
    const record = {
      id: `BIZ-${Date.now().toString().slice(-6)}`,
      ...parsed.data,
      status: "pending_verification",
      submittedAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    businessRegistrations.unshift(record);
    res.status(201).json({
      registration: record,
      message: "Application received. Your business account remains pending until verification by the Lens Bazzar onboarding team."
    });
  });
  app2.post("/api/optom/interest", (req, res) => {
    const parsed = optomInterestSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: "Validation failed",
        fieldErrors: parsed.error.flatten().fieldErrors
      });
      return;
    }
    const record = {
      id: `EOI-${Date.now().toString().slice(-6)}`,
      ...parsed.data,
      status: "pending_review",
      submittedAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    optomInterests.unshift(record);
    res.status(201).json({
      submission: record,
      message: "Expression of interest recorded. Access to the Exclusive Optom Network requires an authorised invitation code and credential verification."
    });
  });
  app2.post("/api/invitations/validate", (req, res) => {
    const code = String(req.body?.code || "").trim().toUpperCase();
    if (!code) {
      res.status(400).json({ valid: false, error: "Enter an invitation code or token." });
      return;
    }
    const invite = demoInvitations.find((inv) => inv.code === code);
    if (!invite) {
      res.status(404).json({ valid: false, error: "Invitation code not recognised." });
      return;
    }
    if (invite.revoked) {
      res.status(410).json({ valid: false, error: "This invitation has been revoked." });
      return;
    }
    if (invite.usedCount >= invite.maxUses) {
      res.status(410).json({ valid: false, error: "This invitation has reached its usage limit." });
      return;
    }
    res.json({
      valid: true,
      invitation: {
        code: invite.code,
        intendedName: invite.intendedName,
        practiceCity: invite.practiceCity,
        expiresAt: invite.expiresAt
      }
    });
  });
  app2.post("/api/invitations/redeem", (req, res) => {
    const parsed = inviteRedeemSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: "Validation failed",
        fieldErrors: parsed.error.flatten().fieldErrors
      });
      return;
    }
    const code = parsed.data.code.trim().toUpperCase();
    const invite = demoInvitations.find((inv) => inv.code === code);
    if (!invite || invite.revoked || invite.usedCount >= invite.maxUses) {
      res.status(400).json({ error: "Invitation code is invalid, expired, or revoked." });
      return;
    }
    invite.usedCount += 1;
    res.status(201).json({
      status: "pending_verification",
      referenceId: `OPT-${Date.now().toString().slice(-6)}`,
      message: "Invitation redeemed. Your optometrist credentials are queued for final verification before account activation."
    });
  });
  app2.post("/api/contact", (req, res) => {
    const parsed = contactSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: "Validation failed",
        fieldErrors: parsed.error.flatten().fieldErrors
      });
      return;
    }
    const inquiry = {
      id: `INQ-${Date.now().toString().slice(-6)}`,
      ...parsed.data,
      createdAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    contactInquiries.unshift(inquiry);
    res.status(201).json({ inquiry, message: "Thank you. Our regional desk will respond shortly." });
  });
  app2.get("/api/orders", (req, res) => {
    const user = getSessionUser(req);
    if (!user) {
      res.status(401).json({ error: "Authentication required" });
      return;
    }
    if (!canRolePlacePurchaseRequest(user.role)) {
      res.status(403).json({ error: "Verified account approval required to view orders." });
      return;
    }
    const isInternalStaff = user.role === "admin" /* ADMIN */ || user.role === "super_admin" /* SUPER_ADMIN */ || user.role === "sales_executive" /* SALES_EXECUTIVE */;
    const visibleOrders = isInternalStaff ? purchaseRequests : purchaseRequests.filter((o) => o.organizationId === user.organizationId);
    res.json({ orders: visibleOrders });
  });
  app2.post("/api/orders/purchase-request", (req, res) => {
    const user = getSessionUser(req);
    if (!user) {
      res.status(401).json({ error: "Please sign in as a verified partner to submit a purchase request." });
      return;
    }
    if (!canRolePlacePurchaseRequest(user.role)) {
      res.status(403).json({
        error: "Account verification is pending. Only approved business partners and optometrists can submit purchase requests."
      });
      return;
    }
    const parsed = purchaseRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: "Invalid purchase request payload",
        fieldErrors: parsed.error.flatten().fieldErrors
      });
      return;
    }
    const resolvedItems = [];
    let estimatedTotal = 0;
    for (const reqItem of parsed.data.items) {
      let matchedParent;
      let matchedVariant;
      for (const prod of DEMO_PRODUCTS) {
        const v = prod.variants.find((item) => item.id === reqItem.variantId);
        if (v) {
          matchedParent = prod;
          matchedVariant = v;
          break;
        }
      }
      if (!matchedParent || !matchedVariant) {
        res.status(400).json({ error: `Unknown SKU variant: ${reqItem.variantId}` });
        return;
      }
      const sanitizedParent = sanitizeProductForRole(matchedParent, user.role);
      const sanitizedVariant = sanitizedParent.variants.find((v) => v.id === matchedVariant.id);
      const stockCheck = validateOrderQuantity(sanitizedVariant, reqItem.quantity);
      if (!stockCheck.valid) {
        res.status(400).json({
          error: `${matchedVariant.manufacturerSku}: ${stockCheck.reason}`
        });
        return;
      }
      const unitPrice = user.role === "verified_optometrist" /* VERIFIED_OPTOMETRIST */ ? sanitizedVariant.optometristPrice ?? sanitizedVariant.sampleMrp : sanitizedVariant.wholesalePrice ?? sanitizedVariant.sampleMrp;
      estimatedTotal += unitPrice * reqItem.quantity;
      resolvedItems.push({
        variantId: sanitizedVariant.id,
        parentProductId: sanitizedParent.id,
        productSlug: sanitizedParent.slug,
        productName: sanitizedParent.name,
        brandName: sanitizedParent.brandName,
        manufacturerSku: sanitizedVariant.manufacturerSku,
        packSize: sanitizedVariant.packSize,
        parameterSummary: [
          sanitizedVariant.spherePower ? `SPH ${sanitizedVariant.spherePower}` : null,
          sanitizedVariant.cylinderPower ? `CYL ${sanitizedVariant.cylinderPower}` : null,
          sanitizedVariant.axis ? `AXIS ${sanitizedVariant.axis}` : null,
          sanitizedVariant.additionPower ? `ADD ${sanitizedVariant.additionPower}` : null,
          sanitizedVariant.colour ?? null
        ].filter(Boolean).join(" \xB7 ") || sanitizedVariant.packSize,
        image: sanitizedParent.images[0],
        quantity: reqItem.quantity,
        sampleMrp: sanitizedVariant.sampleMrp,
        tradeUnitPrice: unitPrice,
        taxClassification: sanitizedVariant.taxClassification
      });
    }
    const newRequest = {
      id: `pr-${Date.now()}`,
      requestNumber: `LB-PR-2026-${Math.floor(1e3 + Math.random() * 9e3)}`,
      organizationId: user.organizationId || user.id,
      organizationName: user.organizationName || user.fullName,
      submittedByName: user.fullName,
      status: parsed.data.asDraft ? "Draft" : "Submitted",
      items: resolvedItems,
      estimatedTradeTotal: estimatedTotal,
      deliveryNotes: parsed.data.deliveryNotes,
      createdAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    purchaseRequests.unshift(newRequest);
    res.status(201).json({
      purchaseRequest: newRequest,
      message: `Purchase request ${newRequest.requestNumber} created (${newRequest.status}). Pricing and batch availability will be confirmed prior to invoicing.`
    });
  });
  app2.get("/api/portal/summary", (req, res) => {
    const user = getSessionUser(req);
    if (!user) {
      res.status(401).json({ error: "Authentication required" });
      return;
    }
    const isAdmin = user.role === "admin" /* ADMIN */ || user.role === "super_admin" /* SUPER_ADMIN */;
    res.json({
      user,
      organizationOrders: isAdmin ? purchaseRequests : purchaseRequests.filter((o) => o.organizationId === user.organizationId),
      pendingBusinessCount: isAdmin ? businessRegistrations.length + 1 : void 0,
      pendingOptomCount: isAdmin ? optomInterests.length + 1 : void 0,
      recentRegistrations: isAdmin ? businessRegistrations.slice(0, 5) : void 0,
      recentOptomInterests: isAdmin ? optomInterests.slice(0, 5) : void 0
    });
  });
  return app2;
}

// server/vercel-entry.ts
var app = createApiApp();
function handler(req, res) {
  return app(req, res);
}
export {
  handler as default
};
