export type Language = 'en' | 'el';

export type CyprusDistrict = 'Limassol' | 'Paphos' | 'Nicosia' | 'Larnaca' | 'Famagusta';

export type PropertyType =
  | 'villa'
  | 'apartment'
  | 'penthouse'
  | 'townhouse'
  | 'commercial'
  | 'plot'
  | 'off_plan';

export type PropertyStatus = 'available' | 'reserved' | 'under_offer' | 'sold';

export type TitleDeedsStatus = 'ready' | 'pending' | 'off_plan';

export type VatScheme = 'vat_5' | 'vat_19' | 'resale_exempt';

export type BuyerCategory =
  | 'pr_investor'
  | 'relocation'
  | 'holiday_home'
  | 'local_buyer'
  | 'commercial';

export type InquirySource =
  | 'theitmechanics_web'
  | 'whatsapp'
  | 'portal'
  | 'referral'
  | 'walk_in';

export type InquiryStage =
  | 'new'
  | 'contacted'
  | 'viewing'
  | 'offer'
  | 'closed_won'
  | 'lost';

export type CommissionStatus =
  | 'pending'
  | 'contract_signed'
  | 'transfer_completed'
  | 'paid';

export type ReelAspectRatio = '9:16' | '16:9';
export type ReelGrade = 'mediterranean_gold' | 'aegean_crisp' | 'limassol_twilight';
export type ReelLanguage = 'en' | 'el' | 'bilingual';

export type CameraMotion =
  | 'zoom_in'
  | 'zoom_out'
  | 'pan_left'
  | 'pan_right'
  | 'dolly_up'
  | 'diagonal_drift';

export interface UserProfile {
  id: string;
  uid: string;
  displayName: string;
  email: string;
  agencyName: string;
  websiteUrl?: string;
  preferredLang: Language;
  role: 'agent' | 'developer' | 'admin';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AgentRecord {
  id: string;
  ownerId: string;
  name: string;
  email: string;
  phone: string;
  district: CyprusDistrict;
  licenseNumber: string;
  defaultSplitPct: number;
  active: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface PropertyRecord {
  id: string;
  ownerId: string;
  title: string;
  titleEl?: string;
  district: CyprusDistrict;
  area: string;
  propertyType: PropertyType;
  status: PropertyStatus;
  priceEur: number;
  bedrooms: number;
  bathrooms: number;
  coveredSqm: number;
  plotSqm?: number;
  developerName?: string;
  titleDeedsStatus: TitleDeedsStatus;
  vatScheme: VatScheme;
  prEligible: boolean;
  commissionRatePct: number;
  imageUrl?: string;
  description?: string;
  descriptionEl?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface InquiryRecord {
  id: string;
  ownerId: string;
  clientName: string;
  clientEmail: string;
  clientPhone: string;
  preferredLang: Language;
  buyerCategory: BuyerCategory;
  budgetEur: number;
  district: CyprusDistrict;
  propertyId?: string;
  propertyTitle?: string;
  assignedAgentId?: string;
  assignedAgentName?: string;
  source: InquirySource;
  stage: InquiryStage;
  notes?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface CommissionRecord {
  id: string;
  ownerId: string;
  propertyId: string;
  propertyTitle: string;
  district: CyprusDistrict;
  agentId: string;
  agentName: string;
  dealValueEur: number;
  commissionRatePct: number;
  grossCommissionEur: number;
  agentSplitPct: number;
  agentPayoutEur: number;
  vatAmountEur: number;
  coBrokerFeeEur: number;
  status: CommissionStatus;
  closingDate: string;
  notes?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ReelProjectRecord {
  id: string;
  ownerId: string;
  propertyId?: string;
  propertyTitle: string;
  aspectRatio: ReelAspectRatio;
  grade: ReelGrade;
  language: ReelLanguage;
  headlineEn: string;
  headlineEl: string;
  captionEn?: string;
  captionEl?: string;
  voiceoverEn?: string;
  voiceoverEl?: string;
  scenesCount: number;
  durationSec: number;
  createdAt?: unknown;
}

export interface ReelScene {
  index: number;
  cameraMotion: CameraMotion;
  focusX: number;
  focusY: number;
  zoomStart: number;
  zoomEnd: number;
  durationSec: number;
  subtitleEn: string;
  subtitleEl: string;
  architecturalNote: string;
}

export interface ReelPlan {
  headlineEn: string;
  headlineEl: string;
  captionEn: string;
  captionEl: string;
  voiceoverEn: string;
  voiceoverEl: string;
  scenes: ReelScene[];
}

export type CrmTab = 'overview' | 'properties' | 'inquiries' | 'commissions' | 'reel_studio';
