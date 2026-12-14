import {
  AuthUser,
  Brand,
  CatalogueFilters,
  Category,
  ParentProductDTO,
  PurchaseRequestRecord,
  UserRole,
} from '../../packages/shared/types';

export interface AuthMeResponse {
  authenticated: boolean;
  user: AuthUser | null;
  role: UserRole;
}

export interface CatalogueMetaResponse {
  brands: Brand[];
  categories: Category[];
  facets: {
    packSizes: string[];
    baseCurves: string[];
    diameters: string[];
    powers: string[];
    schedules: string[];
    lensTypes: string[];
  };
  isDemoSample: boolean;
}

export interface ProductsListResponse {
  products: ParentProductDTO[];
  total: number;
  role: UserRole;
  canViewTradePrices: boolean;
  isDemoSample: boolean;
}

export interface ProductDetailResponse {
  product: ParentProductDTO;
  related: ParentProductDTO[];
  role: UserRole;
}

const SESSION_TOKEN_KEY = 'lb_session_token';

function getStoredSessionToken(): string | null {
  try {
    return sessionStorage.getItem(SESSION_TOKEN_KEY);
  } catch {
    return null;
  }
}

function setStoredSessionToken(token: string | undefined) {
  try {
    if (token) {
      sessionStorage.setItem(SESSION_TOKEN_KEY, token);
    } else {
      sessionStorage.removeItem(SESSION_TOKEN_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

async function apiFetch<T>(url: string, init?: RequestInit): Promise<T> {
  const token = getStoredSessionToken();
  const res = await fetch(url, {
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(init?.headers ?? {}),
    },
    ...init,
  });

  const contentType = res.headers.get('content-type') || '';
  const isJson = contentType.includes('application/json');
  const data = isJson ? await res.json().catch(() => null) : null;

  if (!res.ok) {
    const errPayload = (data ?? {}) as { error?: string; fieldErrors?: Record<string, string[]> };
    const err = new Error(errPayload.error || `Request failed (${res.status})`) as Error & {
      status?: number;
      fieldErrors?: Record<string, string[]>;
    };
    err.status = res.status;
    err.fieldErrors = errPayload.fieldErrors;
    throw err;
  }

  if (data === null) {
    throw new Error(`Unexpected response format from ${url}`);
  }

  return data as T;
}

export const api = {
  getAuthMe: () => apiFetch<AuthMeResponse>('/api/auth/me'),

  login: async (payload: { demoKey?: string; email?: string; password?: string }) => {
    const res = await apiFetch<{ authenticated: boolean; user: AuthUser; sessionToken?: string }>(
      '/api/auth/login',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    );
    if (res.sessionToken) {
      setStoredSessionToken(res.sessionToken);
    }
    return res;
  },

  createSandboxLogin: async (payload: {
    fullName: string;
    organizationName: string;
    email: string;
    password: string;
    accountType: 'verified_business' | 'pending_business' | 'verified_optometrist';
    state: 'Telangana' | 'Andhra Pradesh';
    district: string;
  }) => {
    const res = await apiFetch<{ authenticated: boolean; user: AuthUser; sessionToken?: string }>(
      '/api/auth/create-sandbox-login',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    );
    if (res.sessionToken) {
      setStoredSessionToken(res.sessionToken);
    }
    return res;
  },

  logout: async () => {
    try {
      return await apiFetch<{ ok: boolean }>('/api/auth/logout', {
        method: 'POST',
      });
    } finally {
      setStoredSessionToken(undefined);
    }
  },

  getCatalogueMeta: () => apiFetch<CatalogueMetaResponse>('/api/catalogue/meta'),

  getProducts: (filters: CatalogueFilters = {}) => {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([key, val]) => {
      if (val !== undefined && val !== '' && val !== false) {
        params.set(key, String(val));
      }
    });
    const qs = params.toString();
    return apiFetch<ProductsListResponse>(`/api/products${qs ? `?${qs}` : ''}`);
  },

  getProductBySlug: (slug: string) =>
    apiFetch<ProductDetailResponse>(`/api/products/${encodeURIComponent(slug)}`),

  submitBusinessRegistration: (payload: unknown) =>
    apiFetch<{ registration: { id: string; status: string }; message: string }>(
      '/api/registrations/business',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    ),

  submitOptomInterest: (payload: unknown) =>
    apiFetch<{ submission: { id: string; status: string }; message: string }>(
      '/api/optom/interest',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    ),

  validateInvitation: (code: string) =>
    apiFetch<{
      valid: boolean;
      invitation: {
        code: string;
        intendedName: string;
        practiceCity: string;
        expiresAt: string;
      };
    }>('/api/invitations/validate', {
      method: 'POST',
      body: JSON.stringify({ code }),
    }),

  redeemInvitation: (payload: unknown) =>
    apiFetch<{ status: string; referenceId: string; message: string }>(
      '/api/invitations/redeem',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    ),

  submitContactInquiry: (payload: unknown) =>
    apiFetch<{ inquiry: { id: string }; message: string }>('/api/contact', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getOrders: () => apiFetch<{ orders: PurchaseRequestRecord[] }>('/api/orders'),

  submitPurchaseRequest: (payload: {
    items: Array<{ variantId: string; quantity: number }>;
    deliveryNotes?: string;
    asDraft?: boolean;
  }) =>
    apiFetch<{ purchaseRequest: PurchaseRequestRecord; message: string }>(
      '/api/orders/purchase-request',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    ),

  getPortalSummary: () =>
    apiFetch<{
      user: AuthUser;
      organizationOrders: PurchaseRequestRecord[];
      pendingBusinessCount?: number;
      pendingOptomCount?: number;
      recentRegistrations?: Array<{ id: string; businessName: string; district: string; state: string; status: string }>;
      recentOptomInterests?: Array<{ id: string; fullName: string; practiceName: string; city: string; status: string }>;
    }>('/api/portal/summary'),
};
