import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { CheckCircle2, ClipboardCheck, FileSpreadsheet, Gift, Shield } from 'lucide-react';
import { IMG_OPTOM_CLINIC } from '../../packages/shared/demoData';
import { api } from '../lib/api';
import { Button } from '../components/ui/Button';
import { useStore } from '../context/StoreContext';

const optomInterestSchema = z.object({
  fullName: z.string().min(2, 'Full name is required'),
  mobile: z.string().regex(/^[6-9]\d{9}$/, 'Enter a valid 10-digit Indian mobile number'),
  email: z.string().email('Enter a valid email address'),
  qualification: z.string().min(2, 'Qualification (e.g. B.Optom, M.Optom) is required'),
  practiceName: z.string().min(2, 'Practice or clinic name is required'),
  registrationNumber: z.string().optional(),
  experienceYears: z.string().min(1, 'Experience is required'),
  practiceAddress: z.string().min(5, 'Practice address is required'),
  city: z.string().min(2, 'City is required'),
  state: z.string().min(2, 'State is required'),
});

type OptomInterestValues = z.infer<typeof optomInterestSchema>;

export function OptomNetworkPage() {
  const { showToast } = useStore();
  const [submitted, setSubmitted] = useState<{ id: string; message: string } | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<OptomInterestValues>({
    resolver: zodResolver(optomInterestSchema),
    defaultValues: {
      state: 'Telangana',
    },
  });

  const onSubmit = async (values: OptomInterestValues) => {
    try {
      const res = await api.submitOptomInterest(values);
      setSubmitted({
        id: res.submission.id,
        message: res.message,
      });
      showToast({
        title: 'Expression of interest recorded',
        description: `Reference ${res.submission.id} queued for staff review.`,
        tone: 'success',
      });
    } catch (err) {
      showToast({
        title: 'Unable to submit request',
        description: err instanceof Error ? err.message : 'Please review form fields.',
        tone: 'error',
      });
    }
  };

  return (
    <div className="bg-[#F7F9FC]">
      {/* Hero */}
      <section className="bg-[#10283F] text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-14 lg:py-20 grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center">
            <p className="text-xs font-semibold text-[#E5F4F6]">
              Invitation-Only Practice Infrastructure
            </p>
            <h1 className="mt-3 text-3xl sm:text-4xl font-bold text-white leading-tight text-balance">
              Exclusive Optom Network
            </h1>
            <p className="mt-4 text-sm sm:text-base text-slate-300 leading-relaxed">
              A dedicated workspace for verified optometrists across Telangana and Andhra Pradesh—combining professional contact lens procurement, structured prescription records, and clinic-level customer billing.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-3.5">
              <a
                href="#optom-eoi-form"
                className="inline-flex h-11 items-center rounded-lg bg-[#087F8C] px-6 text-sm font-semibold text-white hover:bg-[#06636D] transition-colors"
              >
                Express Interest
              </a>
              <Link
                to="/register/invite"
                className="inline-flex h-11 items-center rounded-lg border border-white/25 px-5 text-sm font-medium text-white hover:bg-white/10 transition-colors"
              >
                Already have an invitation code?
              </Link>
            </div>
          </div>
          <div className="lg:col-span-6 min-h-[260px]">
            <div className="h-full rounded-2xl overflow-hidden border border-white/15">
              <img
                src={IMG_OPTOM_CLINIC}
                alt="Optometry clinic interior with diagnostic instrumentation"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Network Capabilities */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-14">
        <h2 className="text-2xl font-bold text-[#10283F] mb-8">
          Built for independent optometry clinics
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          <div className="rounded-xl border border-slate-200 bg-white p-6">
            <ClipboardCheck className="h-5 w-5 text-[#087F8C]" />
            <h3 className="mt-3 text-sm font-semibold text-[#10283F]">
              Prescription &amp; Customer Records
            </h3>
            <p className="mt-2 text-xs text-slate-600 leading-relaxed">
              Record right/left eye SPH, CYL, AXIS, ADD, consent, and prescription validity under strict clinic isolation.
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-6">
            <FileSpreadsheet className="h-5 w-5 text-[#087F8C]" />
            <h3 className="mt-3 text-sm font-semibold text-[#10283F]">
              Clinic-Seller Invoicing
            </h3>
            <p className="mt-2 text-xs text-slate-600 leading-relaxed">
              Issue customer invoices accurately listing your practice as the legal seller, with Powered by Lens Bazzar support.
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-6">
            <Gift className="h-5 w-5 text-[#087F8C]" />
            <h3 className="mt-3 text-sm font-semibold text-[#10283F]">
              Commercial Rewards Ledger
            </h3>
            <p className="mt-2 text-xs text-slate-600 leading-relaxed">
              Earn verified commercial scheme points on qualifying transactions with transparent pending-to-confirmed tracking.
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-6">
            <Shield className="h-5 w-5 text-[#087F8C]" />
            <h3 className="mt-3 text-sm font-semibold text-[#10283F]">
              Invitation &amp; Credential Gate
            </h3>
            <p className="mt-2 text-xs text-slate-600 leading-relaxed">
              Submitting interest does not auto-grant access. Authorised staff issue time-bound invitation tokens after review.
            </p>
          </div>
        </div>
      </section>

      {/* Expression of Interest Form */}
      <section id="optom-eoi-form" className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 pb-16">
        {submitted ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-8 sm:p-10 text-center space-y-4">
            <CheckCircle2 className="h-12 w-12 text-[#087F8C] mx-auto" />
            <h2 className="text-2xl font-bold text-[#10283F]">
              Expression of Interest Recorded
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed max-w-lg mx-auto">
              {submitted.message}
            </p>
            <p className="text-xs text-slate-500">
              Reference ID: <strong className="font-mono text-[#10283F]">{submitted.id}</strong> · Status:{' '}
              <strong className="text-[#087F8C]">Pending Invitation Review</strong>
            </p>
            <div className="pt-2">
              <Link
                to="/register/invite"
                className="inline-flex h-10 items-center rounded-lg bg-[#10283F] px-5 text-xs font-semibold text-white"
              >
                Redeem an Invitation Code
              </Link>
            </div>
          </div>
        ) : (
          <form
            onSubmit={handleSubmit(onSubmit)}
            noValidate
            className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 space-y-6"
          >
            <div>
              <h2 className="text-xl font-bold text-[#10283F]">
                Optometrist Expression of Interest
              </h2>
              <p className="mt-1 text-xs text-slate-600">
                Note: Submitting this form records your interest for review and does not automatically activate network access.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label htmlFor="opt-name" className="block text-xs font-semibold text-[#10283F] mb-1.5">
                  Full Name *
                </label>
                <input
                  id="opt-name"
                  type="text"
                  {...register('fullName')}
                  placeholder="Dr. Ananya Reddy"
                  className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm text-[#10283F]"
                />
                {errors.fullName && (
                  <p className="mt-1 text-xs text-red-600">{errors.fullName.message}</p>
                )}
              </div>

              <div>
                <label htmlFor="opt-qual" className="block text-xs font-semibold text-[#10283F] mb-1.5">
                  Qualification *
                </label>
                <input
                  id="opt-qual"
                  type="text"
                  {...register('qualification')}
                  placeholder="B.Optom / M.Optom / Fellowship"
                  className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm text-[#10283F]"
                />
                {errors.qualification && (
                  <p className="mt-1 text-xs text-red-600">{errors.qualification.message}</p>
                )}
              </div>

              <div>
                <label htmlFor="opt-mobile" className="block text-xs font-semibold text-[#10283F] mb-1.5">
                  Mobile Number *
                </label>
                <input
                  id="opt-mobile"
                  type="tel"
                  {...register('mobile')}
                  placeholder="9849012345"
                  className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm tabular-nums text-[#10283F]"
                />
                {errors.mobile && (
                  <p className="mt-1 text-xs text-red-600">{errors.mobile.message}</p>
                )}
              </div>

              <div>
                <label htmlFor="opt-email" className="block text-xs font-semibold text-[#10283F] mb-1.5">
                  Email Address *
                </label>
                <input
                  id="opt-email"
                  type="email"
                  {...register('email')}
                  placeholder="doctor@clinic.com"
                  className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm text-[#10283F]"
                />
                {errors.email && (
                  <p className="mt-1 text-xs text-red-600">{errors.email.message}</p>
                )}
              </div>

              <div>
                <label htmlFor="opt-practice" className="block text-xs font-semibold text-[#10283F] mb-1.5">
                  Practice or Clinic Name *
                </label>
                <input
                  id="opt-practice"
                  type="text"
                  {...register('practiceName')}
                  placeholder="Jubilee Contact Lens Clinic"
                  className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm text-[#10283F]"
                />
                {errors.practiceName && (
                  <p className="mt-1 text-xs text-red-600">{errors.practiceName.message}</p>
                )}
              </div>

              <div>
                <label htmlFor="opt-reg" className="block text-xs font-semibold text-[#10283F] mb-1.5">
                  Registration / Credentials (Where Applicable)
                </label>
                <input
                  id="opt-reg"
                  type="text"
                  {...register('registrationNumber')}
                  placeholder="Council or Association ID"
                  className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm text-[#10283F]"
                />
              </div>

              <div>
                <label htmlFor="opt-exp" className="block text-xs font-semibold text-[#10283F] mb-1.5">
                  Clinical Experience (Years) *
                </label>
                <input
                  id="opt-exp"
                  type="text"
                  {...register('experienceYears')}
                  placeholder="e.g. 6 years"
                  className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm text-[#10283F]"
                />
                {errors.experienceYears && (
                  <p className="mt-1 text-xs text-red-600">{errors.experienceYears.message}</p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="opt-city" className="block text-xs font-semibold text-[#10283F] mb-1.5">
                    City *
                  </label>
                  <input
                    id="opt-city"
                    type="text"
                    {...register('city')}
                    placeholder="Hyderabad"
                    className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm text-[#10283F]"
                  />
                  {errors.city && (
                    <p className="mt-1 text-xs text-red-600">{errors.city.message}</p>
                  )}
                </div>
                <div>
                  <label htmlFor="opt-state" className="block text-xs font-semibold text-[#10283F] mb-1.5">
                    State *
                  </label>
                  <input
                    id="opt-state"
                    type="text"
                    {...register('state')}
                    placeholder="Telangana"
                    className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm text-[#10283F]"
                  />
                  {errors.state && (
                    <p className="mt-1 text-xs text-red-600">{errors.state.message}</p>
                  )}
                </div>
              </div>
            </div>

            <div>
              <label htmlFor="opt-addr" className="block text-xs font-semibold text-[#10283F] mb-1.5">
                Practice Address *
              </label>
              <input
                id="opt-addr"
                type="text"
                {...register('practiceAddress')}
                placeholder="Complete clinic street address"
                className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm text-[#10283F]"
              />
              {errors.practiceAddress && (
                <p className="mt-1 text-xs text-red-600">{errors.practiceAddress.message}</p>
              )}
            </div>

            <div className="pt-2 flex justify-end">
              <Button type="submit" variant="accent" size="lg" disabled={isSubmitting}>
                {isSubmitting ? 'Submitting...' : 'Submit Expression of Interest'}
              </Button>
            </div>
          </form>
        )}
      </section>
    </div>
  );
}
