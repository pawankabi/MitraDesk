import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, signOut, type User } from 'firebase/auth';
import {
  collection,
  doc,
  limit,
  onSnapshot,
  query,
  where,
} from 'firebase/firestore';
import {
  CheckCircle2,
  ClipboardList,
  Languages,
  LogOut,
  PhoneCall,
  Smartphone,
  UserPlus,
  Users,
  WifiOff,
} from 'lucide-react';
import { AddRetailerTab } from './components/AddRetailerTab';
import { ApkDownloadModal } from './components/ApkDownloadModal';
import { AuthGate } from './components/AuthGate';
import { CallerIdModal } from './components/CallerIdModal';
import { CallerIdTab } from './components/CallerIdTab';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LeadsTab } from './components/LeadsTab';
import { PWAInstallButton } from './components/PWAInstallButton';
import { RetailersTab } from './components/RetailersTab';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import {
  consumeAndroidPendingCalls,
  syncDirectoryToAndroid,
} from './lib/androidBridge';
import { auth, db, handleFirestoreError, OperationType } from './lib/firebase';
import {
  convertLeadToRetailerAtomically,
  createCallLog,
  createLead,
  createRetailer,
  deleteCallLog,
  deleteLead,
  deleteRetailer,
  ensureUserProfile,
  seedSampleRetailers,
  toggleRetailerStatus,
  updateCallLogNote,
  updateCustomCompanies,
  updateGitHubRepo,
  updateLead,
  updateRetailer,
  updateUserLanguage,
  type LeadInput,
  type RetailerInput,
} from './lib/firestoreService';
import { TRANSLATIONS } from './lib/i18n';
import {
  getRetailerAltContacts,
  getTodayISO,
  normalizePhone,
  phoneMatchKey,
} from './lib/validation';
import {
  DEFAULT_COMPANIES,
  type AltContact,
  type CallDirection,
  type CallerMatch,
  type CallLog,
  type Language,
  type Lead,
  type Retailer,
  type RetailerStatus,
  type TabId,
} from './types';

const GITHUB_REPO_STORAGE_KEY = 'mitradesk_github_repo';
const DEFAULT_GITHUB_REPO = 'pawankabi/MitraDesk';

function MitraDeskApp() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [lang, setLang] = useState<Language>('hi');
  const [activeTab, setActiveTab] = useState<TabId>('retailers');
  const [showApkModal, setShowApkModal] = useState(false);
  const [githubRepo, setGithubRepo] = useState<string>(() => {
    try {
      return localStorage.getItem(GITHUB_REPO_STORAGE_KEY) || DEFAULT_GITHUB_REPO;
    } catch {
      return DEFAULT_GITHUB_REPO;
    }
  });

  // Firestore synced state
  const [customCompanies, setCustomCompanies] = useState<string[]>([]);
  const [retailers, setRetailers] = useState<Retailer[]>([]);
  const [leads, setLeads] = useState<Lead[]>([]);
  const [callLogs, setCallLogs] = useState<CallLog[]>([]);
  const [loadingData, setLoadingData] = useState(true);

  // Cross-tab workflow state
  const [editingRetailer, setEditingRetailer] = useState<Retailer | null>(null);
  const [convertingLead, setConvertingLead] = useState<Lead | null>(null);
  const [prefillRetailerPhone, setPrefillRetailerPhone] = useState<string | undefined>(undefined);
  const [prefillLeadPhone, setPrefillLeadPhone] = useState<string | undefined>(undefined);

  // Truecaller-style Caller ID Modal state
  const [activeCaller, setActiveCaller] = useState<{
    match: CallerMatch;
    direction: CallDirection;
    logId: string | null;
  } | null>(null);

  const [toast, setToast] = useState<string | null>(null);
  const pendingCallsImportedRef = useRef(false);

  const isOnline = useOnlineStatus();
  const t = TRANSLATIONS[lang];

  const showToast = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => {
      setToast((curr) => (curr === message ? null : curr));
    }, 2800);
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  const uid = user?.uid ?? null;
  useEffect(() => {
    if (!authReady || !uid) {
      setRetailers([]);
      setLeads([]);
      setCallLogs([]);
      setCustomCompanies([]);
      setLoadingData(false);
      pendingCallsImportedRef.current = false;
      return;
    }

    setLoadingData(true);
    void ensureUserProfile(uid, user?.displayName || 'Distributor');

    const profileRef = doc(db, 'users', uid);
    const unsubProfile = onSnapshot(
      profileRef,
      (snap) => {
        if (snap.exists()) {
          const data = snap.data();
          if (data.language === 'hi' || data.language === 'en') {
            setLang(data.language);
          }
          if (Array.isArray(data.customCompanies)) {
            setCustomCompanies(data.customCompanies.filter((c): c is string => typeof c === 'string'));
          }
          if (typeof data.githubRepo === 'string' && data.githubRepo.trim().length > 0) {
            setGithubRepo(data.githubRepo);
            try {
              localStorage.setItem(GITHUB_REPO_STORAGE_KEY, data.githubRepo);
            } catch {
              // ignore storage errors
            }
          }
        }
      },
      (error) => handleFirestoreError(error, OperationType.GET, `users/${uid}`)
    );

    const retailersQuery = query(
      collection(db, 'users', uid, 'retailers'),
      where('ownerId', '==', uid),
      limit(500)
    );
    const unsubRetailers = onSnapshot(
      retailersQuery,
      { includeMetadataChanges: true },
      (snapshot) => {
        const items: Retailer[] = snapshot.docs
          .map((d) => {
            const data = d.data({ serverTimestamps: 'estimate' });
            const rawAlts: AltContact[] = Array.isArray(data.altContacts)
              ? data.altContacts
                  .filter(
                    (x: unknown): x is AltContact =>
                      !!x && typeof x === 'object' && typeof (x as AltContact).phone === 'string'
                  )
                  .map((x: AltContact) => ({
                    phone: String(x.phone || ''),
                    label: String(x.label || ''),
                  }))
              : [];
            return {
              id: d.id,
              ownerId: String(data.ownerId || uid),
              company: String(data.company || ''),
              location: String(data.location || ''),
              address: String(data.address || ''),
              name: String(data.name || ''),
              shopName: String(data.shopName || ''),
              retailerId: String(data.retailerId || ''),
              mobile: String(data.mobile || ''),
              altMobile: String(data.altMobile || ''),
              altContacts: rawAlts,
              businessType: String(data.businessType || ''),
              details: String(data.details || ''),
              status: (data.status === 'inactive' ? 'inactive' : 'active') as RetailerStatus,
              createdAt: data.createdAt ?? null,
              updatedAt: data.updatedAt ?? null,
              hasPendingWrites: d.metadata.hasPendingWrites,
            };
          })
          .sort((a, b) => (b.createdAt?.toMillis() ?? Date.now()) - (a.createdAt?.toMillis() ?? Date.now()));
        setRetailers(items);
        setLoadingData(false);
      },
      (error) => handleFirestoreError(error, OperationType.LIST, `users/${uid}/retailers`)
    );

    const leadsQuery = query(
      collection(db, 'users', uid, 'leads'),
      where('ownerId', '==', uid),
      limit(300)
    );
    const unsubLeads = onSnapshot(
      leadsQuery,
      { includeMetadataChanges: true },
      (snapshot) => {
        const items: Lead[] = snapshot.docs
          .map((d) => {
            const data = d.data({ serverTimestamps: 'estimate' });
            return {
              id: d.id,
              ownerId: String(data.ownerId || uid),
              name: String(data.name || ''),
              shopName: String(data.shopName || ''),
              mobile: String(data.mobile || ''),
              location: String(data.location || ''),
              interestedCompany: String(data.interestedCompany || ''),
              status: data.status || 'new',
              followUpDate: String(data.followUpDate || ''),
              notes: String(data.notes || ''),
              convertedRetailerId: String(data.convertedRetailerId || ''),
              createdAt: data.createdAt ?? null,
              updatedAt: data.updatedAt ?? null,
              hasPendingWrites: d.metadata.hasPendingWrites,
            };
          })
          .sort((a, b) => (b.createdAt?.toMillis() ?? Date.now()) - (a.createdAt?.toMillis() ?? Date.now()));
        setLeads(items);
      },
      (error) => handleFirestoreError(error, OperationType.LIST, `users/${uid}/leads`)
    );

    const callLogsQuery = query(
      collection(db, 'users', uid, 'callLogs'),
      where('ownerId', '==', uid),
      limit(200)
    );
    const unsubLogs = onSnapshot(
      callLogsQuery,
      { includeMetadataChanges: true },
      (snapshot) => {
        const items: CallLog[] = snapshot.docs
          .map((d) => {
            const data = d.data({ serverTimestamps: 'estimate' });
            return {
              id: d.id,
              ownerId: String(data.ownerId || uid),
              phoneNumber: String(data.phoneNumber || ''),
              matchedType: data.matchedType || 'unknown',
              matchedEntityId: String(data.matchedEntityId || ''),
              matchedName: String(data.matchedName || ''),
              shopName: String(data.shopName || ''),
              company: String(data.company || ''),
              location: String(data.location || ''),
              direction: (data.direction === 'incoming' ? 'incoming' : 'outgoing') as CallDirection,
              outcomeNote: String(data.outcomeNote || ''),
              createdAt: data.createdAt ?? null,
              updatedAt: data.updatedAt ?? null,
              hasPendingWrites: d.metadata.hasPendingWrites,
            };
          })
          .sort((a, b) => (b.createdAt?.toMillis() ?? Date.now()) - (a.createdAt?.toMillis() ?? Date.now()));
        setCallLogs(items);
      },
      (error) => handleFirestoreError(error, OperationType.LIST, `users/${uid}/callLogs`)
    );

    return () => {
      unsubProfile();
      unsubRetailers();
      unsubLeads();
      unsubLogs();
    };
  }, [authReady, uid, user?.displayName]);

  // Sync updated retailer/lead directory into native Android CallScreeningService local storage
  useEffect(() => {
    if (!loadingData && uid) {
      syncDirectoryToAndroid(retailers, leads);
    }
  }, [retailers, leads, loadingData, uid]);

  // Instant Caller ID lookup across primary mobile, legacy altMobile, ALL altContacts (with label), and leads
  const lookupPhone = useCallback(
    (rawPhone: string): CallerMatch => {
      const normalized = normalizePhone(rawPhone);
      const key = phoneMatchKey(normalized);

      for (const r of retailers) {
        if (phoneMatchKey(r.mobile) === key) {
          return { phoneNumber: normalized, matchedType: 'retailer', retailer: r };
        }
        const matchedAlt = getRetailerAltContacts(r).find((c) => phoneMatchKey(c.phone) === key);
        if (matchedAlt) {
          return {
            phoneNumber: normalized,
            matchedType: 'retailer',
            matchedLabel: matchedAlt.label || undefined,
            retailer: r,
          };
        }
      }

      const matchedLead = leads.find((l) => phoneMatchKey(l.mobile) === key);
      if (matchedLead) {
        return { phoneNumber: normalized, matchedType: 'lead', lead: matchedLead };
      }

      return { phoneNumber: normalized, matchedType: 'unknown' };
    },
    [retailers, leads]
  );

  // Pull pending incoming call records logged natively by Android CallScreeningService into Firestore Call History
  useEffect(() => {
    if (!uid || loadingData || pendingCallsImportedRef.current) return;
    const events = consumeAndroidPendingCalls();
    if (events.length === 0) return;
    pendingCallsImportedRef.current = true;

    void (async () => {
      for (const ev of events.slice(0, 20)) {
        const match = lookupPhone(ev.phoneNumber);
        if (match.phoneNumber.length < 10) continue;
        await createCallLog(uid, {
          phoneNumber: match.phoneNumber,
          matchedType: match.matchedType,
          matchedEntityId: match.retailer?.id || match.lead?.id || '',
          matchedName: match.retailer?.name || match.lead?.name || '',
          shopName: match.retailer?.shopName || match.lead?.shopName || '',
          company: match.retailer?.company || match.lead?.interestedCompany || '',
          location: match.retailer?.location || match.lead?.location || '',
          direction: ev.direction,
          outcomeNote: match.matchedLabel ? `[${match.matchedLabel}]` : '',
        });
      }
    })();
  }, [uid, loadingData, lookupPhone]);

  // Handle deep-link ?caller=<phone> when user taps "Open App / Log Note" from native Android overlay popup
  useEffect(() => {
    if (!uid || loadingData) return;
    const params = new URLSearchParams(window.location.search);
    const callerParam = params.get('caller');
    if (callerParam) {
      const match = lookupPhone(callerParam);
      setActiveCaller({ match, direction: 'incoming', logId: null });
      setActiveTab('caller');
      window.history.replaceState({}, '', window.location.pathname);
    }
  }, [uid, loadingData, lookupPhone]);

  const allCompanies = useMemo(() => {
    const set = new Set<string>([...DEFAULT_COMPANIES, ...customCompanies]);
    for (const r of retailers) {
      if (r.company) set.add(r.company);
    }
    return Array.from(set);
  }, [customCompanies, retailers]);

  const existingLocations = useMemo(() => {
    const set = new Set<string>();
    for (const r of retailers) if (r.location) set.add(r.location);
    for (const l of leads) if (l.location) set.add(l.location);
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [retailers, leads]);

  const dueLeadsCount = useMemo(() => {
    const today = getTodayISO();
    return leads.filter(
      (l) =>
        l.status !== 'converted' &&
        l.status !== 'not_interested' &&
        l.followUpDate &&
        l.followUpDate <= today
    ).length;
  }, [leads]);

  const hasPendingSync = useMemo(
    () =>
      retailers.some((r) => r.hasPendingWrites) ||
      leads.some((l) => l.hasPendingWrites) ||
      callLogs.some((c) => c.hasPendingWrites),
    [retailers, leads, callLogs]
  );

  const openCallerPopup = useCallback(
    async (rawPhone: string, direction: CallDirection, autoLog: boolean) => {
      const match = lookupPhone(rawPhone);
      let logId: string | null = null;

      if (autoLog && uid && match.phoneNumber.length >= 10) {
        logId = await createCallLog(uid, {
          phoneNumber: match.phoneNumber,
          matchedType: match.matchedType,
          matchedEntityId: match.retailer?.id || match.lead?.id || '',
          matchedName: match.retailer?.name || match.lead?.name || '',
          shopName: match.retailer?.shopName || match.lead?.shopName || '',
          company: match.retailer?.company || match.lead?.interestedCompany || '',
          location: match.retailer?.location || match.lead?.location || '',
          direction,
          outcomeNote: match.matchedLabel ? `[${match.matchedLabel}]` : '',
        });
        showToast(t.caller.callLoggedToast);
      }

      setActiveCaller({ match, direction, logId });
    },
    [lookupPhone, uid, showToast, t.caller.callLoggedToast]
  );

  const handleCallRetailer = (_retailer: Retailer, phone: string) => {
    void openCallerPopup(phone, 'outgoing', true);
    window.location.href = `tel:+91${phone.slice(-10)}`;
  };

  const handleCallLead = (lead: Lead) => {
    void openCallerPopup(lead.mobile, 'outgoing', true);
    window.location.href = `tel:+91${lead.mobile.slice(-10)}`;
  };

  const handleToggleLanguage = async () => {
    const next: Language = lang === 'hi' ? 'en' : 'hi';
    setLang(next);
    if (uid) {
      await updateUserLanguage(uid, next);
    }
  };

  const handleSaveGitHubRepo = async (slug: string) => {
    setGithubRepo(slug);
    try {
      localStorage.setItem(GITHUB_REPO_STORAGE_KEY, slug);
    } catch {
      // ignore storage errors
    }
    if (uid) {
      await updateGitHubRepo(uid, slug);
    }
  };

  if (!authReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="w-8 h-8 rounded-full border-2 border-blue-700 border-t-transparent animate-spin" />
      </div>
    );
  }

  if (!user) {
    return (
      <AuthGate
        t={t}
        lang={lang}
        onToggleLang={() => setLang((prev) => (prev === 'hi' ? 'en' : 'hi'))}
      />
    );
  }

  const navItems: { id: TabId; label: string; icon: React.ReactNode; badge?: number }[] = [
    { id: 'retailers', label: t.tabs.retailers, icon: <Users className="w-5 h-5" /> },
    { id: 'add', label: t.tabs.add, icon: <UserPlus className="w-5 h-5" /> },
    {
      id: 'leads',
      label: t.tabs.leads,
      icon: <ClipboardList className="w-5 h-5" />,
      badge: dueLeadsCount > 0 ? dueLeadsCount : undefined,
    },
    { id: 'caller', label: t.tabs.caller, icon: <PhoneCall className="w-5 h-5" /> },
  ];

  const handleSelectTab = (tab: TabId) => {
    if (tab !== 'add') {
      setEditingRetailer(null);
      setConvertingLead(null);
      setPrefillRetailerPhone(undefined);
    }
    setActiveTab(tab);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col lg:flex-row">
      {/* Desktop Persistent Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 lg:left-0 bg-white border-r border-slate-200 z-30">
        <div className="px-6 py-5 border-b border-slate-100">
          <span className="font-display text-xl font-bold tracking-tight text-slate-900 block">
            {t.appName}
          </span>
          <span className="text-xs text-slate-500 mt-0.5 block">{t.tagline}</span>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1">
          {navItems.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectTab(item.id)}
                className={`min-h-[44px] w-full flex items-center justify-between gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-blue-50 text-blue-800 font-semibold'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <span className="flex items-center gap-3">
                  {item.icon}
                  <span>{item.label}</span>
                </span>
                {item.badge !== undefined && (
                  <span className="font-mono text-xs font-semibold tabular-nums text-amber-700">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-100 space-y-2.5">
          <button
            type="button"
            onClick={() => setShowApkModal(true)}
            className="min-h-[44px] w-full inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 active:scale-[0.98] transition whitespace-nowrap"
          >
            <Smartphone className="w-4 h-4 shrink-0" />
            <span>{lang === 'hi' ? 'Android APK अपडेट' : 'Download APK'}</span>
          </button>

          <PWAInstallButton t={t} />

          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => void handleToggleLanguage()}
              className="min-h-[40px] flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
            >
              <Languages className="w-4 h-4 text-blue-700" />
              <span>{lang === 'hi' ? 'English' : 'हिंदी'}</span>
            </button>
            <button
              type="button"
              onClick={() => void signOut(auth)}
              title={t.auth.signOut}
              className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-500 hover:text-red-700 hover:bg-red-50 transition-colors"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>

          <div className="text-xs text-slate-500 truncate px-1">
            {user.displayName || user.email}
            {hasPendingSync ? ` · ${t.sync.pendingSync}` : ''}
          </div>
        </div>
      </aside>

      {/* Mobile Compact Sticky Top Bar with Android APK Download Icon */}
      <header className="lg:hidden sticky top-0 z-30 h-[52px] bg-white/95 backdrop-blur-md border-b border-slate-200 px-4 flex items-center justify-between gap-2">
        <span className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0">
          {t.appName}
        </span>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setShowApkModal(true)}
            title={lang === 'hi' ? 'Android ऐप डाउनलोड करें' : 'Download Android APK'}
            aria-label={lang === 'hi' ? 'Android ऐप डाउनलोड करें' : 'Download Android APK'}
            className="min-h-[38px] inline-flex items-center gap-1 rounded-xl bg-emerald-700 px-2.5 py-1 text-xs font-semibold text-white hover:bg-emerald-800 whitespace-nowrap shrink-0"
          >
            <Smartphone className="w-3.5 h-3.5 shrink-0" />
            <span>APK</span>
          </button>
          <PWAInstallButton t={t} compact />
          <button
            type="button"
            onClick={() => void handleToggleLanguage()}
            className="min-h-[38px] inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 whitespace-nowrap"
          >
            <Languages className="w-3.5 h-3.5 text-blue-700" />
            <span>{lang === 'hi' ? 'EN' : 'हिं'}</span>
          </button>
          <button
            type="button"
            onClick={() => void signOut(auth)}
            aria-label={t.auth.signOut}
            className="min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 lg:pl-64 pb-24 lg:pb-10">
        {!isOnline && (
          <div className="bg-amber-600 text-white px-4 py-2 text-xs font-medium flex items-center justify-center gap-2">
            <WifiOff className="w-3.5 h-3.5 shrink-0" />
            <span>{t.sync.offlineBanner}</span>
          </div>
        )}

        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-7">
          {activeTab === 'retailers' && (
            <RetailersTab
              t={t}
              retailers={retailers}
              companies={allCompanies}
              loading={loadingData}
              onAddNew={() => {
                setEditingRetailer(null);
                setConvertingLead(null);
                setActiveTab('add');
              }}
              onEdit={(r) => {
                setEditingRetailer(r);
                setConvertingLead(null);
                setActiveTab('add');
              }}
              onDelete={async (docId) => {
                if (!uid) return;
                await deleteRetailer(uid, docId);
              }}
              onToggleStatus={async (docId, nextStatus: RetailerStatus) => {
                if (!uid) return;
                await toggleRetailerStatus(uid, docId, nextStatus);
              }}
              onCallRetailer={handleCallRetailer}
              onOpenCallerCard={(r) => {
                void openCallerPopup(r.mobile, 'outgoing', false);
              }}
              onLoadDemo={async () => {
                if (!uid) return;
                await seedSampleRetailers(uid);
              }}
            />
          )}

          {activeTab === 'add' && (
            <AddRetailerTab
              t={t}
              companies={allCompanies}
              existingLocations={existingLocations}
              editingRetailer={editingRetailer}
              convertingLead={convertingLead}
              prefillPhone={prefillRetailerPhone}
              isOnline={isOnline}
              onAddCustomCompany={async (companyName) => {
                if (!uid) return;
                const updated = [...customCompanies, companyName];
                setCustomCompanies(updated);
                await updateCustomCompanies(uid, updated);
              }}
              onSubmitNew={async (input: RetailerInput) => {
                if (!uid) return;
                await createRetailer(uid, input);
                setPrefillRetailerPhone(undefined);
                showToast(t.addForm.savedToast);
                setActiveTab('retailers');
              }}
              onSubmitEdit={async (docId: string, input: RetailerInput) => {
                if (!uid) return;
                await updateRetailer(uid, docId, input);
                setEditingRetailer(null);
                showToast(t.addForm.updatedToast);
                setActiveTab('retailers');
              }}
              onSubmitConvertLead={async (leadId: string, input: RetailerInput) => {
                if (!uid) return;
                await convertLeadToRetailerAtomically(uid, leadId, input);
                setConvertingLead(null);
                showToast(t.addForm.convertedToast);
                setActiveTab('retailers');
              }}
              onCancel={() => {
                setEditingRetailer(null);
                setConvertingLead(null);
                setPrefillRetailerPhone(undefined);
                setActiveTab(convertingLead ? 'leads' : 'retailers');
              }}
            />
          )}

          {activeTab === 'leads' && (
            <LeadsTab
              t={t}
              leads={leads}
              companies={allCompanies}
              existingLocations={existingLocations}
              loading={loadingData}
              prefillPhone={prefillLeadPhone}
              onClearPrefill={() => setPrefillLeadPhone(undefined)}
              onCreateLead={async (input: LeadInput) => {
                if (!uid) return;
                await createLead(uid, input);
                showToast(t.leads.saveLead);
              }}
              onUpdateLead={async (leadId: string, input: LeadInput) => {
                if (!uid) return;
                await updateLead(uid, leadId, input);
                showToast(t.addForm.updatedToast);
              }}
              onDeleteLead={async (leadId: string) => {
                if (!uid) return;
                await deleteLead(uid, leadId);
              }}
              onConvertLead={(lead) => {
                setEditingRetailer(null);
                setConvertingLead(lead);
                setActiveTab('add');
              }}
              onCallLead={handleCallLead}
            />
          )}

          {activeTab === 'caller' && (
            <CallerIdTab
              t={t}
              retailers={retailers}
              callLogs={callLogs}
              loading={loadingData}
              lookupPhone={lookupPhone}
              onOpenCallerPopup={(phone, direction, autoLog) => {
                void openCallerPopup(phone, direction, autoLog);
              }}
              onAddAsRetailer={(phone) => {
                setEditingRetailer(null);
                setConvertingLead(null);
                setPrefillRetailerPhone(phone);
                setActiveTab('add');
              }}
              onAddAsLead={(phone) => {
                setPrefillLeadPhone(phone);
                setActiveTab('leads');
              }}
              onDeleteLog={async (logId) => {
                if (!uid) return;
                await deleteCallLog(uid, logId);
              }}
            />
          )}
        </div>
      </main>

      {/* Mobile Fixed Bottom Tab Bar */}
      <nav
        aria-label="Primary"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 pb-safe"
      >
        <div className="grid grid-cols-4 h-[60px]">
          {navItems.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectTab(item.id)}
                className={`relative flex flex-col items-center justify-center gap-0.5 transition-colors ${
                  active ? 'text-blue-700' : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                <span className="relative">
                  {item.icon}
                  {item.badge !== undefined && (
                    <span className="absolute -top-1 -right-2.5 min-w-[16px] h-4 px-1 rounded-full bg-amber-600 text-white font-mono text-[10px] font-bold flex items-center justify-center">
                      {item.badge}
                    </span>
                  )}
                </span>
                <span className="text-[11px] font-medium tracking-tight whitespace-nowrap">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Android APK Download & Repo Link Modal */}
      {showApkModal && (
        <ApkDownloadModal
          lang={lang}
          githubRepo={githubRepo}
          onSaveGitHubRepo={handleSaveGitHubRepo}
          onClose={() => setShowApkModal(false)}
        />
      )}

      {/* Global Truecaller-Style Caller ID Modal */}
      {activeCaller && (
        <CallerIdModal
          t={t}
          match={activeCaller.match}
          direction={activeCaller.direction}
          activeLogId={activeCaller.logId}
          callLogs={callLogs}
          onClose={() => setActiveCaller(null)}
          onSaveCallNote={async (note, direction) => {
            if (!uid) return;
            if (activeCaller.logId) {
              await updateCallLogNote(uid, activeCaller.logId, note);
            } else {
              const newId = await createCallLog(uid, {
                phoneNumber: activeCaller.match.phoneNumber,
                matchedType: activeCaller.match.matchedType,
                matchedEntityId:
                  activeCaller.match.retailer?.id || activeCaller.match.lead?.id || '',
                matchedName:
                  activeCaller.match.retailer?.name || activeCaller.match.lead?.name || '',
                shopName:
                  activeCaller.match.retailer?.shopName || activeCaller.match.lead?.shopName || '',
                company:
                  activeCaller.match.retailer?.company ||
                  activeCaller.match.lead?.interestedCompany ||
                  '',
                location:
                  activeCaller.match.retailer?.location || activeCaller.match.lead?.location || '',
                direction,
                outcomeNote: note,
              });
              setActiveCaller((prev) => (prev ? { ...prev, logId: newId } : null));
            }
          }}
          onAddAsRetailer={(phone) => {
            setActiveCaller(null);
            setEditingRetailer(null);
            setConvertingLead(null);
            setPrefillRetailerPhone(phone);
            setActiveTab('add');
          }}
          onAddAsLead={(phone) => {
            setActiveCaller(null);
            setPrefillLeadPhone(phone);
            setActiveTab('leads');
          }}
        />
      )}

      {toast && (
        <div className="fixed bottom-20 lg:bottom-6 right-4 z-50 flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-medium text-white shadow-lg">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <MitraDeskApp />
    </ErrorBoundary>
  );
}
