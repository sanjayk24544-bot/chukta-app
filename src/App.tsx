import { useEffect, useState } from 'react';
import { LandingPage } from './components/LandingPage';
import { WelcomeLogin } from './components/WelcomeLogin';
import { Dashboard } from './components/Dashboard';
import { SEED_CLIENTS, SEED_INVOICES, SEED_STUDIO } from './data/seedData';
import { AppView, Client, DashboardTab, Invoice, PlanId, StudioProfile } from './types';

const STORAGE_KEYS = {
  invoices: 'chukta_invoices_v1',
  clients: 'chukta_clients_v1',
  profile: 'chukta_profile_v1',
  theme: 'chukta_theme_v1',
};

function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function parseRouteHash(): { view: AppView; tab: DashboardTab; plan: PlanId } {
  try {
    const raw = window.location.hash.replace(/^#\/?/, '').trim();
    if (!raw) return { view: 'landing', tab: 'overview', plan: 'agency' };

    const [pathPart, queryPart] = raw.split('?');
    const segments = pathPart.split('/').filter(Boolean);
    const params = new URLSearchParams(queryPart || '');
    const planParam: PlanId = params.get('plan') === 'solo' ? 'solo' : 'agency';

    if (segments[0] === 'login') {
      return { view: 'login', tab: 'overview', plan: planParam };
    }
    if (segments[0] === 'dashboard') {
      const candidate = segments[1] as DashboardTab | undefined;
      const validTab: DashboardTab =
        candidate === 'invoices' || candidate === 'clients' || candidate === 'settings'
          ? candidate
          : 'overview';
      return { view: 'dashboard', tab: validTab, plan: planParam };
    }
  } catch {
    // Fallback to landing
  }
  return { view: 'landing', tab: 'overview', plan: 'agency' };
}

function writeRouteHash(view: AppView, tab: DashboardTab, plan: PlanId) {
  let target = '#/';
  if (view === 'login') {
    target = `#/login?plan=${plan}`;
  } else if (view === 'dashboard') {
    target = `#/dashboard/${tab}`;
  }
  if (window.location.hash !== target) {
    window.location.hash = target;
  }
}

export default function App() {
  const initialRoute = parseRouteHash();
  const [view, setView] = useState<AppView>(initialRoute.view);
  const [selectedPlan, setSelectedPlan] = useState<PlanId>(initialRoute.plan);
  const [demoIntent, setDemoIntent] = useState<{
    tab: DashboardTab;
    openCreate?: boolean;
    openInvoiceId?: string;
    openReminderId?: string;
    navKey: number;
  }>({ tab: initialRoute.tab, navKey: 0 });

  const [invoices, setInvoices] = useState<Invoice[]>(() =>
    loadJson(STORAGE_KEYS.invoices, SEED_INVOICES)
  );
  const [clients, setClients] = useState<Client[]>(() =>
    loadJson(STORAGE_KEYS.clients, SEED_CLIENTS)
  );
  const [profile, setProfile] = useState<StudioProfile>(() =>
    loadJson(STORAGE_KEYS.profile, SEED_STUDIO)
  );
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem(STORAGE_KEYS.theme) === 'dark';
    } catch {
      return false;
    }
  });

  // Keep view/tab synced with URL hash for refresh and browser back/forward
  useEffect(() => {
    const onHashChange = () => {
      const next = parseRouteHash();
      setView(next.view);
      setSelectedPlan(next.plan);
      setDemoIntent((prev) => ({
        tab: next.tab,
        navKey: prev.navKey + 1,
      }));
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      window.localStorage.setItem(STORAGE_KEYS.theme, darkMode ? 'dark' : 'light');
    } catch {
      // Ignore storage errors
    }
  }, [darkMode]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.invoices, JSON.stringify(invoices));
    } catch {
      // Ignore storage errors
    }
  }, [invoices]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.clients, JSON.stringify(clients));
    } catch {
      // Ignore storage errors
    }
  }, [clients]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.profile, JSON.stringify(profile));
    } catch {
      // Ignore storage errors
    }
  }, [profile]);

  const handleOpenDemo = (action?: {
    tab?: 'overview' | 'invoices' | 'clients';
    openCreate?: boolean;
    openInvoiceId?: string;
    openReminderId?: string;
  }) => {
    const nextTab = action?.tab || 'overview';
    setDemoIntent((prev) => ({
      tab: nextTab,
      openCreate: action?.openCreate,
      openInvoiceId: action?.openInvoiceId,
      openReminderId: action?.openReminderId,
      navKey: prev.navKey + 1,
    }));
    setView('dashboard');
    writeRouteHash('dashboard', nextTab, selectedPlan);
    window.scrollTo({ top: 0 });
  };

  const handleOpenLogin = (plan: PlanId) => {
    setSelectedPlan(plan);
    setView('login');
    writeRouteHash('login', 'overview', plan);
    window.scrollTo({ top: 0 });
  };

  const handleBackToLanding = () => {
    setView('landing');
    writeRouteHash('landing', 'overview', selectedPlan);
    window.scrollTo({ top: 0 });
  };

  const handleDashboardTabChange = (nextTab: DashboardTab) => {
    setDemoIntent((prev) => ({ ...prev, tab: nextTab }));
    writeRouteHash('dashboard', nextTab, selectedPlan);
  };

  const handleAddInvoice = (invoice: Invoice) => {
    setInvoices((prev) => [invoice, ...prev]);
  };

  const handleMarkPaid = (invoiceId: string, method: 'UPI' | 'NEFT' | 'IMPS' | 'Cash') => {
    const today = new Date().toISOString().slice(0, 10);
    setInvoices((prev) =>
      prev.map((inv) =>
        inv.id === invoiceId
          ? { ...inv, status: 'paid', paidDate: today, paidMethod: method }
          : inv
      )
    );
  };

  const handleLogReminder = (invoiceId: string) => {
    const today = new Date().toISOString().slice(0, 10);
    setInvoices((prev) =>
      prev.map((inv) =>
        inv.id === invoiceId
          ? { ...inv, reminderCount: inv.reminderCount + 1, lastReminderAt: today }
          : inv
      )
    );
  };

  const handleDeleteInvoice = (invoiceId: string) => {
    setInvoices((prev) => prev.filter((inv) => inv.id !== invoiceId));
  };

  const handleAddClient = (client: Client) => {
    setClients((prev) => [client, ...prev]);
  };

  const handleUpdateClient = (updated: Client) => {
    setClients((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
  };

  const handleDeleteClient = (clientId: string) => {
    setClients((prev) => prev.filter((c) => c.id !== clientId));
  };

  const handleUpdateProfile = (updates: Partial<StudioProfile>) => {
    setProfile((prev) => ({ ...prev, ...updates }));
  };

  const handleResetDemoData = () => {
    setInvoices(SEED_INVOICES);
    setClients(SEED_CLIENTS);
    setProfile(SEED_STUDIO);
  };

  if (view === 'login') {
    return (
      <WelcomeLogin
        selectedPlan={selectedPlan}
        profile={profile}
        onBack={handleBackToLanding}
        onComplete={(updates) => {
          handleUpdateProfile(updates);
          setDemoIntent((prev) => ({ tab: 'overview', navKey: prev.navKey + 1 }));
          setView('dashboard');
          writeRouteHash('dashboard', 'overview', updates.plan || selectedPlan);
          window.scrollTo({ top: 0 });
        }}
      />
    );
  }

  if (view === 'dashboard') {
    return (
      <Dashboard
        key={demoIntent.navKey}
        invoices={invoices}
        clients={clients}
        profile={profile}
        darkMode={darkMode}
        initialTab={demoIntent.tab}
        initialOpenCreate={demoIntent.openCreate}
        initialPreviewInvoiceId={demoIntent.openInvoiceId}
        initialReminderInvoiceId={demoIntent.openReminderId}
        onToggleTheme={() => setDarkMode((d) => !d)}
        onTabChange={handleDashboardTabChange}
        onBackToLanding={handleBackToLanding}
        onAddInvoice={handleAddInvoice}
        onMarkPaid={handleMarkPaid}
        onLogReminder={handleLogReminder}
        onDeleteInvoice={handleDeleteInvoice}
        onAddClient={handleAddClient}
        onUpdateClient={handleUpdateClient}
        onDeleteClient={handleDeleteClient}
        onUpdateProfile={handleUpdateProfile}
        onResetDemoData={handleResetDemoData}
      />
    );
  }

  return (
    <LandingPage
      invoices={invoices}
      clients={clients}
      darkMode={darkMode}
      onToggleTheme={() => setDarkMode((d) => !d)}
      onOpenDemo={handleOpenDemo}
      onOpenLogin={handleOpenLogin}
    />
  );
}
