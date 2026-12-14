import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { BookmarkPlus, Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../lib/api';
import { canRolePlacePurchaseRequest, formatInr } from '../../../packages/shared/catalogueLogic';
import { Button } from '../ui/Button';

export function CartDrawer() {
  const {
    cartItems,
    isCartOpen,
    setIsCartOpen,
    updateCartQuantity,
    removeFromCart,
    clearCart,
    saveCurrentAsTemplate,
    showToast,
  } = useStore();
  const { role, authenticated } = useAuth();
  const navigate = useNavigate();

  const [deliveryNotes, setDeliveryNotes] = useState('');
  const [templateName, setTemplateName] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!isCartOpen) return null;

  const canOrder = authenticated && canRolePlacePurchaseRequest(role);
  const estimatedTradeTotal = cartItems.reduce(
    (sum, item) => sum + (item.tradeUnitPrice ?? item.sampleMrp) * item.quantity,
    0
  );

  const handleSubmitPurchaseRequest = async (asDraft = false) => {
    if (!canOrder || !cartItems.length) return;
    setSubmitting(true);
    try {
      const res = await api.submitPurchaseRequest({
        items: cartItems.map((i) => ({ variantId: i.variantId, quantity: i.quantity })),
        deliveryNotes: deliveryNotes.trim() || undefined,
        asDraft,
      });
      clearCart();
      setDeliveryNotes('');
      setIsCartOpen(false);
      showToast({
        title: `Purchase Request ${res.purchaseRequest.requestNumber}`,
        description: res.message,
        tone: 'success',
      });
      navigate('/portal');
    } catch (err) {
      showToast({
        title: 'Purchase request error',
        description: err instanceof Error ? err.message : 'Unable to submit request.',
        tone: 'error',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="B2B Purchase Request Cart"
      className="fixed inset-0 z-50 flex justify-end bg-[#10283F]/40 backdrop-blur-[1px]"
    >
      <div className="flex h-full w-full max-w-md flex-col bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="h-5 w-5 text-[#087F8C]" />
            <h2 className="text-base font-semibold text-[#10283F]">
              Purchase Request Cart
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setIsCartOpen(false)}
            aria-label="Close cart drawer"
            className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-[#10283F]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
          {!cartItems.length ? (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <ShoppingBag className="h-10 w-10 text-slate-300 mb-3" />
              <p className="text-sm font-semibold text-[#10283F]">
                Your purchase request list is empty
              </p>
              <p className="mt-1 text-xs text-slate-500 max-w-xs leading-relaxed">
                Select manufacturer-supported contact lens SKUs from the catalogue to build a B2B purchase request.
              </p>
              <Link
                to="/catalogue"
                onClick={() => setIsCartOpen(false)}
                className="mt-5 inline-flex h-10 items-center justify-center rounded-lg bg-[#10283F] px-5 text-xs font-medium text-white hover:bg-[#1D3D5C]"
              >
                Browse Catalogue
              </Link>
            </div>
          ) : (
            cartItems.map((item) => (
              <div
                key={item.variantId}
                className="rounded-xl border border-slate-200 p-4 space-y-3 bg-[#F7F9FC]/60"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs text-[#087F8C] font-medium">
                      {item.brandName} · {item.manufacturerSku}
                    </p>
                    <Link
                      to={`/products/${item.productSlug}`}
                      onClick={() => setIsCartOpen(false)}
                      className="mt-0.5 block text-sm font-semibold text-[#10283F] hover:text-[#087F8C]"
                    >
                      {item.productName}
                    </Link>
                    <p className="mt-1 text-xs text-slate-600">{item.parameterSummary}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeFromCart(item.variantId)}
                    aria-label={`Remove ${item.manufacturerSku} from cart`}
                    className="rounded p-1 text-slate-400 hover:bg-white hover:text-red-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-slate-200/70">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => updateCartQuantity(item.variantId, item.quantity - 1)}
                      aria-label={`Decrease quantity for ${item.manufacturerSku}`}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-slate-200 bg-white text-[#10283F] hover:bg-slate-50"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="w-8 text-center text-xs font-semibold tabular-nums">
                      {item.quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => updateCartQuantity(item.variantId, item.quantity + 1)}
                      aria-label={`Increase quantity for ${item.manufacturerSku}`}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-slate-200 bg-white text-[#10283F] hover:bg-slate-50"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <div className="text-right tabular-nums">
                    {canOrder && typeof item.tradeUnitPrice === 'number' ? (
                      <>
                        <p className="text-sm font-semibold text-[#10283F]">
                          {formatInr(item.tradeUnitPrice * item.quantity)}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {formatInr(item.tradeUnitPrice)} / box
                        </p>
                      </>
                    ) : (
                      <p className="text-xs text-slate-500">
                        Sample MRP {formatInr(item.sampleMrp)}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {cartItems.length > 0 && (
          <div className="border-t border-slate-200 bg-white px-6 py-5 space-y-4">
            {canOrder ? (
              <>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={templateName}
                    onChange={(e) => setTemplateName(e.target.value)}
                    placeholder="Save as quick-reorder template name"
                    aria-label="Order template name"
                    className="h-9 flex-1 rounded-lg border border-slate-200 px-3 text-xs text-[#10283F]"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      saveCurrentAsTemplate(templateName);
                      setTemplateName('');
                    }}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 px-3 text-xs font-medium text-[#10283F] hover:bg-[#F7F9FC]"
                  >
                    <BookmarkPlus className="h-3.5 w-3.5 text-[#087F8C]" />
                    Save
                  </button>
                </div>

                <div>
                  <label
                    htmlFor="cart-delivery-notes"
                    className="block text-xs font-medium text-slate-600 mb-1"
                  >
                    Delivery &amp; Counter Notes (Optional)
                  </label>
                  <input
                    id="cart-delivery-notes"
                    type="text"
                    value={deliveryNotes}
                    onChange={(e) => setDeliveryNotes(e.target.value)}
                    placeholder="e.g. Same-day Hyderabad dispatch preferred"
                    className="h-9 w-full rounded-lg border border-slate-200 px-3 text-xs text-[#10283F]"
                  />
                </div>

                <div className="flex items-center justify-between text-sm">
                  <span className="text-slate-600">Estimated Sample Trade Total</span>
                  <span className="text-base font-bold text-[#10283F] tabular-nums">
                    {formatInr(estimatedTradeTotal)}
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 leading-relaxed">
                  Checkout submits a B2B purchase request without compulsory online payment. Pricing, batch expiry, and dispatch are confirmed prior to final GST invoicing.
                </p>

                <div className="grid grid-cols-2 gap-2.5">
                  <Button
                    type="button"
                    variant="secondary"
                    disabled={submitting}
                    onClick={() => handleSubmitPurchaseRequest(true)}
                  >
                    Save Draft
                  </Button>
                  <Button
                    type="button"
                    variant="accent"
                    disabled={submitting}
                    onClick={() => handleSubmitPurchaseRequest(false)}
                  >
                    {submitting ? 'Submitting...' : 'Submit Request'}
                  </Button>
                </div>
              </>
            ) : (
              <div className="rounded-xl bg-[#E5F4F6] p-4 space-y-3">
                <p className="text-xs font-semibold text-[#10283F]">
                  Verified Partner Approval Required
                </p>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Wholesale trade pricing and purchase request submission are restricted to verified Business Partners and Optometrists.
                </p>
                <div className="flex items-center gap-2">
                  <Link
                    to="/login"
                    onClick={() => setIsCartOpen(false)}
                    className="inline-flex h-9 flex-1 items-center justify-center rounded-lg bg-[#10283F] px-3 text-xs font-medium text-white hover:bg-[#1D3D5C]"
                  >
                    Partner Login
                  </Link>
                  <Link
                    to="/register/business"
                    onClick={() => setIsCartOpen(false)}
                    className="inline-flex h-9 flex-1 items-center justify-center rounded-lg border border-[#10283F]/20 bg-white px-3 text-xs font-medium text-[#10283F] hover:bg-[#F7F9FC]"
                  >
                    Apply Now
                  </Link>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
