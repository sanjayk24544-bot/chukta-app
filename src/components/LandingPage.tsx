import { useState } from 'react';
import {
  ArrowRight,
  BellRing,
  Menu,
  Moon,
  ReceiptText,
  Sun,
  TrendingUp,
  X,
  Zap,
} from 'lucide-react';
import { Client, Invoice, PlanId } from '../types';
import { formatINR, formatShortDate, getInvoiceTotal } from '../utils/formatters';

interface LandingPageProps {
  invoices: Invoice[];
  clients: Client[];
  darkMode: boolean;
  onToggleTheme: () => void;
  onOpenDemo: (action?: { tab?: 'overview' | 'invoices' | 'clients'; openCreate?: boolean; openInvoiceId?: string; openReminderId?: string }) => void;
  onOpenLogin: (plan: PlanId) => void;
}

export function LandingPage({
  invoices,
  clients,
  darkMode,
  onToggleTheme,
  onOpenDemo,
  onOpenLogin,
}: LandingPageProps) {
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'yearly'>('monthly');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const clientMap = new Map(clients.map((c) => [c.id, c]));

  const earned = invoices
    .filter((inv) => inv.status === 'paid')
    .reduce((sum, inv) => sum + getInvoiceTotal(inv), 0);

  const pendingUdhar = invoices
    .filter((inv) => inv.status !== 'paid')
    .reduce((sum, inv) => sum + getInvoiceTotal(inv), 0);

  const grandTotal = earned + pendingUdhar;
  const collectionRate = grandTotal > 0 ? Math.round((earned / grandTotal) * 100) : 0;

  const featuredPending =
    invoices.find((inv) => inv.invoiceNumber === 'INV-2027-041') ||
    invoices.find((inv) => inv.status !== 'paid');

  const featuredPaid =
    invoices.find((inv) => inv.invoiceNumber === 'INV-2027-038') ||
    invoices.find((inv) => inv.status === 'paid');

  const soloPrice = billingCycle === 'monthly' ? 299 : 239;
  const agencyPrice = billingCycle === 'monthly' ? 799 : 639;

  return (
    <div className="min-h-screen flex flex-col bg-light-background text-light-on-surface dark:bg-dark-background dark:text-dark-on-surface transition-colors duration-200">
      {/* Top Site Navigation */}
      <header className="sticky top-0 z-20 bg-light-surface/95 dark:bg-dark-surface/95 backdrop-blur-sm border-b border-light-outline-variant dark:border-dark-outline-variant">
        <div className="max-w-6xl mx-auto px-5 sm:px-6 py-3.5 flex items-center justify-between gap-6">
          {/* Zone 1: Brand Wordmark */}
          <a
            href="#top"
            className="flex items-center gap-2.5 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary rounded-md"
          >
            <span className="w-9 h-9 rounded-md bg-light-primary text-light-on-primary dark:bg-dark-primary-container dark:text-dark-on-primary-container flex items-center justify-center shrink-0">
              <ReceiptText className="w-[18px] h-[18px]" aria-hidden="true" />
            </span>
            <span className="font-title font-semibold text-[16px] tracking-tight text-light-on-surface dark:text-dark-on-surface">
              Chukta
            </span>
          </a>

          {/* Zone 2: Primary Navigation */}
          <nav aria-label="Site navigation" className="hidden md:flex items-center gap-8">
            <a
              href="#features"
              className="text-[13px] font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface transition-colors whitespace-nowrap shrink-0"
            >
              Features
            </a>
            <a
              href="#pricing"
              className="text-[13px] font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface transition-colors whitespace-nowrap shrink-0"
            >
              Pricing
            </a>
            <button
              type="button"
              onClick={() => onOpenDemo({ tab: 'overview' })}
              className="text-[13px] font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Live Demo
            </button>
          </nav>

          {/* Zone 3: Actions */}
          <div className="hidden md:flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onOpenLogin('solo')}
              className="text-[13px] font-semibold text-light-on-surface dark:text-dark-on-surface px-3 py-2 rounded-md hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-low transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Sign in
            </button>
            <button
              type="button"
              onClick={() => onOpenDemo({ tab: 'overview' })}
              className="inline-flex items-center justify-center px-4 py-2 rounded-md bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary text-[13px] font-semibold transition-colors duration-150 hover:bg-light-primary-container dark:hover:bg-[#ffc6b5] whitespace-nowrap shrink-0 cursor-pointer"
            >
              Start free trial
            </button>
          </div>

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="md:hidden p-2 rounded-md text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-low"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {/* Mobile Nav Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-5 py-4 flex flex-col gap-3">
            <a
              href="#features"
              onClick={() => setMobileMenuOpen(false)}
              className="py-2 text-sm font-medium text-light-on-surface dark:text-dark-on-surface"
            >
              Features
            </a>
            <a
              href="#pricing"
              onClick={() => setMobileMenuOpen(false)}
              className="py-2 text-sm font-medium text-light-on-surface dark:text-dark-on-surface"
            >
              Pricing
            </a>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenDemo({ tab: 'overview' });
              }}
              className="py-2 text-left text-sm font-medium text-light-on-surface dark:text-dark-on-surface"
            >
              Live Demo
            </button>
            <div className="pt-2 border-t border-light-outline-variant dark:border-dark-outline-variant flex items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenLogin('solo');
                }}
                className="flex-1 py-2.5 text-center text-sm font-semibold rounded-md border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface"
              >
                Sign in
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenDemo({ tab: 'overview' });
                }}
                className="flex-1 py-2.5 text-center text-sm font-semibold rounded-md bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary"
              >
                Start free trial
              </button>
            </div>
          </div>
        )}
      </header>

      {/* Main Content */}
      <main id="top" className="flex-1">
        {/* Hero Section */}
        <section className="max-w-6xl mx-auto px-5 sm:px-6 py-12 lg:py-16 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-center">
          <div className="lg:col-span-7 flex flex-col gap-5">
            <span className="font-mono text-[12px] tracking-[0.04em] font-medium text-light-primary dark:text-dark-primary">
              GST-ready · UPI links · WhatsApp reminders
            </span>
            <h1 className="font-display font-bold text-[34px] sm:text-[42px] leading-[1.12] tracking-[-0.025em] text-light-on-surface dark:text-dark-on-surface text-balance">
              Simple billing &amp; udhar tracking built for Indian freelancers.
            </h1>
            <p className="text-[16px] leading-[1.58] text-light-on-surface-variant dark:text-dark-on-surface-variant max-w-[54ch] text-pretty">
              Stop chasing late payments in spreadsheets. Send crisp GST invoices in 30 seconds, track who owes what, and get paid faster via UPI.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => onOpenDemo({ tab: 'overview' })}
                className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-md bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary text-[14px] font-semibold transition-colors duration-150 hover:bg-light-primary-container dark:hover:bg-[#ffc6b5] whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>Open live demo</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>

              <a
                href="#pricing"
                className="inline-flex items-center justify-center px-6 py-3 rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface text-[14px] font-semibold transition-colors duration-150 hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high whitespace-nowrap shrink-0"
              >
                See pricing
              </a>
            </div>
          </div>

          {/* Product Preview Card */}
          <div className="lg:col-span-5">
            <article className="w-full p-5 sm:p-6 rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-4">
              <header className="flex items-center justify-between gap-2 pb-3 border-b border-light-outline-variant dark:border-dark-outline-variant">
                <h2 className="font-title font-semibold text-[16px] text-light-on-surface dark:text-dark-on-surface">
                  January 2027 Ledger
                </h2>
                <span className="font-mono text-[12px] font-medium text-light-secondary dark:text-dark-secondary tabular-nums">
                  {collectionRate}% collected
                </span>
              </header>

              <div className="grid grid-cols-2 gap-3">
                <div className="p-3.5 rounded-md bg-light-secondary-container dark:bg-dark-secondary-container flex flex-col gap-1">
                  <span className="text-[12px] font-semibold text-light-on-secondary-container dark:text-dark-on-secondary-container">
                    Earned
                  </span>
                  <span className="font-headline font-bold text-[22px] sm:text-[24px] leading-tight tracking-tight text-light-on-secondary-container dark:text-dark-on-secondary-container tabular-nums">
                    {formatINR(earned)}
                  </span>
                </div>
                <div className="p-3.5 rounded-md bg-light-surface-variant dark:bg-dark-surface-variant flex flex-col gap-1">
                  <span className="text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Pending udhar
                  </span>
                  <span className="font-headline font-bold text-[22px] sm:text-[24px] leading-tight tracking-tight text-light-primary dark:text-dark-primary tabular-nums">
                    {formatINR(pendingUdhar)}
                  </span>
                </div>
              </div>

              <div className="flex flex-col gap-2.5 pt-1">
                {featuredPending && (
                  <button
                    type="button"
                    onClick={() => onOpenDemo({ tab: 'overview', openInvoiceId: featuredPending.id })}
                    className="w-full text-left p-3.5 rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-low hover:bg-light-surface-container dark:hover:bg-dark-surface-container-high transition-colors flex items-center justify-between gap-3 cursor-pointer"
                  >
                    <div className="flex flex-col min-w-0">
                      <span className="text-[14px] font-semibold text-light-on-surface dark:text-dark-on-surface truncate">
                        {clientMap.get(featuredPending.clientId)?.name || 'Client'}
                      </span>
                      <span className="font-mono text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                        {featuredPending.invoiceNumber} · Due {formatShortDate(featuredPending.dueDate)}
                      </span>
                    </div>
                    <span className="font-title font-semibold text-[16px] text-light-primary dark:text-dark-primary tabular-nums shrink-0">
                      {formatINR(getInvoiceTotal(featuredPending))}
                    </span>
                  </button>
                )}

                {featuredPaid && (
                  <button
                    type="button"
                    onClick={() => onOpenDemo({ tab: 'overview', openInvoiceId: featuredPaid.id })}
                    className="w-full text-left p-3.5 rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-low hover:bg-light-surface-container dark:hover:bg-dark-surface-container-high transition-colors flex items-center justify-between gap-3 cursor-pointer"
                  >
                    <div className="flex flex-col min-w-0">
                      <span className="text-[14px] font-semibold text-light-on-surface dark:text-dark-on-surface truncate">
                        {clientMap.get(featuredPaid.clientId)?.name || 'Client'}
                      </span>
                      <span className="font-mono text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                        {featuredPaid.invoiceNumber} · Paid via {featuredPaid.paidMethod || 'UPI'}
                      </span>
                    </div>
                    <span className="font-title font-semibold text-[16px] text-light-secondary dark:text-dark-secondary tabular-nums shrink-0">
                      {formatINR(getInvoiceTotal(featuredPaid))}
                    </span>
                  </button>
                )}
              </div>
            </article>
          </div>
        </section>

        {/* Features Strip */}
        <section
          id="features"
          className="bg-light-surface-container-low dark:bg-dark-surface-container-low border-y border-light-outline-variant dark:border-dark-outline-variant"
        >
          <div className="max-w-6xl mx-auto px-5 sm:px-6 py-12 grid grid-cols-1 md:grid-cols-3 gap-5">
            <article className="p-5 rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant flex flex-col justify-between gap-4">
              <div className="flex flex-col gap-2.5">
                <Zap className="w-5 h-5 text-light-primary dark:text-dark-primary" aria-hidden="true" />
                <h2 className="font-title font-semibold text-[16px] text-light-on-surface dark:text-dark-on-surface">
                  30-second GST bills
                </h2>
                <p className="text-[14px] leading-[1.55] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Auto-calculated 18% GST, sequential invoice IDs, and instant UPI payment links.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onOpenDemo({ tab: 'invoices', openCreate: true })}
                className="self-start text-[13px] font-semibold text-light-primary dark:text-dark-primary hover:underline underline-offset-4 cursor-pointer"
              >
                Try bill builder
              </button>
            </article>

            <article className="p-5 rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant flex flex-col justify-between gap-4">
              <div className="flex flex-col gap-2.5">
                <BellRing className="w-5 h-5 text-light-primary dark:text-dark-primary" aria-hidden="true" />
                <h2 className="font-title font-semibold text-[16px] text-light-on-surface dark:text-dark-on-surface">
                  1-tap WhatsApp reminders
                </h2>
                <p className="text-[14px] leading-[1.55] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Send polite payment nudges with the bill link and UPI ID pre-filled.
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  onOpenDemo({
                    tab: 'invoices',
                    openReminderId: featuredPending?.id,
                  })
                }
                className="self-start text-[13px] font-semibold text-light-primary dark:text-dark-primary hover:underline underline-offset-4 cursor-pointer"
              >
                Preview reminder
              </button>
            </article>

            <article className="p-5 rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant flex flex-col justify-between gap-4">
              <div className="flex flex-col gap-2.5">
                <TrendingUp className="w-5 h-5 text-light-secondary dark:text-dark-secondary" aria-hidden="true" />
                <h2 className="font-title font-semibold text-[16px] text-light-on-surface dark:text-dark-on-surface">
                  Live udhar &amp; cashflow
                </h2>
                <p className="text-[14px] leading-[1.55] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  See what is earned, due this week, and overdue across every client at a glance.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onOpenDemo({ tab: 'overview' })}
                className="self-start text-[13px] font-semibold text-light-secondary dark:text-dark-secondary hover:underline underline-offset-4 cursor-pointer"
              >
                Explore ledger
              </button>
            </article>
          </div>
        </section>

        {/* Pricing Section */}
        <section id="pricing" className="max-w-4xl mx-auto px-5 sm:px-6 py-14 flex flex-col gap-8">
          <div className="flex flex-col items-center text-center gap-3">
            <h2 className="font-headline font-bold text-[26px] sm:text-[28px] tracking-[-0.02em] text-light-on-surface dark:text-dark-on-surface text-balance">
              Simple, transparent pricing
            </h2>
            <p className="text-[15px] text-light-on-surface-variant dark:text-dark-on-surface-variant max-w-md">
              Start free for your first 5 invoices. Upgrade when your studio grows.
            </p>

            {/* Billing Cadence Switch */}
            <div className="mt-2 inline-flex items-center gap-1 p-1 rounded-md bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant">
              <button
                type="button"
                onClick={() => setBillingCycle('monthly')}
                className={`px-3.5 py-1.5 text-[13px] font-semibold rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  billingCycle === 'monthly'
                    ? 'bg-light-surface-container-lowest dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface'
                    : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
                }`}
              >
                Monthly
              </button>
              <button
                type="button"
                onClick={() => setBillingCycle('yearly')}
                className={`px-3.5 py-1.5 text-[13px] font-semibold rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  billingCycle === 'yearly'
                    ? 'bg-light-surface-container-lowest dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface'
                    : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
                }`}
              >
                Yearly · Save 20%
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-stretch">
            {/* Solo Freelancer */}
            <article className="h-full p-6 rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant flex flex-col justify-between gap-6">
              <div className="flex flex-col gap-3">
                <h3 className="font-title font-semibold text-[16px] text-light-on-surface dark:text-dark-on-surface">
                  Solo Freelancer
                </h3>
                <p className="font-display font-bold text-[32px] leading-tight text-light-on-surface dark:text-dark-on-surface tabular-nums">
                  ₹{soloPrice}{' '}
                  <span className="font-body text-[13px] font-normal text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    / month
                  </span>
                </p>
                <p className="text-[14px] leading-[1.55] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Unlimited GST invoices, UPI links, and WhatsApp payment reminders.
                </p>
                <p className="text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant pt-1">
                  1 studio · Up to 25 active clients · CSV ledger export
                </p>
              </div>
              <button
                type="button"
                onClick={() => onOpenLogin('solo')}
                className="w-full inline-flex items-center justify-center px-5 py-3 rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface text-[14px] font-semibold hover:bg-light-surface-container dark:hover:bg-dark-surface-container-highest transition-colors cursor-pointer"
              >
                Choose Solo
              </button>
            </article>

            {/* Boutique Agency */}
            <article className="h-full p-6 rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container border-2 border-light-primary dark:border-dark-primary flex flex-col justify-between gap-6">
              <div className="flex flex-col gap-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-title font-semibold text-[16px] text-light-on-surface dark:text-dark-on-surface">
                    Boutique Agency
                  </h3>
                  <span className="text-[12px] font-semibold text-light-primary dark:text-dark-primary">
                    Most popular
                  </span>
                </div>
                <p className="font-display font-bold text-[32px] leading-tight text-light-primary dark:text-dark-primary tabular-nums">
                  ₹{agencyPrice}{' '}
                  <span className="font-body text-[13px] font-normal text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    / month
                  </span>
                </p>
                <p className="text-[14px] leading-[1.55] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Multi-client retainers, automated overdue alerts, and custom studio branding.
                </p>
                <p className="text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant pt-1">
                  Up to 5 team members · Unlimited clients · Custom invoice prefix
                </p>
              </div>
              <button
                type="button"
                onClick={() => onOpenLogin('agency')}
                className="w-full inline-flex items-center justify-center px-5 py-3 rounded-md bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary text-[14px] font-semibold hover:bg-light-primary-container dark:hover:bg-[#ffc6b5] transition-colors cursor-pointer"
              >
                Start 14-day free trial
              </button>
            </article>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low">
        <div className="max-w-6xl mx-auto px-5 sm:px-6 py-5 flex flex-col sm:flex-row items-center justify-between gap-4">
          <span className="text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Chukta — Built for Indian freelancers &amp; boutique studios.
          </span>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={onToggleTheme}
              className="inline-flex items-center gap-1.5 text-[12px] font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface transition-colors cursor-pointer"
              aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
            >
              {darkMode ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
              <span>{darkMode ? 'Light mode' : 'Dark mode'}</span>
            </button>
            <span className="font-mono text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
              © 2027 Chukta
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
