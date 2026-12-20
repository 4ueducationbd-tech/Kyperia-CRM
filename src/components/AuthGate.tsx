import { Building2, Globe, ArrowRight } from 'lucide-react';
import { t } from '../i18n/translations';
import type { Language } from '../types/crm';

interface AuthGateProps {
  lang: Language;
  onToggleLang: (lang: Language) => void;
  onSignIn: () => void;
  signingIn: boolean;
  error: string | null;
}

export function AuthGate({
  lang,
  onToggleLang,
  onSignIn,
  signingIn,
  error,
}: AuthGateProps) {
  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col justify-between">
      <header className="w-full border-b border-slate-200 bg-white">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between gap-8">
          <span className="text-lg font-semibold tracking-tight text-slate-900 whitespace-nowrap shrink-0">
            {t(lang, 'brand')}
          </span>
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            <button
              type="button"
              onClick={() => onToggleLang('en')}
              className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                lang === 'en'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              English
            </button>
            <button
              type="button"
              onClick={() => onToggleLang('el')}
              className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                lang === 'el'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Ελληνικά
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-6 py-12">
        <div className="max-w-5xl w-full grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-8 lg:p-10 flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-2 text-xs text-slate-500 mb-4">
                <span>Limassol</span>
                <span aria-hidden="true">·</span>
                <span>Paphos</span>
                <span aria-hidden="true">·</span>
                <span>Nicosia</span>
                <span aria-hidden="true">·</span>
                <span>Larnaca</span>
                <span aria-hidden="true">·</span>
                <span>Famagusta</span>
              </div>

              <h1 className="text-3xl lg:text-4xl font-semibold tracking-tight text-slate-900 leading-tight mb-4 [text-wrap:balance]">
                {t(lang, 'signInTitle')}
              </h1>

              <p className="text-sm lg:text-base text-slate-600 leading-relaxed mb-8">
                {t(lang, 'signInSubtitle')}
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-8 pt-6 border-t border-slate-100">
                <div>
                  <p className="text-sm font-semibold text-slate-900 mb-1">
                    {lang === 'el' ? 'Ακίνητα & Τίτλοι Ιδιοκτησίας' : 'Title Deeds & VAT 5% / 19%'}
                  </p>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    {lang === 'el'
                      ? 'Παρακολούθηση έργων developers, μεταπωλήσεων και επιλεξιμότητας PR €300k+.'
                      : 'Track off-plan developer units, resales, and €300k+ Permanent Residency eligibility.'}
                  </p>
                </div>
                <div>
                  <p className="text-sm font-semibold text-slate-900 mb-1">
                    {lang === 'el' ? 'Ρεαλιστικά Βίντεο Reels από Εικόνες' : 'Image-to-Reel Studio'}
                  </p>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    {lang === 'el'
                      ? 'Μετατρέψτε φωτογραφίες ακινήτων σε βίντεο reel με σκηνοθεσία AI & δίγλωσσους υπότιτλους.'
                      : 'Turn property photos into smooth 60fps architectural reels with bilingual overlays.'}
                  </p>
                </div>
              </div>
            </div>

            <div>
              {error && (
                <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
                  {error}
                </div>
              )}

              <button
                type="button"
                onClick={onSignIn}
                disabled={signingIn}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-6 py-3 bg-[#0B4F6C] text-white text-sm font-medium rounded-lg hover:bg-[#093D54] disabled:opacity-60 transition-colors cursor-pointer"
              >
                <Building2 className="w-4 h-4" />
                <span>{signingIn ? '...' : t(lang, 'signInGoogle')}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="lg:col-span-5 rounded-xl overflow-hidden border border-slate-200 bg-slate-900 relative min-h-[320px]">
            <img
              src="/src/assets/images/cyprus_limassol_villa_1797498994851.jpg"
              alt="Cyprus seafront villa in Limassol"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/20 to-transparent flex flex-col justify-end p-6">
              <p className="text-xs text-slate-300 mb-1">
                {lang === 'el' ? 'Συνδεδεμένο με' : 'Connected agency portal'}
              </p>
              <a
                href="https://theitmechanics.com/"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 text-sm font-medium text-white hover:underline"
              >
                <Globe className="w-4 h-4" />
                <span>theitmechanics.com</span>
              </a>
            </div>
          </div>
        </div>
      </main>

      <footer className="border-t border-slate-200 bg-white py-4 px-6">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500">
          <span>Kypria Realty CRM · Cyprus Agents &amp; Developers</span>
          <a
            href="https://theitmechanics.com/"
            target="_blank"
            rel="noreferrer"
            className="hover:text-slate-900 transition-colors"
          >
            https://theitmechanics.com/
          </a>
        </div>
      </footer>
    </div>
  );
}
