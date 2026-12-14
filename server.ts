import crypto from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express, { Request, Response } from 'express';
import { createServer as createViteServer } from 'vite';
import { z } from 'zod';
import {
  canRolePlacePurchaseRequest,
  filterProducts,
  sanitizeProductForRole,
  validateOrderQuantity,
} from './packages/shared/catalogueLogic';
import { DEMO_BRANDS, DEMO_CATEGORIES, DEMO_PRODUCTS } from './packages/shared/demoData';
import {
  AuthUser,
  BusinessRegistrationSubmission,
  CartItem,
  OptomInterestSubmission,
  PurchaseRequestRecord,
  UserRole,
} from './packages/shared/types';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');
const COOKIE_NAME = 'lb_session';

interface DemoAccountRecord {
  user: AuthUser;
  demoKey: string;
  passwordHash: string;
}

function hashPassword(password: string, salt = crypto.randomBytes(16).toString('hex')): string {
  const derived = crypto.scryptSync(password, salt, 32).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPassword(password: string, storedHash: string): boolean {
  const [salt, expectedHex] = storedHash.split(':');
  if (!salt || !expectedHex) return false;
  const derived = crypto.scryptSync(password, salt, 32);
  const expected = Buffer.from(expectedHex, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

const DEMO_ACCOUNTS: DemoAccountRecord[] = [
  {
    demoKey: 'verified_business',
    passwordHash: hashPassword('Partner@123'),
    user: {
      id: 'usr-biz-1',
      email: 'partner@deccanoptics.example',
      fullName: 'Ramesh Rao (Deccan Opticals)',
      role: UserRole.VERIFIED_BUSINESS,
      organizationId: 'org-deccan',
      organizationName: 'Deccan Opticals & Contact Lens Centre',
      state: 'Telangana',
      district: 'Hyderabad',
      priceTier: 'Tier B2B-Standard (Sample)',
      creditLimit: 150000,
      paymentTerms: 'Net 15 Days (Sample)',
      isDemoAccount: true,
    },
  },
  {
    demoKey: 'pending_business',
    passwordHash: hashPassword('Pending@123'),
    user: {
      id: 'usr-biz-pending',
      email: 'pending@coastalvision.example',
      fullName: 'Suresh Babu (Coastal Vision)',
      role: UserRole.PENDING_BUSINESS,
      organizationId: 'org-coastal',
      organizationName: 'Coastal Vision Care',
      state: 'Andhra Pradesh',
      district: 'Visakhapatnam',
      isDemoAccount: true,
    },
  },
  {
    demoKey: 'verified_optometrist',
    passwordHash: hashPassword('Optom@123'),
    user: {
      id: 'usr-optom-1',
      email: 'optom@jubileeeyeclinic.example',
      fullName: 'Dr. Ananya Reddy, B.Optom',
      role: UserRole.VERIFIED_OPTOMETRIST,
      organizationId: 'org-jubilee',
      organizationName: 'Jubilee Contact Lens & Optometry Clinic',
      state: 'Telangana',
      district: 'Hyderabad',
      priceTier: 'Optom Network Practitioner (Sample)',
      creditLimit: 100000,
      paymentTerms: 'Net 15 Days (Sample)',
      isDemoAccount: true,
    },
  },
  {
    demoKey: 'admin',
    passwordHash: hashPassword('Admin@123'),
    user: {
      id: 'usr-admin-1',
      email: 'ops@lensbazzar.example',
      fullName: 'Operations Administrator (Demo)',
      role: UserRole.ADMIN,
      organizationId: 'org-lensbazzar',
      organizationName: 'Lens Bazzar Distribution Hub — Hyderabad',
      state: 'Telangana',
      district: 'Hyderabad',
      isDemoAccount: true,
    },
  },
];

// In-memory sandbox stores (clearly labelled non-persistent demo runtime)
const sessions = new Map<string, AuthUser>();
const businessRegistrations: BusinessRegistrationSubmission[] = [];
const optomInterests: OptomInterestSubmission[] = [];
const purchaseRequests: PurchaseRequestRecord[] = [
  {
    id: 'pr-sample-1001',
    requestNumber: 'LB-PR-2026-1001',
    organizationId: 'org-deccan',
    organizationName: 'Deccan Opticals & Contact Lens Centre',
    submittedByName: 'Ramesh Rao (Deccan Opticals)',
    status: 'Under Review',
    items: [
      {
        variantId: 'sku-bio-200',
        parentProductId: 'prod-biofinity-sphere',
        productSlug: 'biofinity-monthly-spherical',
        productName: 'Biofinity Monthly Spherical',
        brandName: 'CooperVision',
        manufacturerSku: 'CV-BIO-SPH-200',
        packSize: '6 Lenses / Box',
        parameterSummary: 'SPH -2.00 · BC 8.6 mm · DIA 14.0 mm',
        image: DEMO_PRODUCTS[0].images[0],
        quantity: 6,
        sampleMrp: 1950,
        tradeUnitPrice: 1290,
        taxClassification: 'HSN 90013000 · GST 12%',
      },
    ],
    estimatedTradeTotal: 7740,
    deliveryNotes: 'Hyderabad Jubilee Hills counter delivery (Sample)',
    createdAt: '2026-12-12T10:15:00Z',
  },
];

interface DemoInvitation {
  code: string;
  intendedName: string;
  intendedEmail: string;
  practiceCity: string;
  expiresAt: string;
  maxUses: number;
  usedCount: number;
  revoked: boolean;
}

const demoInvitations: DemoInvitation[] = [
  {
    code: 'OPTOM-HYD-2026',
    intendedName: 'Invited Optometrist Practitioner (Demo)',
    intendedEmail: 'practitioner@clinic.example',
    practiceCity: 'Hyderabad, Telangana',
    expiresAt: '2027-06-30',
    maxUses: 5,
    usedCount: 0,
    revoked: false,
  },
  {
    code: 'OPTOM-VJA-2026',
    intendedName: 'Invited Optometrist Practitioner — AP (Demo)',
    intendedEmail: 'ap.clinic@example',
    practiceCity: 'Vijayawada, Andhra Pradesh',
    expiresAt: '2027-06-30',
    maxUses: 5,
    usedCount: 0,
    revoked: false,
  },
];

const contactInquiries: Array<{
  id: string;
  name: string;
  email: string;
  phone: string;
  subject: string;
  message: string;
  createdAt: string;
}> = [];

function signToken(sessionId: string): string {
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(sessionId).digest('hex');
  return `${sessionId}.${sig}`;
}

function verifyToken(cookieVal: string | undefined): string | null {
  if (!cookieVal) return null;
  const idx = cookieVal.lastIndexOf('.');
  if (idx <= 0) return null;
  const sessionId = cookieVal.slice(0, idx);
  const sig = cookieVal.slice(idx + 1);
  const expected = crypto.createHmac('sha256', SESSION_SECRET).update(sessionId).digest('hex');
  try {
    if (crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) {
      return sessionId;
    }
  } catch {
    return null;
  }
  return null;
}

function parseCookies(req: Request): Record<string, string> {
  const raw = req.headers.cookie;
  if (!raw) return {};
  const out: Record<string, string> = {};
  for (const part of raw.split(';')) {
    const eq = part.indexOf('=');
    if (eq > 0) {
      out[part.slice(0, eq).trim()] = decodeURIComponent(part.slice(eq + 1).trim());
    }
  }
  return out;
}

function extractRawToken(req: Request): string | undefined {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const bearer = authHeader.slice(7).trim();
    if (bearer) return bearer;
  }
  const cookies = parseCookies(req);
  return cookies[COOKIE_NAME];
}

function getSessionUser(req: Request): AuthUser | null {
  const rawToken = extractRawToken(req);
  const sessionId = verifyToken(rawToken);
  if (!sessionId) return null;
  return sessions.get(sessionId) ?? null;
}

function getEffectiveRole(req: Request): UserRole {
  return getSessionUser(req)?.role ?? UserRole.PUBLIC_VISITOR;
}

function isHttpsRequest(req: Request): boolean {
  return req.secure || req.headers['x-forwarded-proto'] === 'https';
}

function setSessionCookie(req: Request, res: Response, sessionId: string): string {
  const signed = signToken(sessionId);
  const cookieAttrs = isHttpsRequest(req)
    ? 'Path=/; HttpOnly; SameSite=None; Secure; Max-Age=86400'
    : 'Path=/; HttpOnly; SameSite=Lax; Max-Age=86400';
  res.setHeader('Set-Cookie', `${COOKIE_NAME}=${encodeURIComponent(signed)}; ${cookieAttrs}`);
  return signed;
}

function clearSessionCookie(req: Request, res: Response) {
  const cookieAttrs = isHttpsRequest(req)
    ? 'Path=/; HttpOnly; SameSite=None; Secure; Max-Age=0'
    : 'Path=/; HttpOnly; SameSite=Lax; Max-Age=0';
  res.setHeader('Set-Cookie', `${COOKIE_NAME}=; ${cookieAttrs}`);
}

const businessRegistrationSchema = z.object({
  businessName: z.string().min(2, 'Business name is required'),
  ownerName: z.string().min(2, 'Owner or authorised signatory name is required'),
  mobile: z.string().regex(/^[6-9]\d{9}$/, 'Enter a valid 10-digit Indian mobile number'),
  email: z.string().email('Enter a valid business email address'),
  businessType: z.enum([
    'Optical Retail Store',
    'Eye Clinic / Optometry Practice',
    'Eye Hospital / Multi-Specialty',
    'Optical Retail Chain',
    'Sub-Distributor',
  ]),
  gstin: z
    .string()
    .trim()
    .optional()
    .refine(
      (val) => !val || /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/.test(val),
      'GSTIN must follow the 15-character Indian format'
    ),
  address: z.string().min(5, 'Complete business address is required'),
  state: z.enum(['Telangana', 'Andhra Pradesh', 'Other (India Expansion Waitlist)']),
  district: z.string().min(2, 'District is required'),
  pinCode: z.string().regex(/^\d{6}$/, 'Enter a valid 6-digit PIN code'),
  documentNames: z.array(z.string()).min(1, 'Attach at least one supporting business document'),
});

const optomInterestSchema = z.object({
  fullName: z.string().min(2, 'Full name is required'),
  mobile: z.string().regex(/^[6-9]\d{9}$/, 'Enter a valid 10-digit Indian mobile number'),
  email: z.string().email('Enter a valid email address'),
  qualification: z.string().min(2, 'Optometry qualification is required'),
  practiceName: z.string().min(2, 'Practice or clinic name is required'),
  registrationNumber: z.string().optional(),
  experienceYears: z.string().min(1, 'Years of practice experience is required'),
  practiceAddress: z.string().min(5, 'Practice address is required'),
  city: z.string().min(2, 'City is required'),
  state: z.string().min(2, 'State is required'),
});

const inviteRedeemSchema = z.object({
  code: z.string().min(4, 'Invitation code is required'),
  fullName: z.string().min(2, 'Full name is required'),
  email: z.string().email('Valid email is required'),
  mobile: z.string().regex(/^[6-9]\d{9}$/, 'Valid 10-digit mobile number is required'),
  qualification: z.string().min(2, 'Qualification is required'),
  practiceName: z.string().min(2, 'Practice name is required'),
  city: z.string().min(2, 'City is required'),
  state: z.string().min(2, 'State is required'),
});

const purchaseRequestSchema = z.object({
  items: z
    .array(
      z.object({
        variantId: z.string().min(1),
        quantity: z.number().int().positive(),
      })
    )
    .min(1, 'At least one SKU line item is required'),
  deliveryNotes: z.string().max(400).optional(),
  asDraft: z.boolean().optional(),
});

const contactSchema = z.object({
  name: z.string().min(2, 'Name is required'),
  email: z.string().email('Valid email is required'),
  phone: z.string().min(8, 'Phone number is required'),
  subject: z.string().min(3, 'Subject is required'),
  message: z.string().min(10, 'Message must be at least 10 characters'),
});

const createSandboxLoginSchema = z.object({
  fullName: z.string().min(2, 'Full name is required'),
  organizationName: z.string().min(2, 'Business or clinic name is required'),
  email: z.string().email('Enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  accountType: z.enum([
    'verified_business',
    'pending_business',
    'verified_optometrist',
  ]),
  state: z.enum(['Telangana', 'Andhra Pradesh']).default('Telangana'),
  district: z.string().min(2).default('Hyderabad'),
});

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'lens-bazzar-api', phase: 1, mode: 'demo-sandbox' });
  });

  // Auth endpoints (Note: No public admin registration endpoint!)
  app.get('/api/auth/me', (req, res) => {
    const user = getSessionUser(req);
    res.json({
      authenticated: Boolean(user),
      user,
      role: user?.role ?? UserRole.PUBLIC_VISITOR,
    });
  });

  app.post('/api/auth/login', (req, res) => {
    const { demoKey, email, password } = req.body ?? {};

    if (demoKey) {
      const match = DEMO_ACCOUNTS.find((acc) => acc.demoKey === demoKey);
      if (!match) {
        res.status(401).json({ error: 'Unknown demo role.' });
        return;
      }
      const sessionId = crypto.randomUUID();
      sessions.set(sessionId, match.user);
      const sessionToken = setSessionCookie(req, res, sessionId);
      res.json({ authenticated: true, user: match.user, sessionToken });
      return;
    }

    const normalizedEmail = String(email || '').trim().toLowerCase();
    const match = DEMO_ACCOUNTS.find(
      (acc) => acc.user.email.toLowerCase() === normalizedEmail
    );

    if (!match) {
      res.status(401).json({
        error: 'Account not found. Use one of the demo credentials or create a sandbox login.',
      });
      return;
    }

    if (typeof password === 'string' && password.length > 0) {
      if (!verifyPassword(password, match.passwordHash)) {
        res.status(401).json({ error: 'Incorrect password for this account.' });
        return;
      }
    } else if (!match.user.isDemoAccount) {
      res.status(401).json({ error: 'Password is required.' });
      return;
    }

    const sessionId = crypto.randomUUID();
    sessions.set(sessionId, match.user);
    const sessionToken = setSessionCookie(req, res, sessionId);
    res.json({ authenticated: true, user: match.user, sessionToken });
  });

  // Creates a non-admin sandbox login for testing role isolation
  app.post('/api/auth/create-sandbox-login', (req, res) => {
    const parsed = createSandboxLoginSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: 'Validation failed',
        fieldErrors: parsed.error.flatten().fieldErrors,
      });
      return;
    }

    const emailLower = parsed.data.email.trim().toLowerCase();
    if (DEMO_ACCOUNTS.some((a) => a.user.email.toLowerCase() === emailLower)) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }

    const roleMap: Record<typeof parsed.data.accountType, UserRole> = {
      verified_business: UserRole.VERIFIED_BUSINESS,
      pending_business: UserRole.PENDING_BUSINESS,
      verified_optometrist: UserRole.VERIFIED_OPTOMETRIST,
    };

    const assignedRole = roleMap[parsed.data.accountType];
    const newAccount: DemoAccountRecord = {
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
        priceTier:
          assignedRole === UserRole.VERIFIED_BUSINESS
            ? 'Tier B2B-Standard (Sandbox)'
            : assignedRole === UserRole.VERIFIED_OPTOMETRIST
              ? 'Optom Network Practitioner (Sandbox)'
              : undefined,
        creditLimit: assignedRole === UserRole.PENDING_BUSINESS ? undefined : 100000,
        paymentTerms:
          assignedRole === UserRole.PENDING_BUSINESS ? undefined : 'Net 15 Days (Sandbox)',
        isDemoAccount: true,
      },
    };

    DEMO_ACCOUNTS.push(newAccount);
    const sessionId = crypto.randomUUID();
    sessions.set(sessionId, newAccount.user);
    const sessionToken = setSessionCookie(req, res, sessionId);

    res.status(201).json({
      authenticated: true,
      user: newAccount.user,
      sessionToken,
    });
  });

  app.post('/api/auth/logout', (req, res) => {
    const rawToken = extractRawToken(req);
    const sessionId = verifyToken(rawToken);
    if (sessionId) sessions.delete(sessionId);
    clearSessionCookie(req, res);
    res.json({ ok: true });
  });

  // Catalogue metadata & facets
  app.get('/api/catalogue/meta', (_req, res) => {
    const packSizes = Array.from(
      new Set(DEMO_PRODUCTS.flatMap((p) => p.variants.map((v) => v.packSize)))
    );
    const baseCurves = Array.from(
      new Set(
        DEMO_PRODUCTS.flatMap((p) =>
          p.variants.map((v) => v.baseCurve).filter((bc) => bc !== 'N/A')
        )
      )
    );
    const diameters = Array.from(
      new Set(
        DEMO_PRODUCTS.flatMap((p) =>
          p.variants.map((v) => v.diameter).filter((d) => d !== 'N/A')
        )
      )
    );
    const powers = Array.from(
      new Set(
        DEMO_PRODUCTS.flatMap((p) =>
          p.variants.map((v) => v.spherePower).filter((s): s is string => Boolean(s))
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
          'Daily Disposable',
          'Biweekly Disposable',
          'Monthly Disposable',
          'Yearly',
          'Care Solution',
          'Accessory',
        ],
        lensTypes: [
          'Spherical',
          'Toric',
          'Multifocal',
          'Colour',
          'Specialty',
          'Solution',
          'Accessory',
        ],
      },
      isDemoSample: true,
    });
  });

  // Role-sanitized products list (wholesale/optom prices stripped for public/pending users)
  app.get('/api/products', (req, res) => {
    const role = getEffectiveRole(req);
    const sanitized = DEMO_PRODUCTS.map((p) => sanitizeProductForRole(p, role));
    const q = req.query as Record<string, string | undefined>;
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
      inStockOnly: q.inStockOnly === 'true',
      sortBy: (q.sortBy as any) || 'featured',
    });

    res.json({
      products: filtered,
      total: filtered.length,
      role,
      canViewTradePrices: filtered[0]?.canViewTradePrices ?? false,
      isDemoSample: true,
    });
  });

  app.get('/api/products/:slug', (req, res) => {
    const role = getEffectiveRole(req);
    const found = DEMO_PRODUCTS.find((p) => p.slug === req.params.slug);
    if (!found) {
      res.status(404).json({ error: 'Product not found' });
      return;
    }

    const product = sanitizeProductForRole(found, role);
    const related = DEMO_PRODUCTS.filter(
      (p) =>
        p.id !== found.id &&
        (p.lensType === found.lensType || p.brandSlug === found.brandSlug)
    )
      .slice(0, 3)
      .map((p) => sanitizeProductForRole(p, role));

    res.json({ product, related, role });
  });

  // Business partner registration (remains pending until admin verification)
  app.post('/api/registrations/business', (req, res) => {
    const parsed = businessRegistrationSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: 'Validation failed',
        fieldErrors: parsed.error.flatten().fieldErrors,
      });
      return;
    }

    const record: BusinessRegistrationSubmission = {
      id: `BIZ-${Date.now().toString().slice(-6)}`,
      ...parsed.data,
      status: 'pending_verification',
      submittedAt: new Date().toISOString(),
    };
    businessRegistrations.unshift(record);

    res.status(201).json({
      registration: record,
      message:
        'Application received. Your business account remains pending until verification by the Lens Bazzar onboarding team.',
    });
  });

  // Optometrist Expression of Interest (never auto-grants access)
  app.post('/api/optom/interest', (req, res) => {
    const parsed = optomInterestSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: 'Validation failed',
        fieldErrors: parsed.error.flatten().fieldErrors,
      });
      return;
    }

    const record: OptomInterestSubmission = {
      id: `EOI-${Date.now().toString().slice(-6)}`,
      ...parsed.data,
      status: 'pending_review',
      submittedAt: new Date().toISOString(),
    };
    optomInterests.unshift(record);

    res.status(201).json({
      submission: record,
      message:
        'Expression of interest recorded. Access to the Exclusive Optom Network requires an authorised invitation code and credential verification.',
    });
  });

  // Invitation code validation & redemption
  app.post('/api/invitations/validate', (req, res) => {
    const code = String(req.body?.code || '').trim().toUpperCase();
    if (!code) {
      res.status(400).json({ valid: false, error: 'Enter an invitation code or token.' });
      return;
    }
    const invite = demoInvitations.find((inv) => inv.code === code);
    if (!invite) {
      res.status(404).json({ valid: false, error: 'Invitation code not recognised.' });
      return;
    }
    if (invite.revoked) {
      res.status(410).json({ valid: false, error: 'This invitation has been revoked.' });
      return;
    }
    if (invite.usedCount >= invite.maxUses) {
      res.status(410).json({ valid: false, error: 'This invitation has reached its usage limit.' });
      return;
    }
    res.json({
      valid: true,
      invitation: {
        code: invite.code,
        intendedName: invite.intendedName,
        practiceCity: invite.practiceCity,
        expiresAt: invite.expiresAt,
      },
    });
  });

  app.post('/api/invitations/redeem', (req, res) => {
    const parsed = inviteRedeemSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: 'Validation failed',
        fieldErrors: parsed.error.flatten().fieldErrors,
      });
      return;
    }

    const code = parsed.data.code.trim().toUpperCase();
    const invite = demoInvitations.find((inv) => inv.code === code);
    if (!invite || invite.revoked || invite.usedCount >= invite.maxUses) {
      res.status(400).json({ error: 'Invitation code is invalid, expired, or revoked.' });
      return;
    }

    invite.usedCount += 1;

    res.status(201).json({
      status: 'pending_verification',
      referenceId: `OPT-${Date.now().toString().slice(-6)}`,
      message:
        'Invitation redeemed. Your optometrist credentials are queued for final verification before account activation.',
    });
  });

  // Contact inquiry
  app.post('/api/contact', (req, res) => {
    const parsed = contactSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: 'Validation failed',
        fieldErrors: parsed.error.flatten().fieldErrors,
      });
      return;
    }
    const inquiry = {
      id: `INQ-${Date.now().toString().slice(-6)}`,
      ...parsed.data,
      createdAt: new Date().toISOString(),
    };
    contactInquiries.unshift(inquiry);
    res.status(201).json({ inquiry, message: 'Thank you. Our regional desk will respond shortly.' });
  });

  // B2B Purchase Request endpoints (strictly protected by server-side RBAC + Org Isolation)
  app.get('/api/orders', (req, res) => {
    const user = getSessionUser(req);
    if (!user) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }
    if (!canRolePlacePurchaseRequest(user.role)) {
      res.status(403).json({ error: 'Verified account approval required to view orders.' });
      return;
    }

    const isInternalStaff =
      user.role === UserRole.ADMIN ||
      user.role === UserRole.SUPER_ADMIN ||
      user.role === UserRole.SALES_EXECUTIVE;

    const visibleOrders = isInternalStaff
      ? purchaseRequests
      : purchaseRequests.filter((o) => o.organizationId === user.organizationId);

    res.json({ orders: visibleOrders });
  });

  app.post('/api/orders/purchase-request', (req, res) => {
    const user = getSessionUser(req);
    if (!user) {
      res.status(401).json({ error: 'Please sign in as a verified partner to submit a purchase request.' });
      return;
    }
    if (!canRolePlacePurchaseRequest(user.role)) {
      res.status(403).json({
        error: 'Account verification is pending. Only approved business partners and optometrists can submit purchase requests.',
      });
      return;
    }

    const parsed = purchaseRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: 'Invalid purchase request payload',
        fieldErrors: parsed.error.flatten().fieldErrors,
      });
      return;
    }

    const resolvedItems: CartItem[] = [];
    let estimatedTotal = 0;

    for (const reqItem of parsed.data.items) {
      let matchedParent: (typeof DEMO_PRODUCTS)[number] | undefined;
      let matchedVariant: (typeof DEMO_PRODUCTS)[number]['variants'][number] | undefined;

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
      const sanitizedVariant = sanitizedParent.variants.find((v) => v.id === matchedVariant!.id)!;
      const stockCheck = validateOrderQuantity(sanitizedVariant, reqItem.quantity);
      if (!stockCheck.valid) {
        res.status(400).json({
          error: `${matchedVariant.manufacturerSku}: ${stockCheck.reason}`,
        });
        return;
      }

      const unitPrice =
        user.role === UserRole.VERIFIED_OPTOMETRIST
          ? sanitizedVariant.optometristPrice ?? sanitizedVariant.sampleMrp
          : sanitizedVariant.wholesalePrice ?? sanitizedVariant.sampleMrp;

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
          sanitizedVariant.colour ?? null,
        ]
          .filter(Boolean)
          .join(' · ') || sanitizedVariant.packSize,
        image: sanitizedParent.images[0],
        quantity: reqItem.quantity,
        sampleMrp: sanitizedVariant.sampleMrp,
        tradeUnitPrice: unitPrice,
        taxClassification: sanitizedVariant.taxClassification,
      });
    }

    const newRequest: PurchaseRequestRecord = {
      id: `pr-${Date.now()}`,
      requestNumber: `LB-PR-2026-${Math.floor(1000 + Math.random() * 9000)}`,
      organizationId: user.organizationId || user.id,
      organizationName: user.organizationName || user.fullName,
      submittedByName: user.fullName,
      status: parsed.data.asDraft ? 'Draft' : 'Submitted',
      items: resolvedItems,
      estimatedTradeTotal: estimatedTotal,
      deliveryNotes: parsed.data.deliveryNotes,
      createdAt: new Date().toISOString(),
    };

    purchaseRequests.unshift(newRequest);
    res.status(201).json({
      purchaseRequest: newRequest,
      message: `Purchase request ${newRequest.requestNumber} created (${newRequest.status}). Pricing and batch availability will be confirmed prior to invoicing.`,
    });
  });

  // Role-isolated Portal Summary
  app.get('/api/portal/summary', (req, res) => {
    const user = getSessionUser(req);
    if (!user) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }

    const isAdmin = user.role === UserRole.ADMIN || user.role === UserRole.SUPER_ADMIN;

    res.json({
      user,
      organizationOrders: isAdmin
        ? purchaseRequests
        : purchaseRequests.filter((o) => o.organizationId === user.organizationId),
      pendingBusinessCount: isAdmin ? businessRegistrations.length + 1 : undefined,
      pendingOptomCount: isAdmin ? optomInterests.length + 1 : undefined,
      recentRegistrations: isAdmin ? businessRegistrations.slice(0, 5) : undefined,
      recentOptomInterests: isAdmin ? optomInterests.slice(0, 5) : undefined,
    });
  });

  // Vite integration in development / static dist in production
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Lens Bazzar server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Lens Bazzar server:', err);
  process.exit(1);
});
