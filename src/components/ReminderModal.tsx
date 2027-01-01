import { useEffect, useState } from 'react';
import { Check, Copy, ExternalLink, MessageSquare, X } from 'lucide-react';
import { Client, Invoice, StudioProfile } from '../types';
import {
  buildWhatsAppReminderMessage,
  buildWhatsAppUrl,
  copyTextSafe,
  formatINR,
  getInvoiceTotal,
} from '../utils/formatters';

interface ReminderModalProps {
  invoice: Invoice;
  client: Client;
  profile: StudioProfile;
  onClose: () => void;
  onMarkSent: (invoiceId: string) => void;
}

export function ReminderModal({
  invoice,
  client,
  profile,
  onClose,
  onMarkSent,
}: ReminderModalProps) {
  const [tone, setTone] = useState<'gentle' | 'firm'>(
    invoice.status === 'overdue' ? 'firm' : 'gentle'
  );
  const [message, setMessage] = useState(() =>
    buildWhatsAppReminderMessage(profile, client, invoice, invoice.status === 'overdue' ? 'firm' : 'gentle')
  );
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setMessage(buildWhatsAppReminderMessage(profile, client, invoice, tone));
  }, [tone, profile, client, invoice]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const handleCopy = async () => {
    await copyTextSafe(message);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const whatsappUrl = buildWhatsAppUrl(client.phone, message);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-[2px] p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="reminder-modal-title"
    >
      <div className="w-full max-w-lg rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant flex flex-col overflow-hidden">
        <header className="px-5 py-4 border-b border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <MessageSquare className="w-4 h-4 text-light-secondary dark:text-dark-secondary" />
            <h2
              id="reminder-modal-title"
              className="font-title font-semibold text-[16px] text-light-on-surface dark:text-dark-on-surface"
            >
              WhatsApp payment reminder
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close reminder dialog"
            className="p-2 rounded-md text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </header>

        <div className="p-5 flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-[13px] pb-3 border-b border-light-outline-variant dark:border-dark-outline-variant">
            <div>
              <span className="font-semibold text-light-on-surface dark:text-dark-on-surface">
                {client.name}
              </span>
              <span className="block font-mono text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {client.phone} · {invoice.invoiceNumber}
              </span>
            </div>
            <span className="font-title font-bold text-[17px] text-light-primary dark:text-dark-primary tabular-nums">
              {formatINR(getInvoiceTotal(invoice))}
            </span>
          </div>

          <div className="inline-flex items-center gap-1 p-1 rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant self-start">
            <button
              type="button"
              onClick={() => setTone('gentle')}
              className={`px-3 py-1.5 rounded text-[12px] font-semibold transition-colors cursor-pointer ${
                tone === 'gentle'
                  ? 'bg-light-surface-container-lowest dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface'
                  : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
              }`}
            >
              Polite nudge
            </button>
            <button
              type="button"
              onClick={() => setTone('firm')}
              className={`px-3 py-1.5 rounded text-[12px] font-semibold transition-colors cursor-pointer ${
                tone === 'firm'
                  ? 'bg-light-surface-container-lowest dark:bg-dark-surface-container-high text-light-primary dark:text-dark-primary'
                  : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
              }`}
            >
              Overdue follow-up
            </button>
          </div>

          <label className="flex flex-col gap-1.5">
            <span className="text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Pre-filled message (editable)
            </span>
            <textarea
              rows={8}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="w-full p-3.5 rounded-md bg-light-surface-container-low dark:bg-dark-background border border-light-outline-variant dark:border-dark-outline-variant text-[13px] leading-[1.5] text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:ring-2 focus:ring-light-secondary/40"
            />
          </label>

          <p className="text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Sent previously: <span className="font-mono tabular-nums">{invoice.reminderCount}</span>{' '}
            {invoice.reminderCount === 1 ? 'time' : 'times'}
            {invoice.lastReminderAt ? ` · Last sent ${invoice.lastReminderAt}` : ''}
          </p>

          <div className="flex flex-wrap items-center justify-end gap-2.5 pt-1">
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-md border border-light-outline-variant dark:border-dark-outline-variant text-[13px] font-semibold text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high cursor-pointer"
            >
              {copied ? <Check className="w-4 h-4 text-light-secondary" /> : <Copy className="w-4 h-4" />}
              <span>{copied ? 'Copied' : 'Copy text'}</span>
            </button>
            <button
              type="button"
              onClick={() => onMarkSent(invoice.id)}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-md border border-light-secondary/40 dark:border-dark-secondary/40 text-[13px] font-semibold text-light-secondary dark:text-dark-secondary hover:bg-light-secondary-container/40 dark:hover:bg-dark-secondary-container/40 cursor-pointer"
            >
              <span>Log sent</span>
            </button>
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => onMarkSent(invoice.id)}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-md bg-light-secondary text-light-on-secondary dark:bg-dark-secondary dark:text-dark-on-secondary text-[13px] font-semibold hover:opacity-95 transition-opacity cursor-pointer"
            >
              <span>Open WhatsApp</span>
              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
