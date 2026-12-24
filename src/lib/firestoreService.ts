import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import {
  FIELD_LIMITS,
  GITHUB_REPO_REGEX,
  MOBILE_REGEX,
  normalizeGitHubRepo,
  normalizePhone,
  sanitizeText,
} from './validation';
import type {
  AltContact,
  CallDirection,
  Language,
  LeadStatus,
  MatchedEntityType,
  RetailerStatus,
} from '../types';

export interface RetailerInput {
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
}

export interface LeadInput {
  name: string;
  shopName: string;
  mobile: string;
  location: string;
  interestedCompany: string;
  status: LeadStatus;
  followUpDate: string;
  notes: string;
}

export interface CallLogInput {
  phoneNumber: string;
  matchedType: MatchedEntityType;
  matchedEntityId: string;
  matchedName: string;
  shopName: string;
  company: string;
  location: string;
  direction: CallDirection;
  outcomeNote: string;
}

function isBrowserOffline(): boolean {
  return typeof navigator !== 'undefined' && !navigator.onLine;
}

async function runWrite(
  writePromise: Promise<void>,
  op: OperationType,
  path: string
): Promise<void> {
  if (isBrowserOffline()) {
    writePromise.catch((error) => {
      console.error(`Offline-queued write failed (${op} ${path}):`, error);
    });
    return;
  }
  try {
    await writePromise;
  } catch (error) {
    handleFirestoreError(error, op, path);
  }
}

export async function ensureUserProfile(uid: string, displayName: string): Promise<void> {
  const path = `users/${uid}`;
  const ref = doc(db, 'users', uid);
  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await runWrite(
        setDoc(ref, {
          ownerId: uid,
          displayName: sanitizeText(displayName || 'Distributor', FIELD_LIMITS.displayName),
          language: 'hi' as Language,
          customCompanies: [],
          githubRepo: '',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        }),
        OperationType.CREATE,
        path
      );
    }
  } catch (error) {
    if (isBrowserOffline()) {
      setDoc(ref, {
        ownerId: uid,
        displayName: sanitizeText(displayName || 'Distributor', FIELD_LIMITS.displayName),
        language: 'hi' as Language,
        customCompanies: [],
        githubRepo: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      }).catch(() => {});
      return;
    }
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function updateUserLanguage(uid: string, language: Language): Promise<void> {
  const path = `users/${uid}`;
  const ref = doc(db, 'users', uid);
  await runWrite(
    updateDoc(ref, {
      language,
      updatedAt: serverTimestamp(),
    }),
    OperationType.UPDATE,
    path
  );
}

export async function updateGitHubRepo(uid: string, rawRepo: string): Promise<string> {
  const normalized = normalizeGitHubRepo(rawRepo);
  if (!GITHUB_REPO_REGEX.test(normalized)) {
    throw new Error('Invalid GitHub repository format. Use username/MitraDesk.');
  }
  const path = `users/${uid}`;
  const ref = doc(db, 'users', uid);
  await runWrite(
    updateDoc(ref, {
      githubRepo: normalized,
      updatedAt: serverTimestamp(),
    }),
    OperationType.UPDATE,
    path
  );
  return normalized;
}

export async function updateCustomCompanies(uid: string, companies: string[]): Promise<void> {
  const path = `users/${uid}`;
  const ref = doc(db, 'users', uid);
  const cleaned = Array.from(
    new Set(
      companies
        .map((c) => sanitizeText(c, FIELD_LIMITS.company))
        .filter((c) => c.length > 0)
    )
  ).slice(0, FIELD_LIMITS.customCompaniesMax);

  await runWrite(
    updateDoc(ref, {
      customCompanies: cleaned,
      updatedAt: serverTimestamp(),
    }),
    OperationType.UPDATE,
    path
  );
}

function buildRetailerFields(input: RetailerInput) {
  const primary = normalizePhone(input.mobile);
  const cleanedAlts: AltContact[] = [];
  const seen = new Set<string>([primary.slice(-10)]);

  for (const item of input.altContacts || []) {
    const cleanPhone = normalizePhone(item.phone || '');
    const key = cleanPhone.slice(-10);
    if (!cleanPhone || !MOBILE_REGEX.test(cleanPhone) || seen.has(key)) continue;
    seen.add(key);
    cleanedAlts.push({
      phone: cleanPhone,
      label: sanitizeText(item.label || '', FIELD_LIMITS.altContactLabel),
    });
    if (cleanedAlts.length >= FIELD_LIMITS.altContactsMax) break;
  }

  return {
    company: sanitizeText(input.company, FIELD_LIMITS.company),
    location: sanitizeText(input.location, FIELD_LIMITS.location),
    address: sanitizeText(input.address || '', FIELD_LIMITS.address),
    name: sanitizeText(input.name, FIELD_LIMITS.name),
    shopName: sanitizeText(input.shopName, FIELD_LIMITS.shopName),
    retailerId: sanitizeText(input.retailerId, FIELD_LIMITS.retailerId),
    mobile: primary,
    altMobile: cleanedAlts[0]?.phone || (input.altMobile.trim() ? normalizePhone(input.altMobile) : ''),
    altContacts: cleanedAlts,
    businessType: sanitizeText(input.businessType, FIELD_LIMITS.businessType),
    details: sanitizeText(input.details, FIELD_LIMITS.details),
    status: input.status,
  };
}

export async function createRetailer(uid: string, input: RetailerInput): Promise<string> {
  const colPath = `users/${uid}/retailers`;
  const newRef = doc(collection(db, 'users', uid, 'retailers'));
  const fields = buildRetailerFields(input);
  await runWrite(
    setDoc(newRef, {
      ownerId: uid,
      ...fields,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    }),
    OperationType.CREATE,
    `${colPath}/${newRef.id}`
  );
  return newRef.id;
}

export async function updateRetailer(
  uid: string,
  retailerDocId: string,
  input: RetailerInput
): Promise<void> {
  const path = `users/${uid}/retailers/${retailerDocId}`;
  const ref = doc(db, 'users', uid, 'retailers', retailerDocId);
  const fields = buildRetailerFields(input);
  await runWrite(
    updateDoc(ref, {
      ...fields,
      updatedAt: serverTimestamp(),
    }),
    OperationType.UPDATE,
    path
  );
}

export async function toggleRetailerStatus(
  uid: string,
  retailerDocId: string,
  status: RetailerStatus
): Promise<void> {
  const path = `users/${uid}/retailers/${retailerDocId}`;
  const ref = doc(db, 'users', uid, 'retailers', retailerDocId);
  await runWrite(
    updateDoc(ref, {
      status,
      updatedAt: serverTimestamp(),
    }),
    OperationType.UPDATE,
    path
  );
}

export async function deleteRetailer(uid: string, retailerDocId: string): Promise<void> {
  const path = `users/${uid}/retailers/${retailerDocId}`;
  const ref = doc(db, 'users', uid, 'retailers', retailerDocId);
  await runWrite(deleteDoc(ref), OperationType.DELETE, path);
}

function buildLeadFields(input: LeadInput) {
  return {
    name: sanitizeText(input.name, FIELD_LIMITS.name),
    shopName: sanitizeText(input.shopName, FIELD_LIMITS.shopName),
    mobile: normalizePhone(input.mobile),
    location: sanitizeText(input.location, FIELD_LIMITS.location),
    interestedCompany: sanitizeText(input.interestedCompany, FIELD_LIMITS.company),
    status: input.status === 'converted' ? ('follow_up' as LeadStatus) : input.status,
    followUpDate: sanitizeText(input.followUpDate, FIELD_LIMITS.followUpDate),
    notes: sanitizeText(input.notes, FIELD_LIMITS.notes),
  };
}

export async function createLead(uid: string, input: LeadInput): Promise<string> {
  const newRef = doc(collection(db, 'users', uid, 'leads'));
  const fields = buildLeadFields(input);
  await runWrite(
    setDoc(newRef, {
      ownerId: uid,
      ...fields,
      convertedRetailerId: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    }),
    OperationType.CREATE,
    `users/${uid}/leads/${newRef.id}`
  );
  return newRef.id;
}

export async function updateLead(
  uid: string,
  leadDocId: string,
  input: LeadInput
): Promise<void> {
  const path = `users/${uid}/leads/${leadDocId}`;
  const ref = doc(db, 'users', uid, 'leads', leadDocId);
  const fields = buildLeadFields(input);
  await runWrite(
    updateDoc(ref, {
      ...fields,
      updatedAt: serverTimestamp(),
    }),
    OperationType.UPDATE,
    path
  );
}

export async function deleteLead(uid: string, leadDocId: string): Promise<void> {
  const path = `users/${uid}/leads/${leadDocId}`;
  const ref = doc(db, 'users', uid, 'leads', leadDocId);
  await runWrite(deleteDoc(ref), OperationType.DELETE, path);
}

/**
 * Atomically creates the new retailer and marks the lead as converted in one Firestore batch,
 * satisfying the existsAfter() security rule invariant.
 */
export async function convertLeadToRetailerAtomically(
  uid: string,
  leadDocId: string,
  retailerInput: RetailerInput
): Promise<string> {
  const batch = writeBatch(db);
  const newRetailerRef = doc(collection(db, 'users', uid, 'retailers'));
  const leadRef = doc(db, 'users', uid, 'leads', leadDocId);

  batch.set(newRetailerRef, {
    ownerId: uid,
    ...buildRetailerFields(retailerInput),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  batch.update(leadRef, {
    status: 'converted',
    convertedRetailerId: newRetailerRef.id,
    updatedAt: serverTimestamp(),
  });

  await runWrite(batch.commit(), OperationType.WRITE, `users/${uid}/leads/${leadDocId}`);
  return newRetailerRef.id;
}

export async function createCallLog(uid: string, input: CallLogInput): Promise<string> {
  const newRef = doc(collection(db, 'users', uid, 'callLogs'));
  await runWrite(
    setDoc(newRef, {
      ownerId: uid,
      phoneNumber: normalizePhone(input.phoneNumber),
      matchedType: input.matchedType,
      matchedEntityId: sanitizeText(input.matchedEntityId, 128),
      matchedName: sanitizeText(input.matchedName, FIELD_LIMITS.name),
      shopName: sanitizeText(input.shopName, FIELD_LIMITS.shopName),
      company: sanitizeText(input.company, FIELD_LIMITS.company),
      location: sanitizeText(input.location, FIELD_LIMITS.location),
      direction: input.direction,
      outcomeNote: sanitizeText(input.outcomeNote, FIELD_LIMITS.outcomeNote),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    }),
    OperationType.CREATE,
    `users/${uid}/callLogs/${newRef.id}`
  );
  return newRef.id;
}

export async function updateCallLogNote(
  uid: string,
  logDocId: string,
  outcomeNote: string
): Promise<void> {
  const path = `users/${uid}/callLogs/${logDocId}`;
  const ref = doc(db, 'users', uid, 'callLogs', logDocId);
  await runWrite(
    updateDoc(ref, {
      outcomeNote: sanitizeText(outcomeNote, FIELD_LIMITS.outcomeNote),
      updatedAt: serverTimestamp(),
    }),
    OperationType.UPDATE,
    path
  );
}

export async function deleteCallLog(uid: string, logDocId: string): Promise<void> {
  const path = `users/${uid}/callLogs/${logDocId}`;
  const ref = doc(db, 'users', uid, 'callLogs', logDocId);
  await runWrite(deleteDoc(ref), OperationType.DELETE, path);
}

/**
 * Explicit user-triggered sample seeding (<= 5 retailers) from the empty state.
 * Never invoked automatically on mount.
 */
export async function seedSampleRetailers(uid: string): Promise<void> {
  const samples: RetailerInput[] = [
    {
      company: 'Spice Money',
      location: 'सरायकेला बाज़ार (Seraikela)',
      address: 'मेन रोड, बस स्टैंड के सामने, पिन 833219',
      name: 'राजेश कुमार महतो',
      shopName: 'माँ दुर्गा ऑनलाइन & CSP सेंटर',
      retailerId: 'SDL88421',
      mobile: '9835112233',
      altMobile: '9431112233',
      altContacts: [
        { phone: '9431112233', label: 'स्टाफ / Staff' },
        { phone: '9931004455', label: 'बेटा / Son' },
      ],
      businessType: 'AEPS / Cash Withdrawal, Money Transfer (DMT), Mini ATM / Micro ATM',
      details: 'मेन रोड बस स्टैंड के पास। रोज़ाना ₹1.5L+ AEPS ट्रांज़ैक्शन।',
      status: 'active',
    },
    {
      company: 'Fino Bank',
      location: 'चांडिल चौक (Chandil)',
      address: 'गोल चक्कर मार्केट, दुकान नं. 4, चांडिल',
      name: 'संजय कुमार सिंह',
      shopName: 'सिंह बैंकिंग पॉइंट',
      retailerId: 'FINO40912',
      mobile: '9934556677',
      altMobile: '',
      altContacts: [],
      businessType: 'Account Opening, AEPS / Cash Withdrawal, Bill Pay & Recharge',
      details: 'फ़िनो मर्चेंट अकाउंट और माइक्रो ATM एक्टिव है।',
      status: 'active',
    },
    {
      company: 'Spice Money',
      location: 'कांड्रा मोड़ (Kandra)',
      address: 'कांड्रा रेलवे फाटक के पास, सरायकेला',
      name: 'अमित कुमार साहू',
      shopName: 'साहू डिजिटल सेवा केंद्र',
      retailerId: 'SDL77204',
      mobile: '9122334455',
      altMobile: '8210334455',
      altContacts: [{ phone: '8210334455', label: 'दूसरा सिम / Sim 2' }],
      businessType: 'AEPS / Cash Withdrawal, PAN / Insurance / CMS',
      details: 'बायोमेट्रिक Mantra डिवाइस इस्तेमाल करते हैं।',
      status: 'active',
    },
    {
      company: 'Fino Bank',
      location: 'सरायकेला बाज़ार (Seraikela)',
      address: 'ब्लॉक ऑफिस के सामने, सरायकेला',
      name: 'पूनम देवी',
      shopName: 'प्रज्ञा ग्राहक सेवा केंद्र',
      retailerId: 'FINO55188',
      mobile: '9709887766',
      altMobile: '',
      altContacts: [],
      businessType: 'Account Opening, Money Transfer (DMT)',
      details: 'ब्लॉक ऑफिस के सामने। सुबह 9 से शाम 7 बजे तक।',
      status: 'inactive',
    },
  ];

  const batch = writeBatch(db);
  for (const item of samples) {
    const ref = doc(collection(db, 'users', uid, 'retailers'));
    batch.set(ref, {
      ownerId: uid,
      ...buildRetailerFields(item),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }
  await runWrite(batch.commit(), OperationType.WRITE, `users/${uid}/retailers`);
}
