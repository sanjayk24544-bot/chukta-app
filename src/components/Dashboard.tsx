import { FormEvent, useMemo, useState } from 'react';
import {
  ArrowLeft,
  BellRing,
  Check,
  CheckCircle2,
  Download,
  FileDown,
  FileText,
  LayoutDashboard,
  Moon,
  Pencil,
  Plus,
  ReceiptText,
  RotateCcw,
  Search,
  Settings,
  Sun,
  Trash2,
  Users,
} from 'lucide-react';
import {
  Client,
  DashboardTab,
  Invoice,
  InvoiceStatus,
  StudioProfile,
} from '../types';
import {
  exportLedgerCsv,
  formatINR,
  formatShortDate,
  getInvoiceTotal,
} from '../utils/formatters';
import { downloadInvoicePdf } from '../utils/pdfGenerator';
import { ClientModal } from './ClientModal';
import { InvoiceModal } from './InvoiceModal';
import { InvoicePreviewModal } from './InvoicePreviewModal';
import { ReminderModal } from './ReminderModal';

interface DashboardProps {
  invoices: Invoice[];
  clients: Client[];
  profile: StudioProfile;
  darkMode: boolean;
  initialTab: DashboardTab;
  initialOpenCreate?: boolean;
  initialPreviewInvoiceId?: string;
  initialReminderInvoiceId?: string;
  onToggleTheme: () => void;
  onTabChange: (tab: DashboardTab) => void;
  onBackToLanding: () => void;
  onAddInvoice: (invoice: Invoice) => void;
  onMarkPaid: (invoiceId: string, method: 'UPI' | 'NEFT' | 'IMPS' | 'Cash') => void;
  onLogReminder: (invoiceId: string) => void;
  onDeleteInvoice: (invoiceId: string) => void;
  onAddClient: (client: Client) => void;
  onUpdateClient: (client: Client) => void;
  onDeleteClient: (clientId: string) => void;
  onUpdateProfile: (updates: Partial<StudioProfile>) => void;
  onResetDemoData: () => void;
}

export function Dashboard({
  invoices,
  clients,
  profile,
  darkMode,
  initialTab,
  initialOpenCreate = false,
  initialPreviewInvoiceId,
  initialReminderInvoiceId,
  onToggleTheme,
  onTabChange,
  onBackToLanding,
  onAddInvoice,
  onMarkPaid,
  onLogReminder,
  onDeleteInvoice,
  onAddClient,
  onUpdateClient,
  onDeleteClient,
  onUpdateProfile,
  onResetDemoData,
}: DashboardProps) {
  const [tab, setTabState] = useState<DashboardTab>(initialTab);
  const setTab = (next: DashboardTab) => {
    setTabState(next);
    onTabChange(next);
  };
  const [statusFilter, setStatusFilter] = useState<'all' | InvoiceStatus>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'dueDate' | 'amount'>('dueDate');

  const [createOpen, setCreateOpen] = useState(initialOpenCreate);
  const [defaultClientForInvoice, setDefaultClientForInvoice] = useState<string | undefined>(undefined);
  const [addClientOpen, setAddClientOpen] = useState(false);
  const [editingClient, setEditingClient] = useState<Client | undefined>(undefined);
  const [confirmDeleteClientId, setConfirmDeleteClientId] = useState<string | null>(null);
  const [previewInvoiceId, setPreviewInvoiceId] = useState<string | null>(
    initialPreviewInvoiceId || null
  );
  const [reminderInvoiceId, setReminderInvoiceId] = useState<string | null>(
    initialReminderInvoiceId || null
  );
  const [toast, setToast] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  // Settings form state
  const [draftProfile, setDraftProfile] = useState<StudioProfile>(profile);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2600);
  };

  const clientMap = useMemo(() => new Map(clients.map((c) => [c.id, c])), [clients]);

  // Live financial metrics
  const metrics = useMemo(() => {
    let earned = 0;
    let pending = 0;
    let overdue = 0;
    let pendingCount = 0;
    let overdueCount = 0;

    for (const inv of invoices) {
      const total = getInvoiceTotal(inv);
      if (inv.status === 'paid') {
        earned += total;
      } else if (inv.status === 'overdue') {
        overdue += total;
        overdueCount += 1;
      } else {
        pending += total;
        pendingCount += 1;
      }
    }

    const totalUdhar = pending + overdue;
    const totalBilled = earned + totalUdhar;
    const collectionRate = totalBilled > 0 ? Math.round((earned / totalBilled) * 100) : 0;

    return {
      earned,
      pending,
      overdue,
      totalUdhar,
      totalBilled,
      collectionRate,
      pendingCount,
      overdueCount,
    };
  }, [invoices]);

  // Client summary rows
  const clientStats = useMemo(() => {
    return clients
      .map((client) => {
        const clientInvoices = invoices.filter((inv) => inv.clientId === client.id);
        const billed = clientInvoices.reduce((s, inv) => s + getInvoiceTotal(inv), 0);
        const paid = clientInvoices
          .filter((inv) => inv.status === 'paid')
          .reduce((s, inv) => s + getInvoiceTotal(inv), 0);
        const udhar = billed - paid;
        return { client, invoiceCount: clientInvoices.length, billed, paid, udhar };
      })
      .sort((a, b) => b.udhar - a.udhar || b.billed - a.billed);
  }, [clients, invoices]);

  // Filtered invoices
  const filteredInvoices = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return [...invoices]
      .filter((inv) => {
        if (statusFilter !== 'all' && inv.status !== statusFilter) return false;
        if (!q) return true;
        const clientName = (clientMap.get(inv.clientId)?.name || '').toLowerCase();
        return (
          inv.invoiceNumber.toLowerCase().includes(q) ||
          clientName.includes(q) ||
          inv.items.some((i) => i.description.toLowerCase().includes(q))
        );
      })
      .sort((a, b) => {
        if (sortBy === 'amount') {
          return getInvoiceTotal(b) - getInvoiceTotal(a);
        }
        return b.dueDate.localeCompare(a.dueDate);
      });
  }, [invoices, statusFilter, searchQuery, sortBy, clientMap]);

  const previewInvoice = previewInvoiceId
    ? invoices.find((i) => i.id === previewInvoiceId) || null
    : null;
  const reminderInvoice = reminderInvoiceId
    ? invoices.find((i) => i.id === reminderInvoiceId) || null
    : null;

  const handleSaveSettings = (e: FormEvent) => {
    e.preventDefault();
    onUpdateProfile(draftProfile);
    showToast('Studio settings saved');
  };

  const navItems: Array<{ id: DashboardTab; label: string; icon: typeof LayoutDashboard }> = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'invoices', label: 'Invoices', icon: FileText },
    { id: 'clients', label: 'Clients', icon: Users },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  const renderStatusText = (status: InvoiceStatus) => {
    if (status === 'paid') {
      return (
        <span className="text-[12px] font-semibold text-light-secondary dark:text-dark-secondary">
          Paid
        </span>
      );
    }
    if (status === 'overdue') {
      return (
        <span className="text-[12px] font-semibold text-light-error dark:text-dark-error">
          Overdue
        </span>
      );
    }
    return (
      <span className="text-[12px] font-semibold text-light-primary dark:text-dark-primary">
        Pending
      </span>
    );
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-light-background text-light-on-surface dark:bg-dark-background dark:text-dark-on-surface">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-60 lg:flex-col lg:shrink-0 border-r border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low">
        <div className="p-5 flex items-center justify-between border-b border-light-outline-variant dark:border-dark-outline-variant">
          <button
            type="button"
            onClick={onBackToLanding}
            className="flex items-center gap-2.5 cursor-pointer"
          >
            <span className="w-8 h-8 rounded-md bg-light-primary text-light-on-primary dark:bg-dark-primary-container dark:text-dark-on-primary-container flex items-center justify-center">
              <ReceiptText className="w-4 h-4" aria-hidden="true" />
            </span>
            <span className="font-title font-semibold text-[16px] text-light-on-surface dark:text-dark-on-surface">
              Chukta
            </span>
          </button>
        </div>

        <nav className="flex-1 p-3 flex flex-col gap-1" aria-label="Workspace navigation">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setTab(item.id);
                  if (item.id === 'settings') setDraftProfile(profile);
                }}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-md text-[13px] font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-primary dark:text-dark-primary border border-light-outline-variant dark:border-dark-outline-variant'
                    : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container dark:hover:bg-dark-surface-container border border-transparent'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-3">
          <div className="flex flex-col gap-0.5 min-w-0">
            <span className="text-[13px] font-semibold truncate text-light-on-surface dark:text-dark-on-surface">
              {profile.studioName}
            </span>
            <span className="font-mono text-[11px] truncate text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {profile.upiId}
            </span>
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60">
            <button
              type="button"
              onClick={onBackToLanding}
              className="inline-flex items-center gap-1.5 text-[12px] font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Site</span>
            </button>

            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
              className="p-1.5 rounded-md text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container dark:hover:bg-dark-surface-container cursor-pointer"
            >
              {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="sticky top-0 z-20 bg-light-surface/95 dark:bg-dark-surface/95 backdrop-blur-sm border-b border-light-outline-variant dark:border-dark-outline-variant px-4 sm:px-6 py-3.5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={onBackToLanding}
              className="lg:hidden p-1.5 rounded-md text-light-on-surface-variant hover:bg-light-surface-container-low cursor-pointer"
              aria-label="Back to landing page"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div className="min-w-0">
              <h1 className="font-headline font-bold text-[19px] sm:text-[20px] leading-tight text-light-on-surface dark:text-dark-on-surface truncate">
                {tab === 'overview'
                  ? 'January 2027 Ledger'
                  : tab === 'invoices'
                  ? 'Invoices'
                  : tab === 'clients'
                  ? 'Clients & Udhar'
                  : 'Studio Settings'}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
              className="lg:hidden p-2 rounded-md text-light-on-surface-variant hover:bg-light-surface-container-low cursor-pointer"
            >
              {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={() => {
                setDefaultClientForInvoice(undefined);
                setCreateOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary text-[13px] font-semibold hover:bg-light-primary-container dark:hover:bg-[#ffc6b5] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>New invoice</span>
            </button>
          </div>
        </header>

        {/* Mobile Tab Strip */}
        <div className="lg:hidden flex items-center gap-1 px-4 py-2 border-b border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low overflow-x-auto">
          {navItems.map((item) => {
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setTab(item.id);
                  if (item.id === 'settings') setDraftProfile(profile);
                }}
                className={`px-3 py-1.5 rounded text-[12px] font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-primary dark:text-dark-primary'
                    : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        {/* Workspace Content */}
        <main className="flex-1 p-4 sm:p-6 max-w-6xl w-full mx-auto flex flex-col gap-6">
          {/* OVERVIEW TAB */}
          {tab === 'overview' && (
            <>
              {/* KPI Strip */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                <div className="p-4 rounded-lg bg-light-secondary-container dark:bg-dark-secondary-container flex flex-col gap-1">
                  <span className="text-[12px] font-semibold text-light-on-secondary-container dark:text-dark-on-secondary-container">
                    Earned
                  </span>
                  <span className="font-headline font-bold text-[22px] sm:text-[26px] leading-tight text-light-on-secondary-container dark:text-dark-on-secondary-container tabular-nums">
                    {formatINR(metrics.earned)}
                  </span>
                  <span className="text-[12px] text-light-on-secondary-container/80 dark:text-dark-on-secondary-container/80">
                    {invoices.filter((i) => i.status === 'paid').length} settled bills
                  </span>
                </div>

                <div className="p-4 rounded-lg bg-light-surface-variant dark:bg-dark-surface-variant flex flex-col gap-1">
                  <span className="text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Pending udhar
                  </span>
                  <span className="font-headline font-bold text-[22px] sm:text-[26px] leading-tight text-light-primary dark:text-dark-primary tabular-nums">
                    {formatINR(metrics.totalUdhar)}
                  </span>
                  <span className="text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {metrics.pendingCount + metrics.overdueCount} awaiting payment
                  </span>
                </div>

                <div className="p-4 rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-1">
                  <span className="text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Overdue
                  </span>
                  <span
                    className={`font-headline font-bold text-[22px] sm:text-[26px] leading-tight tabular-nums ${
                      metrics.overdue > 0
                        ? 'text-light-error dark:text-dark-error'
                        : 'text-light-on-surface dark:text-dark-on-surface'
                    }`}
                  >
                    {formatINR(metrics.overdue)}
                  </span>
                  <span className="text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {metrics.overdueCount} past due date
                  </span>
                </div>

                <div className="p-4 rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-1">
                  <span className="text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Collection rate
                  </span>
                  <span className="font-headline font-bold text-[22px] sm:text-[26px] leading-tight text-light-on-surface dark:text-dark-on-surface tabular-nums">
                    {metrics.collectionRate}%
                  </span>
                  <div className="mt-1 h-1.5 w-full rounded-full bg-light-surface-container dark:bg-dark-surface-container-high overflow-hidden">
                    <div
                      className="h-full bg-light-secondary dark:bg-dark-secondary transition-all duration-300"
                      style={{ width: `${metrics.collectionRate}%` }}
                    />
                  </div>
                </div>
              </div>

              {/* Action Needed / Udhar Breakdown */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                <section className="lg:col-span-8 rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant overflow-hidden flex flex-col">
                  <div className="px-5 py-4 border-b border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-between gap-3">
                    <h2 className="font-title font-semibold text-[16px] text-light-on-surface dark:text-dark-on-surface">
                      Recent ledger entries
                    </h2>
                    <button
                      type="button"
                      onClick={() => setTab('invoices')}
                      className="text-[12px] font-semibold text-light-primary dark:text-dark-primary hover:underline cursor-pointer"
                    >
                      View all ({invoices.length})
                    </button>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-light-outline-variant dark:border-dark-outline-variant text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          <th className="py-2.5 px-5 font-semibold">Client / Invoice</th>
                          <th className="py-2.5 px-3 font-semibold hidden sm:table-cell">Status</th>
                          <th className="py-2.5 px-3 font-semibold text-right">Amount</th>
                          <th className="py-2.5 px-5 font-semibold text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="text-[13px]">
                        {invoices.slice(0, 6).map((inv) => {
                          const client = clientMap.get(inv.clientId);
                          return (
                            <tr
                              key={inv.id}
                              className="border-b last:border-b-0 border-light-outline-variant/60 dark:border-dark-outline-variant/60 hover:bg-light-surface-container-low/70 dark:hover:bg-dark-surface-container-high/50 transition-colors"
                            >
                              <td className="py-3 px-5">
                                <button
                                  type="button"
                                  onClick={() => setPreviewInvoiceId(inv.id)}
                                  className="text-left cursor-pointer group"
                                >
                                  <span className="block font-semibold text-light-on-surface dark:text-dark-on-surface group-hover:text-light-primary dark:group-hover:text-dark-primary">
                                    {client?.name || 'Client'}
                                  </span>
                                  <span className="block font-mono text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                                    {inv.invoiceNumber} ·{' '}
                                    {inv.status === 'paid'
                                      ? `Paid via ${inv.paidMethod || 'UPI'}`
                                      : `Due ${formatShortDate(inv.dueDate)}`}
                                  </span>
                                </button>
                              </td>
                              <td className="py-3 px-3 hidden sm:table-cell">
                                {renderStatusText(inv.status)}
                              </td>
                              <td
                                className={`py-3 px-3 text-right font-mono font-semibold tabular-nums whitespace-nowrap ${
                                  inv.status === 'paid'
                                    ? 'text-light-secondary dark:text-dark-secondary'
                                    : inv.status === 'overdue'
                                    ? 'text-light-error dark:text-dark-error'
                                    : 'text-light-primary dark:text-dark-primary'
                                }`}
                              >
                                {formatINR(getInvoiceTotal(inv))}
                              </td>
                              <td className="py-3 px-5 text-right whitespace-nowrap">
                                <div className="inline-flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const file = downloadInvoicePdf(inv, client, profile);
                                      showToast(`Downloaded ${file}`);
                                    }}
                                    title="Download PDF"
                                    aria-label={`Download PDF for ${inv.invoiceNumber}`}
                                    className="p-1.5 rounded text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container dark:hover:bg-dark-surface-container cursor-pointer"
                                  >
                                    <FileDown className="w-3.5 h-3.5" />
                                  </button>
                                  {inv.status === 'paid' ? (
                                    <button
                                      type="button"
                                      onClick={() => setPreviewInvoiceId(inv.id)}
                                      className="text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface cursor-pointer pl-1"
                                    >
                                      Receipt
                                    </button>
                                  ) : (
                                    <>
                                      <button
                                        type="button"
                                        onClick={() => setReminderInvoiceId(inv.id)}
                                        title="Send WhatsApp reminder"
                                        aria-label={`Send WhatsApp reminder for ${inv.invoiceNumber}`}
                                        className="p-1.5 rounded text-light-primary dark:text-dark-primary hover:bg-light-surface-variant dark:hover:bg-dark-surface-variant cursor-pointer"
                                      >
                                        <BellRing className="w-3.5 h-3.5" />
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => {
                                          onMarkPaid(inv.id, 'UPI');
                                          showToast(`${inv.invoiceNumber} marked paid via UPI`);
                                        }}
                                        className="text-[12px] font-semibold text-light-secondary dark:text-dark-secondary hover:underline cursor-pointer pl-1"
                                      >
                                        Mark paid
                                      </button>
                                    </>
                                  )}
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </section>

                {/* Cashflow Mix & Pending by Client */}
                <section className="lg:col-span-4 rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-5 flex flex-col gap-5">
                  <div className="flex flex-col gap-2">
                    <h2 className="font-title font-semibold text-[16px] text-light-on-surface dark:text-dark-on-surface">
                      Cashflow split
                    </h2>
                    <div className="h-3 w-full rounded-full overflow-hidden flex bg-light-surface-container dark:bg-dark-surface-container-high">
                      {metrics.totalBilled > 0 && (
                        <>
                          <div
                            className="bg-light-secondary dark:bg-dark-secondary transition-all duration-300"
                            style={{ width: `${(metrics.earned / metrics.totalBilled) * 100}%` }}
                            title={`Earned: ${formatINR(metrics.earned)}`}
                          />
                          <div
                            className="bg-light-primary dark:bg-dark-primary transition-all duration-300"
                            style={{ width: `${(metrics.pending / metrics.totalBilled) * 100}%` }}
                            title={`Pending: ${formatINR(metrics.pending)}`}
                          />
                          <div
                            className="bg-light-error dark:bg-dark-error transition-all duration-300"
                            style={{ width: `${(metrics.overdue / metrics.totalBilled) * 100}%` }}
                            title={`Overdue: ${formatINR(metrics.overdue)}`}
                          />
                        </>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums pt-1">
                      <span>Paid: {formatINR(metrics.earned)}</span>
                      <span>Pending: {formatINR(metrics.pending)}</span>
                      <span>Overdue: {formatINR(metrics.overdue)}</span>
                    </div>
                  </div>

                  <div className="flex flex-col gap-3 pt-4 border-t border-light-outline-variant dark:border-dark-outline-variant">
                    <h3 className="text-[13px] font-semibold text-light-on-surface dark:text-dark-on-surface">
                      Top pending udhar
                    </h3>
                    {clientStats.filter((c) => c.udhar > 0).length === 0 ? (
                      <p className="text-[13px] text-light-secondary dark:text-dark-secondary">
                        All client balances are settled.
                      </p>
                    ) : (
                      clientStats
                        .filter((c) => c.udhar > 0)
                        .slice(0, 4)
                        .map(({ client, udhar }) => (
                          <div
                            key={client.id}
                            className="flex items-center justify-between gap-2 text-[13px]"
                          >
                            <span className="truncate text-light-on-surface dark:text-dark-on-surface">
                              {client.name}
                            </span>
                            <span className="font-mono font-semibold text-light-primary dark:text-dark-primary tabular-nums shrink-0">
                              {formatINR(udhar)}
                            </span>
                          </div>
                        ))
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      exportLedgerCsv(invoices, clients);
                      showToast('Ledger exported to CSV');
                    }}
                    className="mt-auto w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-md border border-light-outline-variant dark:border-dark-outline-variant text-[13px] font-semibold text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                    <span>Export ledger CSV</span>
                  </button>
                </section>
              </div>
            </>
          )}

          {/* INVOICES TAB */}
          {tab === 'invoices' && (
            <section className="flex flex-col gap-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="inline-flex items-center gap-1 p-1 rounded-md bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant self-start">
                  {(['all', 'pending', 'overdue', 'paid'] as const).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setStatusFilter(st)}
                      className={`px-3 py-1.5 rounded text-[12px] font-semibold capitalize transition-colors cursor-pointer ${
                        statusFilter === st
                          ? 'bg-light-surface-container-lowest dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface'
                          : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative flex-1 sm:w-56">
                    <Search className="w-4 h-4 text-light-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="search"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search invoice or client"
                      className="w-full pl-9 pr-3 py-2 rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-[13px] text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:ring-2 focus:ring-light-primary/40"
                    />
                  </div>
                  <select
                    aria-label="Sort invoices"
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as 'dueDate' | 'amount')}
                    className="px-3 py-2 rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-[13px] font-medium text-light-on-surface dark:text-dark-on-surface"
                  >
                    <option value="dueDate">Sort: Due date</option>
                    <option value="amount">Sort: Amount</option>
                  </select>
                </div>
              </div>

              <div className="rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant overflow-hidden">
                {filteredInvoices.length === 0 ? (
                  <div className="p-10 text-center flex flex-col items-center gap-3">
                    <p className="text-[14px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      No invoices match this filter.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setStatusFilter('all');
                        setSearchQuery('');
                      }}
                      className="text-[13px] font-semibold text-light-primary dark:text-dark-primary hover:underline cursor-pointer"
                    >
                      Clear filters
                    </button>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-light-outline-variant dark:border-dark-outline-variant text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          <th className="py-3 px-5 font-semibold">Invoice</th>
                          <th className="py-3 px-3 font-semibold">Client</th>
                          <th className="py-3 px-3 font-semibold hidden md:table-cell">Due date</th>
                          <th className="py-3 px-3 font-semibold">Status</th>
                          <th className="py-3 px-3 font-semibold text-right">Amount</th>
                          <th className="py-3 px-5 font-semibold text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="text-[13px] tabular-nums">
                        {filteredInvoices.map((inv) => {
                          const client = clientMap.get(inv.clientId);
                          return (
                            <tr
                              key={inv.id}
                              className="border-b last:border-b-0 border-light-outline-variant/60 dark:border-dark-outline-variant/60 hover:bg-light-surface-container-low/70 dark:hover:bg-dark-surface-container-high/50"
                            >
                              <td className="py-3 px-5 font-mono font-semibold text-light-on-surface dark:text-dark-on-surface whitespace-nowrap">
                                <button
                                  type="button"
                                  onClick={() => setPreviewInvoiceId(inv.id)}
                                  className="hover:text-light-primary dark:hover:text-dark-primary cursor-pointer"
                                >
                                  {inv.invoiceNumber}
                                </button>
                              </td>
                              <td className="py-3 px-3 text-light-on-surface dark:text-dark-on-surface font-medium">
                                {client?.name || 'Client'}
                              </td>
                              <td className="py-3 px-3 hidden md:table-cell font-mono text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                                {formatShortDate(inv.dueDate)}
                              </td>
                              <td className="py-3 px-3">{renderStatusText(inv.status)}</td>
                              <td className="py-3 px-3 text-right font-mono font-semibold whitespace-nowrap">
                                {formatINR(getInvoiceTotal(inv))}
                              </td>
                              <td className="py-3 px-5 text-right whitespace-nowrap">
                                <div className="inline-flex items-center gap-2.5">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const file = downloadInvoicePdf(inv, client, profile);
                                      showToast(`Downloaded ${file}`);
                                    }}
                                    className="inline-flex items-center gap-1 text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface cursor-pointer"
                                  >
                                    <FileDown className="w-3.5 h-3.5" />
                                    <span>PDF</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setPreviewInvoiceId(inv.id)}
                                    className="text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface cursor-pointer"
                                  >
                                    Open
                                  </button>
                                  {inv.status !== 'paid' && (
                                    <>
                                      <button
                                        type="button"
                                        onClick={() => setReminderInvoiceId(inv.id)}
                                        className="text-[12px] font-semibold text-light-primary dark:text-dark-primary hover:underline cursor-pointer"
                                      >
                                        Remind
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => {
                                          onMarkPaid(inv.id, 'UPI');
                                          showToast(`${inv.invoiceNumber} marked paid`);
                                        }}
                                        className="text-[12px] font-semibold text-light-secondary dark:text-dark-secondary hover:underline cursor-pointer"
                                      >
                                        Settle
                                      </button>
                                    </>
                                  )}
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </section>
          )}

          {/* CLIENTS TAB */}
          {tab === 'clients' && (
            <section className="flex flex-col gap-4">
              <div className="flex items-center justify-between gap-3">
                <p className="text-[14px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {clients.length} active clients · Total pending udhar{' '}
                  <span className="font-mono font-semibold text-light-primary dark:text-dark-primary tabular-nums">
                    {formatINR(metrics.totalUdhar)}
                  </span>
                </p>
                <button
                  type="button"
                  onClick={() => setAddClientOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-[13px] font-semibold text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add client</span>
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {clientStats.map(({ client, invoiceCount, billed, udhar }) => (
                  <article
                    key={client.id}
                    className="p-5 rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant flex flex-col justify-between gap-4"
                  >
                    <div className="flex flex-col gap-1">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="font-title font-semibold text-[16px] text-light-on-surface dark:text-dark-on-surface">
                          {client.name}
                        </h3>
                        <div className="inline-flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingClient(client);
                              setAddClientOpen(true);
                            }}
                            aria-label={`Edit ${client.name}`}
                            className="p-1.5 rounded text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          {confirmDeleteClientId !== client.id ? (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteClientId(client.id)}
                              aria-label={`Delete ${client.name}`}
                              className="p-1.5 rounded text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-error dark:hover:text-dark-error cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                onDeleteClient(client.id);
                                setConfirmDeleteClientId(null);
                                showToast(`Removed ${client.name}`);
                              }}
                              className="px-2 py-0.5 rounded bg-light-error text-white text-[11px] font-semibold cursor-pointer"
                            >
                              Remove
                            </button>
                          )}
                        </div>
                      </div>
                      <p className="text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {client.contactPerson} · {client.city}
                      </p>
                      <p className="font-mono text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {client.phone}
                      </p>
                      {client.gstin && (
                        <p className="font-mono text-[11px] text-light-on-surface-variant/80 dark:text-dark-on-surface-variant/80">
                          GSTIN: {client.gstin}
                        </p>
                      )}
                    </div>

                    <div className="pt-3 border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60 flex items-end justify-between gap-2 tabular-nums">
                      <div>
                        <span className="block text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          Udhar balance
                        </span>
                        <span
                          className={`font-title font-bold text-[18px] ${
                            udhar > 0
                              ? 'text-light-primary dark:text-dark-primary'
                              : 'text-light-secondary dark:text-dark-secondary'
                          }`}
                        >
                          {udhar > 0 ? formatINR(udhar) : 'Settled'}
                        </span>
                      </div>
                      <div className="flex items-center gap-3">
                        {invoiceCount > 0 && (
                          <button
                            type="button"
                            onClick={() => {
                              setSearchQuery(client.name);
                              setStatusFilter('all');
                              setTab('invoices');
                            }}
                            className="text-[12px] font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface cursor-pointer"
                          >
                            Bills ({invoiceCount})
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            setDefaultClientForInvoice(client.id);
                            setCreateOpen(true);
                          }}
                          className="text-[12px] font-semibold text-light-primary dark:text-dark-primary hover:underline cursor-pointer"
                        >
                          + Bill
                        </button>
                      </div>
                    </div>
                    <p className="sr-only">Total billed {formatINR(billed)}</p>
                  </article>
                ))}
              </div>
            </section>
          )}

          {/* SETTINGS TAB */}
          {tab === 'settings' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <form
                onSubmit={handleSaveSettings}
                className="lg:col-span-8 p-6 rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-4"
              >
                <h2 className="font-title font-semibold text-[16px] text-light-on-surface dark:text-dark-on-surface">
                  Studio billing profile
                </h2>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <label className="flex flex-col gap-1">
                    <span className="text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      Studio name
                    </span>
                    <input
                      type="text"
                      value={draftProfile.studioName}
                      onChange={(e) => setDraftProfile({ ...draftProfile, studioName: e.target.value })}
                      className="px-3 py-2 rounded-md bg-light-background dark:bg-dark-background border border-light-outline-variant dark:border-dark-outline-variant text-[14px]"
                    />
                  </label>
                  <label className="flex flex-col gap-1">
                    <span className="text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      Owner name
                    </span>
                    <input
                      type="text"
                      value={draftProfile.ownerName}
                      onChange={(e) => setDraftProfile({ ...draftProfile, ownerName: e.target.value })}
                      className="px-3 py-2 rounded-md bg-light-background dark:bg-dark-background border border-light-outline-variant dark:border-dark-outline-variant text-[14px]"
                    />
                  </label>
                  <label className="flex flex-col gap-1">
                    <span className="text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      UPI ID
                    </span>
                    <input
                      type="text"
                      value={draftProfile.upiId}
                      onChange={(e) => setDraftProfile({ ...draftProfile, upiId: e.target.value })}
                      className="px-3 py-2 rounded-md bg-light-background dark:bg-dark-background border border-light-outline-variant dark:border-dark-outline-variant text-[14px] font-mono"
                    />
                  </label>
                  <label className="flex flex-col gap-1">
                    <span className="text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      GSTIN
                    </span>
                    <input
                      type="text"
                      value={draftProfile.gstin}
                      onChange={(e) => setDraftProfile({ ...draftProfile, gstin: e.target.value.toUpperCase() })}
                      className="px-3 py-2 rounded-md bg-light-background dark:bg-dark-background border border-light-outline-variant dark:border-dark-outline-variant text-[14px] font-mono uppercase"
                    />
                  </label>
                  <label className="flex flex-col gap-1">
                    <span className="text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      Invoice prefix
                    </span>
                    <input
                      type="text"
                      value={draftProfile.invoicePrefix}
                      onChange={(e) => setDraftProfile({ ...draftProfile, invoicePrefix: e.target.value })}
                      className="px-3 py-2 rounded-md bg-light-background dark:bg-dark-background border border-light-outline-variant dark:border-dark-outline-variant text-[14px] font-mono"
                    />
                  </label>
                  <label className="flex flex-col gap-1">
                    <span className="text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      Work email
                    </span>
                    <input
                      type="email"
                      value={draftProfile.email}
                      onChange={(e) => setDraftProfile({ ...draftProfile, email: e.target.value })}
                      className="px-3 py-2 rounded-md bg-light-background dark:bg-dark-background border border-light-outline-variant dark:border-dark-outline-variant text-[14px]"
                    />
                  </label>
                </div>

                <label className="flex flex-col gap-1">
                  <span className="text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Studio address
                  </span>
                  <input
                    type="text"
                    value={draftProfile.address}
                    onChange={(e) => setDraftProfile({ ...draftProfile, address: e.target.value })}
                    className="px-3 py-2 rounded-md bg-light-background dark:bg-dark-background border border-light-outline-variant dark:border-dark-outline-variant text-[14px]"
                  />
                </label>

                <div className="pt-2 flex justify-end">
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-md bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary text-[13px] font-semibold hover:bg-light-primary-container cursor-pointer"
                  >
                    <Check className="w-4 h-4" />
                    <span>Save changes</span>
                  </button>
                </div>
              </form>

              <div className="lg:col-span-4 flex flex-col gap-4">
                <div className="p-5 rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-3">
                  <h3 className="font-title font-semibold text-[15px]">Appearance &amp; Data</h3>
                  <button
                    type="button"
                    onClick={onToggleTheme}
                    className="w-full inline-flex items-center justify-between px-3.5 py-2.5 rounded-md border border-light-outline-variant dark:border-dark-outline-variant text-[13px] font-semibold cursor-pointer"
                  >
                    <span>Theme</span>
                    <span className="inline-flex items-center gap-1.5 text-light-primary dark:text-dark-primary">
                      {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
                      <span>{darkMode ? 'Dark' : 'Light'}</span>
                    </span>
                  </button>

                  {!confirmReset ? (
                    <button
                      type="button"
                      onClick={() => setConfirmReset(true)}
                      className="w-full inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-md border border-light-outline-variant dark:border-dark-outline-variant text-[13px] font-semibold text-light-error dark:text-dark-error hover:bg-light-error-container/40 cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Reset sample ledger</span>
                    </button>
                  ) : (
                    <div className="flex items-center justify-between gap-2 pt-1">
                      <span className="text-[12px] text-light-error dark:text-dark-error font-medium">
                        Restore seed data?
                      </span>
                      <div className="flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            onResetDemoData();
                            setConfirmReset(false);
                            showToast('Sample ledger restored');
                          }}
                          className="px-2.5 py-1 rounded bg-light-error text-white text-[12px] font-semibold cursor-pointer"
                        >
                          Reset
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmReset(false)}
                          className="px-2.5 py-1 rounded border border-light-outline-variant text-[12px] font-semibold cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Toast Feedback */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-50 inline-flex items-center gap-2 px-4 py-2.5 rounded-md bg-light-inverse-surface text-light-inverse-on-surface dark:bg-dark-inverse-surface dark:text-dark-inverse-on-surface text-[13px] font-medium shadow-lg"
        >
          <CheckCircle2 className="w-4 h-4 text-light-secondary-container dark:text-dark-secondary" />
          <span>{toast}</span>
        </div>
      )}

      {/* Modals */}
      {createOpen && (
        <InvoiceModal
          clients={clients}
          invoices={invoices}
          profile={profile}
          defaultClientId={defaultClientForInvoice}
          onClose={() => setCreateOpen(false)}
          onSave={(inv) => {
            onAddInvoice(inv);
            setCreateOpen(false);
            setPreviewInvoiceId(inv.id);
            showToast(`Issued ${inv.invoiceNumber}`);
          }}
          onRequestAddClient={() => setAddClientOpen(true)}
        />
      )}

      {addClientOpen && (
        <ClientModal
          initialClient={editingClient}
          onClose={() => {
            setAddClientOpen(false);
            setEditingClient(undefined);
          }}
          onSave={(client) => {
            if (editingClient) {
              onUpdateClient(client);
              showToast(`Updated ${client.name}`);
            } else {
              onAddClient(client);
              setDefaultClientForInvoice(client.id);
              showToast(`Added ${client.name}`);
            }
            setAddClientOpen(false);
            setEditingClient(undefined);
          }}
        />
      )}

      {previewInvoice && (
        <InvoicePreviewModal
          invoice={previewInvoice}
          client={clientMap.get(previewInvoice.clientId)}
          profile={profile}
          onClose={() => setPreviewInvoiceId(null)}
          onMarkPaid={(id, method) => {
            onMarkPaid(id, method);
            showToast(`${previewInvoice.invoiceNumber} marked paid via ${method}`);
          }}
          onOpenReminder={(id) => {
            setPreviewInvoiceId(null);
            setReminderInvoiceId(id);
          }}
          onDelete={(id) => {
            onDeleteInvoice(id);
            setPreviewInvoiceId(null);
            showToast('Invoice deleted');
          }}
        />
      )}

      {reminderInvoice && clientMap.get(reminderInvoice.clientId) && (
        <ReminderModal
          invoice={reminderInvoice}
          client={clientMap.get(reminderInvoice.clientId)!}
          profile={profile}
          onClose={() => setReminderInvoiceId(null)}
          onMarkSent={(id) => {
            onLogReminder(id);
            setReminderInvoiceId(null);
            showToast('WhatsApp reminder logged');
          }}
        />
      )}
    </div>
  );
}
