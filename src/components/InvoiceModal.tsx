import { FormEvent, useEffect, useState } from 'react';
import { Plus, Trash2, X } from 'lucide-react';
import { Client, GstMode, Invoice, LineItem, StudioProfile } from '../types';
import {
  calculateInvoiceTotals,
  formatINR,
  getNextInvoiceNumber,
} from '../utils/formatters';

interface InvoiceModalProps {
  clients: Client[];
  invoices: Invoice[];
  profile: StudioProfile;
  defaultClientId?: string;
  onClose: () => void;
  onSave: (invoice: Invoice) => void;
  onRequestAddClient: () => void;
}

export function InvoiceModal({
  clients,
  invoices,
  profile,
  defaultClientId,
  onClose,
  onSave,
  onRequestAddClient,
}: InvoiceModalProps) {
  const today = new Date().toISOString().slice(0, 10);
  const defaultDue = new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10);

  const [invoiceNumber, setInvoiceNumber] = useState(() =>
    getNextInvoiceNumber(invoices, profile.invoicePrefix)
  );
  const [clientId, setClientId] = useState(defaultClientId || clients[0]?.id || '');
  const [issueDate, setIssueDate] = useState(today);
  const [dueDate, setDueDate] = useState(defaultDue);
  const [gstRate, setGstRate] = useState<number>(18);
  const [gstMode, setGstMode] = useState<GstMode>('intra');
  const [taxInclusive, setTaxInclusive] = useState<boolean>(false);
  const [notes, setNotes] = useState('Please settle via UPI or NEFT within due date.');
  const [items, setItems] = useState<LineItem[]>([
    {
      id: `li-${Date.now()}`,
      description: 'Design & development milestone',
      hsn: '998314',
      quantity: 1,
      rate: 25000,
    },
  ]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const totals = calculateInvoiceTotals(items, gstRate, gstMode, taxInclusive);

  const updateItem = (id: string, field: keyof LineItem, value: string | number) => {
    setItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, [field]: value } : item))
    );
  };

  const addItem = () => {
    setItems((prev) => [
      ...prev,
      {
        id: `li-${Date.now()}-${prev.length}`,
        description: '',
        hsn: '998314',
        quantity: 1,
        rate: 0,
      },
    ]);
  };

  const removeItem = (id: string) => {
    if (items.length <= 1) return;
    setItems((prev) => prev.filter((item) => item.id !== id));
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!clientId) {
      setError('Select a client or add a new client first.');
      return;
    }
    const validItems = items.filter((item) => item.description.trim() && item.rate > 0 && item.quantity > 0);
    if (validItems.length === 0) {
      setError('Add at least one line item with a description and positive rate.');
      return;
    }
    if (!invoiceNumber.trim()) {
      setError('Invoice number cannot be empty.');
      return;
    }

    const newInvoice: Invoice = {
      id: `inv-${Date.now()}`,
      invoiceNumber: invoiceNumber.trim(),
      clientId,
      issueDate,
      dueDate,
      status: dueDate < today ? 'overdue' : 'pending',
      items: validItems.map((i) => ({ ...i, description: i.description.trim() })),
      gstRate,
      gstMode,
      taxInclusive,
      notes: notes.trim() || undefined,
      reminderCount: 0,
    };

    onSave(newInvoice);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-[2px] p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-invoice-title"
    >
      <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant flex flex-col">
        <header className="sticky top-0 z-10 px-6 py-4 bg-light-surface-container-lowest dark:bg-dark-surface-container border-b border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-between gap-4">
          <div>
            <h2
              id="create-invoice-title"
              className="font-headline font-bold text-[19px] text-light-on-surface dark:text-dark-on-surface"
            >
              Create GST invoice
            </h2>
            <p className="text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Auto-calculates GST and generates a UPI payment link for {profile.upiId}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close invoice builder"
            className="p-2 rounded-md text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </header>

        <form onSubmit={handleSubmit} className="p-6 flex flex-col gap-5" noValidate>
          {/* Meta row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Client
                </span>
                <button
                  type="button"
                  onClick={onRequestAddClient}
                  className="text-[12px] font-semibold text-light-primary dark:text-dark-primary hover:underline cursor-pointer"
                >
                  + Add client
                </button>
              </div>
              <select
                value={clientId}
                onChange={(e) => setClientId(e.target.value)}
                className="w-full px-3 py-2.5 rounded-md bg-light-background dark:bg-dark-background border border-light-outline-variant dark:border-dark-outline-variant text-[14px] text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:ring-2 focus:ring-light-primary/40"
              >
                {clients.map((client) => (
                  <option key={client.id} value={client.id}>
                    {client.name} ({client.city})
                  </option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Invoice number
              </span>
              <input
                type="text"
                value={invoiceNumber}
                onChange={(e) => setInvoiceNumber(e.target.value)}
                className="w-full px-3 py-2.5 rounded-md bg-light-background dark:bg-dark-background border border-light-outline-variant dark:border-dark-outline-variant text-[14px] font-mono text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:ring-2 focus:ring-light-primary/40"
              />
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Issue date
              </span>
              <input
                type="date"
                value={issueDate}
                onChange={(e) => setIssueDate(e.target.value)}
                className="w-full px-3 py-2.5 rounded-md bg-light-background dark:bg-dark-background border border-light-outline-variant dark:border-dark-outline-variant text-[14px] font-mono text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:ring-2 focus:ring-light-primary/40"
              />
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Due date
              </span>
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full px-3 py-2.5 rounded-md bg-light-background dark:bg-dark-background border border-light-outline-variant dark:border-dark-outline-variant text-[14px] font-mono text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:ring-2 focus:ring-light-primary/40"
              />
            </label>
          </div>

          {/* Line Items */}
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <span className="text-[13px] font-semibold text-light-on-surface dark:text-dark-on-surface">
                Line items
              </span>
              <button
                type="button"
                onClick={addItem}
                className="inline-flex items-center gap-1 text-[12px] font-semibold text-light-primary dark:text-dark-primary hover:underline cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add item</span>
              </button>
            </div>

            <div className="flex flex-col gap-2.5">
              {items.map((item) => (
                <div
                  key={item.id}
                  className="grid grid-cols-12 gap-2 items-center p-2.5 rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-low"
                >
                  <input
                    type="text"
                    placeholder="Service or deliverable"
                    value={item.description}
                    onChange={(e) => updateItem(item.id, 'description', e.target.value)}
                    className="col-span-12 sm:col-span-6 px-2.5 py-2 rounded bg-light-surface-container-lowest dark:bg-dark-background border border-light-outline-variant dark:border-dark-outline-variant text-[13px] text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:ring-2 focus:ring-light-primary/40"
                  />
                  <input
                    type="number"
                    min={1}
                    placeholder="Qty"
                    aria-label="Quantity"
                    value={item.quantity}
                    onChange={(e) =>
                      updateItem(item.id, 'quantity', Math.max(1, Number(e.target.value) || 1))
                    }
                    className="col-span-3 sm:col-span-2 px-2.5 py-2 rounded bg-light-surface-container-lowest dark:bg-dark-background border border-light-outline-variant dark:border-dark-outline-variant text-[13px] font-mono tabular-nums text-light-on-surface dark:text-dark-on-surface text-right focus:outline-none focus:ring-2 focus:ring-light-primary/40"
                  />
                  <input
                    type="number"
                    min={0}
                    placeholder="Rate ₹"
                    aria-label="Rate in INR"
                    value={item.rate || ''}
                    onChange={(e) =>
                      updateItem(item.id, 'rate', Math.max(0, Number(e.target.value) || 0))
                    }
                    className="col-span-7 sm:col-span-3 px-2.5 py-2 rounded bg-light-surface-container-lowest dark:bg-dark-background border border-light-outline-variant dark:border-dark-outline-variant text-[13px] font-mono tabular-nums text-light-on-surface dark:text-dark-on-surface text-right focus:outline-none focus:ring-2 focus:ring-light-primary/40"
                  />
                  <button
                    type="button"
                    onClick={() => removeItem(item.id)}
                    disabled={items.length <= 1}
                    aria-label="Remove item"
                    className="col-span-2 sm:col-span-1 flex items-center justify-center p-2 rounded text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-error dark:hover:text-dark-error disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* GST Controls */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-4 rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant">
            <label className="flex flex-col gap-1">
              <span className="text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
                GST rate
              </span>
              <select
                value={gstRate}
                onChange={(e) => setGstRate(Number(e.target.value))}
                className="px-2.5 py-2 rounded bg-light-surface-container-lowest dark:bg-dark-background border border-light-outline-variant dark:border-dark-outline-variant text-[13px] font-mono text-light-on-surface dark:text-dark-on-surface"
              >
                <option value={18}>18% (Services)</option>
                <option value={12}>12%</option>
                <option value={5}>5%</option>
                <option value={0}>0% (Exempt)</option>
              </select>
            </label>

            <label className="flex flex-col gap-1">
              <span className="text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Tax split
              </span>
              <select
                value={gstMode}
                disabled={gstRate === 0}
                onChange={(e) => setGstMode(e.target.value as GstMode)}
                className="px-2.5 py-2 rounded bg-light-surface-container-lowest dark:bg-dark-background border border-light-outline-variant dark:border-dark-outline-variant text-[13px] text-light-on-surface dark:text-dark-on-surface disabled:opacity-50"
              >
                <option value="intra">CGST + SGST (Intra-state)</option>
                <option value="inter">IGST (Inter-state)</option>
              </select>
            </label>

            <div className="flex flex-col justify-end">
              <label className="inline-flex items-center gap-2 py-2 text-[13px] text-light-on-surface dark:text-dark-on-surface cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={taxInclusive}
                  disabled={gstRate === 0}
                  onChange={(e) => setTaxInclusive(e.target.checked)}
                  className="rounded border-light-outline-variant text-light-primary focus:ring-light-primary"
                />
                <span>Rates include GST</span>
              </label>
            </div>
          </div>

          {/* Totals Summary */}
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pt-2 border-t border-light-outline-variant dark:border-dark-outline-variant">
            <label className="flex-1 flex flex-col gap-1">
              <span className="text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Notes / payment terms
              </span>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full px-3 py-2 rounded-md bg-light-background dark:bg-dark-background border border-light-outline-variant dark:border-dark-outline-variant text-[13px] text-light-on-surface dark:text-dark-on-surface"
              />
            </label>

            <div className="min-w-[210px] flex flex-col gap-1 text-[13px] tabular-nums">
              <div className="flex justify-between gap-4 text-light-on-surface-variant dark:text-dark-on-surface-variant">
                <span>Subtotal</span>
                <span className="font-mono">{formatINR(totals.subtotal, true)}</span>
              </div>
              {gstRate > 0 && gstMode === 'intra' && (
                <>
                  <div className="flex justify-between gap-4 text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    <span>CGST ({gstRate / 2}%)</span>
                    <span className="font-mono">{formatINR(totals.cgst, true)}</span>
                  </div>
                  <div className="flex justify-between gap-4 text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    <span>SGST ({gstRate / 2}%)</span>
                    <span className="font-mono">{formatINR(totals.sgst, true)}</span>
                  </div>
                </>
              )}
              {gstRate > 0 && gstMode === 'inter' && (
                <div className="flex justify-between gap-4 text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  <span>IGST ({gstRate}%)</span>
                  <span className="font-mono">{formatINR(totals.igst, true)}</span>
                </div>
              )}
              <div className="flex justify-between gap-4 pt-1.5 border-t border-light-outline-variant dark:border-dark-outline-variant font-title font-bold text-[16px] text-light-on-surface dark:text-dark-on-surface">
                <span>Total due</span>
                <span className="text-light-primary dark:text-dark-primary font-mono">
                  {formatINR(totals.total)}
                </span>
              </div>
            </div>
          </div>

          {error && (
            <p className="text-[13px] font-medium text-light-error dark:text-dark-error bg-light-error-container/60 dark:bg-dark-error-container/50 px-3 py-2 rounded-md">
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-md border border-light-outline-variant dark:border-dark-outline-variant text-[13px] font-semibold text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-md bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary text-[13px] font-semibold hover:bg-light-primary-container dark:hover:bg-[#ffc6b5] transition-colors cursor-pointer"
            >
              Save &amp; issue invoice
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
