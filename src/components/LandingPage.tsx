import { useState } from 'react';
import { ArrowRight, Check, Film, Globe, Calculator, Building2, LogIn } from 'lucide-react';
import { formatEur } from '../i18n/translations';
import { DEMO_CYPRUS_IMAGES } from '../lib/demoSeed';
import type { CrmTab, Language } from '../types/crm';

interface LandingPageProps {
  lang: Language;
  onToggleLang: (next: Language) => void;
  onEnterCrm: (tab?: CrmTab) => void;
  onSignIn: () => void;
  signingIn: boolean;
  isSignedIn: boolean;
  propertyCount: number;
  inquiryCount: number;
  portfolioVolumeEur: number;
}

const COPY = {
  en: {
    brand: 'Kypria Realty CRM',
    navProblem: 'The Problem',
    navFeatures: 'How It Works',
    navReels: 'Reel Studio',
    navOffer: 'Our Offer',
    navCta: 'Try CRM Free',
    districtsLine: 'Limassol · Paphos · Nicosia · Larnaca · Famagusta',
    heroTitle: 'Stop running Cyprus property deals across WhatsApp, spreadsheets, and video editors',
    heroSubtitle:
      'Kypria Realty CRM replaces scattered agency tools with one bilingual workspace: track Title Deeds & VAT 5%/19%, capture inquiries from theitmechanics.com, calculate agent commissions, and turn listing photos into video reels in minutes.',
    heroPrimaryCta: 'Try Live CRM Free',
    heroSecondaryCta: 'See Our Offer',
    heroMetaNote: 'Instant browser access · No login or credit card required',
    snapshotPortfolio: 'Sample Portfolio Volume',
    snapshotListings: 'Cyprus Listings Loaded',
    snapshotInquiries: 'Buyer Leads Tracked',
    snapshotDistricts: 'Cyprus Districts Covered',
    problemHeading: 'Why Cyprus agencies lose deals before closing',
    problemSubheading:
      'Generic CRMs ignore Title Deeds, VAT 5%/19%, bilingual buyers, and reel marketing—so teams patch together five tools every day.',
    beforeLabel: 'Without a dedicated Cyprus CRM',
    afterLabel: 'With Kypria Realty CRM',
    comparisons: [
      {
        painTitle: 'Lost buyer inquiries',
        painDesc:
          'Leads arrive from theitmechanics.com, WhatsApp, and portals with no single owner or stage history—buyers go cold waiting for follow-up.',
        fixTitle: 'One unified lead pipeline',
        fixDesc:
          'Log or embed website inquiries straight into New Lead, Viewing, Offer, and Closed Won stages with assigned district agents.',
      },
      {
        painTitle: 'Manual Greek & English rewrites',
        painDesc:
          'Agents translate every villa listing, description, and buyer summary twice by hand for local and international PR investors.',
        fixTitle: 'Side-by-side EN / ΕΛ listings',
        fixDesc:
          'Store English and Greek copy together with one-click auto-translation, Title Deeds status, VAT 5%/19%, and PR €300k+ flags.',
      },
      {
        painTitle: 'Error-prone commission sheets',
        painDesc:
          'Splitting gross agency fees, co-broker deductions, CREA agent percentages, and 19% Cyprus VAT in Excel causes payout disputes.',
        fixTitle: 'Automated commission & VAT ledger',
        fixDesc:
          'Calculate gross commission, agent net payout, and 19% VAT live before closing, then lock paid entries for clean records.',
      },
      {
        painTitle: 'Slow, costly property videos',
        painDesc:
          'Waiting days for freelance editors—or paying per video—holds back new listings from Instagram, Reels, and WhatsApp broadcasts.',
        fixTitle: 'Built-in Image-to-Reel Studio',
        fixDesc:
          'Upload 1–6 listing photos, add smooth architectural motion, color grading, and bilingual captions, and export .webm videos in minutes.',
      },
    ],
    featuresHeading: 'Inside the live workspace',
    featuresSubheading:
      'Every module below is interactive right now—click into any tool with zero sign-up.',
    cap1Index: '01. Property & Title Deeds Registry',
    cap1Title: 'Filter listings by district, VAT scheme, and PR eligibility',
    cap1Body:
      'Store English and Greek titles side by side with instant auto-translation. Track Title Deeds status (Ready, Pending, Off-Plan), 5% reduced vs. 19% standard VAT or resale exemption, covered/plot areas, and €300k+ Permanent Residency eligibility.',
    cap1Action: 'Open Properties',
    cap2Index: '02. Bilingual Client Inquiries',
    cap2Title: 'Capture leads from theitmechanics.com and WhatsApp',
    cap2Body:
      'Route PR investors, relocation teams, and holiday home buyers straight into a structured stage pipeline—from New Lead and Viewing Scheduled through Offer and Closed Won.',
    cap2Points: [
      'Direct form bridge snippet for theitmechanics.com',
      'Buyer language preference (Greek / English)',
      'One-click conversion from Offer to Commission',
    ],
    cap2Action: 'Open Inquiries',
    cap3Index: '03. Commissions & 19% VAT',
    cap3Title: 'Test the live commission calculator',
    cap3Body:
      'Slide the sale price and agent split to preview gross agency fee, CREA agent net payout, and Cyprus 19% VAT.',
    cap3DealLabel: 'Sale Price',
    cap3RateLabel: 'Agency Rate',
    cap3SplitLabel: 'Agent Split',
    cap3Gross: 'Gross Commission',
    cap3Payout: 'Agent Net Payout',
    cap3Vat: 'Cyprus VAT 19%',
    cap3Action: 'Open Commission Ledger',
    cap4Index: '04. Image-to-Reel Video Studio',
    cap4Title: 'Turn property photographs into realistic reels',
    cap4Body:
      'Upload 1 to 6 photos of any listing. Combine smooth architectural camera motion (dolly, pan, zoom) with Mediterranean color grading, bilingual EN/ΕΛ subtitles, optional voiceover narration, and direct .webm video export.',
    cap4Specs: '9:16 Vertical Reel & 16:9 Tour · Bilingual Overlays · Direct Video Download',
    cap4Action: 'Launch Reel Studio',
    offerHeading: 'Our offer: use it free today, roll out to your team when ready',
    offerSubheading:
      'No sales call wall and no forced signup. Inspect the exact workspace first, enable Cloud Sync with Google whenever you need shared records, or connect your live website through theitmechanics.com.',
    offers: [
      {
        name: 'Free Browser Workspace',
        priceLine: 'Free · Instant access',
        desc: 'For individual agents and developers who want to test every workflow right away.',
        items: [
          'Full Cyprus demo portfolio preloaded',
          'EN / ΕΛ bilingual UI & auto-translation',
          'Commission & 19% Cyprus VAT calculator',
          'Image-to-Reel Studio with .webm download',
        ],
        ctaType: 'crm' as const,
        ctaLabel: 'Open Free Workspace',
        featured: false,
      },
      {
        name: 'Cloud Sync Workspace',
        priceLine: 'Free · Google Sign-In',
        desc: 'For agencies saving live property records, buyer pipelines, and payouts across devices.',
        items: [
          'Everything in Free Browser Workspace',
          'Persistent Firebase cloud database',
          'Locked audit trail on closed deals & payouts',
          'Website lead form snippet for theitmechanics.com',
        ],
        ctaType: 'auth' as const,
        ctaLabel: 'Enable Cloud Sync',
        featured: true,
      },
      {
        name: 'Agency Rollout & Integration',
        priceLine: 'Custom · Via theitmechanics.com',
        desc: 'For brokerages connecting their live website directly into the CRM pipeline.',
        items: [
          'Direct form integration with theitmechanics.com',
          'Migration of active EN / ΕΛ property catalogs',
          'Local CREA agent roster & split setup',
          'Dedicated agency onboarding support',
        ],
        ctaType: 'external' as const,
        ctaLabel: 'Request Setup on theitmechanics.com',
        featured: false,
      },
    ],
    ctaTitle: 'Replace five disconnected tools in the next two minutes',
    ctaBody:
      'Open the live workspace directly in your browser—explore real Cyprus listings, test the commission calculator, and export a sample property reel with zero sign-up.',
    ctaPrimary: 'Open Live Workspace',
    ctaSecondary: 'Sign in with Google',
    ctaSignedIn: 'Continue to Cloud Workspace',
    footerDesc: 'Real estate CRM & video reel studio built for agencies and developers across Cyprus.',
  },
  el: {
    brand: 'Kypria Realty CRM',
    navProblem: 'Το Πρόβλημα',
    navFeatures: 'Λειτουργίες',
    navReels: 'Στούντιο Reel',
    navOffer: 'Η Προσφορά μας',
    navCta: 'Δοκιμή Δωρεάν',
    districtsLine: 'Λεμεσός · Πάφος · Λευκωσία · Λάρνακα · Αμμόχωστος',
    heroTitle: 'Σταματήστε να κλείνετε ακίνητα σε WhatsApp, Excel και εξωτερικούς μοντέρ',
    heroSubtitle:
      'Το Kypria Realty CRM αντικαθιστά τα διάσπαρτα εργαλεία με έναν ενιαίο δίγλωσσο χώρο: παρακολουθήστε Τίτλους & ΦΠΑ 5%/19%, συλλέξτε αιτήματα από το theitmechanics.com, υπολογίστε προμήθειες πρακτόρων και φτιάξτε βίντεο reel από φωτογραφίες σε λίγα λεπτά.',
    heroPrimaryCta: 'Δοκιμάστε το CRM Δωρεάν',
    heroSecondaryCta: 'Δείτε την Προσφορά μας',
    heroMetaNote: 'Άμεση πρόσβαση στον browser · Χωρίς σύνδεση ή κάρτα',
    snapshotPortfolio: 'Αξία Χαρτοφυλακίου Δείγματος',
    snapshotListings: 'Ακίνητα Κύπρου',
    snapshotInquiries: 'Αιτήματα Αγοραστών',
    snapshotDistricts: 'Επαρχίες Κύπρου',
    problemHeading: 'Γιατί τα κυπριακά μεσιτικά γραφεία χάνουν πωλήσεις',
    problemSubheading:
      'Τα γενικά CRM αγνοούν Τίτλους Ιδιοκτησίας, ΦΠΑ 5%/19%, δίγλωσσους αγοραστές και βίντεο reel—αναγκάζοντας την ομάδα σας να χρησιμοποιεί πέντε διαφορετικά εργαλεία.',
    beforeLabel: 'Χωρίς εξειδικευμένο CRM Κύπρου',
    afterLabel: 'Με το Kypria Realty CRM',
    comparisons: [
      {
        painTitle: 'Χαμένα αιτήματα αγοραστών',
        painDesc:
          'Τα αιτήματα έρχονται από το theitmechanics.com, το WhatsApp και πύλες ακινήτων χωρίς ενιαίο υπεύθυνο ή ιστορικό—οι αγοραστές χάνονται στην αναμονή.',
        fixTitle: 'Ενιαία ροή αιτημάτων',
        fixDesc:
          'Καταχωρήστε ή συνδέστε αιτήματα ιστοσελίδας στα στάδια Νέο Αίτημα, Επίσκεψη, Προσφορά και Κλείσιμο με ανάθεση πράκτορα.',
      },
      {
        painTitle: 'Διπλή χειροκίνητη μετάφραση',
        painDesc:
          'Οι πράκτορες γράφουν κάθε ακίνητο και ενημέρωση δύο φορές—στα Ελληνικά και Αγγλικά—για ντόπιους και διεθνείς επενδυτές PR.',
        fixTitle: 'Παράλληλα ΕΛ / ΕΝ ακίνητα',
        fixDesc:
          'Αποθηκεύστε Ελληνικά και Αγγλικά μαζί με αυτόματη μετάφραση, Τίτλο Ιδιοκτησίας, ΦΠΑ 5%/19% και ένδειξη PR €300k+.',
      },
      {
        painTitle: 'Λάθη σε πίνακες προμηθειών',
        painDesc:
          'Ο υπολογισμός μικτής προμήθειας, αμοιβών συνεργατών, ποσοστών ΣΕΚ και ΦΠΑ 19% στο Excel οδηγεί σε καθυστερήσεις και διαφωνίες.',
        fixTitle: 'Αυτόματος υπολογισμός & ΦΠΑ 19%',
        fixDesc:
          'Δείτε μικτή προμήθεια, καθαρή αμοιβή πράκτορα και ΦΠΑ 19% πριν το κλείσιμο και κλειδώστε τις εξοφλημένες πληρωμές.',
      },
      {
        painTitle: 'Αργά & ακριβά βίντεο ακινήτων',
        painDesc:
          'Η αναμονή για εξωτερικό μοντέρ ή η χρέωση ανά βίντεο καθυστερεί την προώθηση νέων ακινήτων σε Instagram, Reels και WhatsApp.',
        fixTitle: 'Ενσωματωμένο Στούντιο Reel',
        fixDesc:
          'Ανεβάστε 1–6 φωτογραφίες, προσθέστε ομαλή κίνηση κάμερας, χρωματική παλέτα και δίγλωσσους υπότιτλους και κατεβάστε .webm άμεσα.',
      },
    ],
    featuresHeading: 'Μέσα στο ζωντανό σύστημα',
    featuresSubheading:
      'Κάθε εργαλείο παρακάτω λειτουργεί άμεσα—δοκιμάστε το χωρίς εγγραφή.',
    cap1Index: '01. Μητρώο Ακινήτων & Τίτλων Ιδιοκτησίας',
    cap1Title: 'Φιλτράρισμα ανά επαρχία, ΦΠΑ και επιλεξιμότητα PR €300k+',
    cap1Body:
      'Καταχωρήστε τίτλους και περιγραφές στα Ελληνικά και Αγγλικά με αυτόματη μετάφραση. Παρακολουθήστε Τίτλους Ιδιοκτησίας (Έτοιμος, Εκκρεμής, Υπό Κατασκευή), ΦΠΑ 5% / 19% ή απαλλαγή μεταπώλησης, τετραγωνικά και Μόνιμη Διαμονή €300k+.',
    cap1Action: 'Άνοιγμα Ακινήτων',
    cap2Index: '02. Δίγλωσσα Αιτήματα Πελατών',
    cap2Title: 'Συλλογή πελατών από το theitmechanics.com & WhatsApp',
    cap2Body:
      'Οργανώστε επενδυτές PR, εταιρικές μετεγκαταστάσεις και αγοραστές εξοχικών σε ξεκάθαρα στάδια—από Νέο Αίτημα και Επίσκεψη έως Προσφορά και Κλείσιμο.',
    cap2Points: [
      'Έτοιμος κώδικας φόρμας για το theitmechanics.com',
      'Προτίμηση γλώσσας πελάτη (Ελληνικά / Αγγλικά)',
      'Άμεση μετατροπή προσφοράς σε καταχώρηση προμήθειας',
    ],
    cap2Action: 'Άνοιγμα Αιτημάτων',
    cap3Index: '03. Προμήθειες & ΦΠΑ 19%',
    cap3Title: 'Δοκιμάστε τον υπολογιστή προμήθειας',
    cap3Body:
      'Ρυθμίστε την τιμή πώλησης και το ποσοστό πράκτορα για άμεσο υπολογισμό μικτής προμήθειας, καθαρής αμοιβής και ΦΠΑ Κύπρου 19%.',
    cap3DealLabel: 'Τιμή Πώλησης',
    cap3RateLabel: 'Προμήθεια',
    cap3SplitLabel: 'Ποσοστό Πράκτορα',
    cap3Gross: 'Μικτή Προμήθεια',
    cap3Payout: 'Καθαρή Αμοιβή Πράκτορα',
    cap3Vat: 'ΦΠΑ Κύπρου 19%',
    cap3Action: 'Άνοιγμα Προμηθειών',
    cap4Index: '04. Στούντιο Βίντεο Reel από Φωτογραφίες',
    cap4Title: 'Μετατρέψτε τις φωτογραφίες ακινήτων σε ρεαλιστικά reels',
    cap4Body:
      'Ανεβάστε 1 έως 6 φωτογραφίες από οποιοδήποτε ακίνητο. Συνδυάστε ομαλή κίνηση κάμερας, μεσογειακές χρωματικές παλέτες, δίγλωσσους υπότιτλους ΕΛ/ΕΝ, προαιρετική εκφώνηση και άμεση εξαγωγή βίντεο .webm.',
    cap4Specs: '9:16 Κάθετο Reel & 16:9 Tour · Δίγλωσσα Κείμενα · Άμεση Λήψη Βίντεο',
    cap4Action: 'Εκκίνηση Reel Studio',
    offerHeading: 'Η προσφορά μας: δοκιμή δωρεάν σήμερα, επέκταση όταν είστε έτοιμοι',
    offerSubheading:
      'Χωρίς υποχρεωτικές παρουσιάσεις ή κάρτα. Δοκιμάστε πρώτα το πλήρες CRM, ενεργοποιήστε Google Cloud Sync για την ομάδα σας ή ζητήστε προσαρμοσμένη σύνδεση με το theitmechanics.com.',
    offers: [
      {
        name: 'Δωρεάν Τοπικός Χώρος',
        priceLine: 'Δωρεάν · Άμεση πρόσβαση',
        desc: 'Για μεμονωμένους πράκτορες και developers που θέλουν να δοκιμάσουν άμεσα κάθε εργαλείο.',
        items: [
          'Πλήρες δείγμα χαρτοφυλακίου Κύπρου',
          'Δίγλωσσο περιβάλλον ΕΛ / ΕΝ & μετάφραση',
          'Υπολογιστής προμήθειας & ΦΠΑ 19%',
          'Στούντιο Reel με εξαγωγή βίντεο .webm',
        ],
        ctaType: 'crm' as const,
        ctaLabel: 'Άνοιγμα Δωρεάν CRM',
        featured: false,
      },
      {
        name: 'Cloud Sync Ομάδας',
        priceLine: 'Δωρεάν · Σύνδεση Google',
        desc: 'Για γραφεία που αποθηκεύουν πραγματικά ακίνητα, αιτήματα και προμήθειες σε όλες τις συσκευές.',
        items: [
          'Όλα τα εργαλεία του Δωρεάν Χώρου',
          'Μόνιμη βάση δεδομένων Firebase Cloud',
          'Κλειδωμένο ιστορικό ολοκληρωμένων πληρωμών',
          'Κώδικας φόρμας για το theitmechanics.com',
        ],
        ctaType: 'auth' as const,
        ctaLabel: 'Ενεργοποίηση Cloud Sync',
        featured: true,
      },
      {
        name: 'Εγκατάσταση Γραφείου',
        priceLine: 'Κατόπιν συνεννόησης · theitmechanics.com',
        desc: 'Για μεσιτικά γραφεία που θέλουν πλήρη σύνδεση της ιστοσελίδας τους με το CRM.',
        items: [
          'Άμεση σύνδεση φόρμας theitmechanics.com',
          'Μεταφορά ενεργών καταλόγων ΕΛ / ΕΝ',
          'Ρύθμιση πρακτόρων ΣΕΚ & ποσοστών',
          'Υποστήριξη εκκίνησης για την ομάδα σας',
        ],
        ctaType: 'external' as const,
        ctaLabel: 'Αίτημα μέσω theitmechanics.com',
        featured: false,
      },
    ],
    ctaTitle: 'Αντικαταστήστε πέντε διάσπαρτα εργαλεία σε δύο λεπτά',
    ctaBody:
      'Ανοίξτε το ζωντανό CRM απευθείας στον browser—δείτε ακίνητα Κύπρου, δοκιμάστε τον υπολογιστή προμήθειας και εξάγετε ένα δοκιμαστικό reel χωρίς εγγραφή.',
    ctaPrimary: 'Άνοιγμα Ζωντανού CRM',
    ctaSecondary: 'Σύνδεση με Google',
    ctaSignedIn: 'Συνέχεια στο Cloud CRM',
    footerDesc: 'Πλατφόρμα CRM ακινήτων & στούντιο βίντεο reel για γραφεία και developers στην Κύπρο.',
  },
} as const;

export function LandingPage({
  lang,
  onToggleLang,
  onEnterCrm,
  onSignIn,
  signingIn,
  isSignedIn,
  propertyCount,
  inquiryCount,
  portfolioVolumeEur,
}: LandingPageProps) {
  const c = COPY[lang];
  const [heroImgBroken, setHeroImgBroken] = useState(false);
  const [paphosBroken, setPaphosBroken] = useState(false);
  const [larnacaBroken, setLarnacaBroken] = useState(false);
  const [nicosiaBroken, setNicosiaBroken] = useState(false);

  // Interactive preview commission calculator on landing page
  const [calcDealValue, setCalcDealValue] = useState(690000);
  const [calcRatePct, setCalcRatePct] = useState(5);
  const [calcSplitPct, setCalcSplitPct] = useState(60);

  const calcGross = Math.round((calcDealValue * calcRatePct) / 100);
  const calcPayout = Math.round((calcGross * calcSplitPct) / 100);
  const calcVat = Math.round(calcGross * 0.19);

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 flex flex-col">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="w-full bg-white border-b border-slate-200 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-6 py-3.5 flex items-center justify-between gap-8">
          {/* Zone 1: Single-element brand wordmark */}
          <a
            href="#top"
            className="text-lg font-semibold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            {c.brand}
          </a>

          {/* Zone 2: 4 concise single-line links */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
            <a
              href="#problem"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              {c.navProblem}
            </a>
            <a
              href="#features"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              {c.navFeatures}
            </a>
            <a
              href="#reel-studio"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              {c.navReels}
            </a>
            <a
              href="#offer"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              {c.navOffer}
            </a>
          </nav>

          {/* Zone 3: 1 primary action */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={() => onEnterCrm('overview')}
              className="px-4 py-2 bg-[#0B4F6C] text-white text-xs font-medium rounded-lg hover:bg-[#093D54] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {c.navCta}
            </button>
          </div>
        </div>
      </header>

      <main id="top" className="flex-1">
        {/* Hero Section: Balanced 2-column split + full-width snapshot row */}
        <section className="max-w-7xl mx-auto px-6 pt-10 pb-12 lg:pt-14 lg:pb-16">
          {/* Sub-header language & agency bar (kept cleanly below <header>) */}
          <div className="flex flex-wrap items-center justify-between gap-4 pb-8 mb-8 border-b border-slate-200/80">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span className="font-medium text-slate-700">{c.districtsLine}</span>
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

            <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
              <button
                type="button"
                onClick={() => onToggleLang('en')}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                  lang === 'en' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                }`}
              >
                English
              </button>
              <button
                type="button"
                onClick={() => onToggleLang('el')}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                  lang === 'el' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                }`}
              >
                Ελληνικά
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center">
              <h1
                className="font-serif-display font-semibold text-slate-900 tracking-tight leading-[1.12] mb-5"
                style={{ fontSize: 'clamp(2.25rem, 4vw, 3.6rem)', textWrap: 'balance' }}
              >
                {c.heroTitle}
              </h1>

              <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-xl mb-8">
                {c.heroSubtitle}
              </p>

              <div className="flex flex-wrap items-center gap-4 mb-5">
                <button
                  type="button"
                  onClick={() => onEnterCrm('overview')}
                  className="inline-flex items-center gap-2 px-6 py-3 bg-[#0B4F6C] text-white text-sm font-medium rounded-lg hover:bg-[#093D54] transition-colors cursor-pointer whitespace-nowrap"
                >
                  <span>{c.heroPrimaryCta}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>

                <a
                  href="#offer"
                  className="inline-flex items-center gap-2 px-5 py-3 bg-white border border-slate-300 text-slate-800 text-sm font-medium rounded-lg hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <span>{c.heroSecondaryCta}</span>
                </a>
              </div>

              <p className="text-xs text-slate-500">{c.heroMetaNote}</p>
            </div>

            <div className="lg:col-span-6">
              <div className="relative w-full h-full min-h-[320px] lg:min-h-[420px] rounded-xl overflow-hidden border border-slate-200 bg-slate-900">
                {heroImgBroken ? (
                  <div className="w-full h-full bg-gradient-to-br from-slate-800 to-[#0B4F6C] flex flex-col items-center justify-center p-8 text-white">
                    <Building2 className="w-10 h-10 mb-3 text-slate-300" />
                    <span className="text-sm font-medium">Amathus Coastal Limestone Villa</span>
                  </div>
                ) : (
                  <img
                    src={DEMO_CYPRUS_IMAGES[0].url}
                    alt="Limassol seafront limestone villa with Mediterranean infinity pool"
                    referrerPolicy="no-referrer"
                    onError={() => setHeroImgBroken(true)}
                    className="w-full h-full object-cover"
                  />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/25 to-transparent" />
                <div className="absolute bottom-0 left-0 right-0 p-6 text-white">
                  <p className="text-xs text-slate-200 mb-1">
                    {lang === 'el'
                      ? 'Λεμεσός · Άγιος Τύχωνας · Έτοιμος Τίτλος'
                      : 'Limassol · Agios Tychonas · Title Deeds Ready'}
                  </p>
                  <div className="flex flex-wrap items-baseline justify-between gap-3">
                    <span className="font-serif-display text-xl sm:text-2xl font-semibold">
                      {lang === 'el'
                        ? 'Παραθαλάσσια Έπαυλη Αμαθούντας'
                        : 'Amathus Coastal Limestone Villa'}
                    </span>
                    <span className="font-mono-num text-lg font-semibold text-white">
                      {formatEur(1850000)}
                    </span>
                  </div>
                  <p className="text-xs text-slate-300 mt-1.5 font-mono-num">
                    {lang === 'el'
                      ? '4 Υ/Δ · 340 m² · 5% Μειωμένος ΦΠΑ · PR €300k+'
                      : '4 BD · 340 m² · 5% Reduced VAT · PR €300k+'}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Full-width 4-column live portfolio snapshot strip below hero split */}
          <div className="mt-10 pt-8 border-t border-slate-200 grid grid-cols-2 lg:grid-cols-4 gap-6">
            <div>
              <p className="text-xs text-slate-500 mb-1">{c.snapshotPortfolio}</p>
              <p className="text-2xl font-semibold text-slate-900 font-mono-num">
                {formatEur(portfolioVolumeEur || 3505000)}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500 mb-1">{c.snapshotListings}</p>
              <p className="text-2xl font-semibold text-slate-900 font-mono-num">
                {propertyCount || 4}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500 mb-1">{c.snapshotInquiries}</p>
              <p className="text-2xl font-semibold text-slate-900 font-mono-num">
                {inquiryCount || 3}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500 mb-1">{c.snapshotDistricts}</p>
              <p className="text-2xl font-semibold text-slate-900 font-mono-num">5</p>
            </div>
          </div>
        </section>

        {/* Explicit Problem vs. Solution Section */}
        <section id="problem" className="bg-white border-t border-slate-200 py-16 lg:py-20">
          <div className="max-w-7xl mx-auto px-6">
            <div className="max-w-2xl mb-10">
              <h2
                className="font-serif-display text-3xl sm:text-4xl font-semibold text-slate-900 tracking-tight mb-3"
                style={{ textWrap: 'balance' }}
              >
                {c.problemHeading}
              </h2>
              <p className="text-base text-slate-600 leading-relaxed">{c.problemSubheading}</p>
            </div>

            <div className="border border-slate-200 rounded-xl overflow-hidden">
              <div className="hidden md:grid grid-cols-2 bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                <div className="px-6 py-3">{c.beforeLabel}</div>
                <div className="px-6 py-3 border-l border-slate-200 text-[#0B4F6C]">
                  {c.afterLabel}
                </div>
              </div>

              <div className="divide-y divide-slate-200">
                {c.comparisons.map((row) => (
                  <div key={row.painTitle} className="grid grid-cols-1 md:grid-cols-2">
                    <div className="p-6 bg-white">
                      <p className="md:hidden text-xs font-medium text-slate-500 mb-1">
                        {c.beforeLabel}
                      </p>
                      <h3 className="text-base font-semibold text-slate-900 mb-1.5">
                        {row.painTitle}
                      </h3>
                      <p className="text-sm text-slate-600 leading-relaxed">{row.painDesc}</p>
                    </div>
                    <div className="p-6 bg-[#F8FAFC] border-t md:border-t-0 md:border-l border-slate-200">
                      <p className="md:hidden text-xs font-medium text-[#0B4F6C] mb-1">
                        {c.afterLabel}
                      </p>
                      <h3 className="text-base font-semibold text-[#0B4F6C] mb-1.5">
                        {row.fixTitle}
                      </h3>
                      <p className="text-sm text-slate-700 leading-relaxed">{row.fixDesc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Core Capabilities Asymmetric Bento Grid */}
        <section id="features" className="bg-[#F8FAFC] border-t border-slate-200 py-16 lg:py-20">
          <div className="max-w-7xl mx-auto px-6">
            <div className="max-w-2xl mb-12">
              <h2
                className="font-serif-display text-3xl sm:text-4xl font-semibold text-slate-900 tracking-tight mb-3"
                style={{ textWrap: 'balance' }}
              >
                {c.featuresHeading}
              </h2>
              <p className="text-base text-slate-600 leading-relaxed">{c.featuresSubheading}</p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Capability 01 (Wide 2-col) */}
              <div className="lg:col-span-2 bg-[#F8FAFC] border border-slate-200 rounded-xl p-6 sm:p-8 flex flex-col justify-between gap-6">
                <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
                  <div className="md:col-span-7 space-y-3">
                    <p className="text-xs font-medium text-[#0B4F6C]">{c.cap1Index}</p>
                    <h3 className="text-xl font-semibold text-slate-900 leading-snug">
                      {c.cap1Title}
                    </h3>
                    <p className="text-sm text-slate-600 leading-relaxed">{c.cap1Body}</p>
                    <button
                      type="button"
                      onClick={() => onEnterCrm('properties')}
                      className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0B4F6C] hover:underline pt-2 cursor-pointer"
                    >
                      <span>{c.cap1Action}</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="md:col-span-5 aspect-[4/3] rounded-lg overflow-hidden border border-slate-200 bg-slate-100">
                    {paphosBroken ? (
                      <div className="w-full h-full bg-slate-200 flex items-center justify-center text-xs text-slate-600">
                        Paphos Penthouse
                      </div>
                    ) : (
                      <img
                        src={DEMO_CYPRUS_IMAGES[1].url}
                        alt="Kato Paphos sunset rooftop penthouse terrace"
                        referrerPolicy="no-referrer"
                        onError={() => setPaphosBroken(true)}
                        className="w-full h-full object-cover"
                      />
                    )}
                  </div>
                </div>

                {/* Hairline preview ledger row */}
                <div className="pt-5 border-t border-slate-200 overflow-x-auto">
                  <div className="min-w-[480px] grid grid-cols-4 gap-4 text-xs">
                    <div>
                      <span className="text-slate-500 block mb-0.5">
                        {lang === 'el' ? 'Επαρχία' : 'District'}
                      </span>
                      <span className="font-medium text-slate-900">
                        {lang === 'el' ? 'Πάφος · Κάτω Πάφος' : 'Paphos · Harbour'}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500 block mb-0.5">
                        {lang === 'el' ? 'Τίτλος' : 'Title Deeds'}
                      </span>
                      <span className="font-medium text-slate-900">
                        {lang === 'el' ? 'Σε Εκκρεμότητα' : 'Deeds Pending'}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500 block mb-0.5">
                        {lang === 'el' ? 'ΦΠΑ' : 'VAT Scheme'}
                      </span>
                      <span className="font-medium text-slate-900">
                        {lang === 'el' ? '5% Μειωμένος' : '5% Reduced VAT'}
                      </span>
                    </div>
                    <div className="text-right">
                      <span className="text-slate-500 block mb-0.5">
                        {lang === 'el' ? 'Αξία' : 'Guide Price'}
                      </span>
                      <span className="font-mono-num font-semibold text-slate-900">
                        {formatEur(690000)}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Capability 02 (1-col) */}
              <div className="lg:col-span-1 bg-[#F8FAFC] border border-slate-200 rounded-xl p-6 sm:p-8 flex flex-col justify-between gap-6">
                <div className="space-y-3">
                  <p className="text-xs font-medium text-[#0B4F6C]">{c.cap2Index}</p>
                  <h3 className="text-xl font-semibold text-slate-900 leading-snug">
                    {c.cap2Title}
                  </h3>
                  <p className="text-sm text-slate-600 leading-relaxed">{c.cap2Body}</p>
                  <ul className="space-y-2 pt-2">
                    {c.cap2Points.map((pt) => (
                      <li key={pt} className="flex items-start gap-2 text-xs text-slate-700">
                        <Check className="w-3.5 h-3.5 text-[#0B4F6C] shrink-0 mt-0.5" />
                        <span>{pt}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="pt-4 border-t border-slate-200 flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
                    <Globe className="w-3.5 h-3.5" />
                    <span>theitmechanics.com</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => onEnterCrm('inquiries')}
                    className="inline-flex items-center gap-1 text-sm font-semibold text-[#0B4F6C] hover:underline cursor-pointer"
                  >
                    <span>{c.cap2Action}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Capability 03 (1-col interactive commission preview) */}
              <div
                id="commissions"
                className="lg:col-span-1 bg-[#F8FAFC] border border-slate-200 rounded-xl p-6 sm:p-8 flex flex-col justify-between gap-6"
              >
                <div className="space-y-3">
                  <p className="text-xs font-medium text-[#0B4F6C]">{c.cap3Index}</p>
                  <h3 className="text-xl font-semibold text-slate-900 leading-snug">
                    {c.cap3Title}
                  </h3>
                  <p className="text-sm text-slate-600 leading-relaxed">{c.cap3Body}</p>

                  {/* Interactive mini commission calculator */}
                  <div className="pt-3 space-y-3">
                    <div>
                      <div className="flex items-center justify-between text-xs mb-1">
                        <span className="text-slate-600">{c.cap3DealLabel}</span>
                        <span className="font-mono-num font-semibold text-slate-900">
                          {formatEur(calcDealValue)}
                        </span>
                      </div>
                      <input
                        type="range"
                        min={200000}
                        max={3000000}
                        step={50000}
                        value={calcDealValue}
                        onChange={(e) => setCalcDealValue(Number(e.target.value))}
                        aria-label={c.cap3DealLabel}
                        className="w-full accent-[#0B4F6C]"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3 text-xs">
                      <label className="block">
                        <span className="text-slate-600 block mb-1">{c.cap3RateLabel} (%)</span>
                        <select
                          value={calcRatePct}
                          onChange={(e) => setCalcRatePct(Number(e.target.value))}
                          className="w-full px-2.5 py-1.5 border border-slate-300 rounded-md bg-white font-mono-num text-slate-900"
                        >
                          <option value={3}>3%</option>
                          <option value={4}>4%</option>
                          <option value={5}>5%</option>
                          <option value={6}>6%</option>
                        </select>
                      </label>
                      <label className="block">
                        <span className="text-slate-600 block mb-1">{c.cap3SplitLabel} (%)</span>
                        <select
                          value={calcSplitPct}
                          onChange={(e) => setCalcSplitPct(Number(e.target.value))}
                          className="w-full px-2.5 py-1.5 border border-slate-300 rounded-md bg-white font-mono-num text-slate-900"
                        >
                          <option value={50}>50%</option>
                          <option value={55}>55%</option>
                          <option value={60}>60%</option>
                          <option value={65}>65%</option>
                          <option value={70}>70%</option>
                        </select>
                      </label>
                    </div>

                    <div className="pt-3 border-t border-slate-200 space-y-1.5 text-xs">
                      <div className="flex justify-between">
                        <span className="text-slate-600">{c.cap3Gross}</span>
                        <span className="font-mono-num text-slate-900">{formatEur(calcGross)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-600">{c.cap3Payout}</span>
                        <span className="font-mono-num font-semibold text-[#0B4F6C]">
                          {formatEur(calcPayout)}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-600">{c.cap3Vat}</span>
                        <span className="font-mono-num text-slate-700">{formatEur(calcVat)}</span>
                      </div>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onEnterCrm('commissions')}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0B4F6C] hover:underline cursor-pointer"
                >
                  <Calculator className="w-4 h-4" />
                  <span>{c.cap3Action}</span>
                </button>
              </div>

              {/* Capability 04 (Wide 2-col Reel Studio spotlight) */}
              <div
                id="reel-studio"
                className="lg:col-span-2 bg-[#F8FAFC] border border-slate-200 rounded-xl p-6 sm:p-8 grid grid-cols-1 md:grid-cols-12 gap-8 items-center"
              >
                <div className="md:col-span-7 space-y-4">
                  <p className="text-xs font-medium text-[#0B4F6C]">{c.cap4Index}</p>
                  <h3 className="text-2xl font-semibold text-slate-900 leading-snug">
                    {c.cap4Title}
                  </h3>
                  <p className="text-sm text-slate-600 leading-relaxed">{c.cap4Body}</p>
                  <p className="text-xs text-slate-500">{c.cap4Specs}</p>
                  <div className="pt-1">
                    <button
                      type="button"
                      onClick={() => onEnterCrm('reel_studio')}
                      className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#0B4F6C] text-white text-sm font-medium rounded-lg hover:bg-[#093D54] transition-colors cursor-pointer"
                    >
                      <Film className="w-4 h-4" />
                      <span>{c.cap4Action}</span>
                    </button>
                  </div>
                </div>

                {/* Vertical 9:16 + companion architectural reel frame preview */}
                <div className="md:col-span-5 grid grid-cols-12 gap-3 items-stretch">
                  <div className="col-span-7 relative aspect-[9/14] rounded-lg overflow-hidden border border-slate-200 bg-slate-900">
                    {larnacaBroken ? (
                      <div className="w-full h-full bg-slate-800 flex items-center justify-center text-xs text-white p-3 text-center">
                        Larnaca Marina Suite
                      </div>
                    ) : (
                      <img
                        src={DEMO_CYPRUS_IMAGES[2].url}
                        alt="Larnaca marina apartment reel preview"
                        referrerPolicy="no-referrer"
                        onError={() => setLarnacaBroken(true)}
                        className="w-full h-full object-cover"
                      />
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/20 to-slate-950/40" />
                    <div className="absolute top-3 left-3 right-3 flex justify-between text-[10px] font-medium text-white/85">
                      <span>LARNACA</span>
                      <span>9:16</span>
                    </div>
                    <div className="absolute bottom-3 left-3 right-3 text-white">
                      <p className="font-serif-display text-sm font-semibold leading-tight">
                        {lang === 'el' ? 'Μαρίνα Φοινικούδων' : 'Finikoudes Marina Suite'}
                      </p>
                      <p className="text-[11px] text-slate-200 font-mono-num mt-0.5">
                        {formatEur(445000)} · 2 BD
                      </p>
                    </div>
                  </div>

                  <div className="col-span-5 flex flex-col gap-3">
                    <div className="flex-1 relative rounded-lg overflow-hidden border border-slate-200 bg-slate-900">
                      {nicosiaBroken ? (
                        <div className="w-full h-full bg-slate-800 flex items-center justify-center text-xs text-white p-2 text-center">
                          Nicosia Residence
                        </div>
                      ) : (
                        <img
                          src={DEMO_CYPRUS_IMAGES[3].url}
                          alt="Nicosia sandstone courtyard residence"
                          referrerPolicy="no-referrer"
                          onError={() => setNicosiaBroken(true)}
                          className="w-full h-full object-cover"
                        />
                      )}
                      <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 to-transparent" />
                      <span className="absolute bottom-2 left-2 text-[10px] font-medium text-white">
                        {lang === 'el' ? 'Λευκωσία' : 'Nicosia'}
                      </span>
                    </div>
                    <div className="bg-white border border-slate-200 rounded-lg p-3">
                      <p className="text-[11px] font-medium text-slate-900">
                        {lang === 'el' ? 'Εξαγωγή .webm' : 'Export .webm'}
                      </p>
                      <p className="text-[11px] text-slate-500 font-mono-num mt-0.5">
                        60fps · EN / ΕΛ
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Clear Offer Section */}
        <section id="offer" className="bg-white border-t border-slate-200 py-16 lg:py-20">
          <div className="max-w-7xl mx-auto px-6">
            <div className="max-w-2xl mb-12">
              <h2
                className="font-serif-display text-3xl sm:text-4xl font-semibold text-slate-900 tracking-tight mb-3"
                style={{ textWrap: 'balance' }}
              >
                {c.offerHeading}
              </h2>
              <p className="text-base text-slate-600 leading-relaxed">{c.offerSubheading}</p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
              {c.offers.map((tier) => (
                <div
                  key={tier.name}
                  className={`rounded-xl p-6 sm:p-8 flex flex-col justify-between gap-6 border ${
                    tier.featured
                      ? 'bg-[#F8FAFC] border-[#0B4F6C]'
                      : 'bg-white border-slate-200'
                  }`}
                >
                  <div>
                    <p className="text-xs font-medium text-[#0B4F6C] mb-2">{tier.priceLine}</p>
                    <h3 className="text-xl font-semibold text-slate-900 mb-2">{tier.name}</h3>
                    <p className="text-sm text-slate-600 leading-relaxed mb-6">{tier.desc}</p>

                    <ul className="space-y-2.5 pt-5 border-t border-slate-200">
                      {tier.items.map((item) => (
                        <li key={item} className="flex items-start gap-2.5 text-sm text-slate-700">
                          <Check className="w-4 h-4 text-[#0B4F6C] shrink-0 mt-0.5" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="pt-2">
                    {tier.ctaType === 'crm' && (
                      <button
                        type="button"
                        onClick={() => onEnterCrm('overview')}
                        className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 border border-slate-300 bg-white text-slate-900 text-sm font-medium rounded-lg hover:bg-slate-50 transition-colors cursor-pointer"
                      >
                        <span>{tier.ctaLabel}</span>
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    )}

                    {tier.ctaType === 'auth' && (
                      <button
                        type="button"
                        disabled={signingIn}
                        onClick={() => (isSignedIn ? onEnterCrm('overview') : onSignIn())}
                        className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#0B4F6C] text-white text-sm font-medium rounded-lg hover:bg-[#093D54] disabled:opacity-60 transition-colors cursor-pointer"
                      >
                        {!isSignedIn && <LogIn className="w-4 h-4" />}
                        <span>{isSignedIn ? c.ctaSignedIn : tier.ctaLabel}</span>
                      </button>
                    )}

                    {tier.ctaType === 'external' && (
                      <a
                        href="https://theitmechanics.com/"
                        target="_blank"
                        rel="noreferrer"
                        className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 border border-slate-300 bg-white text-slate-900 text-sm font-medium rounded-lg hover:bg-slate-50 transition-colors"
                      >
                        <span>{tier.ctaLabel}</span>
                        <ArrowRight className="w-4 h-4" />
                      </a>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Final Conversion Section */}
        <section className="bg-white pb-16 lg:pb-20 pt-2">
          <div className="max-w-7xl mx-auto px-6">
          <div className="bg-[#0F172A] text-white rounded-xl p-8 sm:p-12 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-8">
            <div className="max-w-2xl">
              <h2
                className="font-serif-display text-2xl sm:text-3xl font-semibold tracking-tight mb-3"
                style={{ textWrap: 'balance' }}
              >
                {c.ctaTitle}
              </h2>
              <p className="text-sm sm:text-base text-slate-300 leading-relaxed">{c.ctaBody}</p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => onEnterCrm('overview')}
                className="inline-flex items-center gap-2 px-6 py-3 bg-white text-slate-900 text-sm font-semibold rounded-lg hover:bg-slate-100 transition-colors cursor-pointer whitespace-nowrap"
              >
                <span>{isSignedIn ? c.ctaSignedIn : c.ctaPrimary}</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              {!isSignedIn && (
                <button
                  type="button"
                  disabled={signingIn}
                  onClick={onSignIn}
                  className="inline-flex items-center gap-2 px-4 py-3 border border-slate-600 text-slate-100 text-sm font-medium rounded-lg hover:bg-slate-800 disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <LogIn className="w-4 h-4" />
                  <span>{c.ctaSecondary}</span>
                </button>
              )}
            </div>
          </div>
          </div>
        </section>
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-slate-200 bg-white py-6 px-6">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500">
          <div className="space-y-1">
            <p className="font-semibold text-slate-900">{c.brand}</p>
            <p>{c.footerDesc}</p>
          </div>
          <div className="flex flex-wrap items-center gap-5">
            <span>{c.districtsLine}</span>
            <a
              href="https://theitmechanics.com/"
              target="_blank"
              rel="noreferrer"
              className="text-slate-700 font-medium hover:text-[#0B4F6C] hover:underline"
            >
              https://theitmechanics.com/
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
