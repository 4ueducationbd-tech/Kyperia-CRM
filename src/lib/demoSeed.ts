import { doc, serverTimestamp, writeBatch } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';

export const DEMO_CYPRUS_IMAGES = [
  {
    url: '/src/assets/images/cyprus_limassol_villa_1797498994851.jpg',
    label: 'Limassol Seafront Villa',
  },
  {
    url: '/src/assets/images/cyprus_paphos_penthouse_1797498995053.jpg',
    label: 'Paphos Sunset Penthouse',
  },
  {
    url: '/src/assets/images/cyprus_larnaca_marina_apt_1797498993970.jpg',
    label: 'Larnaca Marina Suite',
  },
  {
    url: '/src/assets/images/cyprus_nicosia_residence_1797498996332.jpg',
    label: 'Nicosia Sandstone Townhouse',
  },
];

export async function seedCyprusDemoPortfolio(uid: string): Promise<void> {
  const suffix = uid.slice(0, 8);
  const batch = writeBatch(db);

  const agent1Id = `agent_${suffix}_1`;
  const agent2Id = `agent_${suffix}_2`;
  const prop1Id = `prop_${suffix}_1`;
  const prop2Id = `prop_${suffix}_2`;
  const prop3Id = `prop_${suffix}_3`;
  const prop4Id = `prop_${suffix}_4`;
  const inq1Id = `inq_${suffix}_1`;
  const inq2Id = `inq_${suffix}_2`;
  const comm1Id = `comm_${suffix}_1`;
  const comm2Id = `comm_${suffix}_2`;

  batch.set(doc(db, 'agents', agent1Id), {
    ownerId: uid,
    name: 'Andreas Nicolaou',
    email: 'andreas.n@theitmechanics.com',
    phone: '+357 99 412 880',
    district: 'Limassol',
    licenseNumber: 'CREA-CY-1042',
    defaultSplitPct: 60,
    active: true,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  batch.set(doc(db, 'agents', agent2Id), {
    ownerId: uid,
    name: 'Elena Papadopoulou',
    email: 'elena.p@theitmechanics.com',
    phone: '+357 96 785 210',
    district: 'Paphos',
    licenseNumber: 'CREA-CY-1189',
    defaultSplitPct: 65,
    active: true,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  batch.set(doc(db, 'properties', prop1Id), {
    ownerId: uid,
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
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  batch.set(doc(db, 'properties', prop2Id), {
    ownerId: uid,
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
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  batch.set(doc(db, 'properties', prop3Id), {
    ownerId: uid,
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
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  batch.set(doc(db, 'properties', prop4Id), {
    ownerId: uid,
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
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  batch.set(doc(db, 'inquiries', inq1Id), {
    ownerId: uid,
    clientName: 'Nikos Demetriou',
    clientEmail: 'nikos.demetriou@example.cy',
    clientPhone: '+357 99 551 090',
    preferredLang: 'el',
    buyerCategory: 'pr_investor',
    budgetEur: 750000,
    district: 'Paphos',
    propertyId: prop2Id,
    propertyTitle: 'Kato Paphos Sunset Sky Penthouse',
    assignedAgentId: agent2Id,
    assignedAgentName: 'Elena Papadopoulou',
    source: 'theitmechanics_web',
    stage: 'viewing',
    notes: 'Requested Title Deeds timeline and 5% reduced VAT eligibility review.',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  batch.set(doc(db, 'inquiries', inq2Id), {
    ownerId: uid,
    clientName: 'Claire Henderson',
    clientEmail: 'claire.henderson@example.co.uk',
    clientPhone: '+44 7700 900412',
    preferredLang: 'en',
    buyerCategory: 'relocation',
    budgetEur: 1900000,
    district: 'Limassol',
    propertyId: prop1Id,
    propertyTitle: 'Amathus Coastal Limestone Villa',
    assignedAgentId: agent1Id,
    assignedAgentName: 'Andreas Nicolaou',
    source: 'whatsapp',
    stage: 'offer',
    notes: 'Relocating fintech regional office to Limassol; private viewing completed.',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  batch.set(doc(db, 'commissions', comm1Id), {
    ownerId: uid,
    propertyId: prop4Id,
    propertyTitle: 'Engomi Sandstone Courtyard Residence',
    district: 'Nicosia',
    agentId: agent1Id,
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
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  batch.set(doc(db, 'commissions', comm2Id), {
    ownerId: uid,
    propertyId: prop2Id,
    propertyTitle: 'Kato Paphos Sunset Sky Penthouse',
    district: 'Paphos',
    agentId: agent2Id,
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
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'demo_seed_batch');
  }
}
