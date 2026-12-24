import React, { useState } from 'react';
import { Check, Download, ExternalLink, ShieldCheck, Smartphone, X } from 'lucide-react';
import { isAndroidWrapper, openExternalLinkSafely } from '../lib/androidBridge';
import { FIELD_LIMITS, GITHUB_REPO_REGEX, normalizeGitHubRepo } from '../lib/validation';
import type { Language } from '../types';

interface ApkDownloadModalProps {
  lang: Language;
  githubRepo: string;
  onSaveGitHubRepo: (slug: string) => Promise<void>;
  onClose: () => void;
}

export const ApkDownloadModal: React.FC<ApkDownloadModalProps> = ({
  lang,
  githubRepo,
  onSaveGitHubRepo,
  onClose,
}) => {
  const isHi = lang === 'hi';
  const [repoInput, setRepoInput] = useState(githubRepo);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [savedOk, setSavedOk] = useState(false);

  const inAndroid = isAndroidWrapper();
  const cleanSlug = normalizeGitHubRepo(githubRepo);
  const releaseUrl = cleanSlug ? `https://github.com/${cleanSlug}/releases/latest` : '';
  const actionsUrl = cleanSlug ? `https://github.com/${cleanSlug}/actions` : '';

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const normalized = normalizeGitHubRepo(repoInput);
    if (!GITHUB_REPO_REGEX.test(normalized)) {
      setErrorMsg(
        isHi
          ? 'सही GitHub नाम डालें, जैसे: आपका-यूज़रनेम/MitraDesk'
          : 'Please enter a valid slug like: username/MitraDesk'
      );
      return;
    }
    setSaving(true);
    try {
      await onSaveGitHubRepo(normalized);
      setRepoInput(normalized);
      setSavedOk(true);
      setTimeout(() => setSavedOk(false), 2000);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/60 backdrop-blur-xs p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Android APK Download"
    >
      <div className="w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl bg-white overflow-hidden shadow-2xl max-h-[92vh] flex flex-col">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
              <Smartphone className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-base font-bold text-slate-900">
                {isHi ? 'Android ऐप (APK) डाउनलोड' : 'Download Android App (APK)'}
              </h2>
              <p className="text-xs text-slate-500">
                {isHi ? 'ट्रूकॉलर-स्टाइल लाइव कॉलर ID पॉपअप के साथ' : 'With native Truecaller-style Caller ID overlay'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-5 overflow-y-auto">
          {releaseUrl ? (
            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() => openExternalLinkSafely(releaseUrl)}
                className="min-h-[48px] w-full inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 py-3 text-sm font-semibold text-white hover:bg-emerald-800 active:scale-[0.99] transition"
              >
                <Download className="w-4 h-4 shrink-0" />
                <span>{isHi ? 'नया APK डाउनलोड करें (Latest Release)' : 'Download Latest APK Release'}</span>
              </button>
              <button
                type="button"
                onClick={() => openExternalLinkSafely(actionsUrl)}
                className="min-h-[40px] w-full inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>{isHi ? 'GitHub Actions बिल्ड देखें' : 'View GitHub Actions Builds'}</span>
              </button>
            </div>
          ) : (
            <div className="rounded-xl bg-amber-50 border border-amber-200 p-3.5 text-xs text-amber-900 leading-relaxed">
              {isHi
                ? 'नीचे अपना GitHub रिपॉज़िटरी लिंक या यूज़रनेम/MitraDesk डालकर सेव करें — इसके बाद यहाँ से हमेशा 1 क्लिक में नया APK डाउनलोड हो जाएगा।'
                : 'Save your GitHub repository slug (e.g. username/MitraDesk) below to enable 1-click APK downloads.'}
            </div>
          )}

          {inAndroid && (
            <div className="rounded-xl bg-blue-50 border border-blue-200 p-3.5 space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-semibold text-blue-900">
                <ShieldCheck className="w-4 h-4 text-blue-700" />
                <span>{isHi ? 'कॉलर ID पॉपअप परमिशन सेटअप' : 'Caller ID Popup Permissions'}</span>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => window.MitraDeskAndroid?.requestCallerPermissions()}
                  className="min-h-[40px] rounded-xl bg-blue-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-800"
                >
                  {isHi ? 'परमिशन Allow करें' : 'Grant Permissions'}
                </button>
                {window.MitraDeskAndroid?.triggerTestPopup && (
                  <button
                    type="button"
                    onClick={() => window.MitraDeskAndroid?.triggerTestPopup?.()}
                    className="min-h-[40px] rounded-xl border border-blue-300 bg-white px-3.5 py-2 text-xs font-semibold text-blue-800 hover:bg-blue-50"
                  >
                    {isHi ? 'पॉपअप टेस्ट करें' : 'Test Popup'}
                  </button>
                )}
              </div>
            </div>
          )}

          <form onSubmit={(e) => void handleSave(e)} className="pt-3 border-t border-slate-100 space-y-3">
            <div className="space-y-1.5">
              <label htmlFor="gh-repo-slug" className="block text-xs font-semibold text-slate-700">
                {isHi ? 'GitHub रिपॉज़िटरी (username/MitraDesk)' : 'GitHub Repository (username/MitraDesk)'}
              </label>
              <input
                id="gh-repo-slug"
                type="text"
                maxLength={FIELD_LIMITS.githubRepo}
                value={repoInput}
                onChange={(e) => setRepoInput(e.target.value)}
                placeholder="example: pawankabi/MitraDesk"
                className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 font-mono text-xs text-slate-900 placeholder:font-sans placeholder:text-slate-400 focus:border-blue-700 focus:outline-none"
              />
              {errorMsg && <p className="text-xs text-red-700">{errorMsg}</p>}
            </div>

            <button
              type="submit"
              disabled={saving}
              className="min-h-[42px] w-full inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
            >
              {savedOk ? (
                <>
                  <Check className="w-4 h-4 text-emerald-400" />
                  <span>{isHi ? 'सेव हो गया' : 'Saved'}</span>
                </>
              ) : (
                <span>{saving ? '...' : isHi ? 'लिंक सेव करें' : 'Save Repo Link'}</span>
              )}
            </button>
          </form>

          <p className="text-[11px] text-slate-500 leading-relaxed">
            {isHi
              ? 'वेब ऐप के सामान्य फीचर अपडेट अपने-आप दिखते हैं। नया APK केवल GitHub Actions बिल्ड के बाद ही डाउनलोड के लिए तैयार होगा।'
              : 'Web updates load automatically. Fresh APKs are built by GitHub Actions on every push to main.'}
          </p>
        </div>
      </div>
    </div>
  );
};
