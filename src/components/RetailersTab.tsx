import React, { useMemo, useState } from 'react';
import {
  Download,
  Edit3,
  MapPin,
  MessageSquare,
  Phone,
  PhoneForwarded,
  Plus,
  Search,
  Trash2,
  UserCheck,
  UserX,
  X,
} from 'lucide-react';
import type { Dictionary } from '../lib/i18n';
import { exportRetailersToCsv, exportRetailersToVcf } from '../lib/exportUtils';
import {
  buildWhatsAppUrl,
  formatPhoneDisplay,
  getRetailerAltContacts,
} from '../lib/validation';
import type { Retailer, RetailerStatus } from '../types';

interface RetailersTabProps {
  t: Dictionary;
  retailers: Retailer[];
  companies: string[];
  loading: boolean;
  onAddNew: () => void;
  onEdit: (retailer: Retailer) => void;
  onDelete: (retailerId: string) => Promise<void>;
  onToggleStatus: (retailerId: string, status: RetailerStatus) => Promise<void>;
  onCallRetailer: (retailer: Retailer, phone: string) => void;
  onOpenCallerCard: (retailer: Retailer) => void;
  onLoadDemo: () => Promise<void>;
}

export const RetailersTab: React.FC<RetailersTabProps> = ({
  t,
  retailers,
  companies,
  loading,
  onAddNew,
  onEdit,
  onDelete,
  onToggleStatus,
  onCallRetailer,
  onOpenCallerCard,
  onLoadDemo,
}) => {
  const [selectedCompany, setSelectedCompany] = useState<string>('ALL');
  const [selectedLocation, setSelectedLocation] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<'all' | RetailerStatus>('all');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [seeding, setSeeding] = useState(false);

  const locationsForCompany = useMemo(() => {
    const map = new Map<string, number>();
    for (const r of retailers) {
      if (selectedCompany !== 'ALL' && r.company !== selectedCompany) continue;
      map.set(r.location, (map.get(r.location) || 0) + 1);
    }
    return Array.from(map.entries()).sort((a, b) => a[0].localeCompare(b[0]));
  }, [retailers, selectedCompany]);

  const handleSelectCompany = (comp: string) => {
    setSelectedCompany(comp);
    setSelectedLocation('ALL');
  };

  const filteredRetailers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const qDigits = searchQuery.replace(/\D/g, '');
    return retailers.filter((r) => {
      if (selectedCompany !== 'ALL' && r.company !== selectedCompany) return false;
      if (selectedLocation !== 'ALL' && r.location !== selectedLocation) return false;
      if (statusFilter !== 'all' && r.status !== statusFilter) return false;
      if (!q) return true;
      const alts = getRetailerAltContacts(r);
      return (
        r.name.toLowerCase().includes(q) ||
        r.shopName.toLowerCase().includes(q) ||
        r.retailerId.toLowerCase().includes(q) ||
        r.location.toLowerCase().includes(q) ||
        (r.address || '').toLowerCase().includes(q) ||
        r.company.toLowerCase().includes(q) ||
        r.businessType.toLowerCase().includes(q) ||
        alts.some((a) => a.label.toLowerCase().includes(q)) ||
        (qDigits.length >= 3 &&
          (r.mobile.includes(qDigits) || alts.some((a) => a.phone.includes(qDigits))))
      );
    });
  }, [retailers, selectedCompany, selectedLocation, statusFilter, searchQuery]);

  const companyCounts = useMemo(() => {
    const counts: Record<string, number> = { ALL: retailers.length };
    for (const r of retailers) {
      counts[r.company] = (counts[r.company] || 0) + 1;
    }
    return counts;
  }, [retailers]);

  const activeCount = useMemo(
    () => retailers.filter((r) => r.status === 'active').length,
    [retailers]
  );

  const handleLoadDemo = async () => {
    setSeeding(true);
    try {
      await onLoadDemo();
    } finally {
      setSeeding(false);
    }
  };

  const hasFilters =
    selectedCompany !== 'ALL' ||
    selectedLocation !== 'ALL' ||
    statusFilter !== 'all' ||
    searchQuery.trim().length > 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
            {t.retailers.heading}
          </h1>
          <p className="mt-1 text-sm text-slate-600 tabular-nums">
            {filteredRetailers.length} {t.retailers.totalShown} · {activeCount}{' '}
            {t.retailers.statusActive}
          </p>
        </div>

        {retailers.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => exportRetailersToCsv(filteredRetailers)}
              className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5 text-slate-500" />
              <span>{t.retailers.exportCsv}</span>
            </button>
            <button
              type="button"
              onClick={() => exportRetailersToVcf(filteredRetailers)}
              className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5 text-blue-700" />
              <span>{t.retailers.exportVcf}</span>
            </button>
          </div>
        )}
      </div>

      {/* Cascading 3-Step Filter Panel */}
      <section className="rounded-2xl bg-white border border-slate-200 p-4 sm:p-5 space-y-4">
        <div className="space-y-2">
          <label className="block text-xs font-semibold text-slate-700">
            {t.retailers.step1Company}
          </label>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => handleSelectCompany('ALL')}
              className={`min-h-[44px] px-4 py-2 rounded-xl text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                selectedCompany === 'ALL'
                  ? 'bg-blue-700 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200/80'
              }`}
            >
              {t.retailers.allCompanies}{' '}
              <span className="tabular-nums opacity-80">({companyCounts.ALL || 0})</span>
            </button>
            {companies.map((comp) => (
              <button
                key={comp}
                type="button"
                onClick={() => handleSelectCompany(comp)}
                className={`min-h-[44px] px-4 py-2 rounded-xl text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                  selectedCompany === comp
                    ? 'bg-blue-700 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200/80'
                }`}
              >
                {comp}{' '}
                <span className="tabular-nums opacity-80">({companyCounts[comp] || 0})</span>
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 pt-1">
          <div className="md:col-span-5 space-y-1.5">
            <label htmlFor="location-filter" className="block text-xs font-semibold text-slate-700">
              {t.retailers.step2Location}
            </label>
            <select
              id="location-filter"
              value={selectedLocation}
              onChange={(e) => setSelectedLocation(e.target.value)}
              className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/15"
            >
              <option value="ALL">
                {t.retailers.allLocations} ({locationsForCompany.length})
              </option>
              {locationsForCompany.map(([loc, count]) => (
                <option key={loc} value={loc}>
                  {loc} ({count})
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-7 space-y-1.5">
            <label htmlFor="retailer-search" className="block text-xs font-semibold text-slate-700">
              {t.retailers.step3Search}
            </label>
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="retailer-search"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t.retailers.searchPlaceholder}
                className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white pl-10 pr-10 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/15"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2 top-1/2 -translate-y-1/2 min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-slate-400 hover:text-slate-700"
                  aria-label="Clear search"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
          <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-100">
            {(['all', 'active', 'inactive'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`min-h-[36px] px-3 py-1 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  statusFilter === st
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {st === 'all'
                  ? t.retailers.statusAll
                  : st === 'active'
                  ? t.retailers.statusActive
                  : t.retailers.statusInactive}
              </button>
            ))}
          </div>

          {hasFilters && (
            <button
              type="button"
              onClick={() => {
                setSelectedCompany('ALL');
                setSelectedLocation('ALL');
                setStatusFilter('all');
                setSearchQuery('');
              }}
              className="text-xs font-medium text-blue-700 hover:text-blue-800 underline underline-offset-2"
            >
              {t.retailers.clearFilters}
            </button>
          )}
        </div>
      </section>

      {loading ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className="h-44 rounded-2xl bg-white border border-slate-200 p-5 animate-pulse space-y-3"
            >
              <div className="h-5 w-44 rounded bg-slate-200" />
              <div className="h-4 w-64 rounded bg-slate-100" />
              <div className="h-4 w-36 rounded bg-slate-100" />
              <div className="pt-3 flex gap-2">
                <div className="h-10 flex-1 rounded-xl bg-slate-100" />
                <div className="h-10 flex-1 rounded-xl bg-slate-100" />
              </div>
            </div>
          ))}
        </div>
      ) : retailers.length === 0 ? (
        <div className="rounded-2xl bg-white border border-slate-200 p-8 sm:p-10 text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-700 flex items-center justify-center mx-auto">
            <Plus className="w-6 h-6" />
          </div>
          <div className="space-y-1.5 max-w-md mx-auto">
            <h2 className="font-display text-lg font-bold text-slate-900">
              {t.retailers.emptyTitle}
            </h2>
            <p className="text-sm text-slate-600">{t.retailers.emptyDesc}</p>
          </div>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={onAddNew}
              className="min-h-[44px] w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>{t.retailers.emptyCta}</span>
            </button>
            <button
              type="button"
              disabled={seeding}
              onClick={() => void handleLoadDemo()}
              className="min-h-[44px] w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors disabled:opacity-60"
            >
              <span>{seeding ? '...' : t.retailers.loadDemo}</span>
            </button>
          </div>
        </div>
      ) : filteredRetailers.length === 0 ? (
        <div className="rounded-2xl bg-white border border-slate-200 p-8 text-center space-y-3">
          <h2 className="font-display text-base font-bold text-slate-900">
            {t.retailers.noMatchTitle}
          </h2>
          <p className="text-sm text-slate-600">{t.retailers.noMatchDesc}</p>
          <button
            type="button"
            onClick={() => {
              setSelectedCompany('ALL');
              setSelectedLocation('ALL');
              setStatusFilter('all');
              setSearchQuery('');
            }}
            className="min-h-[44px] inline-flex items-center justify-center rounded-xl bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
          >
            {t.retailers.clearFilters}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {filteredRetailers.map((retailer) => {
            const isSpice = retailer.company.toLowerCase().includes('spice');
            const isFino = retailer.company.toLowerCase().includes('fino');
            const companyTextClass = isSpice
              ? 'text-amber-700'
              : isFino
              ? 'text-blue-700'
              : 'text-slate-700';
            const altList = getRetailerAltContacts(retailer);

            return (
              <article
                key={retailer.id}
                className="rounded-2xl bg-white border border-slate-200 p-5 flex flex-col justify-between gap-4 hover:border-slate-300 transition-colors"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-slate-500">
                      <span className={`font-semibold ${companyTextClass}`}>{retailer.company}</span>
                      <span aria-hidden="true">·</span>
                      <span className="text-slate-700 font-medium">{retailer.location}</span>
                      {retailer.retailerId && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums text-slate-600">
                            {t.retailers.idLabel}: {retailer.retailerId}
                          </span>
                        </>
                      )}
                    </div>
                    <span
                      className={`text-xs font-medium shrink-0 ${
                        retailer.status === 'active' ? 'text-emerald-700' : 'text-slate-400'
                      }`}
                    >
                      {retailer.status === 'active'
                        ? t.retailers.statusActive
                        : t.retailers.statusInactive}
                    </span>
                  </div>

                  <div className="flex items-start justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => onOpenCallerCard(retailer)}
                      className="text-left group focus:outline-none"
                    >
                      <h3 className="font-display text-lg font-bold text-slate-900 group-hover:text-blue-700 transition-colors leading-snug">
                        {retailer.name}
                      </h3>
                      {retailer.shopName && (
                        <p className="text-sm text-slate-600 mt-0.5">{retailer.shopName}</p>
                      )}
                    </button>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          void onToggleStatus(
                            retailer.id,
                            retailer.status === 'active' ? 'inactive' : 'active'
                          )
                        }
                        title={
                          retailer.status === 'active'
                            ? t.retailers.markInactive
                            : t.retailers.markActive
                        }
                        className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 hover:text-slate-800 transition-colors"
                      >
                        {retailer.status === 'active' ? (
                          <UserCheck className="w-4 h-4 text-emerald-700" />
                        ) : (
                          <UserX className="w-4 h-4 text-slate-400" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => onEdit(retailer)}
                        title={t.retailers.edit}
                        className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 hover:text-blue-700 transition-colors"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(retailer.id)}
                        title={t.retailers.delete}
                        className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-red-50 hover:text-red-700 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Primary + All Labeled Alternate Numbers & Full Address */}
                  <div className="space-y-1.5 text-sm">
                    <div className="font-mono tabular-nums font-semibold text-slate-900">
                      +91 {formatPhoneDisplay(retailer.mobile)}
                    </div>

                    {altList.length > 0 && (
                      <div className="flex flex-wrap gap-x-3 gap-y-1">
                        {altList.map((alt, i) => (
                          <button
                            key={`${alt.phone}-${i}`}
                            type="button"
                            onClick={() => onCallRetailer(retailer, alt.phone)}
                            className="inline-flex items-center gap-1 text-xs text-slate-600 hover:text-blue-700 underline underline-offset-2 font-mono tabular-nums"
                          >
                            <PhoneForwarded className="w-3 h-3 shrink-0" />
                            <span>
                              {alt.label ? `${alt.label}: ` : `${t.retailers.altLabel}: `}
                              {formatPhoneDisplay(alt.phone)}
                            </span>
                          </button>
                        ))}
                      </div>
                    )}

                    {retailer.address && (
                      <p className="flex items-start gap-1.5 text-xs text-slate-600">
                        <MapPin className="w-3.5 h-3.5 text-slate-400 mt-0.5 shrink-0" />
                        <span className="line-clamp-2">{retailer.address}</span>
                      </p>
                    )}

                    {retailer.businessType && (
                      <p className="text-xs text-slate-600 line-clamp-1">{retailer.businessType}</p>
                    )}
                    {retailer.details && (
                      <p className="text-xs text-slate-500 line-clamp-2">{retailer.details}</p>
                    )}
                    {retailer.hasPendingWrites && (
                      <p className="text-xs font-medium text-amber-700">{t.retailers.pendingTag}</p>
                    )}
                  </div>
                </div>

                {confirmDeleteId === retailer.id ? (
                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-3">
                    <span className="text-xs font-medium text-red-700">
                      {t.retailers.deleteConfirm}
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="min-h-[38px] px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50"
                      >
                        {t.retailers.cancel}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setConfirmDeleteId(null);
                          void onDelete(retailer.id);
                        }}
                        className="min-h-[38px] px-3 py-1.5 rounded-lg bg-red-600 text-xs font-semibold text-white hover:bg-red-700"
                      >
                        {t.retailers.delete}
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="pt-3 border-t border-slate-100 grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() => onCallRetailer(retailer, retailer.mobile)}
                      className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-700 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-800 active:scale-[0.98] transition whitespace-nowrap"
                    >
                      <Phone className="w-4 h-4 shrink-0" />
                      <span>{t.retailers.call}</span>
                    </button>
                    <a
                      href={`sms:+91${retailer.mobile.slice(-10)}`}
                      className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-100 active:scale-[0.98] transition whitespace-nowrap"
                    >
                      <MessageSquare className="w-4 h-4 shrink-0 text-blue-700" />
                      <span>{t.retailers.sms}</span>
                    </a>
                    <a
                      href={buildWhatsAppUrl(
                        retailer.mobile,
                        `नमस्ते ${retailer.name} जी (${retailer.company}), `
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-100 active:scale-[0.98] transition whitespace-nowrap"
                    >
                      <MessageSquare className="w-4 h-4 shrink-0 text-emerald-700" />
                      <span>{t.retailers.whatsapp}</span>
                    </a>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
