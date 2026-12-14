interface PolicyPageProps {
  type: 'privacy' | 'terms' | 'shipping' | 'returns';
}

const POLICIES = {
  privacy: {
    title: 'Privacy Policy',
    updated: 'December 2026',
    sections: [
      {
        heading: '1. Scope & Business Information',
        body: 'Lens Bazzar collects business registration data, trade verification documents, and optometrist credential records strictly for partner onboarding, regulatory compliance, and order fulfilment.',
      },
      {
        heading: '2. Clinical & Prescription Record Isolation',
        body: 'Patient and customer prescription records created within the Exclusive Optom Network are isolated at the clinic organisation level, protected by access logs, and never shared with external marketing parties or cached in public browser caches.',
      },
      {
        heading: '3. Retention & Access Controls',
        body: 'Authorised organisation administrators may request data review or retention adjustments through our compliance desk.',
      },
    ],
  },
  terms: {
    title: 'Terms & Conditions',
    updated: 'December 2026',
    sections: [
      {
        heading: '1. Verified B2B Eligibility',
        body: 'Wholesale pricing and purchase request workflows are restricted to approved optical retailers, clinics, and verified optometrists. Lens Bazzar reserves the right to suspend or revoke accounts whose trade credentials lapse.',
      },
      {
        heading: '2. Purchase Requests & Final Invoicing',
        body: 'Submitted purchase requests represent commercial intent subject to stock batch availability, expiry verification, and pricing confirmation prior to issuance of a finalised GST tax invoice.',
      },
      {
        heading: '3. Clinical Responsibility',
        body: 'Lens Bazzar operates strictly as a B2B distribution and practice commerce platform and does not automatically diagnose, prescribe, or recommend clinical lens substitutions.',
      },
    ],
  },
  shipping: {
    title: 'Shipping & Dispatch Policy',
    updated: 'December 2026',
    sections: [
      {
        heading: '1. Regional Service Coverage',
        body: 'Initial dispatch operations serve verified partners across Telangana and Andhra Pradesh from our Hyderabad distribution hub, with phased expansion across India.',
      },
      {
        heading: '2. Batch Verification & Packaging',
        body: 'All contact lens shipments undergo first-expiry-first-out (FEFO) batch allocation. Expired stock is blocked from allocation and dispatch.',
      },
      {
        heading: '3. Partial Fulfilment & Backorders',
        body: 'Where specific high-cylinder or specialty SKUs require manufacturer replenishment, partners are notified during order review prior to partial dispatch.',
      },
    ],
  },
  returns: {
    title: 'Return & Cancellation Policy',
    updated: 'December 2026',
    sections: [
      {
        heading: '1. Order Cancellation',
        body: 'Purchase requests in Draft, Submitted, or Under Review states may be cancelled before packing and invoice finalisation.',
      },
      {
        heading: '2. Eligible Returns & Credit Notes',
        body: 'Unopened, factory-sealed, undamaged cartons with intact batch labels and verified transit discrepancies are eligible for authorised return review and formal credit note issuance.',
      },
      {
        heading: '3. Non-Returnable Items',
        body: 'Opened sterile blister packs, tampered outer cartons, or custom-ordered specialty parameters without manufacturing defect cannot be returned.',
      },
    ],
  },
};

export function PolicyPage({ type }: PolicyPageProps) {
  const policy = POLICIES[type];

  return (
    <div className="bg-[#F7F9FC] py-12 px-4 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-3xl rounded-2xl border border-slate-200 bg-white p-8 sm:p-10 space-y-8">
        <div className="border-b border-slate-100 pb-6">
          <p className="text-xs font-semibold text-[#087F8C]">Lens Bazzar Policy · Updated {policy.updated}</p>
          <h1 className="mt-2 text-2xl sm:text-3xl font-bold text-[#10283F]">{policy.title}</h1>
        </div>

        <div className="space-y-6">
          {policy.sections.map((sec) => (
            <section key={sec.heading} className="space-y-2">
              <h2 className="text-base font-bold text-[#10283F]">{sec.heading}</h2>
              <p className="text-sm text-slate-600 leading-relaxed">{sec.body}</p>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}
