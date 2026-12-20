import { useEffect, useState } from 'react';
import {
  collection,
  deleteDoc,
  doc,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { Calculator, Lock, Pencil, Plus, Trash2, UserCheck, X } from 'lucide-react';
import { COMMISSION_STATUS_LABELS, DISTRICT_LABELS, formatEur, t } from '../i18n/translations';
import { clampNum, clampStr, db, handleFirestoreError, OperationType } from '../lib/firebase';
import { makeLocalId } from '../lib/localStore';
import type {
  AgentRecord,
  CommissionRecord,
  CommissionStatus,
  CyprusDistrict,
  InquiryRecord,
  Language,
  PropertyRecord,
} from '../types/crm';

interface CommissionsViewProps {
  lang: Language;
  uid: string;
  isCloudMode: boolean;
  isAdmin: boolean;
  commissions: CommissionRecord[];
  agents: AgentRecord[];
  properties: PropertyRecord[];
  prefillInquiry: InquiryRecord | null;
  onClearPrefill: () => void;
  onLocalUpsertAgent?: (agent: AgentRecord) => void;
  onLocalDeleteAgent?: (id: string) => void;
  onLocalUpsertComm?: (comm: CommissionRecord) => void;
  onLocalDeleteComm?: (id: string) => void;
}

const DISTRICTS: CyprusDistrict[] = ['Limassol', 'Paphos', 'Nicosia', 'Larnaca', 'Famagusta'];
const COMM_STATUSES: CommissionStatus[] = ['pending', 'contract_signed', 'transfer_completed', 'paid'];

export function CommissionsView({
  lang,
  uid,
  isCloudMode,
  isAdmin,
  commissions,
  agents,
  properties,
  prefillInquiry,
  onClearPrefill,
  onLocalUpsertAgent,
  onLocalDeleteAgent,
  onLocalUpsertComm,
  onLocalDeleteComm,
}: CommissionsViewProps) {
  const [subTab, setSubTab] = useState<'ledger' | 'agents'>('ledger');

  // Agent modal
  const [agentModalOpen, setAgentModalOpen] = useState(false);
  const [editingAgent, setEditingAgent] = useState<AgentRecord | null>(null);
  const [agName, setAgName] = useState('');
  const [agEmail, setAgEmail] = useState('');
  const [agPhone, setAgPhone] = useState('+357 ');
  const [agDistrict, setAgDistrict] = useState<CyprusDistrict>('Limassol');
  const [agLicense, setAgLicense] = useState('CREA-CY-');
  const [agSplit, setAgSplit] = useState('60');
  const [agActive, setAgActive] = useState(true);
  const [agError, setAgError] = useState<string | null>(null);
  const [savingAgent, setSavingAgent] = useState(false);

  // Commission modal
  const [commModalOpen, setCommModalOpen] = useState(false);
  const [editingComm, setEditingComm] = useState<CommissionRecord | null>(null);
  const [cPropertyId, setCPropertyId] = useState('');
  const [cAgentId, setCAgentId] = useState('');
  const [cDealValue, setCDealValue] = useState('500000');
  const [cRatePct, setCRatePct] = useState('5');
  const [cCoBroker, setCCoBroker] = useState('0');
  const [cSplitPct, setCSplitPct] = useState('60');
  const [cStatus, setCStatus] = useState<CommissionStatus>('pending');
  const [cClosingDate, setCClosingDate] = useState('2026-12-20');
  const [cNotes, setCNotes] = useState('');
  const [commError, setCommError] = useState<string | null>(null);
  const [savingComm, setSavingComm] = useState(false);

  useEffect(() => {
    if (prefillInquiry) {
      const prop = properties.find((p) => p.id === prefillInquiry.propertyId) || properties[0];
      const ag = agents.find((a) => a.id === prefillInquiry.assignedAgentId) || agents[0];
      setEditingComm(null);
      setCPropertyId(prop?.id || '');
      setCAgentId(ag?.id || '');
      setCDealValue(String(prop?.priceEur || prefillInquiry.budgetEur || 500000));
      setCRatePct(String(prop?.commissionRatePct || 5));
      setCCoBroker('0');
      setCSplitPct(String(ag?.defaultSplitPct || 60));
      setCStatus('contract_signed');
      setCClosingDate(new Date().toISOString().slice(0, 10));
      setCNotes(`Converted from inquiry: ${prefillInquiry.clientName}`);
      setCommError(null);
      setCommModalOpen(true);
      onClearPrefill();
    }
  }, [prefillInquiry, properties, agents, onClearPrefill]);

  // Live commission math
  const dealValNum = clampNum(cDealValue, 0, 1000000000);
  const rateNum = clampNum(cRatePct, 0, 25);
  const coBrokerNum = clampNum(cCoBroker, 0, 50000000);
  const splitNum = clampNum(cSplitPct, 0, 100);
  const grossComm = Math.round((dealValNum * rateNum) / 100);
  const netAfterCoBroker = Math.max(0, grossComm - coBrokerNum);
  const agentPayout = Math.round((netAfterCoBroker * splitNum) / 100);
  const vat19 = Math.round(grossComm * 0.19);

  function openAgentModal(ag?: AgentRecord) {
    setAgError(null);
    if (ag) {
      setEditingAgent(ag);
      setAgName(ag.name);
      setAgEmail(ag.email);
      setAgPhone(ag.phone);
      setAgDistrict(ag.district);
      setAgLicense(ag.licenseNumber);
      setAgSplit(String(ag.defaultSplitPct));
      setAgActive(ag.active);
    } else {
      setEditingAgent(null);
      setAgName('');
      setAgEmail('');
      setAgPhone('+357 ');
      setAgDistrict('Limassol');
      setAgLicense('CREA-CY-');
      setAgSplit('60');
      setAgActive(true);
    }
    setAgentModalOpen(true);
  }

  async function handleSaveAgent(e: React.FormEvent) {
    e.preventDefault();
    const cleanName = clampStr(agName, 120);
    const cleanEmail = clampStr(agEmail, 200);
    const cleanPhone = clampStr(agPhone, 40);
    const cleanLicense = clampStr(agLicense, 60);
    if (!cleanName || cleanEmail.length < 3 || cleanPhone.length < 3 || !cleanLicense) {
      setAgError(lang === 'el' ? 'Συμπληρώστε όλα τα υποχρεωτικά πεδία.' : 'All agent fields are required.');
      return;
    }

    setSavingAgent(true);
    setAgError(null);

    const payload = {
      name: cleanName,
      email: cleanEmail,
      phone: cleanPhone,
      district: agDistrict,
      licenseNumber: cleanLicense,
      defaultSplitPct: clampNum(agSplit, 0, 100),
      active: agActive,
      updatedAt: serverTimestamp(),
    };

    if (!isCloudMode) {
      const nowIso = new Date().toISOString();
      const record: AgentRecord = {
        id: editingAgent ? editingAgent.id : makeLocalId('agent'),
        ownerId: editingAgent?.ownerId || 'local_guest',
        name: cleanName,
        email: cleanEmail,
        phone: cleanPhone,
        district: agDistrict,
        licenseNumber: cleanLicense,
        defaultSplitPct: clampNum(agSplit, 0, 100),
        active: agActive,
        createdAt: editingAgent?.createdAt || nowIso,
        updatedAt: nowIso,
      };
      onLocalUpsertAgent?.(record);
      setAgentModalOpen(false);
      setSavingAgent(false);
      return;
    }

    try {
      if (editingAgent) {
        await updateDoc(doc(db, 'agents', editingAgent.id), payload);
      } else {
        const ref = doc(collection(db, 'agents'));
        await setDoc(ref, {
          ...payload,
          ownerId: uid,
          createdAt: serverTimestamp(),
        });
      }
      setAgentModalOpen(false);
    } catch (err) {
      handleFirestoreError(err, editingAgent ? OperationType.UPDATE : OperationType.CREATE, 'agents');
    } finally {
      setSavingAgent(false);
    }
  }

  function openCommModal(comm?: CommissionRecord) {
    setCommError(null);
    if (comm) {
      setEditingComm(comm);
      setCPropertyId(comm.propertyId);
      setCAgentId(comm.agentId);
      setCDealValue(String(comm.dealValueEur));
      setCRatePct(String(comm.commissionRatePct));
      setCCoBroker(String(comm.coBrokerFeeEur));
      setCSplitPct(String(comm.agentSplitPct));
      setCStatus(comm.status);
      setCClosingDate(comm.closingDate);
      setCNotes(comm.notes || '');
    } else {
      const prop = properties[0];
      const ag = agents[0];
      setEditingComm(null);
      setCPropertyId(prop?.id || '');
      setCAgentId(ag?.id || '');
      setCDealValue(String(prop?.priceEur || 500000));
      setCRatePct(String(prop?.commissionRatePct || 5));
      setCCoBroker('0');
      setCSplitPct(String(ag?.defaultSplitPct || 60));
      setCStatus('pending');
      setCClosingDate(new Date().toISOString().slice(0, 10));
      setCNotes('');
    }
    setCommModalOpen(true);
  }

  async function handleSaveCommission(e: React.FormEvent) {
    e.preventDefault();
    const prop = properties.find((p) => p.id === cPropertyId);
    const ag = agents.find((a) => a.id === cAgentId);
    if (!prop || !ag) {
      setCommError(
        lang === 'el'
          ? 'Επιλέξτε έγκυρο ακίνητο και τοπικό πράκτορα.'
          : 'Select both an existing property and a local agent.'
      );
      return;
    }

    setSavingComm(true);
    setCommError(null);

    const payload: Record<string, unknown> = {
      dealValueEur: dealValNum,
      commissionRatePct: rateNum,
      grossCommissionEur: grossComm,
      agentSplitPct: splitNum,
      agentPayoutEur: agentPayout,
      vatAmountEur: vat19,
      coBrokerFeeEur: coBrokerNum,
      status: cStatus,
      closingDate: clampStr(cClosingDate || '2026-12-31', 32),
      updatedAt: serverTimestamp(),
    };

    const cleanNotes = clampStr(cNotes, 600);
    if (cleanNotes) payload.notes = cleanNotes;

    if (!isCloudMode) {
      const nowIso = new Date().toISOString();
      const record: CommissionRecord = {
        id: editingComm ? editingComm.id : makeLocalId('comm'),
        ownerId: editingComm?.ownerId || 'local_guest',
        propertyId: editingComm ? editingComm.propertyId : prop.id,
        propertyTitle: editingComm ? editingComm.propertyTitle : clampStr(prop.title, 160),
        district: editingComm ? editingComm.district : prop.district,
        agentId: editingComm ? editingComm.agentId : ag.id,
        agentName: editingComm ? editingComm.agentName : clampStr(ag.name, 120),
        dealValueEur: dealValNum,
        commissionRatePct: rateNum,
        grossCommissionEur: grossComm,
        agentSplitPct: splitNum,
        agentPayoutEur: agentPayout,
        vatAmountEur: vat19,
        coBrokerFeeEur: coBrokerNum,
        status: cStatus,
        closingDate: clampStr(cClosingDate || '2026-12-31', 32),
        createdAt: editingComm?.createdAt || nowIso,
        updatedAt: nowIso,
      };
      if (cleanNotes) record.notes = cleanNotes;
      onLocalUpsertComm?.(record);
      setCommModalOpen(false);
      setSavingComm(false);
      return;
    }

    try {
      if (editingComm) {
        await updateDoc(doc(db, 'commissions', editingComm.id), payload);
      } else {
        const ref = doc(collection(db, 'commissions'));
        await setDoc(ref, {
          ...payload,
          ownerId: uid,
          propertyId: prop.id,
          propertyTitle: clampStr(prop.title, 160),
          district: prop.district,
          agentId: ag.id,
          agentName: clampStr(ag.name, 120),
          createdAt: serverTimestamp(),
        });
      }
      setCommModalOpen(false);
    } catch (err) {
      handleFirestoreError(
        err,
        editingComm ? OperationType.UPDATE : OperationType.CREATE,
        'commissions'
      );
    } finally {
      setSavingComm(false);
    }
  }

  async function handleStatusUpdate(comm: CommissionRecord, next: CommissionStatus) {
    if (!isAdmin && comm.status === 'paid') return;
    if (!isCloudMode) {
      onLocalUpsertComm?.({
        ...comm,
        status: next,
        updatedAt: new Date().toISOString(),
      });
      return;
    }
    try {
      await updateDoc(doc(db, 'commissions', comm.id), {
        status: next,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `commissions/${comm.id}`);
    }
  }

  async function handleDeleteComm(comm: CommissionRecord) {
    if (!isCloudMode) {
      onLocalDeleteComm?.(comm.id);
      return;
    }
    try {
      await deleteDoc(doc(db, 'commissions', comm.id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `commissions/${comm.id}`);
    }
  }

  async function handleDeleteAgent(ag: AgentRecord) {
    if (!isCloudMode) {
      onLocalDeleteAgent?.(ag.id);
      return;
    }
    try {
      await deleteDoc(doc(db, 'agents', ag.id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `agents/${ag.id}`);
    }
  }

  const totalGross = commissions.reduce((s, c) => s + (c.grossCommissionEur || 0), 0);
  const totalAgentPayout = commissions.reduce((s, c) => s + (c.agentPayoutEur || 0), 0);
  const totalVat = commissions.reduce((s, c) => s + (c.vatAmountEur || 0), 0);

  return (
    <div className="space-y-5">
      {/* Top Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500 mb-1">{t(lang, 'grossCommission')}</p>
          <p className="text-2xl font-semibold text-slate-900 font-mono-num">{formatEur(totalGross)}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500 mb-1">{t(lang, 'agentPayout')}</p>
          <p className="text-2xl font-semibold text-[#0B4F6C] font-mono-num">{formatEur(totalAgentPayout)}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500 mb-1">{t(lang, 'vat19')}</p>
          <p className="text-2xl font-semibold text-slate-900 font-mono-num">{formatEur(totalVat)}</p>
        </div>
      </div>

      {/* Segmented Switch + Actions */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
          <button
            type="button"
            onClick={() => setSubTab('ledger')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
              subTab === 'ledger' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
            }`}
          >
            {t(lang, 'navCommissions')} ({commissions.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('agents')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
              subTab === 'agents' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
            }`}
          >
            {t(lang, 'agentLeaderboard')} ({agents.length})
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => openAgentModal()}
            className="inline-flex items-center gap-1.5 px-3 py-2 border border-slate-200 text-slate-700 text-sm font-medium rounded-lg hover:bg-slate-50 cursor-pointer whitespace-nowrap"
          >
            <UserCheck className="w-4 h-4" />
            <span>{t(lang, 'addAgent')}</span>
          </button>
          <button
            type="button"
            onClick={() => openCommModal()}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#0B4F6C] text-white text-sm font-medium rounded-lg hover:bg-[#093D54] cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>{t(lang, 'addCommission')}</span>
          </button>
        </div>
      </div>

      {subTab === 'ledger' ? (
        commissions.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-12 text-center">
            <Calculator className="w-8 h-8 text-slate-300 mx-auto mb-3" />
            <h3 className="text-base font-semibold text-slate-900 mb-1">
              {t(lang, 'emptyCommissionsTitle')}
            </h3>
            <p className="text-sm text-slate-500 max-w-md mx-auto mb-5">
              {t(lang, 'emptyCommissionsDesc')}
            </p>
            <button
              type="button"
              onClick={() => (agents.length === 0 ? openAgentModal() : openCommModal())}
              className="px-4 py-2 bg-[#0B4F6C] text-white text-sm font-medium rounded-lg hover:bg-[#093D54] cursor-pointer"
            >
              {agents.length === 0 ? t(lang, 'addAgent') : t(lang, 'addCommission')}
            </button>
          </div>
        ) : (
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-xs font-medium text-slate-500 bg-slate-50/70">
                    <th className="py-3 px-5">{lang === 'el' ? 'Ακίνητο / Πράκτορας' : 'Property / Agent'}</th>
                    <th className="py-3 px-4 text-right">{t(lang, 'dealValue')}</th>
                    <th className="py-3 px-4 text-right">{t(lang, 'grossCommission')}</th>
                    <th className="py-3 px-4 text-right">{t(lang, 'agentPayout')}</th>
                    <th className="py-3 px-4 text-right">{t(lang, 'vat19')}</th>
                    <th className="py-3 px-4">{lang === 'el' ? 'Κατάσταση' : 'Status'}</th>
                    <th className="py-3 px-5 text-right">{lang === 'el' ? 'Ενέργειες' : 'Actions'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {commissions.map((comm) => {
                    const locked = !isAdmin && comm.status === 'paid';
                    return (
                      <tr key={comm.id} className="hover:bg-slate-50/60">
                        <td className="py-3.5 px-5">
                          <div className="font-medium text-slate-900">{comm.propertyTitle}</div>
                          <div className="text-xs text-slate-500">
                            {comm.agentName} · {DISTRICT_LABELS[comm.district][lang]} · {comm.closingDate}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono-num text-slate-700">
                          {formatEur(comm.dealValueEur)}
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono-num text-slate-900">
                          {formatEur(comm.grossCommissionEur)} ({comm.commissionRatePct}%)
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono-num font-semibold text-[#0B4F6C]">
                          {formatEur(comm.agentPayoutEur)} ({comm.agentSplitPct}%)
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono-num text-slate-600">
                          {formatEur(comm.vatAmountEur)}
                        </td>
                        <td className="py-3.5 px-4">
                          {locked ? (
                            <span
                              title={t(lang, 'closedLockHint')}
                              className="inline-flex items-center gap-1 text-xs font-semibold text-[#16A34A]"
                            >
                              <Lock className="w-3 h-3" />
                              <span>{COMMISSION_STATUS_LABELS[comm.status][lang]}</span>
                            </span>
                          ) : (
                            <select
                              value={comm.status}
                              onChange={(e) => handleStatusUpdate(comm, e.target.value as CommissionStatus)}
                              className="text-xs font-medium border border-slate-200 rounded-md px-2 py-1 bg-white text-slate-800"
                            >
                              {COMM_STATUSES.map((st) => (
                                <option key={st} value={st}>
                                  {COMMISSION_STATUS_LABELS[st][lang]}
                                </option>
                              ))}
                            </select>
                          )}
                        </td>
                        <td className="py-3.5 px-5 text-right whitespace-nowrap">
                          {!locked && (
                            <button
                              type="button"
                              onClick={() => openCommModal(comm)}
                              className="p-1.5 text-slate-500 hover:text-slate-900 rounded-md hover:bg-slate-100 mr-1 cursor-pointer"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleDeleteComm(comm)}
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
        )
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-medium text-slate-500 bg-slate-50/70">
                  <th className="py-3 px-5">{lang === 'el' ? 'Όνομα Πράκτορα' : 'Agent Name'}</th>
                  <th className="py-3 px-4">{t(lang, 'licenseNo')}</th>
                  <th className="py-3 px-4">{lang === 'el' ? 'Επαρχία' : 'District'}</th>
                  <th className="py-3 px-4 text-right">{t(lang, 'agentSplit')}</th>
                  <th className="py-3 px-5 text-right">{lang === 'el' ? 'Ενέργειες' : 'Actions'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {agents.map((ag) => (
                  <tr key={ag.id} className="hover:bg-slate-50/60">
                    <td className="py-3.5 px-5">
                      <div className="font-medium text-slate-900">{ag.name}</div>
                      <div className="text-xs text-slate-500">
                        {ag.email} · {ag.phone}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 font-mono-num text-xs text-slate-700">
                      {ag.licenseNumber}
                    </td>
                    <td className="py-3.5 px-4 text-slate-600">{DISTRICT_LABELS[ag.district][lang]}</td>
                    <td className="py-3.5 px-4 text-right font-mono-num font-semibold text-slate-900">
                      {ag.defaultSplitPct}%
                    </td>
                    <td className="py-3.5 px-5 text-right">
                      <button
                        type="button"
                        onClick={() => openAgentModal(ag)}
                        className="p-1.5 text-slate-500 hover:text-slate-900 rounded-md hover:bg-slate-100 mr-1 cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteAgent(ag)}
                        className="p-1.5 text-slate-500 hover:text-red-600 rounded-md hover:bg-red-50 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Agent Modal */}
      {agentModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-xl max-w-md w-full p-6">
            <div className="flex items-center justify-between pb-4 border-b border-slate-200 mb-4">
              <h2 className="text-lg font-semibold text-slate-900">{t(lang, 'addAgent')}</h2>
              <button
                type="button"
                onClick={() => setAgentModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {agError && (
              <div className="mb-3 p-2.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
                {agError}
              </div>
            )}
            <form onSubmit={handleSaveAgent} className="space-y-3.5">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {lang === 'el' ? 'Ονοματεπώνυμο *' : 'Full Name *'}
                </label>
                <input
                  type="text"
                  required
                  value={agName}
                  onChange={(e) => setAgName(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Email *</label>
                  <input
                    type="email"
                    required
                    value={agEmail}
                    onChange={(e) => setAgEmail(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {lang === 'el' ? 'Τηλέφωνο *' : 'Phone *'}
                  </label>
                  <input
                    type="text"
                    required
                    value={agPhone}
                    onChange={(e) => setAgPhone(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {lang === 'el' ? 'Επαρχία' : 'District'}
                  </label>
                  <select
                    value={agDistrict}
                    onChange={(e) => setAgDistrict(e.target.value as CyprusDistrict)}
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
                    {t(lang, 'agentSplit')}
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={agSplit}
                    onChange={(e) => setAgSplit(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg font-mono-num"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {t(lang, 'licenseNo')} *
                </label>
                <input
                  type="text"
                  required
                  value={agLicense}
                  onChange={(e) => setAgLicense(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg font-mono-num"
                />
              </div>
              <div className="pt-3 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setAgentModalOpen(false)}
                  className="px-4 py-2 border border-slate-200 text-slate-700 text-sm font-medium rounded-lg cursor-pointer"
                >
                  {t(lang, 'cancel')}
                </button>
                <button
                  type="submit"
                  disabled={savingAgent}
                  className="px-5 py-2 bg-[#0B4F6C] text-white text-sm font-medium rounded-lg hover:bg-[#093D54] cursor-pointer"
                >
                  {savingAgent ? '...' : t(lang, 'saveChanges')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Commission Calculator Modal */}
      {commModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white border border-slate-200 rounded-xl max-w-xl w-full p-6 my-8">
            <div className="flex items-center justify-between pb-4 border-b border-slate-200 mb-4">
              <h2 className="text-lg font-semibold text-slate-900">{t(lang, 'addCommission')}</h2>
              <button
                type="button"
                onClick={() => setCommModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {commError && (
              <div className="mb-3 p-2.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
                {commError}
              </div>
            )}
            <form onSubmit={handleSaveCommission} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {lang === 'el' ? 'Ακίνητο *' : 'Property *'}
                  </label>
                  <select
                    value={cPropertyId}
                    disabled={Boolean(editingComm)}
                    onChange={(e) => {
                      const nextProp = properties.find((p) => p.id === e.target.value);
                      setCPropertyId(e.target.value);
                      if (nextProp) {
                        setCDealValue(String(nextProp.priceEur));
                        setCRatePct(String(nextProp.commissionRatePct));
                      }
                    }}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white disabled:bg-slate-100"
                  >
                    <option value="">—</option>
                    {properties.map((p) => (
                      <option key={p.id} value={p.id}>
                        {lang === 'el' && p.titleEl ? p.titleEl : p.title}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {lang === 'el' ? 'Τοπικός Πράκτορας *' : 'Local Agent *'}
                  </label>
                  <select
                    value={cAgentId}
                    disabled={Boolean(editingComm)}
                    onChange={(e) => {
                      const nextAg = agents.find((a) => a.id === e.target.value);
                      setCAgentId(e.target.value);
                      if (nextAg) setCSplitPct(String(nextAg.defaultSplitPct));
                    }}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white disabled:bg-slate-100"
                  >
                    <option value="">—</option>
                    {agents.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.name} ({a.defaultSplitPct}%)
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {t(lang, 'dealValue')}
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={cDealValue}
                    onChange={(e) => setCDealValue(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg font-mono-num"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {t(lang, 'commissionRate')} (%)
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    min={0}
                    max={25}
                    value={cRatePct}
                    onChange={(e) => setCRatePct(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg font-mono-num"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {t(lang, 'coBrokerFee')}
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={cCoBroker}
                    onChange={(e) => setCCoBroker(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg font-mono-num"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {t(lang, 'agentSplit')}
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={cSplitPct}
                    onChange={(e) => setCSplitPct(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg font-mono-num"
                  />
                </div>
              </div>

              {/* Live Calculated Breakdown */}
              <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 grid grid-cols-3 gap-4 text-sm">
                <div>
                  <span className="text-xs text-slate-500 block">{t(lang, 'grossCommission')}</span>
                  <span className="font-semibold text-slate-900 font-mono-num">
                    {formatEur(grossComm)}
                  </span>
                </div>
                <div>
                  <span className="text-xs text-slate-500 block">{t(lang, 'agentPayout')}</span>
                  <span className="font-semibold text-[#0B4F6C] font-mono-num">
                    {formatEur(agentPayout)}
                  </span>
                </div>
                <div>
                  <span className="text-xs text-slate-500 block">{t(lang, 'vat19')}</span>
                  <span className="font-semibold text-slate-900 font-mono-num">
                    {formatEur(vat19)}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {lang === 'el' ? 'Κατάσταση' : 'Status'}
                  </label>
                  <select
                    value={cStatus}
                    onChange={(e) => setCStatus(e.target.value as CommissionStatus)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
                  >
                    {COMM_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {COMMISSION_STATUS_LABELS[st][lang]}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {lang === 'el' ? 'Ημερομηνία Κλεισίματος' : 'Closing Date'}
                  </label>
                  <input
                    type="date"
                    value={cClosingDate}
                    onChange={(e) => setCClosingDate(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg font-mono-num"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {lang === 'el' ? 'Σημειώσεις' : 'Notes'}
                </label>
                <input
                  type="text"
                  maxLength={600}
                  value={cNotes}
                  onChange={(e) => setCNotes(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                />
              </div>

              <div className="pt-3 border-t border-slate-200 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setCommModalOpen(false)}
                  className="px-4 py-2 border border-slate-200 text-slate-700 text-sm font-medium rounded-lg cursor-pointer"
                >
                  {t(lang, 'cancel')}
                </button>
                <button
                  type="submit"
                  disabled={savingComm}
                  className="px-5 py-2 bg-[#0B4F6C] text-white text-sm font-medium rounded-lg hover:bg-[#093D54] cursor-pointer"
                >
                  {savingComm ? '...' : t(lang, 'saveChanges')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
