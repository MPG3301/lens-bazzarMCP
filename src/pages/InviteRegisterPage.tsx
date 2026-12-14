import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle2, KeyRound } from 'lucide-react';
import { api } from '../lib/api';
import { Button } from '../components/ui/Button';
import { useStore } from '../context/StoreContext';

export function InviteRegisterPage() {
  const [params] = useSearchParams();
  const { showToast } = useStore();

  const [code, setCode] = useState(params.get('token') ?? '');
  const [validatedInvite, setValidatedInvite] = useState<{
    code: string;
    intendedName: string;
    practiceCity: string;
    expiresAt: string;
  } | null>(null);
  const [validating, setValidating] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [mobile, setMobile] = useState('');
  const [qualification, setQualification] = useState('');
  const [practiceName, setPracticeName] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('Telangana');
  const [submitting, setSubmitting] = useState(false);
  const [redeemResult, setRedeemResult] = useState<{
    referenceId: string;
    message: string;
  } | null>(null);

  const handleValidate = async (targetCode: string) => {
    setValidating(true);
    setValidationError(null);
    try {
      const res = await api.validateInvitation(targetCode);
      setValidatedInvite(res.invitation);
    } catch (err) {
      setValidatedInvite(null);
      setValidationError(err instanceof Error ? err.message : 'Invalid invitation code');
    } finally {
      setValidating(false);
    }
  };

  useEffect(() => {
    const tokenParam = params.get('token');
    if (tokenParam) {
      handleValidate(tokenParam);
    }
  }, [params]);

  const handleRedeem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validatedInvite) return;
    setSubmitting(true);
    try {
      const res = await api.redeemInvitation({
        code: validatedInvite.code,
        fullName,
        email,
        mobile,
        qualification,
        practiceName,
        city,
        state,
      });
      setRedeemResult({ referenceId: res.referenceId, message: res.message });
      showToast({
        title: 'Invitation redeemed',
        description: `Reference ${res.referenceId} queued for credential verification.`,
        tone: 'success',
      });
    } catch (err) {
      showToast({
        title: 'Redemption error',
        description: err instanceof Error ? err.message : 'Unable to complete registration.',
        tone: 'error',
      });
    } finally {
      setSubmitting(false);
    }
  };

  if (redeemResult) {
    return (
      <div className="bg-[#F7F9FC] py-16 px-4">
        <div className="mx-auto max-w-xl rounded-2xl border border-slate-200 bg-white p-8 text-center space-y-4">
          <CheckCircle2 className="h-12 w-12 text-[#087F8C] mx-auto" />
          <h1 className="text-2xl font-bold text-[#10283F]">Invitation Redeemed</h1>
          <p className="text-sm text-slate-600 leading-relaxed">{redeemResult.message}</p>
          <p className="text-xs text-slate-500">
            Reference: <strong className="font-mono text-[#10283F]">{redeemResult.referenceId}</strong>
          </p>
          <Link
            to="/login"
            className="inline-flex h-10 items-center rounded-lg bg-[#10283F] px-5 text-xs font-semibold text-white"
          >
            Proceed to Login
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[#F7F9FC] py-12 px-4 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-2xl space-y-6">
        <div>
          <p className="text-xs font-semibold text-[#087F8C]">Exclusive Optom Network</p>
          <h1 className="mt-2 text-2xl sm:text-3xl font-bold text-[#10283F]">
            Invitation Registration
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Enter your authorised invitation code or link token to begin optometrist account verification.
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#10283F]">
            <KeyRound className="h-4 w-4 text-[#087F8C]" />
            Step 1: Verify Invitation Token
          </div>
          <div className="flex flex-col sm:flex-row gap-3">
            <input
              type="text"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="Enter invitation code (Demo: OPTOM-HYD-2026)"
              aria-label="Invitation code"
              className="h-10 flex-1 rounded-lg border border-slate-300 px-3 text-sm font-mono uppercase text-[#10283F]"
            />
            <Button
              type="button"
              variant="primary"
              disabled={validating}
              onClick={() => handleValidate(code)}
            >
              {validating ? 'Checking...' : 'Validate Code'}
            </Button>
          </div>
          <p className="text-[11px] text-slate-500">
            Sample demo codes for evaluation: <code className="font-mono text-[#10283F]">OPTOM-HYD-2026</code> or{' '}
            <code className="font-mono text-[#10283F]">OPTOM-VJA-2026</code>
          </p>
          {validationError && <p className="text-xs text-red-600">{validationError}</p>}

          {validatedInvite && (
            <div className="rounded-xl bg-[#E5F4F6] p-4 text-xs text-[#10283F] space-y-1">
              <p className="font-semibold">Invitation Verified: {validatedInvite.code}</p>
              <p>Territory: {validatedInvite.practiceCity} · Valid until {validatedInvite.expiresAt}</p>
            </div>
          )}
        </div>

        {validatedInvite && (
          <form
            onSubmit={handleRedeem}
            className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4"
          >
            <h2 className="text-base font-semibold text-[#10283F]">
              Step 2: Optometrist Verification Details
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="inv-name" className="block text-xs font-semibold text-[#10283F] mb-1">
                  Full Name *
                </label>
                <input
                  id="inv-name"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm"
                />
              </div>
              <div>
                <label htmlFor="inv-qual" className="block text-xs font-semibold text-[#10283F] mb-1">
                  Qualification *
                </label>
                <input
                  id="inv-qual"
                  required
                  value={qualification}
                  onChange={(e) => setQualification(e.target.value)}
                  placeholder="B.Optom"
                  className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm"
                />
              </div>
              <div>
                <label htmlFor="inv-email" className="block text-xs font-semibold text-[#10283F] mb-1">
                  Email *
                </label>
                <input
                  id="inv-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm"
                />
              </div>
              <div>
                <label htmlFor="inv-mobile" className="block text-xs font-semibold text-[#10283F] mb-1">
                  Mobile (10 digits) *
                </label>
                <input
                  id="inv-mobile"
                  required
                  value={mobile}
                  onChange={(e) => setMobile(e.target.value)}
                  placeholder="9849012345"
                  className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm"
                />
              </div>
              <div>
                <label htmlFor="inv-practice" className="block text-xs font-semibold text-[#10283F] mb-1">
                  Practice Name *
                </label>
                <input
                  id="inv-practice"
                  required
                  value={practiceName}
                  onChange={(e) => setPracticeName(e.target.value)}
                  className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label htmlFor="inv-city" className="block text-xs font-semibold text-[#10283F] mb-1">
                    City *
                  </label>
                  <input
                    id="inv-city"
                    required
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="inv-state" className="block text-xs font-semibold text-[#10283F] mb-1">
                    State *
                  </label>
                  <input
                    id="inv-state"
                    required
                    value={state}
                    onChange={(e) => setState(e.target.value)}
                    className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm"
                  />
                </div>
              </div>
            </div>
            <div className="pt-2 flex justify-end">
              <Button type="submit" variant="accent" disabled={submitting}>
                {submitting ? 'Submitting...' : 'Complete Invitation Registration'}
              </Button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
