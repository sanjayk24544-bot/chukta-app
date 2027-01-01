import { useState, FormEvent } from 'react';
import { ArrowLeft, ArrowRight, ReceiptText } from 'lucide-react';
import { PlanId, StudioProfile } from '../types';

interface WelcomeLoginProps {
  selectedPlan: PlanId;
  profile: StudioProfile;
  onBack: () => void;
  onComplete: (updates: Partial<StudioProfile>) => void;
}

export function WelcomeLogin({
  selectedPlan,
  profile,
  onBack,
  onComplete,
}: WelcomeLoginProps) {
  const [plan, setPlan] = useState<PlanId>(selectedPlan);
  const [ownerName, setOwnerName] = useState(profile.ownerName);
  const [studioName, setStudioName] = useState(profile.studioName);
  const [email, setEmail] = useState(profile.email);
  const [upiId, setUpiId] = useState(profile.upiId);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmedName = ownerName.trim();
    const trimmedStudio = studioName.trim();
    const trimmedEmail = email.trim();
    const trimmedUpi = upiId.trim();

    if (!trimmedName || !trimmedStudio) {
      setError('Please enter both your name and studio name.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError('Please enter a valid email address.');
      return;
    }
    if (!trimmedUpi.includes('@')) {
      setError('Please enter a valid UPI ID (for example, name@okaxis).');
      return;
    }

    setError(null);
    onComplete({
      ownerName: trimmedName,
      studioName: trimmedStudio,
      email: trimmedEmail,
      upiId: trimmedUpi,
      plan,
      signedIn: true,
    });
  };

  return (
    <div className="min-h-screen flex flex-col bg-light-background text-light-on-surface dark:bg-dark-background dark:text-dark-on-surface">
      <header className="border-b border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface">
        <div className="max-w-5xl mx-auto px-5 sm:px-6 py-4 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-2 text-[13px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Chukta</span>
          </button>

          <div className="flex items-center gap-2">
            <span className="w-8 h-8 rounded-md bg-light-primary text-light-on-primary dark:bg-dark-primary-container dark:text-dark-on-primary-container flex items-center justify-center">
              <ReceiptText className="w-4 h-4" aria-hidden="true" />
            </span>
            <span className="font-title font-semibold text-[15px]">Chukta</span>
          </div>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-5 py-10">
        <div className="w-full max-w-md rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-6 sm:p-8 flex flex-col gap-6">
          <div className="flex flex-col gap-1.5">
            <h1 className="font-headline font-bold text-[24px] tracking-[-0.02em] text-light-on-surface dark:text-dark-on-surface">
              Set up your studio ledger
            </h1>
            <p className="text-[14px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Pre-fills your GST invoices and UPI payment links. Saved locally in this browser.
            </p>
          </div>

          {/* Plan Selector */}
          <div className="grid grid-cols-2 gap-2 p-1 rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant">
            <button
              type="button"
              onClick={() => setPlan('solo')}
              className={`py-2 px-3 rounded text-left transition-colors cursor-pointer ${
                plan === 'solo'
                  ? 'bg-light-surface-container-lowest dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface'
                  : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
              }`}
            >
              <span className="block text-[13px] font-semibold">Solo</span>
              <span className="block font-mono text-[11px] tabular-nums">₹299 / mo</span>
            </button>
            <button
              type="button"
              onClick={() => setPlan('agency')}
              className={`py-2 px-3 rounded text-left transition-colors cursor-pointer ${
                plan === 'agency'
                  ? 'bg-light-surface-container-lowest dark:bg-dark-surface-container-high text-light-primary dark:text-dark-primary'
                  : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
              }`}
            >
              <span className="block text-[13px] font-semibold">Boutique Agency</span>
              <span className="block font-mono text-[11px] tabular-nums">₹799 / mo</span>
            </button>
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
            <label className="flex flex-col gap-1.5">
              <span className="text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Your name
              </span>
              <input
                type="text"
                value={ownerName}
                onChange={(e) => setOwnerName(e.target.value)}
                placeholder="Aarav Kulkarni"
                className="w-full px-3.5 py-2.5 rounded-md bg-light-background dark:bg-dark-background border border-light-outline-variant dark:border-dark-outline-variant text-[14px] text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:ring-2 focus:ring-light-primary/40 dark:focus:ring-dark-primary/40"
              />
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Studio or freelance name
              </span>
              <input
                type="text"
                value={studioName}
                onChange={(e) => setStudioName(e.target.value)}
                placeholder="Aarav Design Works"
                className="w-full px-3.5 py-2.5 rounded-md bg-light-background dark:bg-dark-background border border-light-outline-variant dark:border-dark-outline-variant text-[14px] text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:ring-2 focus:ring-light-primary/40 dark:focus:ring-dark-primary/40"
              />
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Work email
              </span>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="aarav@designworks.in"
                className="w-full px-3.5 py-2.5 rounded-md bg-light-background dark:bg-dark-background border border-light-outline-variant dark:border-dark-outline-variant text-[14px] text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:ring-2 focus:ring-light-primary/40 dark:focus:ring-dark-primary/40"
              />
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
                UPI ID for collecting payments
              </span>
              <input
                type="text"
                value={upiId}
                onChange={(e) => setUpiId(e.target.value)}
                placeholder="name@okaxis"
                className="w-full px-3.5 py-2.5 rounded-md bg-light-background dark:bg-dark-background border border-light-outline-variant dark:border-dark-outline-variant text-[14px] font-mono text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:ring-2 focus:ring-light-primary/40 dark:focus:ring-dark-primary/40"
              />
            </label>

            {error && (
              <p className="text-[13px] font-medium text-light-error dark:text-dark-error bg-light-error-container/60 dark:bg-dark-error-container/50 px-3 py-2 rounded-md">
                {error}
              </p>
            )}

            <button
              type="submit"
              className="mt-1 w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-md bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary text-[14px] font-semibold hover:bg-light-primary-container dark:hover:bg-[#ffc6b5] transition-colors cursor-pointer"
            >
              <span>Open ledger dashboard</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <button
            type="button"
            onClick={() => onComplete({ plan, signedIn: true })}
            className="text-center text-[13px] font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface underline underline-offset-4 cursor-pointer"
          >
            Continue directly with sample ledger
          </button>
        </div>
      </main>
    </div>
  );
}
