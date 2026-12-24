import React, { useEffect, useState } from 'react';
import { ArrowLeft, Check, Plus, Trash2, WifiOff } from 'lucide-react';
import type { Dictionary } from '../lib/i18n';
import type { RetailerInput } from '../lib/firestoreService';
import {
  FIELD_LIMITS,
  getRetailerAltContacts,
  MOBILE_REGEX,
  normalizePhone,
  OPT_MOBILE_REGEX,
} from '../lib/validation';
import {
  ALT_CONTACT_LABELS,
  BUSINESS_SERVICES,
  type AltContact,
  type Lead,
  type Retailer,
  type RetailerStatus,
} from '../types';

interface AddRetailerTabProps {
  t: Dictionary;
  companies: string[];
  existingLocations: string[];
  editingRetailer: Retailer | null;
  convertingLead: Lead | null;
  prefillPhone?: string;
  isOnline: boolean;
  onAddCustomCompany: (name: string) => Promise<void>;
  onSubmitNew: (input: RetailerInput) => Promise<void>;
  onSubmitEdit: (docId: string, input: RetailerInput) => Promise<void>;
  onSubmitConvertLead: (leadId: string, input: RetailerInput) => Promise<void>;
  onCancel: () => void;
}

export const AddRetailerTab: React.FC<AddRetailerTabProps> = ({
  t,
  companies,
  existingLocations,
  editingRetailer,
  convertingLead,
  prefillPhone,
  isOnline,
  onAddCustomCompany,
  onSubmitNew,
  onSubmitEdit,
  onSubmitConvertLead,
  onCancel,
}) => {
  const [company, setCompany] = useState<string>(companies[0] || 'Spice Money');
  const [newCompanyInput, setNewCompanyInput] = useState<string>('');
  const [showAddCompany, setShowAddCompany] = useState<boolean>(false);
  const [location, setLocation] = useState<string>('');
  const [address, setAddress] = useState<string>('');
  const [name, setName] = useState<string>('');
  const [shopName, setShopName] = useState<string>('');
  const [retailerId, setRetailerId] = useState<string>('');
  const [mobile, setMobile] = useState<string>('');
  const [altContacts, setAltContacts] = useState<AltContact[]>([]);
  const [selectedServices, setSelectedServices] = useState<string[]>([]);
  const [details, setDetails] = useState<string>('');
  const [status, setStatus] = useState<RetailerStatus>('active');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState<boolean>(false);

  const isHindi = t.tabs.retailers === 'रिटेलर्स';

  useEffect(() => {
    if (editingRetailer) {
      setCompany(editingRetailer.company);
      setLocation(editingRetailer.location);
      setAddress(editingRetailer.address || '');
      setName(editingRetailer.name);
      setShopName(editingRetailer.shopName);
      setRetailerId(editingRetailer.retailerId);
      setMobile(editingRetailer.mobile);
      setAltContacts(getRetailerAltContacts(editingRetailer));
      setSelectedServices(
        editingRetailer.businessType
          ? editingRetailer.businessType.split(',').map((s) => s.trim()).filter(Boolean)
          : []
      );
      setDetails(editingRetailer.details);
      setStatus(editingRetailer.status);
    } else if (convertingLead) {
      setCompany(
        companies.includes(convertingLead.interestedCompany)
          ? convertingLead.interestedCompany
          : companies[0] || 'Spice Money'
      );
      setLocation(convertingLead.location);
      setAddress('');
      setName(convertingLead.name);
      setShopName(convertingLead.shopName);
      setRetailerId('');
      setMobile(convertingLead.mobile);
      setAltContacts([]);
      setSelectedServices([]);
      setDetails(convertingLead.notes);
      setStatus('active');
    } else {
      setCompany(companies[0] || 'Spice Money');
      setLocation('');
      setAddress('');
      setName('');
      setShopName('');
      setRetailerId('');
      setMobile(prefillPhone ? normalizePhone(prefillPhone) : '');
      setAltContacts([]);
      setSelectedServices([]);
      setDetails('');
      setStatus('active');
    }
    setErrorMsg(null);
  }, [editingRetailer, convertingLead, prefillPhone, companies]);

  const toggleService = (service: string) => {
    setSelectedServices((prev) =>
      prev.includes(service) ? prev.filter((s) => s !== service) : [...prev, service]
    );
  };

  const handleAddAltContact = () => {
    if (altContacts.length >= FIELD_LIMITS.altContactsMax) return;
    setAltContacts((prev) => [...prev, { phone: '', label: '' }]);
  };

  const handleUpdateAltContact = (idx: number, patch: Partial<AltContact>) => {
    setAltContacts((prev) =>
      prev.map((item, i) => (i === idx ? { ...item, ...patch } : item))
    );
  };

  const handleRemoveAltContact = (idx: number) => {
    setAltContacts((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleAddCompany = async () => {
    const trimmed = newCompanyInput.trim().slice(0, FIELD_LIMITS.company);
    if (!trimmed) return;
    await onAddCustomCompany(trimmed);
    setCompany(trimmed);
    setNewCompanyInput('');
    setShowAddCompany(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const cleanMobile = normalizePhone(mobile);
    if (!company.trim() || !location.trim() || !name.trim() || !cleanMobile) {
      setErrorMsg(t.addForm.errRequired);
      return;
    }
    if (!MOBILE_REGEX.test(cleanMobile)) {
      setErrorMsg(t.addForm.errMobile);
      return;
    }

    const cleanedAlts: AltContact[] = [];
    const seen = new Set<string>([cleanMobile.slice(-10)]);
    for (const row of altContacts) {
      if (!row.phone.trim()) continue;
      const cleanAlt = normalizePhone(row.phone);
      if (!OPT_MOBILE_REGEX.test(cleanAlt) || cleanAlt.length < 10) {
        setErrorMsg(t.addForm.errAltMobile);
        return;
      }
      const key = cleanAlt.slice(-10);
      if (seen.has(key)) continue;
      seen.add(key);
      cleanedAlts.push({
        phone: cleanAlt,
        label: row.label.trim().slice(0, FIELD_LIMITS.altContactLabel),
      });
    }

    const payload: RetailerInput = {
      company: company.trim(),
      location: location.trim(),
      address: address.trim().slice(0, FIELD_LIMITS.address),
      name: name.trim(),
      shopName: shopName.trim(),
      retailerId: retailerId.trim(),
      mobile: cleanMobile,
      altMobile: cleanedAlts[0]?.phone || '',
      altContacts: cleanedAlts.slice(0, FIELD_LIMITS.altContactsMax),
      businessType: selectedServices.join(', ').slice(0, FIELD_LIMITS.businessType),
      details: details.trim(),
      status,
    };

    setSubmitting(true);
    try {
      if (editingRetailer) {
        await onSubmitEdit(editingRetailer.id, payload);
      } else if (convertingLead) {
        await onSubmitConvertLead(convertingLead.id, payload);
      } else {
        await onSubmitNew(payload);
        setName('');
        setShopName('');
        setRetailerId('');
        setAddress('');
        setMobile('');
        setAltContacts([]);
        setSelectedServices([]);
        setDetails('');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-3xl space-y-5">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
            {editingRetailer ? t.addForm.editHeading : t.addForm.addHeading}
          </h1>
          <p className="mt-1 text-sm text-slate-600">{t.addForm.offlineHint}</p>
        </div>

        {(editingRetailer || convertingLead) && (
          <button
            type="button"
            onClick={onCancel}
            className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{t.addForm.cancelEdit}</span>
          </button>
        )}
      </div>

      {convertingLead && (
        <div className="rounded-xl bg-blue-50 border border-blue-200 px-4 py-3 text-sm font-medium text-blue-900">
          {t.addForm.convertBanner}
        </div>
      )}

      {!isOnline && (
        <div className="rounded-xl bg-amber-50 border border-amber-200 px-4 py-3 flex items-center gap-2.5 text-sm text-amber-900">
          <WifiOff className="w-4 h-4 shrink-0 text-amber-700" />
          <span>{t.sync.offlineBanner}</span>
        </div>
      )}

      <form
        onSubmit={(e) => void handleSubmit(e)}
        className="rounded-2xl bg-white border border-slate-200 p-5 sm:p-6 space-y-5"
      >
        {errorMsg && (
          <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
            {errorMsg}
          </div>
        )}

        {/* Company + Location Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="ret-company" className="text-xs font-semibold text-slate-700">
                {t.addForm.companyLabel}
              </label>
              <button
                type="button"
                onClick={() => setShowAddCompany((v) => !v)}
                className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:text-blue-800"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{t.addForm.addCompanyBtn}</span>
              </button>
            </div>
            <select
              id="ret-company"
              value={company}
              onChange={(e) => setCompany(e.target.value)}
              className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/15"
            >
              {companies.map((comp) => (
                <option key={comp} value={comp}>
                  {comp}
                </option>
              ))}
            </select>

            {showAddCompany && (
              <div className="flex items-center gap-2 pt-1">
                <input
                  type="text"
                  maxLength={FIELD_LIMITS.company}
                  value={newCompanyInput}
                  onChange={(e) => setNewCompanyInput(e.target.value)}
                  placeholder={t.addForm.addCompanyPlaceholder}
                  className="min-h-[40px] flex-1 rounded-xl border border-slate-300 px-3 py-1.5 text-sm text-slate-900 focus:border-blue-700 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => void handleAddCompany()}
                  className="min-h-[40px] rounded-xl bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 whitespace-nowrap"
                >
                  {t.addForm.addCompanyBtn}
                </button>
              </div>
            )}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="ret-location" className="block text-xs font-semibold text-slate-700">
              {t.addForm.locationLabel}
            </label>
            <input
              id="ret-location"
              list="known-locations"
              type="text"
              required
              maxLength={FIELD_LIMITS.location}
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder={t.addForm.locationPlaceholder}
              className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/15"
            />
            <datalist id="known-locations">
              {existingLocations.map((loc) => (
                <option key={loc} value={loc} />
              ))}
            </datalist>
          </div>
        </div>

        {/* Name + Shop Name */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label htmlFor="ret-name" className="block text-xs font-semibold text-slate-700">
              {t.addForm.nameLabel}
            </label>
            <input
              id="ret-name"
              type="text"
              required
              maxLength={FIELD_LIMITS.name}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={t.addForm.namePlaceholder}
              className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/15"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="ret-shop" className="block text-xs font-semibold text-slate-700">
              {t.addForm.shopLabel}
            </label>
            <input
              id="ret-shop"
              type="text"
              maxLength={FIELD_LIMITS.shopName}
              value={shopName}
              onChange={(e) => setShopName(e.target.value)}
              placeholder={t.addForm.shopPlaceholder}
              className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/15"
            />
          </div>
        </div>

        {/* Full Address */}
        <div className="space-y-1.5">
          <label htmlFor="ret-address" className="block text-xs font-semibold text-slate-700">
            {isHindi ? 'पूरा पता (Full Address)' : 'Full Address'}
          </label>
          <input
            id="ret-address"
            type="text"
            maxLength={FIELD_LIMITS.address}
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder={
              isHindi
                ? 'जैसे: मेन रोड, बस स्टैंड के सामने, पिन कोड...'
                : 'e.g. Main Road, opposite Bus Stand, Landmark, PIN...'
            }
            className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/15"
          />
        </div>

        {/* Retailer ID + Status */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label htmlFor="ret-id" className="block text-xs font-semibold text-slate-700">
              {t.addForm.retailerIdLabel}
            </label>
            <input
              id="ret-id"
              type="text"
              maxLength={FIELD_LIMITS.retailerId}
              value={retailerId}
              onChange={(e) => setRetailerId(e.target.value)}
              placeholder={t.addForm.retailerIdPlaceholder}
              className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 font-mono text-sm text-slate-900 placeholder:font-sans placeholder:text-slate-400 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/15"
            />
          </div>

          <div className="space-y-1.5">
            <span className="block text-xs font-semibold text-slate-700">{t.addForm.statusLabel}</span>
            <div className="grid grid-cols-2 gap-2">
              {(['active', 'inactive'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatus(st)}
                  className={`min-h-[44px] rounded-xl border text-sm font-medium transition-colors ${
                    status === st
                      ? st === 'active'
                        ? 'border-emerald-700 bg-emerald-50 text-emerald-800'
                        : 'border-slate-700 bg-slate-100 text-slate-900'
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {st === 'active' ? t.retailers.statusActive : t.retailers.statusInactive}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Primary Mobile */}
        <div className="space-y-1.5">
          <label htmlFor="ret-mobile" className="block text-xs font-semibold text-slate-700">
            {t.addForm.mobileLabel}
          </label>
          <input
            id="ret-mobile"
            type="tel"
            inputMode="numeric"
            required
            maxLength={15}
            value={mobile}
            onChange={(e) => setMobile(e.target.value)}
            placeholder={t.addForm.mobilePlaceholder}
            className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 font-mono tabular-nums text-sm text-slate-900 placeholder:font-sans placeholder:text-slate-400 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/15"
          />
        </div>

        {/* Multiple Alternate Mobile Numbers with Labels + Add More */}
        <div className="space-y-3 pt-1">
          <div className="flex items-center justify-between gap-3">
            <div>
              <span className="block text-xs font-semibold text-slate-700">
                {isHindi
                  ? `अल्टरनेट मोबाइल नंबर (${altContacts.length}/${FIELD_LIMITS.altContactsMax})`
                  : `Alternate Mobile Numbers (${altContacts.length}/${FIELD_LIMITS.altContactsMax})`}
              </span>
              <span className="text-[11px] text-slate-500">
                {isHindi
                  ? 'बेटा, स्टाफ, भाई या दूसरा सिम — कॉलर ID पॉपअप इन सभी नंबरों को पहचानेगा।'
                  : 'Caller ID popup recognizes all alternate numbers along with their label.'}
              </span>
            </div>
            {altContacts.length < FIELD_LIMITS.altContactsMax && (
              <button
                type="button"
                onClick={handleAddAltContact}
                className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50 px-3.5 py-1.5 text-xs font-semibold text-blue-800 hover:bg-blue-100 transition-colors whitespace-nowrap shrink-0"
              >
                <Plus className="w-4 h-4" />
                <span>{isHindi ? 'Add More' : 'Add More'}</span>
              </button>
            )}
          </div>

          <datalist id="alt-label-suggestions">
            {ALT_CONTACT_LABELS.map((lbl) => (
              <option key={lbl} value={lbl} />
            ))}
          </datalist>

          {altContacts.length > 0 && (
            <div className="space-y-2.5">
              {altContacts.map((item, idx) => (
                <div
                  key={idx}
                  className="grid grid-cols-12 gap-2 items-center"
                >
                  <input
                    type="tel"
                    inputMode="numeric"
                    maxLength={15}
                    value={item.phone}
                    onChange={(e) => handleUpdateAltContact(idx, { phone: e.target.value })}
                    placeholder={isHindi ? `नंबर #${idx + 1}` : `Alt number #${idx + 1}`}
                    aria-label={`Alternate mobile ${idx + 1}`}
                    className="col-span-6 sm:col-span-5 min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 py-2 font-mono tabular-nums text-sm text-slate-900 placeholder:font-sans placeholder:text-slate-400 focus:border-blue-700 focus:outline-none"
                  />
                  <input
                    type="text"
                    list="alt-label-suggestions"
                    maxLength={FIELD_LIMITS.altContactLabel}
                    value={item.label}
                    onChange={(e) => handleUpdateAltContact(idx, { label: e.target.value })}
                    placeholder={isHindi ? 'लेबल (जैसे: बेटा, स्टाफ)' : 'Label (e.g. Son, Staff)'}
                    aria-label={`Alternate mobile label ${idx + 1}`}
                    className="col-span-4 sm:col-span-6 min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-700 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => handleRemoveAltContact(idx)}
                    className="col-span-2 sm:col-span-1 min-h-[44px] flex items-center justify-center rounded-xl border border-slate-200 text-slate-500 hover:bg-red-50 hover:text-red-700 hover:border-red-200 transition-colors"
                    aria-label={isHindi ? 'नंबर हटाएँ' : 'Remove number'}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Business Services Multi-Select */}
        <div className="space-y-2">
          <span className="block text-xs font-semibold text-slate-700">
            {t.addForm.businessLabel}
          </span>
          <div className="flex flex-wrap gap-2">
            {BUSINESS_SERVICES.map((srv) => {
              const active = selectedServices.includes(srv);
              return (
                <button
                  key={srv}
                  type="button"
                  onClick={() => toggleService(srv)}
                  className={`min-h-[40px] inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium transition-colors ${
                    active
                      ? 'border-blue-700 bg-blue-50 text-blue-800'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {active && <Check className="w-3.5 h-3.5 shrink-0" />}
                  <span>{srv}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Details / Notes */}
        <div className="space-y-1.5">
          <label htmlFor="ret-details" className="block text-xs font-semibold text-slate-700">
            {t.addForm.detailsLabel}
          </label>
          <textarea
            id="ret-details"
            rows={3}
            maxLength={FIELD_LIMITS.details}
            value={details}
            onChange={(e) => setDetails(e.target.value)}
            placeholder={t.addForm.detailsPlaceholder}
            className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/15"
          />
        </div>

        <div className="pt-2 flex flex-col sm:flex-row items-center gap-3">
          <button
            type="submit"
            disabled={submitting}
            className="min-h-[48px] w-full sm:w-auto sm:min-w-[220px] rounded-xl bg-blue-700 px-6 py-3 text-sm font-semibold text-white hover:bg-blue-800 active:scale-[0.99] transition disabled:opacity-60"
          >
            {submitting
              ? t.addForm.saving
              : editingRetailer
              ? t.addForm.updateBtn
              : convertingLead
              ? t.addForm.convertSaveBtn
              : t.addForm.saveBtn}
          </button>
          {(editingRetailer || convertingLead) && (
            <button
              type="button"
              onClick={onCancel}
              className="min-h-[48px] w-full sm:w-auto rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              {t.addForm.cancelEdit}
            </button>
          )}
        </div>
      </form>
    </div>
  );
};
