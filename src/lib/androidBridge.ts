import { getRetailerAltContacts, phoneMatchKey } from './validation';
import type { Lead, Retailer } from '../types';

export interface AndroidCallerEntry {
  phoneKey: string;
  phone: string;
  type: 'retailer' | 'lead';
  entityId: string;
  name: string;
  shopName: string;
  company: string;
  location: string;
  address: string;
  retailerId: string;
  businessType: string;
  label: string;
}

export interface PendingAndroidCallEvent {
  phoneNumber: string;
  direction: 'incoming' | 'outgoing';
  timestampMs: number;
}

interface MitraDeskAndroidBridge {
  syncDirectory(entriesJson: string): void;
  consumePendingCalls(): string;
  requestCallerPermissions(): void;
  hasCallerPermissions(): string;
  openExternalUrl(url: string): void;
  triggerTestPopup?(): void;
}

declare global {
  interface Window {
    MitraDeskAndroid?: MitraDeskAndroidBridge;
  }
}

export function isAndroidWrapper(): boolean {
  return typeof window !== 'undefined' && !!window.MitraDeskAndroid;
}

/**
 * Flattens all saved retailers (primary + all alternate numbers with labels)
 * and leads into a fast 10-digit lookup array for the native Android
 * CallScreeningService offline Caller ID overlay.
 */
export function buildAndroidCallerDirectory(retailers: Retailer[], leads: Lead[]): AndroidCallerEntry[] {
  const entries: AndroidCallerEntry[] = [];
  const seenKeys = new Set<string>();

  for (const r of retailers) {
    const base = {
      type: 'retailer' as const,
      entityId: r.id,
      name: r.name,
      shopName: r.shopName,
      company: r.company,
      location: r.location,
      address: r.address || '',
      retailerId: r.retailerId,
      businessType: r.businessType,
    };

    const primaryKey = phoneMatchKey(r.mobile);
    if (primaryKey.length === 10 && !seenKeys.has(primaryKey)) {
      seenKeys.add(primaryKey);
      entries.push({ ...base, phoneKey: primaryKey, phone: r.mobile, label: '' });
    }

    for (const alt of getRetailerAltContacts(r)) {
      const altKey = phoneMatchKey(alt.phone);
      if (altKey.length === 10 && !seenKeys.has(altKey)) {
        seenKeys.add(altKey);
        entries.push({ ...base, phoneKey: altKey, phone: alt.phone, label: alt.label });
      }
    }
  }

  for (const l of leads) {
    const key = phoneMatchKey(l.mobile);
    if (key.length === 10 && !seenKeys.has(key)) {
      seenKeys.add(key);
      entries.push({
        phoneKey: key,
        phone: l.mobile,
        type: 'lead',
        entityId: l.id,
        name: l.name,
        shopName: l.shopName,
        company: l.interestedCompany,
        location: l.location,
        address: '',
        retailerId: '',
        businessType: '',
        label: 'Lead',
      });
    }
  }

  return entries;
}

export function syncDirectoryToAndroid(retailers: Retailer[], leads: Lead[]): void {
  if (!isAndroidWrapper()) return;
  try {
    const payload = buildAndroidCallerDirectory(retailers, leads);
    window.MitraDeskAndroid?.syncDirectory(JSON.stringify(payload));
  } catch (err) {
    console.error('Failed to sync directory to Android bridge:', err);
  }
}

export function consumeAndroidPendingCalls(): PendingAndroidCallEvent[] {
  if (!isAndroidWrapper()) return [];
  try {
    const raw = window.MitraDeskAndroid?.consumePendingCalls() || '[]';
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is PendingAndroidCallEvent =>
        typeof item?.phoneNumber === 'string' &&
        (item.direction === 'incoming' || item.direction === 'outgoing')
    );
  } catch {
    return [];
  }
}

export function openExternalLinkSafely(url: string): void {
  if (isAndroidWrapper() && window.MitraDeskAndroid?.openExternalUrl) {
    window.MitraDeskAndroid.openExternalUrl(url);
    return;
  }
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.target = '_blank';
  anchor.rel = 'noopener noreferrer';
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
}
