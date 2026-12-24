import type { AltContact, Retailer } from '../types';

// Verbatim synced with firebase-blueprint.json & firestore.rules
export const FIELD_LIMITS = {
  ownerId: 128,
  displayName: 100,
  company: 60,
  location: 100,
  address: 300,
  name: 100,
  shopName: 120,
  retailerId: 50,
  mobile: 15,
  altMobile: 15,
  altContactLabel: 40,
  altContactsMax: 15,
  businessType: 120,
  details: 1000,
  notes: 1000,
  outcomeNote: 500,
  followUpDate: 20,
  customCompaniesMax: 20,
  githubRepo: 120,
} as const;

export const MOBILE_REGEX = /^[0-9]{10,15}$/;
export const OPT_MOBILE_REGEX = /^$|^[0-9]{10,15}$/;
export const DATE_REGEX = /^$|^[0-9]{4}-[0-9]{2}-[0-9]{2}$/;
export const ID_REGEX = /^[a-zA-Z0-9_-]+$/;
export const GITHUB_REPO_REGEX = /^$|^[a-zA-Z0-9_.-]+\/[a-zA-Z0-9_.-]+$/;

/**
 * Strips spaces, hyphens, parentheses, leading +91 or leading 0
 * to produce a clean comparable digits-only Indian phone number.
 */
export function normalizePhone(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) {
    return digits.slice(2);
  }
  if (digits.length === 11 && digits.startsWith('0')) {
    return digits.slice(1);
  }
  return digits.slice(0, FIELD_LIMITS.mobile);
}

/**
 * Returns the last 10 digits for reliable Caller ID matching
 * regardless of country code or leading zero formatting.
 */
export function phoneMatchKey(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  return digits.length >= 10 ? digits.slice(-10) : digits;
}

export function formatPhoneDisplay(raw: string): string {
  const clean = normalizePhone(raw);
  if (clean.length === 10) {
    return `${clean.slice(0, 5)} ${clean.slice(5)}`;
  }
  return clean;
}

export function sanitizeText(value: string, maxLength: number): string {
  return value.trim().slice(0, maxLength);
}

/**
 * Returns a deduplicated list of alternate contacts for a retailer,
 * seamlessly including any legacy single `altMobile` value.
 */
export function getRetailerAltContacts(retailer: Pick<Retailer, 'altMobile' | 'altContacts' | 'mobile'>): AltContact[] {
  const primaryKey = phoneMatchKey(retailer.mobile);
  const seen = new Set<string>(primaryKey ? [primaryKey] : []);
  const result: AltContact[] = [];

  if (Array.isArray(retailer.altContacts)) {
    for (const c of retailer.altContacts) {
      const clean = normalizePhone(c.phone || '');
      const key = phoneMatchKey(clean);
      if (!clean || !MOBILE_REGEX.test(clean) || seen.has(key)) continue;
      seen.add(key);
      result.push({
        phone: clean,
        label: sanitizeText(c.label || '', FIELD_LIMITS.altContactLabel),
      });
    }
  }

  if (retailer.altMobile) {
    const clean = normalizePhone(retailer.altMobile);
    const key = phoneMatchKey(clean);
    if (clean && MOBILE_REGEX.test(clean) && !seen.has(key)) {
      result.unshift({ phone: clean, label: '' });
    }
  }

  return result.slice(0, FIELD_LIMITS.altContactsMax);
}

/**
 * Normalizes a GitHub repository input (full URL or "user/repo") into a clean "user/repo" slug.
 */
export function normalizeGitHubRepo(raw: string): string {
  const trimmed = raw.trim().replace(/\.git$/i, '').replace(/\/+$/, '');
  if (!trimmed) return '';
  const match = trimmed.match(/github\.com\/([a-zA-Z0-9_.-]+\/[a-zA-Z0-9_.-]+)/i);
  if (match?.[1]) {
    return match[1].slice(0, FIELD_LIMITS.githubRepo);
  }
  return trimmed.slice(0, FIELD_LIMITS.githubRepo);
}

export function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function buildWhatsAppUrl(phone: string, prefill?: string): string {
  const normalized = normalizePhone(phone);
  const intl = normalized.length === 10 ? `91${normalized}` : normalized;
  const query = prefill ? `?text=${encodeURIComponent(prefill)}` : '';
  return `https://wa.me/${intl}${query}`;
}
