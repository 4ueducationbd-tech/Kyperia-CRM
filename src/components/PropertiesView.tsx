import { useMemo, useState } from 'react';
import {
  collection,
  deleteDoc,
  doc,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { Building2, Film, Languages, LayoutGrid, List, Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import {
  DISTRICT_LABELS,
  PROPERTY_STATUS_LABELS,
  PROPERTY_TYPE_LABELS,
  TITLE_DEEDS_LABELS,
  VAT_SCHEME_LABELS,
  formatEur,
  t,
} from '../i18n/translations';
import { clampNum, clampStr, db, handleFirestoreError, OperationType } from '../lib/firebase';
import { DEMO_CYPRUS_IMAGES } from '../lib/demoSeed';
import { makeLocalId } from '../lib/localStore';
import type {
  CyprusDistrict,
  Language,
  PropertyRecord,
  PropertyStatus,
  PropertyType,
  TitleDeedsStatus,
  VatScheme,
} from '../types/crm';

interface PropertiesViewProps {
  lang: Language;
  uid: string;
  isCloudMode: boolean;
  properties: PropertyRecord[];
  onCreateReelForProperty: (property: PropertyRecord) => void;
  externalOpenNew?: boolean;
  onCloseExternalNew?: () => void;
  onLocalUpsert?: (prop: PropertyRecord) => void;
  onLocalDelete?: (id: string) => void;
}

const DISTRICTS: CyprusDistrict[] = ['Limassol', 'Paphos', 'Nicosia', 'Larnaca', 'Famagusta'];
const TYPES: PropertyType[] = ['villa', 'apartment', 'penthouse', 'townhouse', 'commercial', 'plot', 'off_plan'];
const STATUSES: PropertyStatus[] = ['available', 'reserved', 'under_offer', 'sold'];
const DEEDS: TitleDeedsStatus[] = ['ready', 'pending', 'off_plan'];
const VATS: VatScheme[] = ['vat_5', 'vat_19', 'resale_exempt'];

function statusTextColor(status: PropertyStatus): string {
  switch (status) {
    case 'available':
      return 'text-[#16A34A]';
    case 'reserved':
      return 'text-[#D97706]';
    case 'under_offer':
      return 'text-[#0B4F6C]';
    case 'sold':
      return 'text-slate-500';
  }
}

export function PropertiesView({
  lang,
  uid,
  isCloudMode,
  properties,
  onCreateReelForProperty,
  externalOpenNew,
  onCloseExternalNew,
  onLocalUpsert,
  onLocalDelete,
}: PropertiesViewProps) {
  const [search, setSearch] = useState('');
  const [districtFilter, setDistrictFilter] = useState<CyprusDistrict | 'all'>('all');
  const [statusFilter, setStatusFilter] = useState<PropertyStatus | 'all'>('all');
  const [prOnly, setPrOnly] = useState(false);
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');

  const [editing, setEditing] = useState<PropertyRecord | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedProperty, setSelectedProperty] = useState<PropertyRecord | null>(null);
  const [brokenImgs, setBrokenImgs] = useState<Record<string, boolean>>({});

  // Form state
  const [title, setTitle] = useState('');
  const [titleEl, setTitleEl] = useState('');
  const [district, setDistrict] = useState<CyprusDistrict>('Limassol');
  const [area, setArea] = useState('');
  const [propertyType, setPropertyType] = useState<PropertyType>('villa');
  const [status, setStatus] = useState<PropertyStatus>('available');
  const [priceEur, setPriceEur] = useState('450000');
  const [bedrooms, setBedrooms] = useState('3');
  const [bathrooms, setBathrooms] = useState('2');
  const [coveredSqm, setCoveredSqm] = useState('160');
  const [plotSqm, setPlotSqm] = useState('0');
  const [developerName, setDeveloperName] = useState('');
  const [titleDeedsStatus, setTitleDeedsStatus] = useState<TitleDeedsStatus>('ready');
  const [vatScheme, setVatScheme] = useState<VatScheme>('vat_5');
  const [prEligible, setPrEligible] = useState(true);
  const [commissionRatePct, setCommissionRatePct] = useState('5');
  const [imageUrl, setImageUrl] = useState(DEMO_CYPRUS_IMAGES[0].url);
  const [description, setDescription] = useState('');
  const [descriptionEl, setDescriptionEl] = useState('');
  const [saving, setSaving] = useState(false);
  const [translating, setTranslating] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const isModalVisible = modalOpen || Boolean(externalOpenNew);

  function resetForm(prop?: PropertyRecord) {
    setFormError(null);
    if (prop) {
      setEditing(prop);
      setTitle(prop.title);
      setTitleEl(prop.titleEl || '');
      setDistrict(prop.district);
      setArea(prop.area);
      setPropertyType(prop.propertyType);
      setStatus(prop.status);
      setPriceEur(String(prop.priceEur));
      setBedrooms(String(prop.bedrooms));
      setBathrooms(String(prop.bathrooms));
      setCoveredSqm(String(prop.coveredSqm));
      setPlotSqm(String(prop.plotSqm ?? 0));
      setDeveloperName(prop.developerName || '');
      setTitleDeedsStatus(prop.titleDeedsStatus);
      setVatScheme(prop.vatScheme);
      setPrEligible(Boolean(prop.prEligible));
      setCommissionRatePct(String(prop.commissionRatePct));
      setImageUrl(prop.imageUrl || DEMO_CYPRUS_IMAGES[0].url);
      setDescription(prop.description || '');
      setDescriptionEl(prop.descriptionEl || '');
    } else {
      setEditing(null);
      setTitle('');
      setTitleEl('');
      setDistrict('Limassol');
      setArea('');
      setPropertyType('villa');
      setStatus('available');
      setPriceEur('450000');
      setBedrooms('3');
      setBathrooms('2');
      setCoveredSqm('160');
      setPlotSqm('0');
      setDeveloperName('');
      setTitleDeedsStatus('ready');
      setVatScheme('vat_5');
      setPrEligible(true);
      setCommissionRatePct('5');
      setImageUrl(DEMO_CYPRUS_IMAGES[0].url);
      setDescription('');
      setDescriptionEl('');
    }
  }

  function openNewModal() {
    resetForm();
    setModalOpen(true);
  }

  function openEditModal(prop: PropertyRecord) {
    resetForm(prop);
    setModalOpen(true);
  }

  function closeModal() {
    setModalOpen(false);
    setEditing(null);
    if (onCloseExternalNew) onCloseExternalNew();
  }

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return properties.filter((p) => {
      if (districtFilter !== 'all' && p.district !== districtFilter) return false;
      if (statusFilter !== 'all' && p.status !== statusFilter) return false;
      if (prOnly && !p.prEligible) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        (p.titleEl || '').toLowerCase().includes(q) ||
        p.area.toLowerCase().includes(q) ||
        (p.developerName || '').toLowerCase().includes(q)
      );
    });
  }, [properties, search, districtFilter, statusFilter, prOnly]);

  async function handleAutoTranslate(targetLang: 'el' | 'en') {
    const srcTitle = targetLang === 'el' ? title : titleEl || title;
    const srcDesc = targetLang === 'el' ? description : descriptionEl || description;
    if (!srcTitle.trim()) {
      setFormError(lang === 'el' ? 'Εισάγετε πρώτα τίτλο ακινήτου.' : 'Enter a property title first.');
      return;
    }
    setTranslating(true);
    setFormError(null);
    try {
      const resp = await fetch('/api/properties/translate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: srcTitle, description: srcDesc, targetLang }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(data.error || 'Translation failed');
      }
      if (targetLang === 'el') {
        if (data.translatedTitle) setTitleEl(String(data.translatedTitle).slice(0, 160));
        if (data.translatedDescription) setDescriptionEl(String(data.translatedDescription).slice(0, 1500));
      } else {
        if (data.translatedTitle) setTitle(String(data.translatedTitle).slice(0, 160));
        if (data.translatedDescription) setDescription(String(data.translatedDescription).slice(0, 1500));
      }
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Translation failed');
    } finally {
      setTranslating(false);
    }
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    const cleanTitle = clampStr(title, 160);
    const cleanArea = clampStr(area, 100);
    if (cleanTitle.length < 2 || cleanArea.length < 1) {
      setFormError(lang === 'el' ? 'Απαιτείται τίτλος και περιοχή.' : 'Title and area are required.');
      return;
    }

    setSaving(true);
    setFormError(null);

    const payload: Record<string, unknown> = {
      title: cleanTitle,
      district,
      area: cleanArea,
      propertyType,
      status,
      priceEur: clampNum(priceEur, 0, 1000000000),
      bedrooms: Math.round(clampNum(bedrooms, 0, 50)),
      bathrooms: Math.round(clampNum(bathrooms, 0, 50)),
      coveredSqm: clampNum(coveredSqm, 0, 1000000),
      plotSqm: clampNum(plotSqm, 0, 10000000),
      titleDeedsStatus,
      vatScheme,
      prEligible,
      commissionRatePct: clampNum(commissionRatePct, 0, 25),
      updatedAt: serverTimestamp(),
    };

    const cleanTitleEl = clampStr(titleEl, 160);
    if (cleanTitleEl) payload.titleEl = cleanTitleEl;
    const cleanDev = clampStr(developerName, 120);
    if (cleanDev) payload.developerName = cleanDev;
    const cleanImg = clampStr(imageUrl, 500);
    if (cleanImg) payload.imageUrl = cleanImg;
    const cleanDesc = clampStr(description, 1500);
    if (cleanDesc) payload.description = cleanDesc;
    const cleanDescEl = clampStr(descriptionEl, 1500);
    if (cleanDescEl) payload.descriptionEl = cleanDescEl;

    if (!isCloudMode) {
      const nowIso = new Date().toISOString();
      const record: PropertyRecord = {
        id: editing ? editing.id : makeLocalId('prop'),
        ownerId: editing?.ownerId || 'local_guest',
        title: cleanTitle,
        district,
        area: cleanArea,
        propertyType,
        status,
        priceEur: clampNum(priceEur, 0, 1000000000),
        bedrooms: Math.round(clampNum(bedrooms, 0, 50)),
        bathrooms: Math.round(clampNum(bathrooms, 0, 50)),
        coveredSqm: clampNum(coveredSqm, 0, 1000000),
        plotSqm: clampNum(plotSqm, 0, 10000000),
        titleDeedsStatus,
        vatScheme,
        prEligible,
        commissionRatePct: clampNum(commissionRatePct, 0, 25),
        createdAt: editing?.createdAt || nowIso,
        updatedAt: nowIso,
      };
      if (cleanTitleEl) record.titleEl = cleanTitleEl;
      if (cleanDev) record.developerName = cleanDev;
      if (cleanImg) record.imageUrl = cleanImg;
      if (cleanDesc) record.description = cleanDesc;
      if (cleanDescEl) record.descriptionEl = cleanDescEl;
      onLocalUpsert?.(record);
      closeModal();
      setSaving(false);
      return;
    }

    try {
      if (editing) {
        const ref = doc(db, 'properties', editing.id);
        await updateDoc(ref, payload);
      } else {
        const newRef = doc(collection(db, 'properties'));
        await setDoc(newRef, {
          ...payload,
          ownerId: uid,
          createdAt: serverTimestamp(),
        });
      }
      closeModal();
    } catch (err) {
      handleFirestoreError(err, editing ? OperationType.UPDATE : OperationType.CREATE, 'properties');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(prop: PropertyRecord) {
    if (!isCloudMode) {
      onLocalDelete?.(prop.id);
      if (selectedProperty?.id === prop.id) setSelectedProperty(null);
      return;
    }
    try {
      await deleteDoc(doc(db, 'properties', prop.id));
      if (selectedProperty?.id === prop.id) setSelectedProperty(null);
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `properties/${prop.id}`);
    }
  }

  const displayTitle = (p: PropertyRecord) => (lang === 'el' && p.titleEl ? p.titleEl : p.title);
  const displayDesc = (p: PropertyRecord) =>
    lang === 'el' && p.descriptionEl ? p.descriptionEl : p.description || '';

  return (
    <div className="space-y-5">
      {/* Filter & Action Toolbar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3 flex-1 min-w-[260px]">
          <div className="relative flex-1 min-w-[200px] max-w-xs">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t(lang, 'searchPlaceholder')}
              className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-lg bg-slate-50/50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0B4F6C]/20 focus:border-[#0B4F6C]"
            />
          </div>

          <select
            value={districtFilter}
            onChange={(e) => setDistrictFilter(e.target.value as CyprusDistrict | 'all')}
            aria-label={t(lang, 'allDistricts')}
            className="px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white text-slate-700 focus:outline-none focus:border-[#0B4F6C]"
          >
            <option value="all">{t(lang, 'allDistricts')}</option>
            {DISTRICTS.map((d) => (
              <option key={d} value={d}>
                {DISTRICT_LABELS[d][lang]}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as PropertyStatus | 'all')}
            aria-label={t(lang, 'allStatuses')}
            className="px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white text-slate-700 focus:outline-none focus:border-[#0B4F6C]"
          >
            <option value="all">{t(lang, 'allStatuses')}</option>
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {PROPERTY_STATUS_LABELS[s][lang]}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setPrOnly((prev) => !prev)}
            className={`px-3 py-2 text-xs font-medium rounded-lg border transition-colors cursor-pointer whitespace-nowrap ${
              prOnly
                ? 'bg-[#0B4F6C] text-white border-[#0B4F6C]'
                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
            }`}
          >
            {t(lang, 'prOnly')}
          </button>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                viewMode === 'grid' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span>{t(lang, 'gridView')}</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                viewMode === 'table' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
              }`}
            >
              <List className="w-3.5 h-3.5" />
              <span>{t(lang, 'tableView')}</span>
            </button>
          </div>

          <button
            type="button"
            onClick={openNewModal}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#0B4F6C] text-white text-sm font-medium rounded-lg hover:bg-[#093D54] transition-colors cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>{t(lang, 'addProperty')}</span>
          </button>
        </div>
      </div>

      {/* Empty State */}
      {filtered.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-12 text-center">
          <Building2 className="w-8 h-8 text-slate-300 mx-auto mb-3" />
          <h3 className="text-base font-semibold text-slate-900 mb-1">
            {t(lang, 'emptyPropertiesTitle')}
          </h3>
          <p className="text-sm text-slate-500 max-w-md mx-auto mb-5">
            {t(lang, 'emptyPropertiesDesc')}
          </p>
          <button
            type="button"
            onClick={openNewModal}
            className="px-4 py-2 bg-[#0B4F6C] text-white text-sm font-medium rounded-lg hover:bg-[#093D54] transition-colors cursor-pointer"
          >
            {t(lang, 'addProperty')}
          </button>
        </div>
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((prop) => {
            const imgFailed = brokenImgs[prop.id] || !prop.imageUrl;
            return (
              <div
                key={prop.id}
                className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col hover:border-slate-300 transition-colors"
              >
                <div
                  onClick={() => setSelectedProperty(prop)}
                  className="aspect-[16/10] bg-slate-100 relative overflow-hidden cursor-pointer"
                >
                  {imgFailed ? (
                    <div className="w-full h-full bg-gradient-to-br from-slate-100 to-slate-200 flex flex-col items-center justify-center p-4 text-slate-500">
                      <Building2 className="w-7 h-7 mb-2 text-slate-400" />
                      <span className="text-xs font-medium text-center">{displayTitle(prop)}</span>
                    </div>
                  ) : (
                    <img
                      src={prop.imageUrl}
                      alt={displayTitle(prop)}
                      referrerPolicy="no-referrer"
                      onError={() => setBrokenImgs((prev) => ({ ...prev, [prop.id]: true }))}
                      className="w-full h-full object-cover"
                    />
                  )}
                </div>

                <div className="p-5 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs text-slate-500 mb-1.5">
                      <span className="truncate">
                        {DISTRICT_LABELS[prop.district][lang]} · {prop.area}
                      </span>
                      <span className={`font-semibold shrink-0 ${statusTextColor(prop.status)}`}>
                        {PROPERTY_STATUS_LABELS[prop.status][lang]}
                      </span>
                    </div>

                    <h3
                      onClick={() => setSelectedProperty(prop)}
                      className="text-base font-semibold text-slate-900 leading-snug mb-2 cursor-pointer hover:text-[#0B4F6C] transition-colors"
                    >
                      {displayTitle(prop)}
                    </h3>

                    <div className="flex items-baseline justify-between gap-2 mb-3">
                      <span className="text-lg font-semibold text-slate-900 font-mono-num">
                        {formatEur(prop.priceEur)}
                      </span>
                      <span className="text-xs text-slate-500 font-mono-num">
                        {prop.commissionRatePct}% {lang === 'el' ? 'προμ.' : 'comm.'}
                      </span>
                    </div>

                    <div className="text-xs text-slate-600 flex flex-wrap items-center gap-x-2 gap-y-1 pb-4 border-b border-slate-100">
                      <span>{PROPERTY_TYPE_LABELS[prop.propertyType][lang]}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-num">{prop.bedrooms} bd</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-num">{prop.coveredSqm} m²</span>
                      <span aria-hidden="true">·</span>
                      <span>{TITLE_DEEDS_LABELS[prop.titleDeedsStatus][lang]}</span>
                    </div>
                  </div>

                  <div className="pt-3 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => onCreateReelForProperty(prop)}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0B4F6C] hover:underline cursor-pointer"
                    >
                      <Film className="w-3.5 h-3.5" />
                      <span>{t(lang, 'createReelFromProperty')}</span>
                    </button>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openEditModal(prop)}
                        aria-label={t(lang, 'editProperty')}
                        className="p-1.5 text-slate-500 hover:text-slate-900 rounded-md hover:bg-slate-100 cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(prop)}
                        aria-label={t(lang, 'deleteItem')}
                        className="p-1.5 text-slate-500 hover:text-red-600 rounded-md hover:bg-red-50 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-medium text-slate-500 bg-slate-50/70">
                  <th className="py-3 px-5">{lang === 'el' ? 'Ακίνητο' : 'Property'}</th>
                  <th className="py-3 px-4">{lang === 'el' ? 'Επαρχία' : 'District'}</th>
                  <th className="py-3 px-4">{t(lang, 'titleDeeds')}</th>
                  <th className="py-3 px-4">{t(lang, 'vatScheme')}</th>
                  <th className="py-3 px-4 text-right">{t(lang, 'coveredArea')}</th>
                  <th className="py-3 px-4 text-right">{lang === 'el' ? 'Τιμή' : 'Price'}</th>
                  <th className="py-3 px-4 text-right">{lang === 'el' ? 'Κατάσταση' : 'Status'}</th>
                  <th className="py-3 px-5 text-right">{lang === 'el' ? 'Ενέργειες' : 'Actions'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filtered.map((prop) => (
                  <tr key={prop.id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="py-3 px-5">
                      <button
                        type="button"
                        onClick={() => setSelectedProperty(prop)}
                        className="font-medium text-slate-900 hover:text-[#0B4F6C] text-left cursor-pointer"
                      >
                        {displayTitle(prop)}
                      </button>
                      <div className="text-xs text-slate-500">
                        {prop.developerName || PROPERTY_TYPE_LABELS[prop.propertyType][lang]}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-slate-600">
                      {DISTRICT_LABELS[prop.district][lang]} · {prop.area}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600">
                      {TITLE_DEEDS_LABELS[prop.titleDeedsStatus][lang]}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600">
                      {VAT_SCHEME_LABELS[prop.vatScheme][lang]}
                    </td>
                    <td className="py-3 px-4 text-right font-mono-num text-slate-700">
                      {prop.coveredSqm} m²
                    </td>
                    <td className="py-3 px-4 text-right font-mono-num font-semibold text-slate-900">
                      {formatEur(prop.priceEur)}
                    </td>
                    <td className={`py-3 px-4 text-right text-xs font-semibold ${statusTextColor(prop.status)}`}>
                      {PROPERTY_STATUS_LABELS[prop.status][lang]}
                    </td>
                    <td className="py-3 px-5 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onCreateReelForProperty(prop)}
                        className="text-xs font-medium text-[#0B4F6C] hover:underline mr-3 cursor-pointer"
                      >
                        Reel
                      </button>
                      <button
                        type="button"
                        onClick={() => openEditModal(prop)}
                        className="text-xs font-medium text-slate-600 hover:text-slate-900 mr-2 cursor-pointer"
                      >
                        {lang === 'el' ? 'Επεξ.' : 'Edit'}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(prop)}
                        className="text-xs font-medium text-red-600 hover:underline cursor-pointer"
                      >
                        {t(lang, 'deleteItem')}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Property Detail Drawer */}
      {selectedProperty && (
        <div className="fixed inset-0 z-40 bg-slate-950/40 flex justify-end">
          <div className="w-full max-w-lg bg-white h-full overflow-y-auto border-l border-slate-200 p-6 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-200">
                <span className="text-xs font-medium text-slate-500">
                  {DISTRICT_LABELS[selectedProperty.district][lang]} · {selectedProperty.area}
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedProperty(null)}
                  className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {selectedProperty.imageUrl && (
                <div className="mt-4 aspect-[16/9] rounded-lg overflow-hidden bg-slate-100 border border-slate-200">
                  <img
                    src={selectedProperty.imageUrl}
                    alt={displayTitle(selectedProperty)}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
              )}

              <div className="mt-5">
                <div className="flex items-center justify-between gap-4">
                  <h2 className="text-xl font-semibold text-slate-900">
                    {displayTitle(selectedProperty)}
                  </h2>
                  <span className={`text-xs font-semibold shrink-0 ${statusTextColor(selectedProperty.status)}`}>
                    {PROPERTY_STATUS_LABELS[selectedProperty.status][lang]}
                  </span>
                </div>
                <p className="text-2xl font-semibold text-[#0B4F6C] font-mono-num mt-2">
                  {formatEur(selectedProperty.priceEur)}
                </p>
              </div>

              <div className="mt-5 grid grid-cols-2 gap-3 text-sm border-y border-slate-100 py-4">
                <div>
                  <span className="text-xs text-slate-500 block">{t(lang, 'titleDeeds')}</span>
                  <span className="font-medium text-slate-900">
                    {TITLE_DEEDS_LABELS[selectedProperty.titleDeedsStatus][lang]}
                  </span>
                </div>
                <div>
                  <span className="text-xs text-slate-500 block">{t(lang, 'vatScheme')}</span>
                  <span className="font-medium text-slate-900">
                    {VAT_SCHEME_LABELS[selectedProperty.vatScheme][lang]}
                  </span>
                </div>
                <div>
                  <span className="text-xs text-slate-500 block">{t(lang, 'coveredArea')}</span>
                  <span className="font-medium text-slate-900 font-mono-num">
                    {selectedProperty.coveredSqm} m² ({selectedProperty.bedrooms} bd / {selectedProperty.bathrooms} ba)
                  </span>
                </div>
                <div>
                  <span className="text-xs text-slate-500 block">{t(lang, 'commissionRate')}</span>
                  <span className="font-medium text-slate-900 font-mono-num">
                    {selectedProperty.commissionRatePct}% ({formatEur((selectedProperty.priceEur * selectedProperty.commissionRatePct) / 100)})
                  </span>
                </div>
                {selectedProperty.developerName && (
                  <div className="col-span-2">
                    <span className="text-xs text-slate-500 block">{t(lang, 'developer')}</span>
                    <span className="font-medium text-slate-900">{selectedProperty.developerName}</span>
                  </div>
                )}
              </div>

              {displayDesc(selectedProperty) && (
                <p className="mt-4 text-sm text-slate-600 leading-relaxed">
                  {displayDesc(selectedProperty)}
                </p>
              )}
            </div>

            <div className="pt-6 mt-6 border-t border-slate-200 flex items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  const target = selectedProperty;
                  setSelectedProperty(null);
                  onCreateReelForProperty(target);
                }}
                className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#0B4F6C] text-white text-sm font-medium rounded-lg hover:bg-[#093D54] cursor-pointer"
              >
                <Film className="w-4 h-4" />
                <span>{t(lang, 'createReelFromProperty')}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  const target = selectedProperty;
                  setSelectedProperty(null);
                  openEditModal(target);
                }}
                className="px-4 py-2.5 border border-slate-200 text-slate-700 text-sm font-medium rounded-lg hover:bg-slate-50 cursor-pointer"
              >
                {t(lang, 'editProperty')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add / Edit Property Modal */}
      {isModalVisible && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white border border-slate-200 rounded-xl max-w-2xl w-full p-6 my-8 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-slate-200 mb-5">
              <h2 className="text-lg font-semibold text-slate-900">
                {editing ? t(lang, 'editProperty') : t(lang, 'addProperty')}
              </h2>
              <button
                type="button"
                onClick={closeModal}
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
                    Title (English) *
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={160}
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. Germasogeia Seafront Villa"
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#0B4F6C]"
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-medium text-slate-700">
                      Τίτλος (Ελληνικά)
                    </label>
                    <button
                      type="button"
                      disabled={translating}
                      onClick={() => handleAutoTranslate('el')}
                      className="inline-flex items-center gap-1 text-xs font-medium text-[#0B4F6C] hover:underline cursor-pointer disabled:opacity-50"
                    >
                      <Languages className="w-3 h-3" />
                      <span>{translating ? t(lang, 'translating') : t(lang, 'autoTranslateEl')}</span>
                    </button>
                  </div>
                  <input
                    type="text"
                    maxLength={160}
                    value={titleEl}
                    onChange={(e) => setTitleEl(e.target.value)}
                    placeholder="π.χ. Παραθαλάσσια Έπαυλη Γερμασόγειας"
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#0B4F6C]"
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
                    {lang === 'el' ? 'Περιοχή / Δήμος *' : 'Area / Municipality *'}
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={100}
                    value={area}
                    onChange={(e) => setArea(e.target.value)}
                    placeholder="e.g. Agios Tychonas"
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {lang === 'el' ? 'Τύπος Ακινήτου' : 'Property Type'}
                  </label>
                  <select
                    value={propertyType}
                    onChange={(e) => setPropertyType(e.target.value as PropertyType)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
                  >
                    {TYPES.map((pt) => (
                      <option key={pt} value={pt}>
                        {PROPERTY_TYPE_LABELS[pt][lang]}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {lang === 'el' ? 'Τιμή (€)' : 'Price (EUR)'}
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={priceEur}
                    onChange={(e) => setPriceEur(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg font-mono-num"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {lang === 'el' ? 'Υπνοδωμάτια' : 'Bedrooms'}
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={50}
                    value={bedrooms}
                    onChange={(e) => setBedrooms(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg font-mono-num"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {lang === 'el' ? 'Μπάνια' : 'Bathrooms'}
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={50}
                    value={bathrooms}
                    onChange={(e) => setBathrooms(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg font-mono-num"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {t(lang, 'coveredArea')} (m²)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={coveredSqm}
                    onChange={(e) => setCoveredSqm(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg font-mono-num"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {t(lang, 'titleDeeds')}
                  </label>
                  <select
                    value={titleDeedsStatus}
                    onChange={(e) => setTitleDeedsStatus(e.target.value as TitleDeedsStatus)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
                  >
                    {DEEDS.map((d) => (
                      <option key={d} value={d}>
                        {TITLE_DEEDS_LABELS[d][lang]}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {t(lang, 'vatScheme')}
                  </label>
                  <select
                    value={vatScheme}
                    onChange={(e) => setVatScheme(e.target.value as VatScheme)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
                  >
                    {VATS.map((v) => (
                      <option key={v} value={v}>
                        {VAT_SCHEME_LABELS[v][lang]}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {lang === 'el' ? 'Κατάσταση' : 'Status'}
                  </label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as PropertyStatus)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
                  >
                    {STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {PROPERTY_STATUS_LABELS[s][lang]}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {t(lang, 'developer')}
                  </label>
                  <input
                    type="text"
                    maxLength={120}
                    value={developerName}
                    onChange={(e) => setDeveloperName(e.target.value)}
                    placeholder="e.g. Aegean Horizon Ltd"
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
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
                    value={commissionRatePct}
                    onChange={(e) => setCommissionRatePct(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg font-mono-num"
                  />
                </div>
                <label className="flex items-center gap-2 py-2 text-sm text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={prEligible}
                    onChange={(e) => setPrEligible(e.target.checked)}
                    className="w-4 h-4 accent-[#0B4F6C]"
                  />
                  <span>{t(lang, 'prOnly')}</span>
                </label>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {lang === 'el' ? 'Επιλογή Φωτογραφίας ή URL' : 'Property Photo Preset or Image URL'}
                </label>
                <div className="flex flex-wrap gap-2 mb-2">
                  {DEMO_CYPRUS_IMAGES.map((img) => (
                    <button
                      key={img.url}
                      type="button"
                      onClick={() => setImageUrl(img.url)}
                      className={`px-2.5 py-1 text-xs rounded-md border cursor-pointer ${
                        imageUrl === img.url
                          ? 'bg-[#0B4F6C] text-white border-[#0B4F6C]'
                          : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      {img.label}
                    </button>
                  ))}
                </div>
                <input
                  type="text"
                  maxLength={500}
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg font-mono"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Description (English)
                  </label>
                  <textarea
                    rows={3}
                    maxLength={1500}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Περιγραφή (Ελληνικά)
                  </label>
                  <textarea
                    rows={3}
                    maxLength={1500}
                    value={descriptionEl}
                    onChange={(e) => setDescriptionEl(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={closeModal}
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
    </div>
  );
}
