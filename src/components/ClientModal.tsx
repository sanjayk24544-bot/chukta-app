import { FormEvent, useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { Client } from '../types';

interface ClientModalProps {
  initialClient?: Client;
  onClose: () => void;
  onSave: (client: Client) => void;
}

export function ClientModal({ initialClient, onClose, onSave }: ClientModalProps) {
  const [name, setName] = useState(initialClient?.name || '');
  const [contactPerson, setContactPerson] = useState(initialClient?.contactPerson || '');
  const [phone, setPhone] = useState(initialClient?.phone || '+91 ');
  const [email, setEmail] = useState(initialClient?.email || '');
  const [gstin, setGstin] = useState(initialClient?.gstin || '');
  const [city, setCity] = useState(initialClient?.city || '');
  const [stateName, setStateName] = useState(initialClient?.state || 'Karnataka');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !contactPerson.trim()) {
      setError('Client business name and contact person are required.');
      return;
    }
    if (phone.replace(/\D/g, '').length < 10) {
      setError('Enter a valid 10-digit WhatsApp phone number.');
      return;
    }

    onSave({
      id: initialClient?.id || `cli-${Date.now()}`,
      name: name.trim(),
      contactPerson: contactPerson.trim(),
      phone: phone.trim(),
      email: email.trim() || 'accounts@client.in',
      gstin: gstin.trim().toUpperCase() || undefined,
      city: city.trim() || 'Mumbai',
      state: stateName.trim() || 'Maharashtra',
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-[2px] p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-client-title"
    >
      <div className="w-full max-w-md rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant overflow-hidden">
        <header className="px-5 py-4 border-b border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-between">
          <h2
            id="add-client-title"
            className="font-title font-semibold text-[16px] text-light-on-surface dark:text-dark-on-surface"
          >
            {initialClient ? 'Edit client' : 'Add new client'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close client modal"
            className="p-2 rounded-md text-light-on-surface-variant hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </header>

        <form onSubmit={handleSubmit} className="p-5 flex flex-col gap-3.5" noValidate>
          <label className="flex flex-col gap-1">
            <span className="text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Business / studio name
            </span>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Malabar Tea Co."
              className="w-full px-3 py-2 rounded-md bg-light-background dark:bg-dark-background border border-light-outline-variant dark:border-dark-outline-variant text-[14px] text-light-on-surface dark:text-dark-on-surface"
            />
          </label>

          <label className="flex flex-col gap-1">
            <span className="text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Contact person
            </span>
            <input
              type="text"
              value={contactPerson}
              onChange={(e) => setContactPerson(e.target.value)}
              placeholder="Priya Menon"
              className="w-full px-3 py-2 rounded-md bg-light-background dark:bg-dark-background border border-light-outline-variant dark:border-dark-outline-variant text-[14px] text-light-on-surface dark:text-dark-on-surface"
            />
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="flex flex-col gap-1">
              <span className="text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
                WhatsApp number
              </span>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full px-3 py-2 rounded-md bg-light-background dark:bg-dark-background border border-light-outline-variant dark:border-dark-outline-variant text-[13px] font-mono text-light-on-surface dark:text-dark-on-surface"
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Billing email
              </span>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="accounts@company.in"
                className="w-full px-3 py-2 rounded-md bg-light-background dark:bg-dark-background border border-light-outline-variant dark:border-dark-outline-variant text-[13px] text-light-on-surface dark:text-dark-on-surface"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="flex flex-col gap-1">
              <span className="text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
                City
              </span>
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="Kochi"
                className="w-full px-3 py-2 rounded-md bg-light-background dark:bg-dark-background border border-light-outline-variant dark:border-dark-outline-variant text-[13px] text-light-on-surface dark:text-dark-on-surface"
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
                State
              </span>
              <input
                type="text"
                value={stateName}
                onChange={(e) => setStateName(e.target.value)}
                placeholder="Kerala"
                className="w-full px-3 py-2 rounded-md bg-light-background dark:bg-dark-background border border-light-outline-variant dark:border-dark-outline-variant text-[13px] text-light-on-surface dark:text-dark-on-surface"
              />
            </label>
          </div>

          <label className="flex flex-col gap-1">
            <span className="text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
              GSTIN (optional)
            </span>
            <input
              type="text"
              value={gstin}
              onChange={(e) => setGstin(e.target.value)}
              placeholder="29ABCDE1234F1Z5"
              className="w-full px-3 py-2 rounded-md bg-light-background dark:bg-dark-background border border-light-outline-variant dark:border-dark-outline-variant text-[13px] font-mono uppercase text-light-on-surface dark:text-dark-on-surface"
            />
          </label>

          {error && (
            <p className="text-[13px] font-medium text-light-error dark:text-dark-error bg-light-error-container/60 dark:bg-dark-error-container/50 px-3 py-2 rounded-md">
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-md border border-light-outline-variant dark:border-dark-outline-variant text-[13px] font-semibold text-light-on-surface dark:text-dark-on-surface cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-md bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary text-[13px] font-semibold hover:bg-light-primary-container cursor-pointer"
            >
              {initialClient ? 'Update client' : 'Save client'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
