import { useEffect, useState } from 'react';
import { BellRing, Check, Copy, FileDown, Printer, Trash2, X } from 'lucide-react';
import { Client, Invoice, StudioProfile } from '../types';
import {
  buildUpiLink,
  calculateInvoiceTotals,
  copyTextSafe,
  formatFullDate,
  formatINR,
} from '../utils/formatters';
import { downloadInvoicePdf } from '../utils/pdfGenerator';

interface InvoicePreviewModalProps {
  invoice: Invoice;
  client: Client | undefined;
  profile: StudioProfile;
  onClose: () => void;
  onMarkPaid: (invoiceId: string, method: 'UPI' | 'NEFT' | 'IMPS' | 'Cash') => void;
  onOpenReminder: (invoiceId: string) => void;
  onDelete: (invoiceId: string) => void;
}

/** Simple deterministic SVG pattern styled like a UPI QR for visual bill completeness */
function UpiQrPattern({ seed }: { seed: string }) {
  const size = 11;
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }

  const cells: Array<{ x: number; y: number }> = [];
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const inTopLeft = x < 3 && y < 3;
      const inTopRight = x >= size - 3 && y < 3;
      const inBottomLeft = x < 3 && y >= size - 3;
      if (inTopLeft || inTopRight || inBottomLeft) {
        const border =
          x === 0 || y === 0 || x === 2 || y === 2 || x === size - 1 || x === size - 3 || y === size - 1 || y === size - 3;
        const center =
          (x === 1 && y === 1) || (x === size - 2 && y === 1) || (x === 1 && y === size - 2);
        if (border || center) cells.push({ x, y });
      } else {
        const bit = ((hash ^ (x * 73 + y * 151 + x * y * 17)) >>> ((x + y) % 16)) & 1;
        if (bit === 1) cells.push({ x, y });
      }
    }
  }

  return (
    <svg
      viewBox={`0 0 ${size} ${size}`}
      className="w-20 h-20 rounded bg-white p-1.5 border border-light-outline-variant shrink-0"
      aria-label="UPI scan code preview"
      role="img"
    >
      {cells.map((c) => (
        <rect key={`${c.x}-${c.y}`} x={c.x} y={c.y} width={0.92} height={0.92} fill="#1B1C1A" />
      ))}
    </svg>
  );
}

export function InvoicePreviewModal({
  invoice,
  client,
  profile,
  onClose,
  onMarkPaid,
  onOpenReminder,
  onDelete,
}: InvoicePreviewModalProps) {
  const [copiedUpi, setCopiedUpi] = useState(false);
  const [pdfSaved, setPdfSaved] = useState(false);
  const [payMethod, setPayMethod] = useState<'UPI' | 'NEFT' | 'IMPS' | 'Cash'>('UPI');
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const totals = calculateInvoiceTotals(
    invoice.items,
    invoice.gstRate,
    invoice.gstMode,
    invoice.taxInclusive
  );
  const upiLink = buildUpiLink(profile, invoice);

  const handleCopyUpi = async () => {
    await copyTextSafe(upiLink);
    setCopiedUpi(true);
    setTimeout(() => setCopiedUpi(false), 1800);
  };

  const handleDownloadPdf = () => {
    downloadInvoicePdf(invoice, client, profile);
    setPdfSaved(true);
    setTimeout(() => setPdfSaved(false), 2200);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-[2px] p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="preview-invoice-title"
    >
      <div className="w-full max-w-2xl max-h-[92vh] overflow-y-auto rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant flex flex-col">
        {/* Toolbar */}
        <header className="sticky top-0 z-10 px-5 py-3.5 bg-light-surface-container-low dark:bg-dark-surface-container-low border-b border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <span
              id="preview-invoice-title"
              className="font-mono font-semibold text-[13px] text-light-on-surface dark:text-dark-on-surface truncate"
            >
              {invoice.invoiceNumber}
            </span>
            <span className="text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {invoice.status === 'paid'
                ? 'Paid'
                : invoice.status === 'overdue'
                ? 'Overdue'
                : 'Pending'}
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={handleDownloadPdf}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary text-[12px] font-semibold hover:bg-light-primary-container dark:hover:bg-[#ffc6b5] transition-colors cursor-pointer whitespace-nowrap"
            >
              {pdfSaved ? <Check className="w-3.5 h-3.5" /> : <FileDown className="w-3.5 h-3.5" />}
              <span>{pdfSaved ? 'PDF saved' : 'Download PDF'}</span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-[12px] font-semibold text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container cursor-pointer whitespace-nowrap"
            >
              <Printer className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Print</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close invoice preview"
              className="p-2 rounded-md text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container dark:hover:bg-dark-surface-container-high cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Printable Invoice Document */}
        <div id="printable-invoice" className="p-6 sm:p-8 flex flex-col gap-6">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-5 border-b border-light-outline-variant dark:border-dark-outline-variant">
            <div className="flex flex-col gap-1">
              <span className="font-mono text-[12px] font-medium text-light-primary dark:text-dark-primary">
                Tax Invoice
              </span>
              <h3 className="font-headline font-bold text-[22px] text-light-on-surface dark:text-dark-on-surface">
                {profile.studioName}
              </h3>
              <p className="text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {profile.address}
              </p>
              <p className="font-mono text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                GSTIN: {profile.gstin || 'Unregistered'}
              </p>
            </div>

            <div className="flex flex-col sm:items-end gap-1 text-[13px] tabular-nums">
              <span className="font-mono font-semibold text-[15px] text-light-on-surface dark:text-dark-on-surface">
                {invoice.invoiceNumber}
              </span>
              <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Issued: {formatFullDate(invoice.issueDate)}
              </span>
              <span
                className={
                  invoice.status === 'overdue'
                    ? 'font-semibold text-light-error dark:text-dark-error'
                    : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                }
              >
                Due: {formatFullDate(invoice.dueDate)}
              </span>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row justify-between gap-4">
            <div className="flex flex-col gap-1">
              <span className="text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Billed to
              </span>
              <span className="font-title font-semibold text-[16px] text-light-on-surface dark:text-dark-on-surface">
                {client?.name || 'Client'}
              </span>
              <span className="text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {client?.contactPerson} · {client?.city}, {client?.state}
              </span>
              {client?.gstin && (
                <span className="font-mono text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  GSTIN: {client.gstin}
                </span>
              )}
            </div>

            <div className="sm:text-right flex flex-col gap-1">
              <span className="text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Amount {invoice.status === 'paid' ? 'received' : 'due'}
              </span>
              <span
                className={`font-display font-bold text-[28px] leading-tight tabular-nums ${
                  invoice.status === 'paid'
                    ? 'text-light-secondary dark:text-dark-secondary'
                    : 'text-light-primary dark:text-dark-primary'
                }`}
              >
                {formatINR(totals.total)}
              </span>
              {invoice.status === 'paid' && (
                <span className="text-[12px] text-light-secondary dark:text-dark-secondary font-medium">
                  Settled via {invoice.paidMethod || 'UPI'} on {formatFullDate(invoice.paidDate || invoice.dueDate)}
                </span>
              )}
            </div>
          </div>

          {/* Line Items Table */}
          <div className="overflow-x-auto border-t border-b border-light-outline-variant dark:border-dark-outline-variant">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-light-outline-variant dark:border-dark-outline-variant text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  <th className="py-2.5 pr-4 font-semibold">Description</th>
                  <th className="py-2.5 px-2 font-semibold text-right">Qty</th>
                  <th className="py-2.5 px-2 font-semibold text-right">Rate</th>
                  <th className="py-2.5 pl-4 font-semibold text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="text-[13px] tabular-nums">
                {invoice.items.map((item) => (
                  <tr
                    key={item.id}
                    className="border-b last:border-b-0 border-light-outline-variant/50 dark:border-dark-outline-variant/50"
                  >
                    <td className="py-3 pr-4">
                      <span className="block font-medium text-light-on-surface dark:text-dark-on-surface">
                        {item.description}
                      </span>
                      {item.hsn && (
                        <span className="font-mono text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          SAC/HSN {item.hsn}
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-2 text-right font-mono">{item.quantity}</td>
                    <td className="py-3 px-2 text-right font-mono">{formatINR(item.rate)}</td>
                    <td className="py-3 pl-4 text-right font-mono font-medium">
                      {formatINR(item.quantity * item.rate)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Totals & UPI Block */}
          <div className="flex flex-col sm:flex-row justify-between gap-6 items-start">
            <div className="flex items-center gap-3.5 p-3.5 rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant">
              <UpiQrPattern seed={upiLink} />
              <div className="flex flex-col gap-1 min-w-0">
                <span className="text-[12px] font-semibold text-light-on-surface dark:text-dark-on-surface">
                  Pay via UPI
                </span>
                <span className="font-mono text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                  {profile.upiId}
                </span>
                <button
                  type="button"
                  onClick={handleCopyUpi}
                  className="mt-1 inline-flex items-center gap-1 text-[12px] font-semibold text-light-primary dark:text-dark-primary hover:underline cursor-pointer self-start"
                >
                  {copiedUpi ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      <span>Copied UPI link</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy UPI link</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            <div className="w-full sm:w-64 flex flex-col gap-1.5 text-[13px] tabular-nums">
              <div className="flex justify-between text-light-on-surface-variant dark:text-dark-on-surface-variant">
                <span>
                  Taxable subtotal{invoice.taxInclusive && invoice.gstRate > 0 ? ' (excl. GST)' : ''}
                </span>
                <span className="font-mono">{formatINR(totals.subtotal, true)}</span>
              </div>
              {invoice.gstRate > 0 && invoice.gstMode === 'intra' && (
                <>
                  <div className="flex justify-between text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    <span>CGST ({invoice.gstRate / 2}%)</span>
                    <span className="font-mono">{formatINR(totals.cgst, true)}</span>
                  </div>
                  <div className="flex justify-between text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    <span>SGST ({invoice.gstRate / 2}%)</span>
                    <span className="font-mono">{formatINR(totals.sgst, true)}</span>
                  </div>
                </>
              )}
              {invoice.gstRate > 0 && invoice.gstMode === 'inter' && (
                <div className="flex justify-between text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  <span>IGST ({invoice.gstRate}%)</span>
                  <span className="font-mono">{formatINR(totals.igst, true)}</span>
                </div>
              )}
              <div className="flex justify-between pt-2 border-t border-light-outline-variant dark:border-dark-outline-variant font-title font-bold text-[16px] text-light-on-surface dark:text-dark-on-surface">
                <span>Grand total</span>
                <span className="font-mono">{formatINR(totals.total)}</span>
              </div>
            </div>
          </div>

          {invoice.notes && (
            <p className="text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Note: {invoice.notes}
            </p>
          )}
        </div>

        {/* Footer Actions */}
        <footer className="px-6 py-4 border-t border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low flex flex-wrap items-center justify-between gap-3">
          {!confirmDelete ? (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-light-error dark:text-dark-error hover:underline cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Delete invoice</span>
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <span className="text-[12px] text-light-error dark:text-dark-error font-medium">
                Remove permanently?
              </span>
              <button
                type="button"
                onClick={() => onDelete(invoice.id)}
                className="px-2.5 py-1 rounded bg-light-error text-white text-[12px] font-semibold cursor-pointer"
              >
                Delete
              </button>
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="px-2.5 py-1 rounded border border-light-outline-variant text-[12px] font-semibold cursor-pointer"
              >
                Cancel
              </button>
            </div>
          )}

          {invoice.status !== 'paid' && (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => onOpenReminder(invoice.id)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-[13px] font-semibold text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container cursor-pointer"
              >
                <BellRing className="w-3.5 h-3.5 text-light-primary dark:text-dark-primary" />
                <span>WhatsApp nudge</span>
              </button>

              <div className="inline-flex items-center rounded-md overflow-hidden border border-light-secondary dark:border-dark-secondary">
                <select
                  aria-label="Payment method"
                  value={payMethod}
                  onChange={(e) => setPayMethod(e.target.value as 'UPI' | 'NEFT' | 'IMPS' | 'Cash')}
                  className="px-2.5 py-2 bg-light-surface-container-lowest dark:bg-dark-surface-container text-[12px] font-semibold text-light-on-surface dark:text-dark-on-surface focus:outline-none"
                >
                  <option value="UPI">UPI</option>
                  <option value="NEFT">NEFT</option>
                  <option value="IMPS">IMPS</option>
                  <option value="Cash">Cash</option>
                </select>
                <button
                  type="button"
                  onClick={() => onMarkPaid(invoice.id, payMethod)}
                  className="px-3.5 py-2 bg-light-secondary text-light-on-secondary dark:bg-dark-secondary dark:text-dark-on-secondary text-[13px] font-semibold hover:opacity-95 cursor-pointer"
                >
                  Mark paid
                </button>
              </div>
            </div>
          )}
        </footer>
      </div>
    </div>
  );
}
