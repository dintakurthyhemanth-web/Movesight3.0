import { useState, type FormEvent } from 'react';
import { ArrowLeft, Phone, Plus, ShieldAlert, Trash2, UserCheck, Volume2 } from 'lucide-react';
import { getUiStrings } from '../data/uiStrings';
import { getLanguageOption } from '../utils/movesightLogic';
import type { LanguageCode } from '../types/movesight';

const EMERGENCY_CONTACTS_KEY = 'movesight_emergency_contacts_v1';

export interface TrustedContact {
  id: string;
  name: string;
  phone: string;
}

function loadContacts(): TrustedContact[] {
  try {
    const raw = localStorage.getItem(EMERGENCY_CONTACTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item) => item && typeof item.name === 'string' && typeof item.phone === 'string')
      .slice(0, 8);
  } catch {
    return [];
  }
}

function saveContacts(contacts: TrustedContact[]): void {
  try {
    localStorage.setItem(EMERGENCY_CONTACTS_KEY, JSON.stringify(contacts));
  } catch {
    // Ignore quota issues
  }
}

interface EmergencyViewProps {
  language: LanguageCode;
  onSpeakText: (text: string, lang?: LanguageCode) => void;
  onBackHome: () => void;
}

export function EmergencyView({ language, onSpeakText, onBackHome }: EmergencyViewProps) {
  const ui = getUiStrings(language);
  const langOpt = getLanguageOption(language);
  const [contacts, setContacts] = useState<TrustedContact[]>(loadContacts);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const handleAddContact = (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const cleanName = name.trim();
    const cleanPhone = phone.trim();
    if (!cleanName || cleanPhone.replace(/\D/g, '').length < 3) {
      setFormError('Please enter a contact name and valid phone number.');
      return;
    }
    const next: TrustedContact[] = [
      ...contacts,
      {
        id: `c-${Date.now()}`,
        name: cleanName.slice(0, 60),
        phone: cleanPhone.slice(0, 24),
      },
    ].slice(0, 8);
    setContacts(next);
    saveContacts(next);
    setName('');
    setPhone('');
    onSpeakText(`${cleanName} saved on this device.`, language);
  };

  const handleRemoveContact = (id: string) => {
    const next = contacts.filter((c) => c.id !== id);
    setContacts(next);
    saveContacts(next);
  };

  return (
    <div className={`space-y-6 pb-8 ${langOpt.fontClass}`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBackHome}
          className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-[#8A6420]/35 bg-white px-4 py-2 text-[1rem] font-semibold text-[var(--ms-ink)] hover:border-[var(--ms-accent)] hover:text-[var(--ms-accent)]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>{ui.emergency.backHome}</span>
        </button>

        <button
          type="button"
          onClick={() =>
            onSpeakText(
              `${ui.emergency.pageTitle}. ${ui.emergency.phase1NoticeBody} ${ui.emergency.helplineReferenceBody}`,
              language
            )
          }
          className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-[var(--ms-accent)]/40 bg-[#ECF5F2] px-4 py-2 text-[1rem] font-semibold text-[var(--ms-accent)] hover:bg-[var(--ms-accent)] hover:text-white"
        >
          <Volume2 className="h-4 w-4" aria-hidden="true" />
          <span>{ui.results.readAloudButton}</span>
        </button>
      </div>

      <section className="ms-card-surface rounded-3xl p-6 sm:p-8">
        <div className="flex items-start gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#991B1B] text-white">
            <ShieldAlert className="h-6 w-6" aria-hidden="true" />
          </div>
          <div className="space-y-2">
            <h1 className="text-[1.75rem] font-semibold leading-[1.3] text-[var(--ms-ink)] sm:text-[2.1875rem]">
              {ui.emergency.pageTitle}
            </h1>
            <p className="text-[1.0625rem] leading-[1.6] text-[var(--ms-ink-muted)]">
              {ui.emergency.pageDescription}
            </p>
          </div>
        </div>

        {/* Honest Phase 1 status + Safety rule */}
        <div className="mt-5 space-y-3">
          <div className="rounded-2xl border-2 border-[#B45309]/40 bg-[#FEF3C7] p-4 text-[#78350F]">
            <h2 className="text-[1.125rem] font-semibold">{ui.emergency.phase1NoticeTitle}</h2>
            <p className="mt-1 text-[1rem] leading-[1.6]">{ui.emergency.phase1NoticeBody}</p>
          </div>

          <p className="rounded-2xl border border-[#991B1B]/30 bg-[#FEF2F2] p-4 text-[1rem] font-semibold text-[#7F1D1D]">
            {ui.emergency.noFakeAlertRule}
          </p>
        </div>
      </section>

      {/* Official Railway & Emergency Dialer Links */}
      <section className="ms-card-surface rounded-3xl p-6 sm:p-7">
        <h2 className="text-[1.375rem] font-semibold text-[var(--ms-ink)]">
          {ui.emergency.helplineReferenceTitle}
        </h2>
        <p className="mt-1.5 text-[1rem] leading-[1.6] text-[var(--ms-ink-muted)]">
          {ui.emergency.helplineReferenceBody}
        </p>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <a
            href="tel:139"
            className="inline-flex min-h-[60px] items-center justify-center gap-3 rounded-2xl bg-[#991B1B] px-5 py-3 text-[1.125rem] font-semibold text-white hover:bg-[#7F1D1D]"
          >
            <Phone className="h-5 w-5 shrink-0" aria-hidden="true" />
            <span>Open Dialer: 139 (Railway)</span>
          </a>
          <a
            href="tel:112"
            className="inline-flex min-h-[60px] items-center justify-center gap-3 rounded-2xl border-2 border-[#991B1B] bg-white px-5 py-3 text-[1.125rem] font-semibold text-[#991B1B] hover:bg-[#FEF2F2]"
          >
            <Phone className="h-5 w-5 shrink-0" aria-hidden="true" />
            <span>Open Dialer: 112 (Emergency)</span>
          </a>
        </div>
      </section>

      {/* Trusted contacts saved on device */}
      <section className="ms-card-surface rounded-3xl p-6 sm:p-7">
        <div className="flex items-center gap-2.5">
          <UserCheck className="h-5 w-5 text-[var(--ms-accent)]" aria-hidden="true" />
          <h2 className="text-[1.375rem] font-semibold text-[var(--ms-ink)]">
            {ui.emergency.localContactsHeading}
          </h2>
        </div>
        <p className="mt-1 text-[0.9375rem] text-[var(--ms-ink-muted)]">
          {ui.emergency.localContactsHint}
        </p>

        <form onSubmit={handleAddContact} className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-12">
          <div className="sm:col-span-5">
            <label htmlFor="contact-name" className="block text-[0.9375rem] font-semibold text-[var(--ms-ink)]">
              {ui.emergency.contactNameLabel}
            </label>
            <input
              id="contact-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Amma / Ravi"
              className="mt-1 min-h-[48px] w-full rounded-xl border border-[#8A6420]/40 bg-white px-3.5 py-2 text-[1rem] text-[var(--ms-ink)]"
            />
          </div>
          <div className="sm:col-span-4">
            <label htmlFor="contact-phone" className="block text-[0.9375rem] font-semibold text-[var(--ms-ink)]">
              {ui.emergency.contactPhoneLabel}
            </label>
            <input
              id="contact-phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+91 98..."
              className="mt-1 min-h-[48px] w-full rounded-xl border border-[#8A6420]/40 bg-white px-3.5 py-2 text-[1rem] text-[var(--ms-ink)]"
            />
          </div>
          <div className="flex items-end sm:col-span-3">
            <button
              type="submit"
              className="ms-btn-press inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[var(--ms-accent)] px-4 py-2 text-[1rem] font-semibold text-white hover:bg-[var(--ms-accent-hover)]"
            >
              <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{ui.emergency.addContactButton}</span>
            </button>
          </div>
        </form>

        {formError && (
          <p role="alert" className="mt-3 text-[0.9375rem] font-semibold text-[#991B1B]">
            {formError}
          </p>
        )}

        <div className="mt-5 space-y-2.5">
          {contacts.length === 0 ? (
            <p className="rounded-xl border border-dashed border-[#8A6420]/35 bg-[#FBF7F0] p-4 text-[1rem] text-[var(--ms-ink-muted)]">
              {ui.emergency.noContactsYet}
            </p>
          ) : (
            contacts.map((contact) => (
              <div
                key={contact.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#8A6420]/30 bg-[#FBF7F0] p-4"
              >
                <div>
                  <p className="text-[1.125rem] font-semibold text-[var(--ms-ink)]">{contact.name}</p>
                  <p className="text-[1rem] text-[var(--ms-ink-muted)]">{contact.phone}</p>
                </div>
                <div className="flex items-center gap-2">
                  <a
                    href={`tel:${contact.phone.replace(/[^\d+]/g, '')}`}
                    className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-[var(--ms-accent)] px-4 py-2 text-[1rem] font-semibold text-white hover:bg-[var(--ms-accent-hover)]"
                  >
                    <Phone className="h-4 w-4" aria-hidden="true" />
                    <span>Dial</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => handleRemoveContact(contact.id)}
                    aria-label={`${ui.emergency.removeContact} ${contact.name}`}
                    className="inline-flex min-h-[48px] items-center gap-1.5 rounded-xl border border-[#991B1B]/35 bg-white px-3.5 py-2 text-[0.9375rem] font-semibold text-[#991B1B] hover:bg-[#FEF2F2]"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                    <span>{ui.emergency.removeContact}</span>
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );
}
