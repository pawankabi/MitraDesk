import type { Timestamp } from 'firebase/firestore';

export type Language = 'hi' | 'en';
export type TabId = 'retailers' | 'add' | 'leads' | 'caller';
export type RetailerStatus = 'active' | 'inactive';
export type LeadStatus = 'new' | 'follow_up' | 'docs_pending' | 'converted' | 'not_interested';
export type CallDirection = 'incoming' | 'outgoing';
export type MatchedEntityType = 'retailer' | 'lead' | 'unknown';

export interface AltContact {
  phone: string;
  label: string;
}

export interface UserProfile {
  ownerId: string;
  displayName: string;
  language: Language;
  customCompanies: string[];
  githubRepo?: string;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface Retailer {
  id: string;
  ownerId: string;
  company: string;
  location: string;
  address: string;
  name: string;
  shopName: string;
  retailerId: string;
  mobile: string;
  altMobile: string;
  altContacts: AltContact[];
  businessType: string;
  details: string;
  status: RetailerStatus;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
  hasPendingWrites?: boolean;
}

export interface Lead {
  id: string;
  ownerId: string;
  name: string;
  shopName: string;
  mobile: string;
  location: string;
  interestedCompany: string;
  status: LeadStatus;
  followUpDate: string;
  notes: string;
  convertedRetailerId: string;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
  hasPendingWrites?: boolean;
}

export interface CallLog {
  id: string;
  ownerId: string;
  phoneNumber: string;
  matchedType: MatchedEntityType;
  matchedEntityId: string;
  matchedName: string;
  shopName: string;
  company: string;
  location: string;
  direction: CallDirection;
  outcomeNote: string;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
  hasPendingWrites?: boolean;
}

export interface CallerMatch {
  phoneNumber: string;
  matchedType: MatchedEntityType;
  matchedLabel?: string;
  retailer?: Retailer;
  lead?: Lead;
}

export const DEFAULT_COMPANIES = ['Spice Money', 'Fino Bank'] as const;

export const BUSINESS_SERVICES = [
  'AEPS / Cash Withdrawal',
  'Money Transfer (DMT)',
  'Mini ATM / Micro ATM',
  'Account Opening',
  'Bill Pay & Recharge',
  'PAN / Insurance / CMS',
] as const;

export const ALT_CONTACT_LABELS = [
  'बेटा / Son',
  'स्टाफ / Staff',
  'भाई / Brother',
  'दूसरा सिम / Sim 2',
  'घर / Home',
  'पार्टनर / Partner',
] as const;
