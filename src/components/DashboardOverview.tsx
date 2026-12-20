import { ArrowUpRight, Film, Globe, Plus } from 'lucide-react';
import {
  COMMISSION_STATUS_LABELS,
  DISTRICT_LABELS,
  INQUIRY_STAGE_LABELS,
  t,
  formatEur,
} from '../i18n/translations';
import type {
  AgentRecord,
  CommissionRecord,
  CrmTab,
  CyprusDistrict,
  InquiryRecord,
  Language,
  PropertyRecord,
} from '../types/crm';

interface DashboardOverviewProps {
  lang: Language;
  properties: PropertyRecord[];
  inquiries: InquiryRecord[];
  commissions: CommissionRecord[];
  agents: AgentRecord[];
  onNavigate: (tab: CrmTab) => void;
  onLoadDemo: () => void;
  seedingDemo: boolean;
  onOpenWebBridge: () => void;
}

const DISTRICTS: CyprusDistrict[] = ['Limassol', 'Paphos', 'Nicosia', 'Larnaca', 'Famagusta'];

export function DashboardOverview({
  lang,
  properties,
  inquiries,
  commissions,
  agents,
  onNavigate,
  onLoadDemo,
  seedingDemo,
  onOpenWebBridge,
}: DashboardOverviewProps) {
  const activePortfolioEur = properties
    .filter((p) => p.status !== 'sold')
    .reduce((sum, p) => sum + (p.priceEur || 0), 0);

  const openInquiriesCount = inquiries.filter(
    (i) => i.stage !== 'closed_won' && i.stage !== 'lost'
  ).length;

  const pendingCommEur = commissions
    .filter((c) => c.status !== 'paid')
    .reduce((sum, c) => sum + (c.grossCommissionEur || 0), 0);

  const paidPayoutsEur = commissions
    .filter((c) => c.status === 'paid')
    .reduce((sum, c) => sum + (c.agentPayoutEur || 0), 0);

  const districtStats = DISTRICTS.map((district) => {
    const items = properties.filter((p) => p.district === district);
    const total = items.reduce((s, p) => s + (p.priceEur || 0), 0);
    return { district, count: items.length, total };
  });

  const maxDistrictCount = Math.max(1, ...districtStats.map((d) => d.count));

  return (
    <div className="space-y-6">
      {properties.length === 0 && inquiries.length === 0 && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              {t(lang, 'emptyPropertiesTitle')}
            </h2>
            <p className="text-sm text-slate-600 mt-1">{t(lang, 'emptyPropertiesDesc')}</p>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onLoadDemo}
              disabled={seedingDemo}
              className="px-4 py-2 bg-[#0B4F6C] text-white text-sm font-medium rounded-lg hover:bg-[#093D54] disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap"
            >
              {seedingDemo ? t(lang, 'loadingDemo') : t(lang, 'loadDemo')}
            </button>
          </div>
        </div>
      )}

      {/* 4-column KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500 mb-2">
            {t(lang, 'kpiPortfolioValue')}
          </p>
          <p className="text-2xl font-semibold text-slate-900 font-mono-num">
            {formatEur(activePortfolioEur)}
          </p>
          <p className="text-xs text-slate-500 mt-2">
            {properties.filter((p) => p.status !== 'sold').length}{' '}
            {lang === 'el' ? 'ενεργά ακίνητα' : 'active listings'}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500 mb-2">
            {t(lang, 'kpiOpenInquiries')}
          </p>
          <p className="text-2xl font-semibold text-slate-900 font-mono-num">
            {openInquiriesCount}
          </p>
          <p className="text-xs text-slate-500 mt-2">
            {inquiries.filter((i) => i.buyerCategory === 'pr_investor').length}{' '}
            {lang === 'el' ? 'επενδυτές PR €300k+' : 'PR €300k+ investors'}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500 mb-2">
            {t(lang, 'kpiPendingCommissions')}
          </p>
          <p className="text-2xl font-semibold text-[#B45309] font-mono-num">
            {formatEur(pendingCommEur)}
          </p>
          <p className="text-xs text-slate-500 mt-2">
            {commissions.filter((c) => c.status !== 'paid').length}{' '}
            {lang === 'el' ? 'υπό εκκαθάριση' : 'deals in closing'}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500 mb-2">
            {t(lang, 'kpiPaidCommissions')}
          </p>
          <p className="text-2xl font-semibold text-[#16A34A] font-mono-num">
            {formatEur(paidPayoutsEur)}
          </p>
          <p className="text-xs text-slate-500 mt-2">
            {agents.filter((a) => a.active).length}{' '}
            {lang === 'el' ? 'ενεργοί πράκτορες Κύπρου' : 'active Cyprus agents'}
          </p>
        </div>
      </div>

      {/* Main Split: District Breakdown + Website / Reel Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6">
          <div className="flex items-center justify-between gap-4 mb-5">
            <h2 className="text-base font-semibold text-slate-900">
              {t(lang, 'districtBreakdown')}
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('properties')}
              className="text-xs font-medium text-[#0B4F6C] hover:underline inline-flex items-center gap-1 cursor-pointer"
            >
              <span>{t(lang, 'viewAll')}</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="space-y-4">
            {districtStats.map((item) => {
              const pct = Math.round((item.count / maxDistrictCount) * 100);
              return (
                <div key={item.district} className="space-y-1.5">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium text-slate-800">
                      {DISTRICT_LABELS[item.district][lang]}
                    </span>
                    <span className="text-xs text-slate-500 font-mono-num">
                      {item.count} {lang === 'el' ? 'μονάδες' : 'units'} · {formatEur(item.total)}
                    </span>
                  </div>
                  <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#0B4F6C] rounded-full transition-all duration-300"
                      style={{ width: `${item.count === 0 ? 0 : Math.max(8, pct)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-5 flex flex-col gap-4">
          <div className="bg-white border border-slate-200 rounded-xl p-6 flex-1 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-2 mb-2">
                <h2 className="text-base font-semibold text-slate-900">
                  {t(lang, 'reelStudioTitle')}
                </h2>
                <Film className="w-4 h-4 text-[#0B4F6C]" />
              </div>
              <p className="text-sm text-slate-600 leading-relaxed mb-4">
                {t(lang, 'reelStudioSubtitle')}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('reel_studio')}
              className="w-full px-4 py-2.5 bg-[#0B4F6C] text-white text-sm font-medium rounded-lg hover:bg-[#093D54] transition-colors cursor-pointer"
            >
              {t(lang, 'navReelStudio')}
            </button>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-2 mb-2">
                <h2 className="text-base font-semibold text-slate-900">
                  {t(lang, 'websiteBridgeTitle')}
                </h2>
                <Globe className="w-4 h-4 text-slate-500" />
              </div>
              <p className="text-xs text-slate-600 leading-relaxed mb-4">
                {t(lang, 'websiteBridgeSubtitle')}
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenWebBridge}
              className="w-full px-4 py-2 border border-slate-200 text-slate-700 text-sm font-medium rounded-lg hover:bg-slate-50 transition-colors cursor-pointer"
            >
              {t(lang, 'webIntegrationBtn')}
            </button>
          </div>
        </div>
      </div>

      {/* Bottom Tables: Inquiries & Agent Commissions */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900">
              {t(lang, 'recentInquiries')}
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('inquiries')}
              className="text-xs font-medium text-[#0B4F6C] hover:underline cursor-pointer"
            >
              {t(lang, 'viewAll')}
            </button>
          </div>
          {inquiries.length === 0 ? (
            <div className="p-6 text-sm text-slate-500">{t(lang, 'emptyInquiriesDesc')}</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-100 text-xs text-slate-500 font-medium">
                    <th className="py-3 px-6">{lang === 'el' ? 'Πελάτης' : 'Client'}</th>
                    <th className="py-3 px-4">{lang === 'el' ? 'Επαρχία' : 'District'}</th>
                    <th className="py-3 px-4 text-right">{lang === 'el' ? 'Προϋπολογισμός' : 'Budget'}</th>
                    <th className="py-3 px-6 text-right">{lang === 'el' ? 'Στάδιο' : 'Stage'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {inquiries.slice(0, 5).map((inq) => (
                    <tr key={inq.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3 px-6">
                        <div className="font-medium text-slate-900">{inq.clientName}</div>
                        <div className="text-xs text-slate-500 truncate max-w-[220px]">
                          {inq.propertyTitle || inq.clientEmail}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-slate-600">
                        {DISTRICT_LABELS[inq.district][lang]}
                      </td>
                      <td className="py-3 px-4 text-right font-mono-num text-slate-900">
                        {formatEur(inq.budgetEur)}
                      </td>
                      <td className="py-3 px-6 text-right text-xs font-medium text-slate-700">
                        {INQUIRY_STAGE_LABELS[inq.stage][lang]}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900">
              {t(lang, 'agentLeaderboard')}
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('commissions')}
              className="text-xs font-medium text-[#0B4F6C] hover:underline cursor-pointer inline-flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{t(lang, 'navCommissions')}</span>
            </button>
          </div>

          {agents.length === 0 ? (
            <div className="p-6 text-sm text-slate-500">{t(lang, 'emptyCommissionsDesc')}</div>
          ) : (
            <div className="divide-y divide-slate-100">
              {agents.slice(0, 5).map((ag) => {
                const agentDeals = commissions.filter((c) => c.agentId === ag.id);
                const totalEarned = agentDeals.reduce((s, c) => s + (c.agentPayoutEur || 0), 0);
                const latestStatus = agentDeals[0]?.status;
                return (
                  <div key={ag.id} className="px-6 py-3.5 flex items-center justify-between gap-4">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-900 truncate">{ag.name}</p>
                      <p className="text-xs text-slate-500 truncate">
                        {DISTRICT_LABELS[ag.district][lang]} · {ag.licenseNumber} · {ag.defaultSplitPct}%
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-sm font-semibold text-slate-900 font-mono-num">
                        {formatEur(totalEarned)}
                      </p>
                      {latestStatus && (
                        <p className="text-xs text-slate-500">
                          {COMMISSION_STATUS_LABELS[latestStatus][lang]}
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
