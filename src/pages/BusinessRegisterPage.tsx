import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Link } from 'react-router-dom';
import { CheckCircle2, FileUp } from 'lucide-react';
import { api } from '../lib/api';
import { Button } from '../components/ui/Button';
import { useStore } from '../context/StoreContext';

const businessFormSchema = z.object({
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
});

type BusinessFormValues = z.infer<typeof businessFormSchema>;

export function BusinessRegisterPage() {
  const { showToast } = useStore();
  const [attachedDocs, setAttachedDocs] = useState<string[]>([
    'Trade_License_or_Shop_Establishment.pdf',
  ]);
  const [docError, setDocError] = useState<string | null>(null);
  const [submittedRecord, setSubmittedRecord] = useState<{
    id: string;
    message: string;
  } | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<BusinessFormValues>({
    resolver: zodResolver(businessFormSchema),
    defaultValues: {
      businessType: 'Optical Retail Store',
      state: 'Telangana',
    },
  });

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (!files.length) return;
    const validNames = files
      .filter((f) => /\.(pdf|jpe?g|png)$/i.test(f.name))
      .map((f) => f.name);
    if (!validNames.length) {
      setDocError('Only PDF, JPG, or PNG documents are accepted.');
      return;
    }
    setDocError(null);
    setAttachedDocs(validNames);
  };

  const onSubmit = async (values: BusinessFormValues) => {
    if (!attachedDocs.length) {
      setDocError('Please attach at least one supporting business document.');
      return;
    }

    try {
      const res = await api.submitBusinessRegistration({
        ...values,
        documentNames: attachedDocs,
      });
      setSubmittedRecord({
        id: res.registration.id,
        message: res.message,
      });
      showToast({
        title: 'Application submitted',
        description: `Reference ${res.registration.id} is pending verification.`,
        tone: 'success',
      });
    } catch (err) {
      showToast({
        title: 'Submission failed',
        description: err instanceof Error ? err.message : 'Please check your inputs.',
        tone: 'error',
      });
    }
  };

  if (submittedRecord) {
    return (
      <div className="bg-[#F7F9FC] py-16 px-4">
        <div className="mx-auto max-w-xl rounded-2xl border border-slate-200 bg-white p-8 sm:p-10 space-y-5 text-center">
          <CheckCircle2 className="h-12 w-12 text-[#087F8C] mx-auto" />
          <h1 className="text-2xl font-bold text-[#10283F]">
            Business Application Received
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed">
            {submittedRecord.message}
          </p>
          <div className="rounded-xl bg-[#F7F9FC] border border-slate-200 p-4 text-xs text-slate-600 space-y-1">
            <p>
              Application Reference:{' '}
              <strong className="font-mono text-[#10283F]">{submittedRecord.id}</strong>
            </p>
            <p>
              Account Status: <strong className="text-[#087F8C]">Pending Verification</strong>
            </p>
          </div>
          <div className="pt-2 flex flex-wrap justify-center gap-3">
            <Link
              to="/catalogue"
              className="inline-flex h-10 items-center rounded-lg bg-[#10283F] px-5 text-xs font-semibold text-white"
            >
              Browse Public Catalogue
            </Link>
            <Link
              to="/login"
              className="inline-flex h-10 items-center rounded-lg border border-slate-300 px-5 text-xs font-semibold text-[#10283F]"
            >
              Go to Login
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[#F7F9FC] py-12 px-4 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-4xl">
        <div className="mb-8">
          <p className="text-xs font-semibold text-[#087F8C]">B2B Partner Onboarding</p>
          <h1 className="mt-2 text-2xl sm:text-3xl font-bold text-[#10283F]">
            Become a Lens Bazzar Business Partner
          </h1>
          <p className="mt-2 text-sm text-slate-600 max-w-2xl leading-relaxed">
            Apply for verified B2B wholesale pricing and purchase request access across Telangana and Andhra Pradesh. New accounts remain pending until reviewed and assigned a price list and territory.
          </p>
        </div>

        <form
          onSubmit={handleSubmit(onSubmit)}
          noValidate
          className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 space-y-6"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label htmlFor="biz-name" className="block text-xs font-semibold text-[#10283F] mb-1.5">
                Business / Optical Store Name *
              </label>
              <input
                id="biz-name"
                type="text"
                {...register('businessName')}
                placeholder="e.g. Deccan Opticals Pvt Ltd"
                className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm text-[#10283F]"
              />
              {errors.businessName && (
                <p className="mt-1 text-xs text-red-600">{errors.businessName.message}</p>
              )}
            </div>

            <div>
              <label htmlFor="biz-owner" className="block text-xs font-semibold text-[#10283F] mb-1.5">
                Owner / Authorised Signatory Name *
              </label>
              <input
                id="biz-owner"
                type="text"
                {...register('ownerName')}
                placeholder="Full legal name"
                className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm text-[#10283F]"
              />
              {errors.ownerName && (
                <p className="mt-1 text-xs text-red-600">{errors.ownerName.message}</p>
              )}
            </div>

            <div>
              <label htmlFor="biz-mobile" className="block text-xs font-semibold text-[#10283F] mb-1.5">
                Mobile Number (10 digits) *
              </label>
              <input
                id="biz-mobile"
                type="tel"
                {...register('mobile')}
                placeholder="9849012345"
                className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm text-[#10283F] tabular-nums"
              />
              {errors.mobile && (
                <p className="mt-1 text-xs text-red-600">{errors.mobile.message}</p>
              )}
            </div>

            <div>
              <label htmlFor="biz-email" className="block text-xs font-semibold text-[#10283F] mb-1.5">
                Business Email *
              </label>
              <input
                id="biz-email"
                type="email"
                {...register('email')}
                placeholder="orders@store.com"
                className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm text-[#10283F]"
              />
              {errors.email && (
                <p className="mt-1 text-xs text-red-600">{errors.email.message}</p>
              )}
            </div>

            <div>
              <label htmlFor="biz-type" className="block text-xs font-semibold text-[#10283F] mb-1.5">
                Business Type *
              </label>
              <select
                id="biz-type"
                {...register('businessType')}
                className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-[#10283F]"
              >
                <option value="Optical Retail Store">Optical Retail Store</option>
                <option value="Eye Clinic / Optometry Practice">Eye Clinic / Optometry Practice</option>
                <option value="Eye Hospital / Multi-Specialty">Eye Hospital / Multi-Specialty</option>
                <option value="Optical Retail Chain">Optical Retail Chain</option>
                <option value="Sub-Distributor">Sub-Distributor</option>
              </select>
            </div>

            <div>
              <label htmlFor="biz-gstin" className="block text-xs font-semibold text-[#10283F] mb-1.5">
                GSTIN (Where Applicable)
              </label>
              <input
                id="biz-gstin"
                type="text"
                {...register('gstin')}
                placeholder="e.g. 36AABCU9603R1ZM"
                className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm font-mono uppercase text-[#10283F]"
              />
              {errors.gstin && (
                <p className="mt-1 text-xs text-red-600">{errors.gstin.message}</p>
              )}
            </div>
          </div>

          <div>
            <label htmlFor="biz-address" className="block text-xs font-semibold text-[#10283F] mb-1.5">
              Registered Business Address *
            </label>
            <input
              id="biz-address"
              type="text"
              {...register('address')}
              placeholder="Shop/Clinic number, Street, Area"
              className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm text-[#10283F]"
            />
            {errors.address && (
              <p className="mt-1 text-xs text-red-600">{errors.address.message}</p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
            <div>
              <label htmlFor="biz-state" className="block text-xs font-semibold text-[#10283F] mb-1.5">
                State *
              </label>
              <select
                id="biz-state"
                {...register('state')}
                className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-[#10283F]"
              >
                <option value="Telangana">Telangana</option>
                <option value="Andhra Pradesh">Andhra Pradesh</option>
                <option value="Other (India Expansion Waitlist)">
                  Other (India Expansion Waitlist)
                </option>
              </select>
            </div>

            <div>
              <label htmlFor="biz-district" className="block text-xs font-semibold text-[#10283F] mb-1.5">
                District *
              </label>
              <input
                id="biz-district"
                type="text"
                {...register('district')}
                placeholder="e.g. Hyderabad / Krishna"
                className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm text-[#10283F]"
              />
              {errors.district && (
                <p className="mt-1 text-xs text-red-600">{errors.district.message}</p>
              )}
            </div>

            <div>
              <label htmlFor="biz-pin" className="block text-xs font-semibold text-[#10283F] mb-1.5">
                PIN Code *
              </label>
              <input
                id="biz-pin"
                type="text"
                {...register('pinCode')}
                placeholder="500033"
                className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm tabular-nums text-[#10283F]"
              />
              {errors.pinCode && (
                <p className="mt-1 text-xs text-red-600">{errors.pinCode.message}</p>
              )}
            </div>
          </div>

          <div className="rounded-xl border border-dashed border-slate-300 bg-[#F7F9FC] p-5 space-y-3">
            <div className="flex items-start gap-3">
              <FileUp className="h-5 w-5 text-[#087F8C] shrink-0 mt-0.5" />
              <div className="flex-1">
                <label
                  htmlFor="biz-docs"
                  className="block text-xs font-semibold text-[#10283F]"
                >
                  Supporting Trade Documents (GST Certificate, Shop Establishment, or Drug/Optical License) *
                </label>
                <p className="mt-1 text-[11px] text-slate-500">
                  Accepted formats: PDF, JPG, PNG. In this Phase 1 sandbox, filename metadata is recorded for review.
                </p>
                <input
                  id="biz-docs"
                  type="file"
                  multiple
                  accept=".pdf,.jpg,.jpeg,.png"
                  onChange={handleFileChange}
                  className="mt-2.5 block w-full text-xs text-slate-600 file:mr-3 file:rounded-md file:border-0 file:bg-[#10283F] file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-white"
                />
                {attachedDocs.length > 0 && (
                  <p className="mt-2 text-xs text-[#087F8C] font-medium">
                    Attached: {attachedDocs.join(', ')}
                  </p>
                )}
                {docError && <p className="mt-1 text-xs text-red-600">{docError}</p>}
              </div>
            </div>
          </div>

          <div className="pt-2 flex flex-wrap items-center justify-between gap-4 border-t border-slate-100">
            <p className="text-xs text-slate-500">
              By submitting, you agree to our{' '}
              <Link to="/terms" className="underline text-[#10283F]">
                Terms &amp; Conditions
              </Link>
              .
            </p>
            <Button type="submit" variant="primary" size="lg" disabled={isSubmitting}>
              {isSubmitting ? 'Submitting Application...' : 'Submit Partner Application'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
