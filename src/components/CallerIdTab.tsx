import React, { useMemo, useState } from 'react';
import {
  Download,
  Phone,
  PhoneIncoming,
  PhoneOutgoing,
  Search,
  Trash2,
  UserPlus,
  X,
} from 'lucide-react';
import type { Dictionary } from '../lib/i18n';
import { exportRetailersToVcf } from '../lib/exportUtils';
import { formatPhoneDisplay, normalizePhone } from '../lib/validation';
import type { CallDirection, CallerMatch, CallLog, Retailer } from '../types';

interface CallerIdTabProps {
  t: Dictionary;
  retailers: Retailer[];
  callLogs: CallLog[];
  loading: boolean;
  lookupPhone: (rawPhone: string) => CallerMatch;
  onOpenCallerPopup: (phone: string, direction: CallDirection, autoLog: boolean) => void;
  onAddAsRetailer: (phone: string) => void;
  onAddAsLead: (phone: string) => void;
  onDeleteLog: (logId: string) => Promise<void>;
}

export const CallerIdTab: React.FC<CallerIdTabProps> = ({
  t,
  retailers,
  callLogs,
  loading,
  lookupPhone,
  onOpenCallerPopup,
  onAddAsRetailer,
  onAddAsLead,
  onDeleteLog,
}) => {
  const [numberInput, setNumberInput] = useState('');
  const [historyFilter, setHistoryFilter] = useState<'all' | CallDirection>('all');

  const cleanDigits = normalizePhone(numberInput);
  const liveMatch = useMemo(() => {
    if (cleanDigits.length < 7) return null;
    return lookupPhone(cleanDigits);
  }, [cleanDigits, lookupPhone]);

  const filteredLogs = useMemo(() => {
    if (historyFilter === 'all') return callLogs;
    return callLogs.filter((l) => l.direction === historyFilter);
  }, [callLogs, historyFilter]);

  const formatTimestamp = (log: CallLog): string => {
    if (!log.createdAt) return 'Just now';
    const d = log.createdAt.toDate();
    return d.toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
          {t.caller.heading}
        </h1>
        <p className="mt-1 text-sm text-slate-600">{t.caller.lookupHint}</p>
      </div>

      {/* Instant Truecaller-Style Number Lookup Box */}
      <section className="rounded-2xl bg-white border border-slate-200 p-5 space-y-4">
        <label htmlFor="caller-lookup-input" className="block text-sm font-semibold text-slate-900">
          {t.caller.lookupLabel}
        </label>

        <div className="relative">
          <Search className="w-5 h-5 text-blue-700 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            id="caller-lookup-input"
            type="tel"
            inputMode="numeric"
            value={numberInput}
            onChange={(e) => setNumberInput(e.target.value)}
            placeholder={t.caller.lookupPlaceholder}
            className="min-h-[52px] w-full rounded-xl border border-slate-300 bg-slate-50/50 pl-11 pr-11 py-3 font-mono tabular-nums text-base text-slate-900 placeholder:font-sans placeholder:text-sm placeholder:text-slate-400 focus:bg-white focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/15"
          />
          {numberInput && (
            <button
              type="button"
              onClick={() => setNumberInput('')}
              className="absolute right-2 top-1/2 -translate-y-1/2 min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-400 hover:text-slate-700"
              aria-label="Clear"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Live Match Result Card */}
        {liveMatch && (
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 sm:p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
              <div className="space-y-1">
                <p
                  className={`text-xs font-semibold ${
                    liveMatch.matchedType === 'retailer'
                      ? 'text-blue-700'
                      : liveMatch.matchedType === 'lead'
                      ? 'text-amber-700'
                      : 'text-slate-500'
                  }`}
                >
                  {liveMatch.matchedType === 'retailer'
                    ? t.caller.matchedRetailer
                    : liveMatch.matchedType === 'lead'
                    ? t.caller.matchedLead
                    : t.caller.unknownNumber}
                  {liveMatch.matchedLabel ? ` · ${liveMatch.matchedLabel}` : ''}
                </p>

                <h2 className="font-display text-xl font-bold text-slate-900">
                  {liveMatch.retailer?.shopName ||
                    liveMatch.retailer?.name ||
                    liveMatch.lead?.name ||
                    formatPhoneDisplay(cleanDigits)}
                </h2>

                {liveMatch.retailer?.shopName && (
                  <p className="text-sm font-medium text-slate-800">{liveMatch.retailer.name}</p>
                )}

                {(liveMatch.retailer || liveMatch.lead) && (
                  <p className="text-sm text-slate-700">
                    {[
                      liveMatch.retailer?.company || liveMatch.lead?.interestedCompany,
                      liveMatch.retailer?.location || liveMatch.lead?.location,
                      liveMatch.retailer?.address,
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                )}

                {liveMatch.retailer?.retailerId && (
                  <p className="font-mono text-xs text-slate-600 tabular-nums">
                    ID: {liveMatch.retailer.retailerId}
                    {liveMatch.retailer.businessType ? ` · ${liveMatch.retailer.businessType}` : ''}
                  </p>
                )}

                {liveMatch.matchedType === 'unknown' && (
                  <p className="text-sm text-slate-600">{t.caller.unknownDesc}</p>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {cleanDigits.length >= 10 && (
                <>
                  <button
                    type="button"
                    onClick={() => onOpenCallerPopup(cleanDigits, 'incoming', true)}
                    className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800 whitespace-nowrap"
                  >
                    <PhoneIncoming className="w-4 h-4" />
                    <span>{t.caller.logIncoming}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenCallerPopup(cleanDigits, 'outgoing', false)}
                    className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-100 whitespace-nowrap"
                  >
                    <span>{t.caller.openCard}</span>
                  </button>
                </>
              )}
              {liveMatch.matchedType === 'unknown' && cleanDigits.length >= 10 && (
                <>
                  <button
                    type="button"
                    onClick={() => onAddAsRetailer(cleanDigits)}
                    className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50 px-3.5 py-2 text-xs font-semibold text-blue-800 hover:bg-blue-100 whitespace-nowrap"
                  >
                    <UserPlus className="w-4 h-4" />
                    <span>{t.caller.addAsRetailer}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onAddAsLead(cleanDigits)}
                    className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 whitespace-nowrap"
                  >
                    <UserPlus className="w-4 h-4" />
                    <span>{t.caller.addAsLead}</span>
                  </button>
                </>
              )}
            </div>
          </div>
        )}

        {/* Transparent Web App Note + 1-Click VCF Sync */}
        <div className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-0.5">
            <p className="text-xs font-semibold text-slate-800">{t.caller.pwaNoteTitle}</p>
            <p className="text-xs text-slate-500 leading-relaxed max-w-2xl">{t.caller.pwaNoteBody}</p>
          </div>
          {retailers.length > 0 && (
            <button
              type="button"
              onClick={() => exportRetailersToVcf(retailers)}
              className="min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5 text-blue-700" />
              <span>{t.caller.exportVcfCta}</span>
            </button>
          )}
        </div>
      </section>

      {/* Call History Section */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="font-display text-lg font-bold text-slate-900">
            {t.caller.historyHeading}{' '}
            <span className="text-sm font-normal text-slate-500 tabular-nums">
              ({filteredLogs.length})
            </span>
          </h2>

          <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-200/70 self-start sm:self-auto">
            {(['all', 'incoming', 'outgoing'] as const).map((dir) => (
              <button
                key={dir}
                type="button"
                onClick={() => setHistoryFilter(dir)}
                className={`min-h-[36px] px-3 py-1 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  historyFilter === dir
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {dir === 'all'
                  ? t.caller.filterAll
                  : dir === 'incoming'
                  ? t.caller.filterIncoming
                  : t.caller.filterOutgoing}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-20 rounded-2xl bg-white border border-slate-200 animate-pulse" />
            ))}
          </div>
        ) : filteredLogs.length === 0 ? (
          <div className="rounded-2xl bg-white border border-slate-200 p-8 text-center space-y-2">
            <h3 className="font-display text-base font-bold text-slate-900">{t.caller.noHistory}</h3>
            <p className="text-sm text-slate-600 max-w-md mx-auto">{t.caller.noHistoryDesc}</p>
          </div>
        ) : (
          <div className="rounded-2xl bg-white border border-slate-200 divide-y divide-slate-100 overflow-hidden">
            {filteredLogs.map((log) => (
              <div
                key={log.id}
                className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/70 transition-colors"
              >
                <button
                  type="button"
                  onClick={() => onOpenCallerPopup(log.phoneNumber, log.direction, false)}
                  className="flex items-start gap-3.5 text-left min-w-0 flex-1"
                >
                  <div
                    className={`mt-0.5 w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                      log.direction === 'incoming'
                        ? 'bg-blue-50 text-blue-700'
                        : 'bg-emerald-50 text-emerald-700'
                    }`}
                  >
                    {log.direction === 'incoming' ? (
                      <PhoneIncoming className="w-4 h-4" />
                    ) : (
                      <PhoneOutgoing className="w-4 h-4" />
                    )}
                  </div>

                  <div className="min-w-0 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                      <span className="font-display text-sm font-bold text-slate-900 truncate">
                        {log.matchedName || formatPhoneDisplay(log.phoneNumber)}
                      </span>
                      <span className="font-mono text-xs text-slate-500 tabular-nums">
                        +91 {formatPhoneDisplay(log.phoneNumber)}
                      </span>
                    </div>

                    {(log.shopName || log.company || log.location) && (
                      <p className="text-xs text-slate-600 truncate">
                        {[log.shopName, log.company, log.location].filter(Boolean).join(' · ')}
                      </p>
                    )}

                    {log.outcomeNote && (
                      <p className="text-xs text-slate-700 pt-0.5 break-words">{log.outcomeNote}</p>
                    )}

                    <p className="text-[11px] font-mono tabular-nums text-slate-400 pt-0.5">
                      {log.direction === 'incoming' ? t.caller.incoming : t.caller.outgoing} ·{' '}
                      {formatTimestamp(log)}
                    </p>
                  </div>
                </button>

                <div className="flex items-center gap-1.5 self-end sm:self-center shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      onOpenCallerPopup(log.phoneNumber, 'outgoing', true);
                      window.location.href = `tel:+91${log.phoneNumber.slice(-10)}`;
                    }}
                    title={t.caller.callNow}
                    className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 hover:bg-emerald-100 transition-colors"
                  >
                    <Phone className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => void onDeleteLog(log.id)}
                    title={t.retailers.delete}
                    className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-400 hover:bg-red-50 hover:text-red-700 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
