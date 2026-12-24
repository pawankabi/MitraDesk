import React, { useMemo, useState } from 'react';
import {
  ArrowRightCircle,
  Calendar,
  Edit3,
  MessageSquare,
  Phone,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import type { Dictionary } from '../lib/i18n';
import type { LeadInput } from '../lib/firestoreService';
import {
  buildWhatsAppUrl,
  DATE_REGEX,
  FIELD_LIMITS,
  formatPhoneDisplay,
  getTodayISO,
  MOBILE_REGEX,
  normalizePhone,
} from '../lib/validation';
import type { Lead, LeadStatus } from '../types';

interface LeadsTabProps {
  t: Dictionary;
  leads: Lead[];
  companies: string[];
  existingLocations: string[];
  loading: boolean;
  prefillPhone?: string;
  onClearPrefill?: () => void;
  onCreateLead: (input: LeadInput) => Promise<void>;
  onUpdateLead: (leadId: string, input: LeadInput) => Promise<void>;
  onDeleteLead: (leadId: string) => Promise<void>;
  onConvertLead: (lead: Lead) => void;
  onCallLead: (lead: Lead) => void;
}

const EDITABLE_STATUSES: LeadStatus[] = ['new', 'follow_up', 'docs_pending', 'not_interested'];

export const LeadsTab: React.FC<LeadsTabProps> = ({
  t,
  leads,
  companies,
  existingLocations,
  loading,
  prefillPhone,
  onClearPrefill,
  onCreateLead,
  onUpdateLead,
  onDeleteLead,
  onConvertLead,
  onCallLead,
}) => {
  const [filterMode, setFilterMode] = useState<'all' | 'due_today' | LeadStatus>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [showForm, setShowForm] = useState<boolean>(!!prefillPhone);
  const [editingLead, setEditingLead] = useState<Lead | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Form state
  const [name, setName] = useState('');
  const [shopName, setShopName] = useState('');
  const [mobile, setMobile] = useState(prefillPhone ? normalizePhone(prefillPhone) : '');
  const [location, setLocation] = useState('');
  const [interestedCompany, setInterestedCompany] = useState(companies[0] || 'Spice Money');
  const [status, setStatus] = useState<LeadStatus>('new');
  const [followUpDate, setFollowUpDate] = useState('');
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const todayISO = getTodayISO();

  const dueTodayCount = useMemo(
    () =>
      leads.filter(
        (l) =>
          l.status !== 'converted' &&
          l.status !== 'not_interested' &&
          l.followUpDate &&
          l.followUpDate <= todayISO
      ).length,
    [leads, todayISO]
  );

  const filteredLeads = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const qDigits = searchQuery.replace(/\D/g, '');
    return leads.filter((lead) => {
      if (filterMode === 'due_today') {
        if (
          lead.status === 'converted' ||
          lead.status === 'not_interested' ||
          !lead.followUpDate ||
          lead.followUpDate > todayISO
        ) {
          return false;
        }
      } else if (filterMode !== 'all' && lead.status !== filterMode) {
        return false;
      }
      if (!q) return true;
      return (
        lead.name.toLowerCase().includes(q) ||
        lead.shopName.toLowerCase().includes(q) ||
        lead.location.toLowerCase().includes(q) ||
        lead.interestedCompany.toLowerCase().includes(q) ||
        (qDigits.length >= 3 && lead.mobile.includes(qDigits))
      );
    });
  }, [leads, filterMode, searchQuery, todayISO]);

  const openNewForm = (phone?: string) => {
    setEditingLead(null);
    setName('');
    setShopName('');
    setMobile(phone ? normalizePhone(phone) : '');
    setLocation('');
    setInterestedCompany(companies[0] || 'Spice Money');
    setStatus('new');
    setFollowUpDate(todayISO);
    setNotes('');
    setFormError(null);
    setShowForm(true);
  };

  const openEditForm = (lead: Lead) => {
    setEditingLead(lead);
    setName(lead.name);
    setShopName(lead.shopName);
    setMobile(lead.mobile);
    setLocation(lead.location);
    setInterestedCompany(lead.interestedCompany);
    setStatus(lead.status === 'converted' ? 'follow_up' : lead.status);
    setFollowUpDate(lead.followUpDate);
    setNotes(lead.notes);
    setFormError(null);
    setShowForm(true);
  };

  const closeForm = () => {
    setShowForm(false);
    setEditingLead(null);
    setFormError(null);
    onClearPrefill?.();
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const cleanMobile = normalizePhone(mobile);
    if (!name.trim() || !location.trim() || !interestedCompany.trim() || !cleanMobile) {
      setFormError(t.addForm.errRequired);
      return;
    }
    if (!MOBILE_REGEX.test(cleanMobile)) {
      setFormError(t.addForm.errMobile);
      return;
    }
    if (followUpDate && !DATE_REGEX.test(followUpDate)) {
      setFormError('Invalid date format.');
      return;
    }

    const input: LeadInput = {
      name: name.trim(),
      shopName: shopName.trim(),
      mobile: cleanMobile,
      location: location.trim(),
      interestedCompany: interestedCompany.trim(),
      status,
      followUpDate: followUpDate.trim(),
      notes: notes.trim(),
    };

    setSaving(true);
    try {
      if (editingLead) {
        await onUpdateLead(editingLead.id, input);
      } else {
        await onCreateLead(input);
      }
      closeForm();
    } finally {
      setSaving(false);
    }
  };

  const statusTextColor = (st: LeadStatus): string => {
    switch (st) {
      case 'converted':
        return 'text-emerald-700';
      case 'follow_up':
        return 'text-amber-700';
      case 'docs_pending':
        return 'text-blue-700';
      case 'not_interested':
        return 'text-slate-400';
      default:
        return 'text-slate-700';
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
            {t.leads.heading}
          </h1>
          <p className="mt-1 text-sm text-slate-600 tabular-nums">
            {leads.length} {t.leads.filterAll}
            {dueTodayCount > 0 ? ` · ${dueTodayCount} ${t.leads.filterDueToday}` : ''}
          </p>
        </div>

        <button
          type="button"
          onClick={() => openNewForm()}
          className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 active:scale-[0.98] transition whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>{t.leads.addLeadBtn}</span>
        </button>
      </div>

      {/* Add / Edit Lead Form Panel */}
      {showForm && (
        <form
          onSubmit={(e) => void handleSave(e)}
          className="rounded-2xl bg-white border border-slate-300 p-5 sm:p-6 space-y-4"
        >
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-display text-lg font-bold text-slate-900">
              {editingLead ? t.leads.editLeadTitle : t.leads.newLeadTitle}
            </h2>
            <button
              type="button"
              onClick={closeForm}
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100"
              aria-label="Close"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {formError && (
            <div className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-sm text-red-700">
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="lead-name" className="block text-xs font-semibold text-slate-700">
                {t.leads.nameLabel}
              </label>
              <input
                id="lead-name"
                type="text"
                required
                maxLength={FIELD_LIMITS.name}
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-blue-700 focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="lead-shop" className="block text-xs font-semibold text-slate-700">
                {t.leads.shopLabel}
              </label>
              <input
                id="lead-shop"
                type="text"
                maxLength={FIELD_LIMITS.shopName}
                value={shopName}
                onChange={(e) => setShopName(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-blue-700 focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="lead-mobile" className="block text-xs font-semibold text-slate-700">
                {t.leads.mobileLabel}
              </label>
              <input
                id="lead-mobile"
                type="tel"
                inputMode="numeric"
                required
                maxLength={15}
                value={mobile}
                onChange={(e) => setMobile(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 py-2 font-mono tabular-nums text-sm text-slate-900 focus:border-blue-700 focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="lead-location" className="block text-xs font-semibold text-slate-700">
                {t.leads.locationLabel}
              </label>
              <input
                id="lead-location"
                list="lead-locations-list"
                type="text"
                required
                maxLength={FIELD_LIMITS.location}
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-blue-700 focus:outline-none"
              />
              <datalist id="lead-locations-list">
                {existingLocations.map((loc) => (
                  <option key={loc} value={loc} />
                ))}
              </datalist>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="lead-company" className="block text-xs font-semibold text-slate-700">
                {t.leads.companyLabel}
              </label>
              <select
                id="lead-company"
                value={interestedCompany}
                onChange={(e) => setInterestedCompany(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-blue-700 focus:outline-none"
              >
                {companies.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
                <option value="Spice Money & Fino">Spice Money & Fino</option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label htmlFor="lead-status" className="block text-xs font-semibold text-slate-700">
                  {t.leads.statusLabel}
                </label>
                <select
                  id="lead-status"
                  value={status}
                  onChange={(e) => setStatus(e.target.value as LeadStatus)}
                  className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-700 focus:outline-none"
                >
                  {EDITABLE_STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {t.leads.statuses[st]}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="lead-followup" className="block text-xs font-semibold text-slate-700">
                  {t.leads.followUpLabel}
                </label>
                <input
                  id="lead-followup"
                  type="date"
                  value={followUpDate}
                  onChange={(e) => setFollowUpDate(e.target.value)}
                  className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3 py-2 font-mono text-xs text-slate-900 focus:border-blue-700 focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="lead-notes" className="block text-xs font-semibold text-slate-700">
              {t.leads.notesLabel}
            </label>
            <textarea
              id="lead-notes"
              rows={2}
              maxLength={FIELD_LIMITS.notes}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-blue-700 focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="submit"
              disabled={saving}
              className="min-h-[44px] rounded-xl bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-60"
            >
              {saving ? t.addForm.saving : t.leads.saveLead}
            </button>
            <button
              type="button"
              onClick={closeForm}
              className="min-h-[44px] rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              {t.retailers.cancel}
            </button>
          </div>
        </form>
      )}

      {/* Filter & Search Bar */}
      <section className="rounded-2xl bg-white border border-slate-200 p-4 space-y-3">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setFilterMode('all')}
            className={`min-h-[40px] px-3.5 py-1.5 rounded-xl text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              filterMode === 'all'
                ? 'bg-blue-700 text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200/80'
            }`}
          >
            {t.leads.filterAll} ({leads.length})
          </button>
          <button
            type="button"
            onClick={() => setFilterMode('due_today')}
            className={`min-h-[40px] px-3.5 py-1.5 rounded-xl text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              filterMode === 'due_today'
                ? 'bg-amber-700 text-white'
                : 'bg-amber-50 text-amber-900 hover:bg-amber-100'
            }`}
          >
            {t.leads.filterDueToday} ({dueTodayCount})
          </button>
          {(['new', 'follow_up', 'docs_pending', 'converted'] as LeadStatus[]).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setFilterMode(st)}
              className={`min-h-[40px] px-3.5 py-1.5 rounded-xl text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                filterMode === st
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200/80'
              }`}
            >
              {t.leads.statuses[st]}
            </button>
          ))}
        </div>

        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t.leads.searchPlaceholder}
            className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white pl-10 pr-4 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-700 focus:outline-none"
          />
        </div>
      </section>

      {/* Leads List */}
      {loading ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {[1, 2].map((i) => (
            <div key={i} className="h-44 rounded-2xl bg-white border border-slate-200 p-5 animate-pulse" />
          ))}
        </div>
      ) : filteredLeads.length === 0 ? (
        <div className="rounded-2xl bg-white border border-slate-200 p-8 text-center space-y-3">
          <h2 className="font-display text-base font-bold text-slate-900">{t.leads.emptyTitle}</h2>
          <p className="text-sm text-slate-600 max-w-md mx-auto">{t.leads.emptyDesc}</p>
          <button
            type="button"
            onClick={() => openNewForm()}
            className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800"
          >
            <Plus className="w-4 h-4" />
            <span>{t.leads.addLeadBtn}</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {filteredLeads.map((lead) => {
            const isConverted = lead.status === 'converted';
            const isDueToday = !isConverted && lead.followUpDate === todayISO;
            const isOverdue = !isConverted && !!lead.followUpDate && lead.followUpDate < todayISO;

            return (
              <article
                key={lead.id}
                className="rounded-2xl bg-white border border-slate-200 p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-slate-600">
                      <span className="font-semibold text-blue-700">{lead.interestedCompany}</span>
                      <span aria-hidden="true">·</span>
                      <span>{lead.location}</span>
                    </div>
                    <span className={`font-semibold shrink-0 ${statusTextColor(lead.status)}`}>
                      {t.leads.statuses[lead.status]}
                    </span>
                  </div>

                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="font-display text-lg font-bold text-slate-900">{lead.name}</h3>
                      {lead.shopName && <p className="text-sm text-slate-600">{lead.shopName}</p>}
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      {!isConverted && (
                        <button
                          type="button"
                          onClick={() => openEditForm(lead)}
                          title={t.retailers.edit}
                          className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 hover:text-blue-700"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(lead.id)}
                        title={t.retailers.delete}
                        className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-red-50 hover:text-red-700"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div className="space-y-1.5 text-sm">
                    <p className="font-mono tabular-nums font-medium text-slate-900">
                      +91 {formatPhoneDisplay(lead.mobile)}
                    </p>
                    {lead.followUpDate && (
                      <div className="flex items-center gap-1.5 text-xs">
                        <Calendar className="w-3.5 h-3.5 text-slate-400" />
                        <span className="font-mono tabular-nums text-slate-600">{lead.followUpDate}</span>
                        {isDueToday && (
                          <span className="font-semibold text-amber-700">· {t.leads.dueTodayTag}</span>
                        )}
                        {isOverdue && (
                          <span className="font-semibold text-red-700">· {t.leads.overdueTag}</span>
                        )}
                      </div>
                    )}
                    {lead.notes && <p className="text-xs text-slate-600 line-clamp-2">{lead.notes}</p>}
                  </div>
                </div>

                {confirmDeleteId === lead.id ? (
                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-red-700">{t.retailers.deleteConfirm}</span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="min-h-[38px] px-3 py-1 rounded-lg border border-slate-200 text-xs font-medium text-slate-700"
                      >
                        {t.retailers.cancel}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setConfirmDeleteId(null);
                          void onDeleteLead(lead.id);
                        }}
                        className="min-h-[38px] px-3 py-1 rounded-lg bg-red-600 text-xs font-semibold text-white"
                      >
                        {t.retailers.delete}
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="pt-3 border-t border-slate-100 space-y-2">
                    <div className="grid grid-cols-3 gap-2">
                      <button
                        type="button"
                        onClick={() => onCallLead(lead)}
                        className="min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-700 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-800 whitespace-nowrap"
                      >
                        <Phone className="w-3.5 h-3.5" />
                        <span>{t.retailers.call}</span>
                      </button>
                      <a
                        href={`sms:+91${lead.mobile.slice(-10)}`}
                        className="min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-100 whitespace-nowrap"
                      >
                        <MessageSquare className="w-3.5 h-3.5 text-blue-700" />
                        <span>{t.retailers.sms}</span>
                      </a>
                      <a
                        href={buildWhatsAppUrl(
                          lead.mobile,
                          `नमस्ते ${lead.name} जी, ${lead.interestedCompany} ID के संबंध में बात करनी थी।`
                        )}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-100 whitespace-nowrap"
                      >
                        <MessageSquare className="w-3.5 h-3.5 text-emerald-700" />
                        <span>{t.retailers.whatsapp}</span>
                      </a>
                    </div>

                    {!isConverted && (
                      <button
                        type="button"
                        onClick={() => onConvertLead(lead)}
                        className="min-h-[44px] w-full inline-flex items-center justify-center gap-2 rounded-xl border border-blue-200 bg-blue-50/70 px-4 py-2 text-xs font-semibold text-blue-800 hover:bg-blue-100 transition-colors"
                      >
                        <ArrowRightCircle className="w-4 h-4" />
                        <span>{t.leads.convertBtn}</span>
                      </button>
                    )}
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
