import { Client, Invoice, InvoiceTotals, StudioProfile } from '../types';

export function calculateInvoiceTotals(
  items: Invoice['items'],
  gstRate: number,
  gstMode: Invoice['gstMode'],
  taxInclusive: boolean
): InvoiceTotals {
  const lineSum = items.reduce((sum, item) => sum + item.quantity * item.rate, 0);

  let subtotal = lineSum;
  let taxAmount = 0;
  let total = lineSum;

  if (gstRate > 0) {
    if (taxInclusive) {
      subtotal = lineSum / (1 + gstRate / 100);
      taxAmount = lineSum - subtotal;
      total = lineSum;
    } else {
      subtotal = lineSum;
      taxAmount = (subtotal * gstRate) / 100;
      total = subtotal + taxAmount;
    }
  }

  const roundedSubtotal = Math.round(subtotal * 100) / 100;
  const roundedTax = Math.round(taxAmount * 100) / 100;
  const roundedTotal = Math.round(total);

  const cgst = gstMode === 'intra' ? Math.round((roundedTax / 2) * 100) / 100 : 0;
  const sgst = gstMode === 'intra' ? Math.round((roundedTax - cgst) * 100) / 100 : 0;
  const igst = gstMode === 'inter' ? roundedTax : 0;

  return {
    subtotal: roundedSubtotal,
    taxAmount: roundedTax,
    cgst,
    sgst,
    igst,
    total: roundedTotal,
  };
}

export function getInvoiceTotal(invoice: Invoice): number {
  return calculateInvoiceTotals(
    invoice.items,
    invoice.gstRate,
    invoice.gstMode,
    invoice.taxInclusive
  ).total;
}

export function formatINR(amount: number, showDecimals = false): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: showDecimals ? 2 : 0,
    maximumFractionDigits: showDecimals ? 2 : 0,
  }).format(amount);
}

export function formatShortDate(isoDate: string): string {
  const date = new Date(isoDate + 'T00:00:00');
  if (Number.isNaN(date.getTime())) return isoDate;
  return date.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
  });
}

export function formatFullDate(isoDate: string): string {
  const date = new Date(isoDate + 'T00:00:00');
  if (Number.isNaN(date.getTime())) return isoDate;
  return date.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function buildUpiLink(profile: StudioProfile, invoice: Invoice): string {
  const total = getInvoiceTotal(invoice);
  const params = new URLSearchParams({
    pa: profile.upiId,
    pn: profile.studioName,
    am: String(total),
    cu: 'INR',
    tn: `${invoice.invoiceNumber} settlement`,
  });
  return `upi://pay?${params.toString()}`;
}

export function buildWhatsAppReminderMessage(
  profile: StudioProfile,
  client: Client,
  invoice: Invoice,
  tone: 'gentle' | 'firm' = 'gentle'
): string {
  const total = formatINR(getInvoiceTotal(invoice));
  const due = formatFullDate(invoice.dueDate);
  const upiLink = buildUpiLink(profile, invoice);

  if (tone === 'firm') {
    return `Hi ${client.contactPerson},\n\nThis is a follow-up regarding overdue invoice ${invoice.invoiceNumber} for ${total} (due ${due}).\n\nPlease settle the pending balance via UPI using the details below:\nUPI ID: ${profile.upiId}\nPay link: ${upiLink}\n\nLet me know once transferred so I can mark it settled in our ledger.\n\nThanks,\n${profile.ownerName}, ${profile.studioName}`;
  }

  return `Hi ${client.contactPerson},\n\nHope your week is going well! Sharing a quick reminder for invoice ${invoice.invoiceNumber} of ${total} (due ${due}).\n\nYou can pay directly via UPI:\nUPI ID: ${profile.upiId}\nPay link: ${upiLink}\n\nThank you for working with ${profile.studioName}!\n— ${profile.ownerName}`;
}

export function getNextInvoiceNumber(invoices: Invoice[], prefix: string): string {
  const cleanPrefix = prefix.trim() || 'INV-2027-';
  const maxNum = invoices.reduce((max, inv) => {
    const match = inv.invoiceNumber.match(/(\d+)$/);
    if (!match) return max;
    const n = parseInt(match[1], 10);
    return Number.isNaN(n) ? max : Math.max(max, n);
  }, 41);
  return `${cleanPrefix}${String(maxNum + 1).padStart(3, '0')}`;
}

export function exportLedgerCsv(invoices: Invoice[], clients: Client[]): void {
  const clientMap = new Map(clients.map((c) => [c.id, c]));
  const headers = [
    'Invoice Number',
    'Client',
    'Client GSTIN',
    'Issue Date',
    'Due Date',
    'Status',
    'Subtotal (INR)',
    'GST %',
    'Tax Amount (INR)',
    'Total (INR)',
    'Paid Date',
    'Payment Method',
  ];

  const rows = invoices.map((inv) => {
    const client = clientMap.get(inv.clientId);
    const totals = calculateInvoiceTotals(inv.items, inv.gstRate, inv.gstMode, inv.taxInclusive);
    return [
      inv.invoiceNumber,
      `"${(client?.name || 'Unknown').replace(/"/g, '""')}"`,
      client?.gstin || '',
      inv.issueDate,
      inv.dueDate,
      inv.status.toUpperCase(),
      totals.subtotal.toFixed(2),
      String(inv.gstRate),
      totals.taxAmount.toFixed(2),
      String(totals.total),
      inv.paidDate || '',
      inv.paidMethod || '',
    ].join(',');
  });

  const csv = [headers.join(','), ...rows].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `chukta-ledger-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function buildWhatsAppUrl(phone: string, message: string): string {
  const digits = phone.replace(/\D/g, '');
  const normalized = digits.length === 10 ? `91${digits}` : digits;
  return `https://wa.me/${normalized}?text=${encodeURIComponent(message)}`;
}

export async function copyTextSafe(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback below for sandboxed iframes where Clipboard API may be blocked
  }

  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.left = '-9999px';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}
