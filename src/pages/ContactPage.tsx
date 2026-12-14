import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { CheckCircle2, Mail, MapPin, Phone } from 'lucide-react';
import { api } from '../lib/api';
import { Button } from '../components/ui/Button';
import { useStore } from '../context/StoreContext';

const contactFormSchema = z.object({
  name: z.string().min(2, 'Full name is required'),
  email: z.string().email('Valid email is required'),
  phone: z.string().min(8, 'Phone number is required'),
  subject: z.string().min(3, 'Subject is required'),
  message: z.string().min(10, 'Message must be at least 10 characters'),
});

type ContactFormValues = z.infer<typeof contactFormSchema>;

export function ContactPage() {
  const { showToast } = useStore();
  const [submittedId, setSubmittedId] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ContactFormValues>({
    resolver: zodResolver(contactFormSchema),
  });

  const onSubmit = async (values: ContactFormValues) => {
    try {
      const res = await api.submitContactInquiry(values);
      setSubmittedId(res.inquiry.id);
      showToast({
        title: 'Inquiry sent',
        description: res.message,
        tone: 'success',
      });
    } catch (err) {
      showToast({
        title: 'Unable to send message',
        description: err instanceof Error ? err.message : 'Please review your inputs.',
        tone: 'error',
      });
    }
  };

  return (
    <div className="bg-[#F7F9FC] py-12 px-4 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-5 space-y-6">
          <div>
            <p className="text-xs font-semibold text-[#087F8C]">Regional Operations Desk</p>
            <h1 className="mt-2 text-2xl sm:text-3xl font-bold text-[#10283F]">Contact Us</h1>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              Reach our partner onboarding, dispatch, and Optom Network coordination desk for Telangana and Andhra Pradesh.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4 text-xs text-slate-600">
            <div className="flex items-start gap-3">
              <MapPin className="h-4 w-4 text-[#087F8C] shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-[#10283F]">Hyderabad Regional Hub</p>
                <p className="mt-0.5">Telangana &amp; Andhra Pradesh Distribution Operations, Hyderabad</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Mail className="h-4 w-4 text-[#087F8C] shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-[#10283F]">Onboarding &amp; Trade Desk</p>
                <p className="mt-0.5">desk@lensbazzar.example (Demo Contact)</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Phone className="h-4 w-4 text-[#087F8C] shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-[#10283F]">Business Hours</p>
                <p className="mt-0.5">Monday – Saturday · 09:30 to 18:30 IST</p>
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7">
          {submittedId ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center space-y-3">
              <CheckCircle2 className="h-10 w-10 text-[#087F8C] mx-auto" />
              <h2 className="text-xl font-bold text-[#10283F]">Inquiry Received</h2>
              <p className="text-sm text-slate-600">
                Reference ID: <strong className="font-mono text-[#10283F]">{submittedId}</strong>. Our regional team will respond within one business day.
              </p>
            </div>
          ) : (
            <form
              onSubmit={handleSubmit(onSubmit)}
              noValidate
              className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 space-y-5"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="cnt-name" className="block text-xs font-semibold text-[#10283F] mb-1">
                    Full Name *
                  </label>
                  <input
                    id="cnt-name"
                    type="text"
                    {...register('name')}
                    className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm"
                  />
                  {errors.name && <p className="mt-1 text-xs text-red-600">{errors.name.message}</p>}
                </div>

                <div>
                  <label htmlFor="cnt-phone" className="block text-xs font-semibold text-[#10283F] mb-1">
                    Phone / Mobile *
                  </label>
                  <input
                    id="cnt-phone"
                    type="tel"
                    {...register('phone')}
                    className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm"
                  />
                  {errors.phone && <p className="mt-1 text-xs text-red-600">{errors.phone.message}</p>}
                </div>
              </div>

              <div>
                <label htmlFor="cnt-email" className="block text-xs font-semibold text-[#10283F] mb-1">
                  Email Address *
                </label>
                <input
                  id="cnt-email"
                  type="email"
                  {...register('email')}
                  className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm"
                />
                {errors.email && <p className="mt-1 text-xs text-red-600">{errors.email.message}</p>}
              </div>

              <div>
                <label htmlFor="cnt-subject" className="block text-xs font-semibold text-[#10283F] mb-1">
                  Subject *
                </label>
                <input
                  id="cnt-subject"
                  type="text"
                  {...register('subject')}
                  placeholder="Territory onboarding, order inquiry, or Optom Network"
                  className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm"
                />
                {errors.subject && (
                  <p className="mt-1 text-xs text-red-600">{errors.subject.message}</p>
                )}
              </div>

              <div>
                <label htmlFor="cnt-msg" className="block text-xs font-semibold text-[#10283F] mb-1">
                  Message *
                </label>
                <textarea
                  id="cnt-msg"
                  rows={4}
                  {...register('message')}
                  className="w-full rounded-lg border border-slate-300 p-3 text-sm"
                />
                {errors.message && (
                  <p className="mt-1 text-xs text-red-600">{errors.message.message}</p>
                )}
              </div>

              <div className="flex justify-end">
                <Button type="submit" variant="primary" size="lg" disabled={isSubmitting}>
                  {isSubmitting ? 'Sending...' : 'Send Inquiry'}
                </Button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
