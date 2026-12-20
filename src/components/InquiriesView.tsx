import { useMemo, useState } from 'react';
import {
  collection,
  deleteDoc,
  doc,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { Check, Copy, Globe, Lock, Pencil, Plus, Search, Trash2, Users, X } from 'lucide-react';
import {
  BUYER_CATEGORY_LABELS,
  DISTRICT_LABELS,
  INQUIRY_SOURCE_LABELS,
  INQUIRY_STAGE_LABELS,
  formatEur,
  t,
} from '../i18n/translations';
import { clampNum, clampStr, db, handleFirestoreError, OperationType } from '../lib/firebase';
import { makeLocalId } from '../lib/localStore';
import type {
  AgentRecord,
  BuyerCategory,
  CyprusDistrict,
  InquiryRecord,
  InquirySource,
  InquiryStage,
  Language,
  PropertyRecord,
} from '../types/crm';

interface InquiriesViewProps {
  lang: Language;
  uid: string;
  isCloudMode: boolean;
  isAdmin: boolean;
  inquiries: InquiryRecord[];
  properties: PropertyRecord[];
  agents: AgentRecord[];
  onConvertToCommission: (inquiry: InquiryRecord) => void;
  webBridgeOpen: boolean;
  onSetWebBridgeOpen: (open: boolean) => void;
  onLocalUpsert?: (inq: InquiryRecord) => void;
  onLocalDelete?: (id: string) => void;
}

const STAGES: InquiryStage[] = ['new', 'contacted', 'viewing', 'offer', 'closed_won', 'lost'];
const DISTRICTS: CyprusDistrict[] = ['Limassol', 'Paphos', 'Nicosia', 'Larnaca', 'Famagusta'];
const CATEGORIES: BuyerCategory[] = ['pr_investor', 'relocation', 'holiday_home', 'local_buyer', 'commercial'];
const SOURCES: InquirySource[] = ['theitmechanics_web', 'whatsapp', 'portal', 'referral', 'walk_in'];

export function InquiriesView({
  lang,
  uid,
  isCloudMode,
  isAdmin,
  inquiries,
  properties,
  agents,
  onConvertToCommission,
  webBridgeOpen,
  onSetWebBridgeOpen,
  onLocalUpsert,
  onLocalDelete,
}: InquiriesViewProps) {
  const [search, setSearch] = useState('');
  const [stageFilter, setStageFilter] = useState<InquiryStage | 'all'>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<InquiryRecord | null>(null);
  const [copiedSnippet, setCopiedSnippet] = useState(false);

  // Form state
  const [clientName, setClientName] = useState('');
  const [clientEmail, setClientEmail] = useState('');
  const [clientPhone, setClientPhone] = useState('');
  const [preferredLang, setPreferredLang] = useState<Language>('en');
  const [buyerCategory, setBuyerCategory] = useState<BuyerCategory>('pr_investor');
  const [budgetEur, setBudgetEur] = useState('500000');
  const [district, setDistrict] = useState<CyprusDistrict>('Limassol');
  const [propertyId, setPropertyId] = useState('');
  const [assignedAgentId, setAssignedAgentId] = useState('');
  const [source, setSource] = useState<InquirySource>('theitmechanics_web');
  const [stage, setStage] = useState<InquiryStage>('new');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return inquiries.filter((inq) => {
      if (stageFilter !== 'all' && inq.stage !== stageFilter) return false;
      if (!q) return true;
      return (
        inq.clientName.toLowerCase().includes(q) ||
        inq.clientEmail.toLowerCase().includes(q) ||
        (inq.propertyTitle || '').toLowerCase().includes(q) ||
        (inq.assignedAgentName || '').toLowerCase().includes(q)
      );
    });
  }, [inquiries, search, stageFilter]);

  function openModal(inq?: InquiryRecord) {
    setFormError(null);
    if (inq) {
      setEditing(inq);
      setClientName(inq.clientName);
      setClientEmail(inq.clientEmail);
      setClientPhone(inq.clientPhone);
      setPreferredLang(inq.preferredLang);
      setBuyerCategory(inq.buyerCategory);
      setBudgetEur(String(inq.budgetEur));
      setDistrict(inq.district);
      setPropertyId(inq.propertyId || '');
      setAssignedAgentId(inq.assignedAgentId || '');
      setSource(inq.source);
      setStage(inq.stage);
      setNotes(inq.notes || '');
    } else {
      setEditing(null);
      setClientName('');
      setClientEmail('');
      setClientPhone('+357 ');
      setPreferredLang(lang);
      setBuyerCategory('pr_investor');
      setBudgetEur('500000');
      setDistrict('Limassol');
      setPropertyId(properties[0]?.id || '');
      setAssignedAgentId(agents[0]?.id || '');
      setSource('theitmechanics_web');
      setStage('new');
      setNotes('');
    }
    setModalOpen(true);
  }

  async function handleStageQuickUpdate(inq: InquiryRecord, nextStage: InquiryStage) {
    if (!isAdmin && (inq.stage === 'closed_won' || inq.stage === 'lost')) {
      return;
    }
    if (!isCloudMode) {
      onLocalUpsert?.({
        ...inq,
        stage: nextStage,
        updatedAt: new Date().toISOString(),
      });
      return;
    }
    try {
      await updateDoc(doc(db, 'inquiries', inq.id), {
        stage: nextStage,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `inquiries/${inq.id}`);
    }
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    const cleanName = clampStr(clientName, 120);
    const cleanEmail = clampStr(clientEmail, 200);
    const cleanPhone = clampStr(clientPhone, 40);
    if (!cleanName || cleanEmail.length < 3 || cleanPhone.length < 3) {
      setFormError(lang === 'el' ? 'Συμπληρώστε όνομα, email και τηλέφωνο.' : 'Name, email, and phone are required.');
      return;
    }

    setSaving(true);
    setFormError(null);

    const linkedProp = properties.find((p) => p.id === propertyId);
    const linkedAgent = agents.find((a) => a.id === assignedAgentId);

    const payload: Record<string, unknown> = {
      clientName: cleanName,
      clientEmail: cleanEmail,
      clientPhone: cleanPhone,
      preferredLang,
      buyerCategory,
      budgetEur: clampNum(budgetEur, 0, 1000000000),
      district,
      source,
      stage,
      updatedAt: serverTimestamp(),
    };

    if (linkedProp) {
      payload.propertyId = linkedProp.id;
      payload.propertyTitle = clampStr(linkedProp.title, 160);
    }
    if (linkedAgent) {
      payload.assignedAgentId = linkedAgent.id;
      payload.assignedAgentName = clampStr(linkedAgent.name, 120);
    }
    const cleanNotes = clampStr(notes, 1200);
    if (cleanNotes) payload.notes = cleanNotes;

    if (!isCloudMode) {
      const nowIso = new Date().toISOString();
      const record: InquiryRecord = {
        id: editing ? editing.id : makeLocalId('inq'),
        ownerId: editing?.ownerId || 'local_guest',
        clientName: cleanName,
        clientEmail: cleanEmail,
        clientPhone: cleanPhone,
        preferredLang,
        buyerCategory,
        budgetEur: clampNum(budgetEur, 0, 1000000000),
        district,
        source,
        stage,
        createdAt: editing?.createdAt || nowIso,
        updatedAt: nowIso,
      };
      if (linkedProp) {
        record.propertyId = linkedProp.id;
        record.propertyTitle = clampStr(linkedProp.title, 160);
      }
      if (linkedAgent) {
        record.assignedAgentId = linkedAgent.id;
        record.assignedAgentName = clampStr(linkedAgent.name, 120);
      }
      if (cleanNotes) record.notes = cleanNotes;
      onLocalUpsert?.(record);
      setModalOpen(false);
      setEditing(null);
      setSaving(false);
      return;
    }

    try {
      if (editing) {
        await updateDoc(doc(db, 'inquiries', editing.id), payload);
      } else {
        const ref = doc(collection(db, 'inquiries'));
        await setDoc(ref, {
          ...payload,
          ownerId: uid,
          createdAt: serverTimestamp(),
        });
      }
      setModalOpen(false);
      setEditing(null);
    } catch (err) {
      handleFirestoreError(err, editing ? OperationType.UPDATE : OperationType.CREATE, 'inquiries');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(inq: InquiryRecord) {
    if (!isCloudMode) {
      onLocalDelete?.(inq.id);
      return;
    }
    try {
      await deleteDoc(doc(db, 'inquiries', inq.id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `inquiries/${inq.id}`);
    }
  }

  const webhookSnippet = `<!-- Embed on https://theitmechanics.com/ property inquiry form -->
<form id="kypria-lead-form">
  <input name="clientName" placeholder="Full Name" required />
  <input name="clientEmail" type="email" placeholder="Email" required />
  <input name="clientPhone" placeholder="+357 99 ..." required />
  <select name="district">
    <option value="Limassol">Limassol / Λεμεσός</option>
    <option value="Paphos">Paphos / Πάφος</option>
    <option value="Nicosia">Nicosia / Λευκωσία</option>
    <option value="Larnaca">Larnaca / Λάρνακα</option>
    <option value="Famagusta">Famagusta / Αμμόχωστος</option>
  </select>
  <input name="budgetEur" type="number" placeholder="Budget (EUR)" />
  <button type="submit">Request Viewing</button>
</form>`;

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3 flex-1 min-w-[260px]">
          <div className="relative flex-1 min-w-[200px] max-w-xs">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t(lang, 'searchPlaceholder')}
              className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-lg bg-slate-50/50 focus:bg-white focus:outline-none focus:border-[#0B4F6C]"
            />
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto">
            <button
              type="button"
              onClick={() => setStageFilter('all')}
              className={`px-2.5 py-1.5 text-xs font-medium rounded-md whitespace-nowrap cursor-pointer ${
                stageFilter === 'all' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
              }`}
            >
              {t(lang, 'allStatuses')}
            </button>
            {STAGES.map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStageFilter(st)}
                className={`px-2.5 py-1.5 text-xs font-medium rounded-md whitespace-nowrap cursor-pointer ${
                  stageFilter === st ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                }`}
              >
                {INQUIRY_STAGE_LABELS[st][lang]}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onSetWebBridgeOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-2 border border-slate-200 text-slate-700 text-sm font-medium rounded-lg hover:bg-slate-50 cursor-pointer whitespace-nowrap"
          >
            <Globe className="w-4 h-4" />
            <span>{t(lang, 'webIntegrationBtn')}</span>
          </button>
          <button
            type="button"
            onClick={() => openModal()}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#0B4F6C] text-white text-sm font-medium rounded-lg hover:bg-[#093D54] cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>{t(lang, 'addInquiry')}</span>
          </button>
        </div>
      </div>

      {/* Table / Empty State */}
      {filtered.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-12 text-center">
          <Users className="w-8 h-8 text-slate-300 mx-auto mb-3" />
          <h3 className="text-base font-semibold text-slate-900 mb-1">
            {t(lang, 'emptyInquiriesTitle')}
          </h3>
          <p className="text-sm text-slate-500 max-w-md mx-auto mb-5">
            {t(lang, 'emptyInquiriesDesc')}
          </p>
          <button
            type="button"
            onClick={() => openModal()}
            className="px-4 py-2 bg-[#0B4F6C] text-white text-sm font-medium rounded-lg hover:bg-[#093D54] cursor-pointer"
          >
            {t(lang, 'addInquiry')}
          </button>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-medium text-slate-500 bg-slate-50/70">
                  <th className="py-3 px-5">{lang === 'el' ? 'Πελάτης' : 'Client'}</th>
                  <th className="py-3 px-4">{lang === 'el' ? 'Ακίνητο & Επαρχία' : 'Property & District'}</th>
                  <th className="py-3 px-4">{lang === 'el' ? 'Κατηγορία & Πηγή' : 'Profile & Source'}</th>
                  <th className="py-3 px-4 text-right">{lang === 'el' ? 'Προϋπολογισμός' : 'Budget'}</th>
                  <th className="py-3 px-4">{lang === 'el' ? 'Πράκτορας' : 'Agent'}</th>
                  <th className="py-3 px-4">{lang === 'el' ? 'Στάδιο' : 'Stage'}</th>
                  <th className="py-3 px-5 text-right">{lang === 'el' ? 'Ενέργειες' : 'Actions'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filtered.map((inq) => {
                  const locked = !isAdmin && (inq.stage === 'closed_won' || inq.stage === 'lost');
                  return (
                    <tr key={inq.id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="py-3.5 px-5">
                        <div className="font-medium text-slate-900">{inq.clientName}</div>
                        <div className="text-xs text-slate-500">
                          {inq.clientEmail} · {inq.clientPhone}
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="text-slate-900 truncate max-w-[200px]">
                          {inq.propertyTitle || DISTRICT_LABELS[inq.district][lang]}
                        </div>
                        <div className="text-xs text-slate-500">
                          {DISTRICT_LABELS[inq.district][lang]} · {inq.preferredLang.toUpperCase()}
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="text-xs font-medium text-slate-800">
                          {BUYER_CATEGORY_LABELS[inq.buyerCategory][lang]}
                        </div>
                        <div className="text-xs text-slate-500">
                          {INQUIRY_SOURCE_LABELS[inq.source][lang]}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono-num font-medium text-slate-900">
                        {formatEur(inq.budgetEur)}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-600">
                        {inq.assignedAgentName || '—'}
                      </td>
                      <td className="py-3.5 px-4">
                        {locked ? (
                          <span
                            title={t(lang, 'inquiryLockHint')}
                            className="inline-flex items-center gap-1 text-xs font-medium text-slate-600"
                          >
                            <Lock className="w-3 h-3" />
                            <span>{INQUIRY_STAGE_LABELS[inq.stage][lang]}</span>
                          </span>
                        ) : (
                          <select
                            value={inq.stage}
                            onChange={(e) => handleStageQuickUpdate(inq, e.target.value as InquiryStage)}
                            className="text-xs font-medium border border-slate-200 rounded-md px-2 py-1 bg-white text-slate-800"
                          >
                            {STAGES.map((st) => (
                              <option key={st} value={st}>
                                {INQUIRY_STAGE_LABELS[st][lang]}
                              </option>
                            ))}
                          </select>
                        )}
                      </td>
                      <td className="py-3.5 px-5 text-right whitespace-nowrap">
                        {(inq.stage === 'offer' || inq.stage === 'closed_won') && inq.propertyId && (
                          <button
                            type="button"
                            onClick={() => onConvertToCommission(inq)}
                            className="text-xs font-semibold text-[#0B4F6C] hover:underline mr-3 cursor-pointer"
                          >
                            {t(lang, 'convertCommission')}
                          </button>
                        )}
                        {!locked && (
                          <button
                            type="button"
                            onClick={() => openModal(inq)}
                            aria-label={t(lang, 'editInquiry')}
                            className="p-1.5 text-slate-500 hover:text-slate-900 rounded-md hover:bg-slate-100 mr-1 cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleDelete(inq)}
                          aria-label={t(lang, 'deleteItem')}
                          className="p-1.5 text-slate-500 hover:text-red-600 rounded-md hover:bg-red-50 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add / Edit Inquiry Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white border border-slate-200 rounded-xl max-w-xl w-full p-6 my-8">
            <div className="flex items-center justify-between pb-4 border-b border-slate-200 mb-5">
              <h2 className="text-lg font-semibold text-slate-900">
                {editing ? t(lang, 'editInquiry') : t(lang, 'addInquiry')}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {formError && (
              <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
                {formError}
              </div>
            )}

            <form onSubmit={handleSave} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {lang === 'el' ? 'Όνομα Πελάτη *' : 'Client Name *'}
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={120}
                    value={clientName}
                    onChange={(e) => setClientName(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Email *
                  </label>
                  <input
                    type="email"
                    required
                    maxLength={200}
                    value={clientEmail}
                    onChange={(e) => setClientEmail(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {lang === 'el' ? 'Τηλέφωνο *' : 'Phone *'}
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={40}
                    value={clientPhone}
                    onChange={(e) => setClientPhone(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {lang === 'el' ? 'Γλώσσα Πελάτη' : 'Preferred Language'}
                  </label>
                  <select
                    value={preferredLang}
                    onChange={(e) => setPreferredLang(e.target.value as Language)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
                  >
                    <option value="en">English</option>
                    <option value="el">Ελληνικά</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {lang === 'el' ? 'Προϋπολογισμός (€)' : 'Budget (EUR)'}
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={budgetEur}
                    onChange={(e) => setBudgetEur(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg font-mono-num"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {lang === 'el' ? 'Επαρχία' : 'District'}
                  </label>
                  <select
                    value={district}
                    onChange={(e) => setDistrict(e.target.value as CyprusDistrict)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
                  >
                    {DISTRICTS.map((d) => (
                      <option key={d} value={d}>
                        {DISTRICT_LABELS[d][lang]}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {lang === 'el' ? 'Κατηγορία' : 'Buyer Type'}
                  </label>
                  <select
                    value={buyerCategory}
                    onChange={(e) => setBuyerCategory(e.target.value as BuyerCategory)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {BUYER_CATEGORY_LABELS[c][lang]}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {lang === 'el' ? 'Πηγή' : 'Source'}
                  </label>
                  <select
                    value={source}
                    onChange={(e) => setSource(e.target.value as InquirySource)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
                  >
                    {SOURCES.map((s) => (
                      <option key={s} value={s}>
                        {INQUIRY_SOURCE_LABELS[s][lang]}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {lang === 'el' ? 'Ενδιαφέρον Ακίνητο' : 'Interested Property'}
                  </label>
                  <select
                    value={propertyId}
                    onChange={(e) => setPropertyId(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
                  >
                    <option value="">{lang === 'el' ? 'Γενική Αναζήτηση' : 'General Inquiry'}</option>
                    {properties.map((p) => (
                      <option key={p.id} value={p.id}>
                        {lang === 'el' && p.titleEl ? p.titleEl : p.title}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {lang === 'el' ? 'Ανάθεση Πράκτορα' : 'Assigned Agent'}
                  </label>
                  <select
                    value={assignedAgentId}
                    onChange={(e) => setAssignedAgentId(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
                  >
                    <option value="">—</option>
                    {agents.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.name} ({DISTRICT_LABELS[a.district][lang]})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {lang === 'el' ? 'Στάδιο' : 'Stage'}
                  </label>
                  <select
                    value={stage}
                    onChange={(e) => setStage(e.target.value as InquiryStage)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
                  >
                    {STAGES.map((st) => (
                      <option key={st} value={st}>
                        {INQUIRY_STAGE_LABELS[st][lang]}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {lang === 'el' ? 'Σημειώσεις' : 'Notes'}
                </label>
                <textarea
                  rows={3}
                  maxLength={1200}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                />
              </div>

              <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 border border-slate-200 text-slate-700 text-sm font-medium rounded-lg hover:bg-slate-50 cursor-pointer"
                >
                  {t(lang, 'cancel')}
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 bg-[#0B4F6C] text-white text-sm font-medium rounded-lg hover:bg-[#093D54] disabled:opacity-60 cursor-pointer"
                >
                  {saving ? '...' : t(lang, 'saveChanges')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Website Form Integration Modal for theitmechanics.com */}
      {webBridgeOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-xl max-w-xl w-full p-6">
            <div className="flex items-center justify-between pb-4 border-b border-slate-200 mb-4">
              <h2 className="text-lg font-semibold text-slate-900">
                {t(lang, 'websiteBridgeTitle')}
              </h2>
              <button
                type="button"
                onClick={() => onSetWebBridgeOpen(false)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-sm text-slate-600 mb-4 leading-relaxed">
              {lang === 'el'
                ? 'Χρησιμοποιήστε τη δομή φόρμας παρακάτω στην ιστοσελίδα https://theitmechanics.com/ για να συλλέγετε αιτήματα πελατών Κύπρου με αυτόματη ταξινόμηση επαρχίας και προϋπολογισμού.'
                : 'Use this lead capture form structure on https://theitmechanics.com/ so property inquiries map cleanly to Cyprus districts, budgets, and agent routing.'}
            </p>
            <pre className="bg-slate-950 text-slate-100 text-xs p-4 rounded-lg overflow-x-auto font-mono leading-relaxed mb-4">
              {webhookSnippet}
            </pre>
            <div className="flex items-center justify-between">
              <a
                href="https://theitmechanics.com/"
                target="_blank"
                rel="noreferrer"
                className="text-xs font-medium text-[#0B4F6C] hover:underline"
              >
                https://theitmechanics.com/
              </a>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(webhookSnippet);
                  setCopiedSnippet(true);
                  setTimeout(() => setCopiedSnippet(false), 2000);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#0B4F6C] text-white text-xs font-medium rounded-lg hover:bg-[#093D54] cursor-pointer"
              >
                {copiedSnippet ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedSnippet ? 'Copied' : lang === 'el' ? 'Αντιγραφή Κώδικα' : 'Copy Snippet'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
