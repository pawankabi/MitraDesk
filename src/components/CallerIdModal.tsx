import React, { useMemo, useState } from 'react';
import {
  Briefcase,
  Check,
  Clock,
  MapPin,
  MessageSquare,
  Phone,
  Store,
  UserPlus,
  X,
} from 'lucide-react';
import type { Dictionary } from '../lib/i18n';
import {
  buildWhatsAppUrl,
  FIELD_LIMITS,
  formatPhoneDisplay,
  phoneMatchKey,
} from '../lib/validation';
import type { CallDirection, CallerMatch, CallLog } from '../types';

interface CallerIdModalProps {
  t: Dictionary;
  match: CallerMatch;
  direction: CallDirection;
  activeLogId: string | null;
  callLogs: CallLog[];
  onClose: () => void;
  onSaveCallNote: (note: string, direction: CallDirection) => Promise<void>;
  onAddAsRetailer: (phone: string) => void;
  onAddAsLead: (phone: string) => void;
}

export const CallerIdModal: React.FC<CallerIdModalProps> = ({
  t,
  match,
  direction,
  activeLogId,
  callLogs,
  onClose,
  onSaveCallNote,
  onAddAsRetailer,
  onAddAsLead,
}) => {
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [savedFeedback, setSavedFeedback] = useState(false);

  const key = phoneMatchKey(match.phoneNumber);

  const recentCalls = useMemo(
    () =>
      callLogs
        .filter((log) => phoneMatchKey(log.phoneNumber) === key && log.id !== activeLogId)
        .slice(0, 3),
    [callLogs, key, activeLogId]
  );

  const titleName =
    match.retailer?.name || match.lead?.name || t.caller.unknownNumber;
  const shopName = match.retailer?.shopName || match.lead?.shopName || '';
  const company = match.retailer?.company || match.lead?.interestedCompany || '';
  const location = match.retailer?.location || match.lead?.location || '';
  const address = match.retailer?.address || '';
  const businessType = match.retailer?.businessType || '';
  const details = match.retailer?.details || match.lead?.notes || '';
  const retailerId = match.retailer?.retailerId || '';

  const initials = titleName
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() || '')
    .join('');

  // Company color cue: Amber for Spice Money, Blue for Fino Bank, Slate otherwise
  const isSpice = company.toLowerCase().includes('spice');
  const isFino = company.toLowerCase().includes('fino');
  const headerToneClass =
    match.matchedType === 'retailer'
      ? isSpice
        ? 'bg-amber-600 text-white'
        : isFino
        ? 'bg-blue-700 text-white'
        : 'bg-slate-800 text-white'
      : match.matchedType === 'lead'
      ? 'bg-emerald-700 text-white'
      : 'bg-slate-800 text-white';

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSaveCallNote(note.trim(), direction);
      setSavedFeedback(true);
      setNote('');
      setTimeout(() => setSavedFeedback(false), 2000);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/60 backdrop-blur-xs p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Caller ID"
    >
      <div className="w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl bg-white overflow-hidden shadow-2xl max-h-[92vh] flex flex-col">
        <div className={`${headerToneClass} px-5 pt-5 pb-6 space-y-4 shrink-0`}>
          <div className="flex items-center justify-between gap-3">
            <span className="text-xs font-medium opacity-95">
              {match.matchedType === 'retailer'
                ? t.caller.matchedRetailer
                : match.matchedType === 'lead'
                ? t.caller.matchedLead
                : t.caller.unknownNumber}{' '}
              · {direction === 'incoming' ? t.caller.incoming : t.caller.outgoing}
              {match.matchedLabel ? ` · ${match.matchedLabel}` : ''}
            </span>
            <button
              type="button"
              onClick={onClose}
              className="min-h-[40px] min-w-[40px] -mr-2 flex items-center justify-center rounded-xl bg-white/15 hover:bg-white/25 transition-colors"
              aria-label={t.sync.close}
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-white/15 border border-white/25 flex items-center justify-center font-display text-xl font-bold shrink-0">
              {initials || '?'}
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-xl font-bold leading-tight truncate">
                {shopName || titleName}
              </h2>
              {shopName && (
                <p className="text-sm font-medium opacity-95 truncate">{titleName}</p>
              )}
              <p className="mt-0.5 font-mono tabular-nums text-xs opacity-90">
                +91 {formatPhoneDisplay(match.phoneNumber)}
              </p>
              {company && (
                <p className="mt-0.5 text-xs font-semibold opacity-95">
                  {company}
                  {retailerId ? ` · ID: ${retailerId}` : ''}
                </p>
              )}
            </div>
          </div>
        </div>

        <div className="p-5 space-y-4 overflow-y-auto">
          {match.matchedType !== 'unknown' ? (
            <div className="space-y-3 text-sm">
              {shopName && (
                <div className="flex items-start gap-3">
                  <Store className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                  <span className="font-medium text-slate-900">{shopName}</span>
                </div>
              )}
              {(location || address) && (
                <div className="flex items-start gap-3">
                  <MapPin className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                  <div className="space-y-0.5">
                    {location && <p className="font-medium text-slate-800">{location}</p>}
                    {address && <p className="text-xs text-slate-600">{address}</p>}
                  </div>
                </div>
              )}
              {businessType && (
                <div className="flex items-start gap-3">
                  <Briefcase className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                  <span className="text-slate-700">{businessType}</span>
                </div>
              )}
              {details && (
                <p className="rounded-xl bg-slate-50 border border-slate-200 p-3 text-xs text-slate-700 leading-relaxed">
                  {details}
                </p>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              <p className="text-sm text-slate-600">{t.caller.unknownDesc}</p>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => onAddAsRetailer(match.phoneNumber)}
                  className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-blue-700 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-800"
                >
                  <UserPlus className="w-4 h-4" />
                  <span>{t.caller.addAsRetailer}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onAddAsLead(match.phoneNumber)}
                  className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                >
                  <UserPlus className="w-4 h-4" />
                  <span>{t.caller.addAsLead}</span>
                </button>
              </div>
            </div>
          )}

          <div className="grid grid-cols-3 gap-2 pt-1">
            <a
              href={`tel:+91${match.phoneNumber.slice(-10)}`}
              className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-700 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-800"
            >
              <Phone className="w-4 h-4" />
              <span>{t.retailers.call}</span>
            </a>
            <a
              href={`sms:+91${match.phoneNumber.slice(-10)}`}
              className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-100"
            >
              <MessageSquare className="w-4 h-4 text-blue-700" />
              <span>{t.retailers.sms}</span>
            </a>
            <a
              href={buildWhatsAppUrl(match.phoneNumber)}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-100"
            >
              <MessageSquare className="w-4 h-4 text-emerald-700" />
              <span>{t.retailers.whatsapp}</span>
            </a>
          </div>

          <form onSubmit={(e) => void handleSave(e)} className="pt-3 border-t border-slate-100 space-y-2.5">
            <label htmlFor="caller-note" className="block text-xs font-semibold text-slate-700">
              {t.caller.callNoteLabel}
            </label>
            <textarea
              id="caller-note"
              rows={2}
              maxLength={FIELD_LIMITS.outcomeNote}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={t.caller.callNotePlaceholder}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-700 focus:outline-none"
            />
            <button
              type="submit"
              disabled={saving}
              className="min-h-[44px] w-full inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
            >
              {savedFeedback ? (
                <>
                  <Check className="w-4 h-4 text-emerald-400" />
                  <span>{t.caller.noteSaved}</span>
                </>
              ) : (
                <span>{saving ? t.addForm.saving : t.caller.saveNote}</span>
              )}
            </button>
          </form>

          {recentCalls.length > 0 && (
            <div className="pt-3 border-t border-slate-100 space-y-2">
              <h3 className="text-xs font-semibold text-slate-500">{t.caller.previousCalls}</h3>
              <div className="space-y-2">
                {recentCalls.map((log) => (
                  <div
                    key={log.id}
                    className="flex items-start justify-between gap-3 text-xs text-slate-600"
                  >
                    <div className="min-w-0">
                      <span className="font-medium text-slate-800">
                        {log.direction === 'incoming' ? t.caller.incoming : t.caller.outgoing}
                      </span>
                      {log.outcomeNote && (
                        <p className="text-slate-600 mt-0.5 break-words">{log.outcomeNote}</p>
                      )}
                    </div>
                    <span className="inline-flex items-center gap-1 font-mono tabular-nums text-slate-400 shrink-0">
                      <Clock className="w-3 h-3" />
                      {log.createdAt
                        ? log.createdAt.toDate().toLocaleDateString('en-IN', {
                            day: '2-digit',
                            month: 'short',
                          })
                        : '—'}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
