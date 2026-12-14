import { Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Clock, LogOut, ShoppingBag, ShieldAlert } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';
import { api } from '../lib/api';
import { UserRole } from '../../packages/shared/types';
import { formatInr } from '../../packages/shared/catalogueLogic';
import { Button } from '../components/ui/Button';

export function PortalPage() {
  const { authenticated, user, logout } = useAuth();
  const { orderTemplates, loadTemplateIntoCart } = useStore();
  const navigate = useNavigate();

  const { data, isLoading } = useQuery({
    queryKey: ['portal', 'summary', user?.id],
    queryFn: api.getPortalSummary,
    enabled: authenticated,
  });

  if (!authenticated || !user) {
    return (
      <div className="bg-[#F7F9FC] py-16 px-4">
        <div className="mx-auto max-w-lg rounded-2xl border border-slate-200 bg-white p-8 text-center space-y-4">
          <ShieldAlert className="h-10 w-10 text-[#087F8C] mx-auto" />
          <h1 className="text-xl font-bold text-[#10283F]">Sign in required</h1>
          <p className="text-xs text-slate-600 leading-relaxed">
            Access to business partner, optometrist, and operations portals is restricted to authenticated sessions.
          </p>
          <Link
            to="/login"
            className="inline-flex h-10 items-center rounded-lg bg-[#10283F] px-5 text-xs font-semibold text-white"
          >
            Go to Login
          </Link>
        </div>
      </div>
    );
  }

  const isPending =
    user.role === UserRole.PENDING_BUSINESS || user.role === UserRole.PENDING_OPTOMETRIST;

  return (
    <div className="bg-[#F7F9FC] min-h-[75vh] py-10 px-4 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl space-y-8">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-[#087F8C]">
              {user.organizationName} · {user.state}
            </p>
            <h1 className="mt-1 text-2xl font-bold text-[#10283F]">{user.fullName}</h1>
            <p className="mt-1 text-xs text-slate-500">
              Role: <span className="font-mono text-[#10283F]">{user.role}</span>
              {user.priceTier && (
                <>
                  <span aria-hidden="true" className="mx-1.5">·</span>
                  <span>{user.priceTier}</span>
                </>
              )}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Link
              to="/catalogue"
              className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#087F8C] px-4 text-xs font-semibold text-white hover:bg-[#06636D]"
            >
              <ShoppingBag className="h-4 w-4" />
              Browse Catalogue
            </Link>
            <Button
              type="button"
              variant="secondary"
              size="md"
              onClick={async () => {
                await logout();
                navigate('/');
              }}
            >
              <LogOut className="h-4 w-4" />
              Sign Out
            </Button>
          </div>
        </div>

        {isPending ? (
          <div className="rounded-2xl border border-amber-200 bg-white p-8 space-y-3">
            <div className="flex items-center gap-2.5 text-amber-700">
              <Clock className="h-5 w-5" />
              <h2 className="text-lg font-bold text-[#10283F]">Account Verification Pending</h2>
            </div>
            <p className="text-sm text-slate-600 leading-relaxed max-w-2xl">
              Your account is currently awaiting verification by the Lens Bazzar onboarding team. While pending, wholesale trade prices and purchase request submission remain restricted by server-side access controls.
            </p>
          </div>
        ) : isLoading ? (
          <p className="text-sm text-slate-500">Loading portal workspace...</p>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-8 space-y-6">
              <div className="rounded-2xl border border-slate-200 bg-white p-6">
                <h2 className="text-base font-bold text-[#10283F] mb-4">
                  Purchase Requests ({data?.organizationOrders.length ?? 0})
                </h2>

                {!data?.organizationOrders.length ? (
                  <div className="py-10 text-center space-y-3">
                    <p className="text-sm text-slate-600">No purchase requests submitted yet.</p>
                    <Link
                      to="/catalogue"
                      className="inline-flex h-9 items-center rounded-lg bg-[#10283F] px-4 text-xs font-medium text-white"
                    >
                      Create First Request
                    </Link>
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {data.organizationOrders.map((order) => (
                      <div key={order.id} className="py-4 flex flex-wrap items-center justify-between gap-4">
                        <div>
                          <p className="font-mono text-xs font-semibold text-[#10283F]">
                            {order.requestNumber}
                          </p>
                          <p className="mt-1 text-xs text-slate-600">
                            {order.organizationName} · {order.items.length} SKU line(s)
                          </p>
                          {order.deliveryNotes && (
                            <p className="mt-0.5 text-[11px] text-slate-500">{order.deliveryNotes}</p>
                          )}
                        </div>
                        <div className="text-right tabular-nums">
                          <p className="text-xs font-semibold text-[#087F8C]">{order.status}</p>
                          <p className="mt-0.5 text-sm font-bold text-[#10283F]">
                            {formatInr(order.estimatedTradeTotal)}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {user.role === UserRole.ADMIN && (
                <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
                  <h2 className="text-base font-bold text-[#10283F]">
                    Phase 1 Onboarding Queue Summary (Session)
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                    <div className="rounded-xl bg-[#F7F9FC] p-4 border border-slate-200">
                      <p className="text-slate-500">Business Partner Applications</p>
                      <p className="mt-1 text-2xl font-bold text-[#10283F] tabular-nums">
                        {data?.pendingBusinessCount ?? 0}
                      </p>
                    </div>
                    <div className="rounded-xl bg-[#F7F9FC] p-4 border border-slate-200">
                      <p className="text-slate-500">Optometrist EOI Submissions</p>
                      <p className="mt-1 text-2xl font-bold text-[#10283F] tabular-nums">
                        {data?.pendingOptomCount ?? 0}
                      </p>
                    </div>
                  </div>
                  <p className="text-xs text-slate-500">
                    Full approval actions, catalogue CRUD, CSV import, FEFO batch inventory, and GST invoicing unlock in Phases 2–3.
                  </p>
                </div>
              )}
            </div>

            <div className="lg:col-span-4 space-y-6">
              {user.creditLimit && (
                <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-2">
                  <h2 className="text-sm font-bold text-[#10283F]">Account Commercial Terms (Sample)</h2>
                  <p className="text-xs text-slate-600">
                    Payment Terms: <strong className="text-[#10283F]">{user.paymentTerms}</strong>
                  </p>
                  <p className="text-xs text-slate-600 tabular-nums">
                    Sample Credit Limit:{' '}
                    <strong className="text-[#10283F]">{formatInr(user.creditLimit)}</strong>
                  </p>
                </div>
              )}

              <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-3">
                <h2 className="text-sm font-bold text-[#10283F]">Saved Order Templates</h2>
                {!orderTemplates.length ? (
                  <p className="text-xs text-slate-500 leading-relaxed">
                    Save items from your Cart drawer as a reusable template for fast recurring reorders.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {orderTemplates.map((tpl) => (
                      <div
                        key={tpl.id}
                        className="rounded-xl border border-slate-200 p-3 flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-[#10283F] truncate">{tpl.name}</p>
                          <p className="text-[11px] text-slate-500 tabular-nums">
                            {tpl.items.length} SKU line(s)
                          </p>
                        </div>
                        <Button
                          type="button"
                          variant="subtle"
                          size="sm"
                          onClick={() => loadTemplateIntoCart(tpl.id)}
                        >
                          Load
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
