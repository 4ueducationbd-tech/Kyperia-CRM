import { DEMO_CYPRUS_IMAGES } from './demoSeed';
import type {
  AgentRecord,
  CommissionRecord,
  InquiryRecord,
  PropertyRecord,
  ReelProjectRecord,
} from '../types/crm';

export interface LocalCrmData {
  properties: PropertyRecord[];
  inquiries: InquiryRecord[];
  commissions: CommissionRecord[];
  agents: AgentRecord[];
  reels: ReelProjectRecord[];
}

const STORAGE_KEY = 'kypria_local_crm_v1';

export function makeLocalId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export function getInitialLocalData(): LocalCrmData {
  const now = new Date().toISOString();
  const ownerId = 'local_guest';

  const agents: AgentRecord[] = [
    {
      id: 'agent_local_1',
      ownerId,
      name: 'Andreas Nicolaou',
      email: 'andreas.n@theitmechanics.com',
      phone: '+357 99 412 880',
      district: 'Limassol',
      licenseNumber: 'CREA-CY-1042',
      defaultSplitPct: 60,
      active: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'agent_local_2',
      ownerId,
      name: 'Elena Papadopoulou',
      email: 'elena.p@theitmechanics.com',
      phone: '+357 96 785 210',
      district: 'Paphos',
      licenseNumber: 'CREA-CY-1189',
      defaultSplitPct: 65,
      active: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'agent_local_3',
      ownerId,
      name: 'Marios Christou',
      email: 'marios.c@theitmechanics.com',
      phone: '+357 99 204 515',
      district: 'Larnaca',
      licenseNumber: 'CREA-CY-1214',
      defaultSplitPct: 55,
      active: true,
      createdAt: now,
      updatedAt: now,
    },
  ];

  const properties: PropertyRecord[] = [
    {
      id: 'prop_local_1',
      ownerId,
      title: 'Amathus Coastal Limestone Villa',
      titleEl: 'Παραθαλάσσια Έπαυλη Αμαθούντας',
      district: 'Limassol',
      area: 'Agios Tychonas',
      propertyType: 'villa',
      status: 'available',
      priceEur: 1850000,
      bedrooms: 4,
      bathrooms: 5,
      coveredSqm: 340,
      plotSqm: 720,
      developerName: 'Aegean Horizon Developments',
      titleDeedsStatus: 'ready',
      vatScheme: 'vat_5',
      prEligible: true,
      commissionRatePct: 5,
      imageUrl: DEMO_CYPRUS_IMAGES[0].url,
      description:
        'Architectural seafront residence featuring an infinity pool, Cyprus limestone facade, and unobstructed Mediterranean vistas.',
      descriptionEl:
        'Αρχιτεκτονική παραθαλάσσια κατοικία με πισίνα υπερχείλισης, κυπριακή πέτρα και ανεμπόδιστη θέα στη Μεσόγειο.',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'prop_local_2',
      ownerId,
      title: 'Kato Paphos Sunset Sky Penthouse',
      titleEl: 'Ρετιρέ Ηλιοβασιλέματος Κάτω Πάφου',
      district: 'Paphos',
      area: 'Kato Paphos Harbour',
      propertyType: 'penthouse',
      status: 'under_offer',
      priceEur: 690000,
      bedrooms: 3,
      bathrooms: 3,
      coveredSqm: 185,
      plotSqm: 0,
      developerName: 'Paphia Coastline Estates',
      titleDeedsStatus: 'pending',
      vatScheme: 'vat_5',
      prEligible: true,
      commissionRatePct: 5,
      imageUrl: DEMO_CYPRUS_IMAGES[1].url,
      description:
        'Expansive travertine roof terrace with timber pergola overlooking Paphos Harbour and Golden Bay.',
      descriptionEl:
        'Ευρύχωρη βεράντα τραβερτίνης με ξύλινη πέργκολα και πανοραμική θέα στο λιμάνι της Πάφου.',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'prop_local_3',
      ownerId,
      title: 'Finikoudes Marina View Residence',
      titleEl: 'Διαμέρισμα Θέα Μαρίνα Φοινικούδων',
      district: 'Larnaca',
      area: 'Finikoudes Promenade',
      propertyType: 'apartment',
      status: 'available',
      priceEur: 445000,
      bedrooms: 2,
      bathrooms: 2,
      coveredSqm: 118,
      plotSqm: 0,
      developerName: 'Larnaca Bay Group',
      titleDeedsStatus: 'off_plan',
      vatScheme: 'vat_5',
      prEligible: true,
      commissionRatePct: 6,
      imageUrl: DEMO_CYPRUS_IMAGES[2].url,
      description:
        'Turnkey marina-front apartment with floor-to-ceiling glazing and direct access to Larnaca Yacht Club.',
      descriptionEl:
        'Σύγχρονο διαμέρισμα μπροστά στη μαρίνα με μεγάλα υαλοστάσια και άμεση πρόσβαση στο κέντρο της Λάρνακας.',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'prop_local_4',
      ownerId,
      title: 'Engomi Sandstone Courtyard Residence',
      titleEl: 'Αρχοντική Μεζονέτα Έγκωμης',
      district: 'Nicosia',
      area: 'Engomi Diplomatic Quarter',
      propertyType: 'townhouse',
      status: 'sold',
      priceEur: 520000,
      bedrooms: 3,
      bathrooms: 3,
      coveredSqm: 215,
      plotSqm: 310,
      developerName: 'Capital Stoneworks Ltd',
      titleDeedsStatus: 'ready',
      vatScheme: 'resale_exempt',
      prEligible: true,
      commissionRatePct: 4,
      imageUrl: DEMO_CYPRUS_IMAGES[3].url,
      description:
        'Warm sandstone residence with private citrus courtyard minutes from embassies and European University.',
      descriptionEl:
        'Πέτρινη κατοικία με ιδιωτική αυλή εσπεριδοειδών σε ήσυχη διπλωματική περιοχή της Έγκωμης.',
      createdAt: now,
      updatedAt: now,
    },
  ];

  const inquiries: InquiryRecord[] = [
    {
      id: 'inq_local_1',
      ownerId,
      clientName: 'Nikos Demetriou',
      clientEmail: 'nikos.demetriou@example.cy',
      clientPhone: '+357 99 551 090',
      preferredLang: 'el',
      buyerCategory: 'pr_investor',
      budgetEur: 750000,
      district: 'Paphos',
      propertyId: 'prop_local_2',
      propertyTitle: 'Kato Paphos Sunset Sky Penthouse',
      assignedAgentId: 'agent_local_2',
      assignedAgentName: 'Elena Papadopoulou',
      source: 'theitmechanics_web',
      stage: 'viewing',
      notes: 'Requested Title Deeds timeline and 5% reduced VAT eligibility review.',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'inq_local_2',
      ownerId,
      clientName: 'Claire Henderson',
      clientEmail: 'claire.henderson@example.co.uk',
      clientPhone: '+44 7700 900412',
      preferredLang: 'en',
      buyerCategory: 'relocation',
      budgetEur: 1900000,
      district: 'Limassol',
      propertyId: 'prop_local_1',
      propertyTitle: 'Amathus Coastal Limestone Villa',
      assignedAgentId: 'agent_local_1',
      assignedAgentName: 'Andreas Nicolaou',
      source: 'whatsapp',
      stage: 'offer',
      notes: 'Relocating fintech regional office to Limassol; private viewing completed.',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'inq_local_3',
      ownerId,
      clientName: 'Sophia Georgiou',
      clientEmail: 'sophia.g@example.cy',
      clientPhone: '+357 97 330 812',
      preferredLang: 'el',
      buyerCategory: 'holiday_home',
      budgetEur: 480000,
      district: 'Larnaca',
      propertyId: 'prop_local_3',
      propertyTitle: 'Finikoudes Marina View Residence',
      assignedAgentId: 'agent_local_3',
      assignedAgentName: 'Marios Christou',
      source: 'theitmechanics_web',
      stage: 'new',
      notes: 'Interested in off-plan payment schedule and marina views.',
      createdAt: now,
      updatedAt: now,
    },
  ];

  const commissions: CommissionRecord[] = [
    {
      id: 'comm_local_1',
      ownerId,
      propertyId: 'prop_local_4',
      propertyTitle: 'Engomi Sandstone Courtyard Residence',
      district: 'Nicosia',
      agentId: 'agent_local_1',
      agentName: 'Andreas Nicolaou',
      dealValueEur: 520000,
      commissionRatePct: 4,
      grossCommissionEur: 20800,
      agentSplitPct: 60,
      agentPayoutEur: 12480,
      vatAmountEur: 3952,
      coBrokerFeeEur: 0,
      status: 'paid',
      closingDate: '2026-11-18',
      notes: 'Nicosia Land Registry transfer completed and invoice settled.',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'comm_local_2',
      ownerId,
      propertyId: 'prop_local_2',
      propertyTitle: 'Kato Paphos Sunset Sky Penthouse',
      district: 'Paphos',
      agentId: 'agent_local_2',
      agentName: 'Elena Papadopoulou',
      dealValueEur: 690000,
      commissionRatePct: 5,
      grossCommissionEur: 34500,
      agentSplitPct: 65,
      agentPayoutEur: 22425,
      vatAmountEur: 6555,
      coBrokerFeeEur: 0,
      status: 'contract_signed',
      closingDate: '2026-12-10',
      notes: 'Contract of sale stamped; awaiting final stage payment.',
      createdAt: now,
      updatedAt: now,
    },
  ];

  const reels: ReelProjectRecord[] = [
    {
      id: 'reel_local_1',
      ownerId,
      propertyId: 'prop_local_1',
      propertyTitle: 'Amathus Coastal Limestone Villa',
      aspectRatio: '9:16',
      grade: 'mediterranean_gold',
      language: 'bilingual',
      headlineEn: 'Amathus Coastal Limestone Villa',
      headlineEl: 'Παραθαλάσσια Έπαυλη Αμαθούντας',
      captionEn: 'Architectural seafront living in Agios Tychonas, Limassol. #CyprusRealEstate #Limassol',
      captionEl: 'Αρχιτεκτονική παραθαλάσσια κατοικία στον Άγιο Τύχωνα, Λεμεσός. #ΑκίνηταΚύπρου',
      scenesCount: 4,
      durationSec: 15.2,
      createdAt: now,
    },
  ];

  return { properties, inquiries, commissions, agents, reels };
}

export function loadLocalWorkspace(): LocalCrmData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const initial = getInitialLocalData();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(initial));
      return initial;
    }
    const parsed = JSON.parse(raw) as Partial<LocalCrmData>;
    if (
      Array.isArray(parsed.properties) &&
      Array.isArray(parsed.inquiries) &&
      Array.isArray(parsed.commissions) &&
      Array.isArray(parsed.agents) &&
      Array.isArray(parsed.reels)
    ) {
      return parsed as LocalCrmData;
    }
  } catch {
    // Fall back to fresh Cyprus demo dataset if storage is unreadable
  }
  return getInitialLocalData();
}

export function saveLocalWorkspace(data: LocalCrmData): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota errors
  }
}
