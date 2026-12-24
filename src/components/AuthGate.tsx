import React, { useState } from 'react';
import { signInWithPopup } from 'firebase/auth';
import { PhoneCall, Search, WifiOff, Languages } from 'lucide-react';
import { auth, googleProvider } from '../lib/firebase';
import type { Dictionary } from '../lib/i18n';
import type { Language } from '../types';

interface AuthGateProps {
  t: Dictionary;
  lang: Language;
  onToggleLang: () => void;
}

export const AuthGate: React.FC<AuthGateProps> = ({ t, lang, onToggleLang }) => {
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleGoogleSignIn = async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Sign-in failed.';
      if (!msg.includes('popup-closed-by-user')) {
        setErrorMsg(msg);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <header className="w-full max-w-5xl mx-auto px-4 sm:px-8 py-5 flex items-center justify-between gap-4">
        <span className="font-display text-xl font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0">
          {t.appName}
        </span>
        <button
          type="button"
          onClick={onToggleLang}
          className="min-h-[40px] inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0"
        >
          <Languages className="w-4 h-4 text-blue-700" />
          <span>{lang === 'hi' ? 'English' : 'हिंदी'}</span>
        </button>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 sm:px-8 py-8">
        <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          <div className="lg:col-span-7 space-y-6">
            <div className="space-y-3">
              <p className="text-sm font-medium text-blue-700">{t.tagline}</p>
              <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 leading-tight">
                {t.auth.title}
              </h1>
              <p className="text-base text-slate-600 leading-relaxed max-w-xl">
                {t.auth.subtitle}
              </p>
            </div>

            <div className="space-y-4 pt-2">
              <div className="flex items-start gap-3.5">
                <div className="mt-0.5 w-10 h-10 rounded-xl bg-white border border-slate-200 flex items-center justify-center shrink-0">
                  <Search className="w-5 h-5 text-blue-700" />
                </div>
                <p className="text-sm sm:text-base text-slate-700 leading-relaxed">{t.auth.feature1}</p>
              </div>
              <div className="flex items-start gap-3.5">
                <div className="mt-0.5 w-10 h-10 rounded-xl bg-white border border-slate-200 flex items-center justify-center shrink-0">
                  <WifiOff className="w-5 h-5 text-emerald-700" />
                </div>
                <p className="text-sm sm:text-base text-slate-700 leading-relaxed">{t.auth.feature2}</p>
              </div>
              <div className="flex items-start gap-3.5">
                <div className="mt-0.5 w-10 h-10 rounded-xl bg-white border border-slate-200 flex items-center justify-center shrink-0">
                  <PhoneCall className="w-5 h-5 text-amber-700" />
                </div>
                <p className="text-sm sm:text-base text-slate-700 leading-relaxed">{t.auth.feature3}</p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="rounded-2xl bg-white border border-slate-200 p-6 sm:p-8 space-y-6">
              <div className="space-y-1.5">
                <h2 className="font-display text-xl font-bold text-slate-900">
                  {lang === 'hi' ? 'अपना डिस्ट्रीब्यूटर अकाउंट खोलें' : 'Access Your Distributor Desk'}
                </h2>
                <p className="text-sm text-slate-500">
                  {lang === 'hi'
                    ? 'आपका रिटेलर और लीड डेटा केवल आपके अकाउंट में निजी व सुरक्षित रहता है।'
                    : 'Your retailer directory and leads remain private and synced to your account.'}
                </p>
              </div>

              {errorMsg && (
                <div className="rounded-xl bg-red-50 border border-red-200 p-3 text-sm text-red-700">
                  {errorMsg}
                </div>
              )}

              <button
                type="button"
                disabled={loading}
                onClick={() => void handleGoogleSignIn()}
                className="min-h-[48px] w-full flex items-center justify-center gap-3 rounded-xl bg-blue-700 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-800 active:scale-[0.99] transition disabled:opacity-60"
              >
                <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#FFFFFF"
                    d="M21.35 11.1h-9.18v2.98h5.27c-.23 1.47-1.69 4.3-5.27 4.3-3.17 0-5.76-2.63-5.76-5.88s2.59-5.88 5.76-5.88c1.81 0 3.02.77 3.71 1.43l2.53-2.44C16.79 4.1 14.68 3.2 12.17 3.2 7.1 3.2 3 7.3 3 12.5s4.1 9.3 9.17 9.3c5.3 0 8.81-3.73 8.81-8.98 0-.6-.06-1.06-.15-1.72z"
                  />
                </svg>
                <span>{loading ? t.auth.signingIn : t.auth.signInGoogle}</span>
              </button>

              <p className="text-xs text-slate-500 leading-relaxed">
                {lang === 'hi'
                  ? 'लॉगिन के बाद ऐप ऑफलाइन मोड में भी पूरी तरह काम करेगा।'
                  : 'Once signed in, the app works offline and syncs automatically.'}
              </p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};
