import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Lock, ShieldCheck, UserPlus } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';
import { Button } from '../components/ui/Button';

const DEMO_ROLE_OPTIONS = [
  {
    key: 'verified_business',
    label: 'Verified Business Partner',
    email: 'partner@deccanoptics.example',
    password: 'Partner@123',
    org: 'Deccan Opticals · Hyderabad, Telangana',
    detail: 'Unlocks sample wholesale pricing and B2B purchase request submission.',
  },
  {
    key: 'pending_business',
    label: 'Pending Business Applicant',
    email: 'pending@coastalvision.example',
    password: 'Pending@123',
    org: 'Coastal Vision Care · Visakhapatnam, AP',
    detail: 'Tests role isolation: wholesale pricing and ordering remain blocked.',
  },
  {
    key: 'verified_optometrist',
    label: 'Verified Optometrist',
    email: 'optom@jubileeeyeclinic.example',
    password: 'Optom@123',
    org: 'Dr. Ananya Reddy · Jubilee Clinic, Telangana',
    detail: 'Unlocks sample optometrist rates and Optom Network portal preview.',
  },
  {
    key: 'admin',
    label: 'Operations Administrator (Demo)',
    email: 'ops@lensbazzar.example',
    password: 'Admin@123',
    org: 'Lens Bazzar Hub · Hyderabad',
    detail: 'Previews registration review queue and organisation order isolation.',
  },
];

export function LoginPage() {
  const {
    loginWithCredentials,
    loginWithDemoKey,
    createSandboxLogin,
    authenticated,
    user,
    logout,
  } = useAuth();
  const { showToast } = useStore();
  const navigate = useNavigate();

  const [mode, setMode] = useState<'signin' | 'create'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Create Sandbox Login fields
  const [newFullName, setNewFullName] = useState('');
  const [newOrgName, setNewOrgName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newRoleType, setNewRoleType] = useState<
    'verified_business' | 'pending_business' | 'verified_optometrist'
  >('verified_business');
  const [newState, setNewState] = useState<'Telangana' | 'Andhra Pradesh'>('Telangana');
  const [newDistrict, setNewDistrict] = useState('Hyderabad');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const signedIn = await loginWithCredentials(email, password);
      showToast({
        title: `Signed in as ${signedIn.fullName}`,
        description: signedIn.organizationName,
        tone: 'success',
      });
      navigate('/portal');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCreateSandbox = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const created = await createSandboxLogin({
        fullName: newFullName,
        organizationName: newOrgName,
        email: newEmail,
        password: newPassword,
        accountType: newRoleType,
        state: newState,
        district: newDistrict,
      });
      showToast({
        title: 'Sandbox login created',
        description: `Signed in as ${created.fullName} (${created.role})`,
        tone: 'success',
      });
      navigate('/portal');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create sandbox account');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemoLogin = async (demoKey: string) => {
    setSubmitting(true);
    setError(null);
    try {
      const signedIn = await loginWithDemoKey(demoKey);
      showToast({
        title: 'Demo session active',
        description: `${signedIn.fullName} (${signedIn.role})`,
        tone: 'success',
      });
      navigate('/portal');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Demo login failed');
    } finally {
      setSubmitting(false);
    }
  };

  const handleFillDemo = (demoEmail: string, demoPassword: string) => {
    setMode('signin');
    setError(null);
    setEmail(demoEmail);
    setPassword(demoPassword);
  };

  return (
    <div className="bg-[#F7F9FC] py-12 px-4 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Card: Email + Password Sign In or Create Sandbox Login */}
        <div className="lg:col-span-6 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 space-y-6">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#087F8C]">
              <Lock className="h-3.5 w-3.5" />
              Partner &amp; Optometrist Access
            </div>
            <h1 className="mt-2 text-2xl font-bold text-[#10283F]">
              {mode === 'signin' ? 'Sign in to Lens Bazzar' : 'Create Sandbox Test Login'}
            </h1>
            <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">
              {mode === 'signin'
                ? 'Enter your demo email and password below, or click any demo role on the right.'
                : 'Create a non-admin test account for this preview session to test B2B or Optometrist workflows.'}
            </p>
          </div>

          {!authenticated && (
            <div className="inline-flex w-full rounded-lg bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => {
                  setMode('signin');
                  setError(null);
                }}
                className={`flex-1 py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                  mode === 'signin' ? 'bg-white text-[#10283F] shadow-sm' : 'text-slate-600'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('create');
                  setError(null);
                }}
                className={`flex-1 inline-flex items-center justify-center gap-1.5 py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                  mode === 'create' ? 'bg-white text-[#10283F] shadow-sm' : 'text-slate-600'
                }`}
              >
                <UserPlus className="h-3.5 w-3.5" />
                Create Test Login
              </button>
            </div>
          )}

          {authenticated && user ? (
            <div className="rounded-xl bg-[#E5F4F6] p-4 space-y-3">
              <p className="text-xs font-semibold text-[#10283F]">
                Currently signed in as {user.fullName}
              </p>
              <p className="text-xs text-slate-600">
                Email: <span className="font-mono">{user.email}</span> · Role:{' '}
                <span className="font-mono">{user.role}</span>
              </p>
              <div className="flex gap-2">
                <Link
                  to="/portal"
                  className="inline-flex h-9 items-center rounded-lg bg-[#10283F] px-4 text-xs font-medium text-white"
                >
                  Open Portal
                </Link>
                <Button type="button" variant="secondary" size="sm" onClick={() => logout()}>
                  Sign Out
                </Button>
              </div>
            </div>
          ) : mode === 'signin' ? (
            <form onSubmit={handleEmailLogin} className="space-y-4">
              <div>
                <label
                  htmlFor="login-email"
                  className="block text-xs font-semibold text-[#10283F] mb-1.5"
                >
                  Email Address
                </label>
                <input
                  id="login-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="partner@deccanoptics.example"
                  className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm text-[#10283F]"
                />
              </div>

              <div>
                <label
                  htmlFor="login-password"
                  className="block text-xs font-semibold text-[#10283F] mb-1.5"
                >
                  Password
                </label>
                <div className="relative">
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter password (e.g. Partner@123)"
                    className="h-10 w-full rounded-lg border border-slate-300 pl-3 pr-10 text-sm text-[#10283F]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((s) => !s)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#10283F]"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              {error && <p className="text-xs text-red-600">{error}</p>}

              <Button type="submit" variant="primary" className="w-full" disabled={submitting}>
                {submitting ? 'Signing in...' : 'Sign In'}
              </Button>
            </form>
          ) : (
            <form onSubmit={handleCreateSandbox} className="space-y-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="new-fullname" className="block text-xs font-semibold text-[#10283F] mb-1">
                    Full Name *
                  </label>
                  <input
                    id="new-fullname"
                    required
                    value={newFullName}
                    onChange={(e) => setNewFullName(e.target.value)}
                    placeholder="e.g. Kiran Kumar"
                    className="h-9 w-full rounded-lg border border-slate-300 px-3 text-xs text-[#10283F]"
                  />
                </div>
                <div>
                  <label htmlFor="new-org" className="block text-xs font-semibold text-[#10283F] mb-1">
                    Store / Clinic Name *
                  </label>
                  <input
                    id="new-org"
                    required
                    value={newOrgName}
                    onChange={(e) => setNewOrgName(e.target.value)}
                    placeholder="e.g. Telangana Vision Hub"
                    className="h-9 w-full rounded-lg border border-slate-300 px-3 text-xs text-[#10283F]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="new-email" className="block text-xs font-semibold text-[#10283F] mb-1">
                    Email *
                  </label>
                  <input
                    id="new-email"
                    type="email"
                    required
                    value={newEmail}
                    onChange={(e) => setNewEmail(e.target.value)}
                    placeholder="you@store.com"
                    className="h-9 w-full rounded-lg border border-slate-300 px-3 text-xs text-[#10283F]"
                  />
                </div>
                <div>
                  <label htmlFor="new-password" className="block text-xs font-semibold text-[#10283F] mb-1">
                    Password (min 6 chars) *
                  </label>
                  <input
                    id="new-password"
                    type="password"
                    required
                    minLength={6}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Create password"
                    className="h-9 w-full rounded-lg border border-slate-300 px-3 text-xs text-[#10283F]"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="new-role" className="block text-xs font-semibold text-[#10283F] mb-1">
                  Sandbox Account Role *
                </label>
                <select
                  id="new-role"
                  value={newRoleType}
                  onChange={(e) => setNewRoleType(e.target.value as typeof newRoleType)}
                  className="h-9 w-full rounded-lg border border-slate-300 bg-white px-3 text-xs text-[#10283F]"
                >
                  <option value="verified_business">Verified Business Partner (B2B Wholesale)</option>
                  <option value="pending_business">Pending Business Applicant (Restricted)</option>
                  <option value="verified_optometrist">Verified Optometrist (Optom Network)</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="new-state" className="block text-xs font-semibold text-[#10283F] mb-1">
                    State
                  </label>
                  <select
                    id="new-state"
                    value={newState}
                    onChange={(e) => setNewState(e.target.value as typeof newState)}
                    className="h-9 w-full rounded-lg border border-slate-300 bg-white px-3 text-xs text-[#10283F]"
                  >
                    <option value="Telangana">Telangana</option>
                    <option value="Andhra Pradesh">Andhra Pradesh</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="new-district" className="block text-xs font-semibold text-[#10283F] mb-1">
                    District
                  </label>
                  <input
                    id="new-district"
                    required
                    value={newDistrict}
                    onChange={(e) => setNewDistrict(e.target.value)}
                    className="h-9 w-full rounded-lg border border-slate-300 px-3 text-xs text-[#10283F]"
                  />
                </div>
              </div>

              {error && <p className="text-xs text-red-600">{error}</p>}

              <Button type="submit" variant="accent" className="w-full" disabled={submitting}>
                {submitting ? 'Creating Account...' : 'Create Sandbox Login & Sign In'}
              </Button>
            </form>
          )}

          <div className="pt-4 border-t border-slate-100 text-xs text-slate-600 space-y-2">
            <p>
              Formal business onboarding?{' '}
              <Link to="/register/business" className="font-semibold text-[#087F8C] hover:underline">
                Apply for partner registration
              </Link>
            </p>
            <p>
              Optometrist with an invite?{' '}
              <Link to="/register/invite" className="font-semibold text-[#087F8C] hover:underline">
                Redeem invitation code
              </Link>
            </p>
          </div>
        </div>

        {/* Right Card: Pre-created Demo Accounts with Credentials + 1-Click Sign In */}
        <div className="lg:col-span-6 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 space-y-5">
          <div className="flex items-start gap-2.5">
            <ShieldCheck className="h-5 w-5 text-[#087F8C] shrink-0 mt-0.5" />
            <div>
              <h2 className="text-base font-bold text-[#10283F]">
                Pre-Created Demo Accounts (Development Only)
              </h2>
              <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                Use these credentials in the sign-in form, or click &ldquo;Sign in directly&rdquo; to switch roles immediately.
              </p>
            </div>
          </div>

          <div className="space-y-3">
            {DEMO_ROLE_OPTIONS.map((opt) => (
              <div
                key={opt.key}
                className="rounded-xl border border-slate-200 p-4 space-y-2.5 bg-[#F7F9FC]/50"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold text-[#10283F]">{opt.label}</p>
                    <p className="text-xs text-slate-500">{opt.org}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleFillDemo(opt.email, opt.password)}
                      className="h-8 px-2.5 rounded-md border border-slate-300 bg-white text-[11px] font-medium text-[#10283F] hover:bg-slate-50 cursor-pointer"
                    >
                      Fill fields
                    </button>
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() => handleDemoLogin(opt.key)}
                      className="h-8 px-3 rounded-md bg-[#10283F] text-[11px] font-medium text-white hover:bg-[#1D3D5C] cursor-pointer"
                    >
                      Sign in directly
                    </button>
                  </div>
                </div>

                <div className="rounded-lg bg-white border border-slate-200/80 px-3 py-2 text-[11px] font-mono text-[#10283F] flex flex-wrap gap-x-4 gap-y-1">
                  <span>Email: {opt.email}</span>
                  <span>Password: {opt.password}</span>
                </div>

                <p className="text-[11px] text-slate-600">{opt.detail}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
