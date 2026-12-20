import { useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { LogIn, LogOut } from 'lucide-react';
import { CommissionsView } from './components/CommissionsView';
import { DashboardOverview } from './components/DashboardOverview';
import { ErrorBoundary } from './components/ErrorBoundary';
import { InquiriesView } from './components/InquiriesView';
import { LandingPage } from './components/LandingPage';
import { PropertiesView } from './components/PropertiesView';
import { ReelStudioView } from './components/ReelStudioView';
import { t } from './i18n/translations';
import { seedCyprusDemoPortfolio } from './lib/demoSeed';
import { ADMIN_EMAIL, auth, db, googleProvider, handleFirestoreError, OperationType } from './lib/firebase';
import {
  getInitialLocalData,
  loadLocalWorkspace,
  saveLocalWorkspace,
  type LocalCrmData,
} from './lib/localStore';
import type {
  AgentRecord,
  CommissionRecord,
  CrmTab,
  InquiryRecord,
  Language,
  PropertyRecord,
  ReelProjectRecord,
} from './types/crm';

function CrmWorkspace() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [lang, setLang] = useState<Language>(() => {
    const saved = localStorage.getItem('kypria_lang');
    return saved === 'el' ? 'el' : 'en';
  });

  const [showLanding, setShowLanding] = useState(true);
  const [activeTab, setActiveTab] = useState<CrmTab>('overview');
  const [adminViewAll, setAdminViewAll] = useState(false);

  const [localData, setLocalData] = useState<LocalCrmData>(() => loadLocalWorkspace());
  const [cloudProperties, setCloudProperties] = useState<PropertyRecord[]>([]);
  const [cloudInquiries, setCloudInquiries] = useState<InquiryRecord[]>([]);
  const [cloudCommissions, setCloudCommissions] = useState<CommissionRecord[]>([]);
  const [cloudAgents, setCloudAgents] = useState<AgentRecord[]>([]);
  const [cloudReels, setCloudReels] = useState<ReelProjectRecord[]>([]);

  const [seedingDemo, setSeedingDemo] = useState(false);
  const [newPropModalTrigger, setNewPropModalTrigger] = useState(false);
  const [reelPropertyTarget, setReelPropertyTarget] = useState<PropertyRecord | null>(null);
  const [commissionPrefill, setCommissionPrefill] = useState<InquiryRecord | null>(null);
  const [webBridgeOpen, setWebBridgeOpen] = useState(false);

  const isCloudMode = Boolean(user);
  const isAdmin = Boolean(user?.email && user.email === ADMIN_EMAIL && user.emailVerified);

  function updateLocalData(updater: (prev: LocalCrmData) => LocalCrmData) {
    setLocalData((prev) => {
      const next = updater(prev);
      saveLocalWorkspace(next);
      return next;
    });
  }

  function upsertById<T extends { id: string }>(list: T[], item: T): T[] {
    const idx = list.findIndex((x) => x.id === item.id);
    if (idx === -1) return [item, ...list];
    const copy = [...list];
    copy[idx] = item;
    return copy;
  }

  useEffect(() => {
    localStorage.setItem('kypria_lang', lang);
  }, [lang]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);

      if (nextUser) {
        try {
          const userRef = doc(db, 'users', nextUser.uid);
          const snap = await getDoc(userRef);
          if (!snap.exists()) {
            await setDoc(userRef, {
              uid: nextUser.uid,
              displayName: (nextUser.displayName || 'Cyprus Agent').slice(0, 120),
              email: (nextUser.email || 'agent@theitmechanics.com').slice(0, 200),
              agencyName: 'The IT Mechanics Realty',
              websiteUrl: 'https://theitmechanics.com/',
              preferredLang: lang,
              role: 'agent',
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          } else {
            const data = snap.data();
            if (data?.preferredLang === 'el' || data?.preferredLang === 'en') {
              setLang(data.preferredLang);
            }
          }
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, `users/${nextUser.uid}`);
        }
      }
    });
    return unsub;
  }, []);

  const uid = user?.uid || '';

  useEffect(() => {
    if (!authReady || !uid) {
      setCloudProperties([]);
      setCloudInquiries([]);
      setCloudCommissions([]);
      setCloudAgents([]);
      setCloudReels([]);
      return;
    }

    const useAllScope = isAdmin && adminViewAll;

    const propsQ = useAllScope
      ? query(collection(db, 'properties'), limit(50))
      : query(collection(db, 'properties'), where('ownerId', '==', uid), limit(50));
    const inqQ = useAllScope
      ? query(collection(db, 'inquiries'), limit(50))
      : query(collection(db, 'inquiries'), where('ownerId', '==', uid), limit(50));
    const commQ = useAllScope
      ? query(collection(db, 'commissions'), limit(50))
      : query(collection(db, 'commissions'), where('ownerId', '==', uid), limit(50));
    const agQ = useAllScope
      ? query(collection(db, 'agents'), limit(50))
      : query(collection(db, 'agents'), where('ownerId', '==', uid), limit(50));
    const reelsQ = useAllScope
      ? query(collection(db, 'reels'), limit(30))
      : query(collection(db, 'reels'), where('ownerId', '==', uid), limit(30));

    const unsubProps = onSnapshot(
      propsQ,
      (snap) => {
        setCloudProperties(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<PropertyRecord, 'id'>) })));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'properties')
    );

    const unsubInq = onSnapshot(
      inqQ,
      (snap) => {
        setCloudInquiries(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<InquiryRecord, 'id'>) })));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'inquiries')
    );

    const unsubComm = onSnapshot(
      commQ,
      (snap) => {
        setCloudCommissions(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<CommissionRecord, 'id'>) })));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'commissions')
    );

    const unsubAgents = onSnapshot(
      agQ,
      (snap) => {
        setCloudAgents(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AgentRecord, 'id'>) })));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'agents')
    );

    const unsubReels = onSnapshot(
      reelsQ,
      (snap) => {
        setCloudReels(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ReelProjectRecord, 'id'>) })));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'reels')
    );

    return () => {
      unsubProps();
      unsubInq();
      unsubComm();
      unsubAgents();
      unsubReels();
    };
  }, [authReady, uid, isAdmin, adminViewAll]);

  async function handleSignIn() {
    setSigningIn(true);
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
      setShowLanding(false);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Sign-in cancelled or failed.');
    } finally {
      setSigningIn(false);
    }
  }

  async function handleLanguageSwitch(nextLang: Language) {
    setLang(nextLang);
    if (user) {
      try {
        await updateDoc(doc(db, 'users', user.uid), {
          preferredLang: nextLang,
          updatedAt: serverTimestamp(),
        });
      } catch {
        // non-blocking preference sync
      }
    }
  }

  async function handleLoadDemo() {
    if (seedingDemo) return;
    if (!user) {
      const fresh = getInitialLocalData();
      setLocalData(fresh);
      saveLocalWorkspace(fresh);
      return;
    }
    setSeedingDemo(true);
    try {
      await seedCyprusDemoPortfolio(user.uid);
    } finally {
      setSeedingDemo(false);
    }
  }

  const properties = isCloudMode ? cloudProperties : localData.properties;
  const inquiries = isCloudMode ? cloudInquiries : localData.inquiries;
  const commissions = isCloudMode ? cloudCommissions : localData.commissions;
  const agents = isCloudMode ? cloudAgents : localData.agents;
  const savedReels = isCloudMode ? cloudReels : localData.reels;

  const portfolioVolumeEur = properties
    .filter((p) => p.status !== 'sold')
    .reduce((sum, p) => sum + (p.priceEur || 0), 0);

  if (showLanding) {
    return (
      <LandingPage
        lang={lang}
        onToggleLang={handleLanguageSwitch}
        onEnterCrm={(tab = 'overview') => {
          setActiveTab(tab);
          setShowLanding(false);
          window.scrollTo({ top: 0 });
        }}
        onSignIn={handleSignIn}
        signingIn={signingIn}
        isSignedIn={Boolean(user)}
        propertyCount={properties.length}
        inquiryCount={inquiries.filter((i) => i.stage !== 'lost').length}
        portfolioVolumeEur={portfolioVolumeEur}
      />
    );
  }

  const navItems: Array<{ id: CrmTab; label: string }> = [
    { id: 'overview', label: t(lang, 'navOverview') },
    { id: 'properties', label: t(lang, 'navProperties') },
    { id: 'inquiries', label: t(lang, 'navInquiries') },
    { id: 'commissions', label: t(lang, 'navCommissions') },
    { id: 'reel_studio', label: t(lang, 'navReelStudio') },
  ];

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="w-full bg-white border-b border-slate-200 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-6 py-3.5 flex items-center justify-between gap-8">
          {/* Zone 1: Brand Wordmark */}
          <button
            type="button"
            onClick={() => setShowLanding(true)}
            className="text-lg font-semibold tracking-tight text-slate-900 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {t(lang, 'brand')}
          </button>

          {/* Zone 2: Concise single-line navigation links */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`whitespace-nowrap shrink-0 py-1 transition-colors cursor-pointer ${
                  activeTab === item.id
                    ? 'text-[#0B4F6C] underline underline-offset-8 decoration-2'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          {/* Zone 3: 1 Primary Action */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={() => {
                setActiveTab('properties');
                setNewPropModalTrigger(true);
              }}
              className="px-4 py-2 bg-[#0B4F6C] text-white text-xs font-medium rounded-lg hover:bg-[#093D54] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t(lang, 'primaryActionAddProperty')}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Nav Strip */}
      <div className="md:hidden bg-white border-b border-slate-200 px-4 py-2 flex items-center gap-3 overflow-x-auto">
        {navItems.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setActiveTab(item.id)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 ${
              activeTab === item.id
                ? 'bg-[#0B4F6C] text-white'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* Workspace Utility Toolbar (Language Switcher, Agency Context, Account) */}
      <div className="max-w-7xl w-full mx-auto px-6 pt-5 pb-2 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
          <button
            type="button"
            onClick={() => setShowLanding(true)}
            className="font-medium text-[#0B4F6C] hover:underline cursor-pointer"
          >
            {lang === 'el' ? 'Αρχική Σελίδα' : 'Product Home'}
          </button>
          <span aria-hidden="true">·</span>
          <span className="font-medium text-slate-700">
            {user ? user.displayName || user.email : t(lang, 'localModeLabel')}
          </span>
          <span aria-hidden="true">·</span>
          <a
            href="https://theitmechanics.com/"
            target="_blank"
            rel="noreferrer"
            className="hover:text-slate-900 hover:underline"
          >
            theitmechanics.com
          </a>
        </div>

        <div className="flex items-center gap-3">
          {isAdmin && (
            <button
              type="button"
              onClick={() => setAdminViewAll((prev) => !prev)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer whitespace-nowrap ${
                adminViewAll
                  ? 'bg-[#0B4F6C] text-white border-[#0B4F6C]'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            >
              {t(lang, 'adminViewToggle')}
            </button>
          )}

          <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
            <button
              type="button"
              onClick={() => handleLanguageSwitch('en')}
              className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                lang === 'en' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
              }`}
            >
              EN
            </button>
            <button
              type="button"
              onClick={() => handleLanguageSwitch('el')}
              className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                lang === 'el' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
              }`}
            >
              ΕΛ
            </button>
          </div>

          {user ? (
            <button
              type="button"
              onClick={() => signOut(auth)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 border border-slate-200 bg-white rounded-lg hover:bg-slate-50 cursor-pointer whitespace-nowrap"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>{t(lang, 'signOut')}</span>
            </button>
          ) : (
            <button
              type="button"
              disabled={signingIn}
              onClick={handleSignIn}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 hover:text-slate-900 border border-slate-200 bg-white rounded-lg hover:bg-slate-50 disabled:opacity-60 cursor-pointer whitespace-nowrap"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>{t(lang, 'signInCloud')}</span>
            </button>
          )}
        </div>
      </div>

      {authError && !user && (
        <div className="max-w-7xl w-full mx-auto px-6 pb-2">
          <div className="px-3 py-2 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 flex items-center justify-between gap-3">
            <span>{authError}</span>
            <button
              type="button"
              onClick={() => setAuthError(null)}
              className="text-red-700 font-medium hover:underline cursor-pointer"
            >
              {t(lang, 'cancel')}
            </button>
          </div>
        </div>
      )}

      {/* Main Content Viewport */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-6 py-4">
        {activeTab === 'overview' && (
          <DashboardOverview
            lang={lang}
            properties={properties}
            inquiries={inquiries}
            commissions={commissions}
            agents={agents}
            onNavigate={setActiveTab}
            onLoadDemo={handleLoadDemo}
            seedingDemo={seedingDemo}
            onOpenWebBridge={() => {
              setActiveTab('inquiries');
              setWebBridgeOpen(true);
            }}
          />
        )}

        {activeTab === 'properties' && (
          <PropertiesView
            lang={lang}
            uid={uid}
            isCloudMode={isCloudMode}
            properties={properties}
            onCreateReelForProperty={(prop) => {
              setReelPropertyTarget(prop);
              setActiveTab('reel_studio');
            }}
            externalOpenNew={newPropModalTrigger}
            onCloseExternalNew={() => setNewPropModalTrigger(false)}
            onLocalUpsert={(prop) =>
              updateLocalData((prev) => ({ ...prev, properties: upsertById(prev.properties, prop) }))
            }
            onLocalDelete={(id) =>
              updateLocalData((prev) => ({
                ...prev,
                properties: prev.properties.filter((p) => p.id !== id),
              }))
            }
          />
        )}

        {activeTab === 'inquiries' && (
          <InquiriesView
            lang={lang}
            uid={uid}
            isCloudMode={isCloudMode}
            isAdmin={isAdmin}
            inquiries={inquiries}
            properties={properties}
            agents={agents}
            onConvertToCommission={(inq) => {
              setCommissionPrefill(inq);
              setActiveTab('commissions');
            }}
            webBridgeOpen={webBridgeOpen}
            onSetWebBridgeOpen={setWebBridgeOpen}
            onLocalUpsert={(inq) =>
              updateLocalData((prev) => ({ ...prev, inquiries: upsertById(prev.inquiries, inq) }))
            }
            onLocalDelete={(id) =>
              updateLocalData((prev) => ({
                ...prev,
                inquiries: prev.inquiries.filter((x) => x.id !== id),
              }))
            }
          />
        )}

        {activeTab === 'commissions' && (
          <CommissionsView
            lang={lang}
            uid={uid}
            isCloudMode={isCloudMode}
            isAdmin={isAdmin}
            commissions={commissions}
            agents={agents}
            properties={properties}
            prefillInquiry={commissionPrefill}
            onClearPrefill={() => setCommissionPrefill(null)}
            onLocalUpsertAgent={(agent) =>
              updateLocalData((prev) => ({ ...prev, agents: upsertById(prev.agents, agent) }))
            }
            onLocalDeleteAgent={(id) =>
              updateLocalData((prev) => ({
                ...prev,
                agents: prev.agents.filter((a) => a.id !== id),
              }))
            }
            onLocalUpsertComm={(comm) =>
              updateLocalData((prev) => ({ ...prev, commissions: upsertById(prev.commissions, comm) }))
            }
            onLocalDeleteComm={(id) =>
              updateLocalData((prev) => ({
                ...prev,
                commissions: prev.commissions.filter((c) => c.id !== id),
              }))
            }
          />
        )}

        {activeTab === 'reel_studio' && (
          <ReelStudioView
            lang={lang}
            uid={uid}
            isCloudMode={isCloudMode}
            properties={properties}
            savedReels={savedReels}
            preselectedProperty={reelPropertyTarget}
            onLocalAddReel={(reel) =>
              updateLocalData((prev) => ({ ...prev, reels: [reel, ...prev.reels] }))
            }
            onLocalDeleteReel={(id) =>
              updateLocalData((prev) => ({
                ...prev,
                reels: prev.reels.filter((r) => r.id !== id),
              }))
            }
          />
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white mt-12 py-4 px-6">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500">
          <span>
            {t(lang, 'brand')} · Limassol · Paphos · Nicosia · Larnaca · Famagusta
          </span>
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

export default function App() {
  return (
    <ErrorBoundary>
      <CrmWorkspace />
    </ErrorBoundary>
  );
}
