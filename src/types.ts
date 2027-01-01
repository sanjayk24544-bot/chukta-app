export type AppView = 'landing' | 'login' | 'dashboard';

export type DashboardTab = 'overview' | 'invoices' | 'clients' | 'settings';

export type PlanId = 'solo' | 'agency';

export type InvoiceStatus = 'paid' | 'pending' | 'overdue';

export type GstMode = 'intra' | 'inter'; // intra = CGST + SGST, inter = IGST

export interface LineItem {
  id: string;
  description: string;
  hsn?: string;
  quantity: number;
  rate: number;
}

export interface Invoice {
  id: string;
  invoiceNumber: string;
  clientId: string;
  issueDate: string; // YYYY-MM-DD
  dueDate: string; // YYYY-MM-DD
  status: InvoiceStatus;
  items: LineItem[];
  gstRate: number; // 0, 5, 12, 18
  gstMode: GstMode;
  taxInclusive: boolean;
  paidDate?: string;
  paidMethod?: 'UPI' | 'NEFT' | 'IMPS' | 'Cash';
  notes?: string;
  reminderCount: number;
  lastReminderAt?: string;
}

export interface Client {
  id: string;
  name: string;
  contactPerson: string;
  phone: string; // WhatsApp format e.g. +91 98201 44512
  email: string;
  gstin?: string;
  city: string;
  state: string;
}

export interface StudioProfile {
  studioName: string;
  ownerName: string;
  email: string;
  phone: string;
  gstin: string;
  upiId: string;
  address: string;
  invoicePrefix: string;
  plan: PlanId;
  signedIn: boolean;
}

export interface InvoiceTotals {
  subtotal: number;
  taxAmount: number;
  cgst: number;
  sgst: number;
  igst: number;
  total: number;
}
