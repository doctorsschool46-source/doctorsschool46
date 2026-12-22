import type { TrainingType } from '../types/app';

export interface OfficialOffer {
  id: string;
  diplomaGroup: 'cqp' | 'cap' | 'bts';
  category: TrainingType;
  titleAr: string;
  titleFr: string;
  durationAr: string;
  durationFr: string;
  scheduleAr: string;
  scheduleFr: string;
  priceAr: string;
  priceFr: string;
  levelAr: string;
  levelFr: string;
  awardingBodyAr: string;
  awardingBodyFr: string;
  image?: string;
  imageFit?: 'cover' | 'contain';
  dbCode: string;
  searchKeyword: string;
}

export interface FeaturedPosterOffer {
  id: string;
  titleAr: string;
  titleFr: string;
  subtitleAr: string;
  subtitleFr: string;
  badgeAr: string;
  badgeFr: string;
  image: string;
  actionCategory: TrainingType | 'all';
  searchKeyword: string;
}

export const OFFICIAL_LOGO_URL = '/assets/aistudio/photo_2026-12-21_04-16-34_bb8a8c82.jpg';
export const OFFICIAL_POSTER_URL = '/assets/aistudio/images_f14aadd8.jpg';

export const OFFICIAL_CONTACT = {
  addressAr: 'مدرسة الدكاترة، حي علي مهني، آخر محطة للحافلات والسيارات، بجانب معهد الشبه طبي',
  addressFr: 'École des Docteurs, Cité Ali Mhenni, terminus bus et taxis, à côté de l’Institut Paramédical',
  phones: ['0697.67.68.32', '0556.51.91.22', '0659.61.61.52'],
  registrationPhone: '0659.28.28.51',
  unemploymentNoteAr: 'دوراتنا لا تؤثر على منحة البطالة',
  unemploymentNoteFr: "Nos formations n'affectent pas l'allocation chômage",
  sessionTitleAr: 'السنة المهنية 2027 – دورة فيفري 2027',
  sessionTitleFr: 'Année Professionnelle 2027 – Session Février 2027',
};

export const OFFICIAL_GALLERY = [
  {
    src: '/assets/aistudio/photo_2026-12-21_04-16-56__2__34acde1f.jpg',
    titleAr: 'التكوين التطبيقي لسائق آلة الجرافة',
    titleFr: 'Formation pratique conducteur d’engin (rétrochargeuse)',
    captionAr: 'تدريب ميداني مباشر في ورشات الأشغال العمومية لمتكوني دورة التأهيل المهني.',
    captionFr: 'Travaux pratiques sur chantier pour les stagiaires de la qualification professionnelle.',
  },
  {
    src: '/assets/aistudio/photo_2026-12-21_04-16-56_24ca75bd.jpg',
    titleAr: 'دفعة الوقاية والأمن الصناعي (HSE)',
    titleFr: 'Promotion Hygiène, Sécurité & Environnement (HSE)',
    captionAr: 'تسليم شهادات التكوين لخريجي تخصص الوقاية والأمن الصناعي داخل مقر المؤسسة.',
    captionFr: 'Remise des attestations aux diplômés HSE au siège de l’école.',
  },
  {
    src: '/assets/aistudio/photo_2026-12-21_04-38-26_dfd234d2.jpg',
    titleAr: 'الأعمال التطبيقية في الإعلام الآلي والمكتبية',
    titleFr: 'Travaux pratiques en informatique & bureautique',
    captionAr: 'تدريب عملي مباشر على الحواسيب وبرامج Excel وWord وتحليل الجداول والبيانات.',
    captionFr: 'Séance pratique sur PC et maîtrise des outils bureautiques Excel et Word.',
  },
  {
    src: '/assets/aistudio/photo_2026-12-21_04-39-28_85bc26ab.jpg',
    titleAr: 'حصص التكوين النظري والتأطير البيداغوجي',
    titleFr: 'Cours théoriques & encadrement pédagogique',
    captionAr: 'أقسام مجهزة داخل مقر مدرسة الدكاترة المعتمدة (رقم الاعتماد 2024/02).',
    captionFr: 'Salles équipées au siège agréé de Doctors School (Agrément 2024/02).',
  },
  {
    src: '/assets/aistudio/photo_2026-12-21_04-38-19_079643e1.jpg',
    titleAr: 'متابعة ميدانية للمتكونين أثناء الحصص',
    titleFr: 'Accompagnement rapproché des apprenants en classe',
    captionAr: 'مرافقة بيداغوجية مستمرة وتمارين تطبيقية لإتقان المهارات المهنية.',
    captionFr: 'Suivi pédagogique continu et exercices pratiques encadrés.',
  },
  {
    src: '/assets/aistudio/photo_2026-12-21_04-38-14_0ecec72d.jpg',
    titleAr: 'ورشات التكوين والأنشطة التطبيقية للمتكونات',
    titleFr: 'Ateliers de formation et travaux dirigés',
    captionAr: 'حصص تفاعلية في تخصصات التربية ورياض الأطفال والمهن الشبه طبية.',
    captionFr: 'Séances interactives dédiées à la petite enfance et aux métiers paramédicaux.',
  },
  {
    src: '/assets/aistudio/photo_2026-12-21_04-16-57_f38feb5e.jpg',
    titleAr: 'توزيع شهادات التكوين للدفعات الجديدة',
    titleFr: 'Remise officielle des certificats de formation',
    captionAr: 'فرحة التخرج وتسلّم الشهادات المعتمدة بحضور الطاقم البيداغوجي والإداري.',
    captionFr: 'Remise des certificats en présence de l’équipe pédagogique.',
  },
  {
    src: '/assets/aistudio/photo_2026-12-21_04-16-53_f1f79496.jpg',
    titleAr: 'دفعات تخرج تخصص الاعلام الالي والسكريتاريا الادارية',
    titleFr: 'Promotions Informatique & Secrétariat Administratif',
    captionAr: 'متكونون ومتكونات يتسلمون شهاداتهم بعد إتمام التكوين التطبيقي بنجاح.',
    captionFr: 'Lauréats et lauréates recevant leurs certificats officiels.',
  },
];

export const OFFICIAL_FEATURED_POSTERS: FeaturedPosterOffer[] = [
  {
    id: 'feat-it-bundle',
    titleAr: 'دورة الإعلام الآلي المتكاملة (3 في 1)',
    titleFr: 'Pack Informatique Complet (3 en 1)',
    subtitleAr: 'المكتبية (Word · Excel · PowerPoint) + السكرتاريا الإدارية + الشبكات والسرفورات — لا تؤثر على منحة البطالة.',
    subtitleFr: 'Bureautique complète + Secrétariat administratif + Réseaux & serveurs.',
    badgeAr: 'عرض شامل',
    badgeFr: 'Offre complète',
    image: '/assets/aistudio/photo_2026-12-21_04-38-23_1a680f1f.jpg',
    actionCategory: 'qualif',
    searchKeyword: 'إعلام آلي',
  },
  {
    id: 'feat-photo',
    titleAr: 'دورة التصوير الفوتوغرافي والمونتاج',
    titleFr: 'Formation Photographie & Montage Vidéo',
    subtitleAr: '8 أيام مكثفة + مرافقة ومتابعة لمدة 3 أشهر بشهادة معتمدة (للتسجيل: 0659.28.28.51).',
    subtitleFr: '8 jours intensifs + 3 mois de suivi avec certificat agréé.',
    badgeAr: 'دورة مكثفة',
    badgeFr: 'Intensive',
    image: '/assets/aistudio/photo_2026-12-21_04-38-52_309bd8d6.jpg',
    actionCategory: 'intensive',
    searchKeyword: 'الفوتوشوب',
  },
  {
    id: 'feat-takwin',
    titleAr: 'الدخول التكويني المعتمد – منصة تكوين',
    titleFr: 'Rentrée Professionnelle – Plateforme Takwin',
    subtitleAr: 'تخصصات الإعلام الآلي والتطوير والمهن المطلوبة بشهادات رسمية معتمدة من وزارة التكوين والتعليم المهنيين.',
    subtitleFr: 'Spécialités informatique et métiers porteurs agréés par le MFEP.',
    badgeAr: 'تسجيل رسمي',
    badgeFr: 'Agrée MFEP',
    image: '/assets/aistudio/photo_2026-12-21_04-38-31_a0a4150e.jpg',
    actionCategory: 'ts',
    searchKeyword: 'معلوماتية',
  },
];

export const OFFICIAL_OFFERS: OfficialOffer[] = [
  // CQP
  {
    id: 'cqp-sewing',
    diplomaGroup: 'cqp',
    category: 'qualif',
    titleAr: 'عامل على آلة الخياطة',
    titleFr: 'Opérateur sur machine à coudre',
    durationAr: '3 أشهر',
    durationFr: '3 mois',
    scheduleAr: 'حصة / الأسبوع',
    scheduleFr: '1 séance / semaine',
    priceAr: '5,000 دج / شهر (500 ألف)',
    priceFr: '5 000 DA / mois',
    levelAr: 'كل المستويات مقبولة',
    levelFr: 'Tous niveaux acceptés',
    awardingBodyAr: 'تُسَلَّم من طرف مركز التكوين المهني',
    awardingBodyFr: 'Délivré par le CFPA',
    image: '/assets/aistudio/photo_2026-12-21_04-38-14_0ecec72d.jpg',
    imageFit: 'cover',
    dbCode: 'OFF-CQP-01',
    searchKeyword: 'عامل على آلة الخياطة',
  },
  {
    id: 'cqp-it',
    diplomaGroup: 'cqp',
    category: 'qualif',
    titleAr: 'تلقين في الإعلام الآلي',
    titleFr: 'Initiation en informatique',
    durationAr: '6 أشهر',
    durationFr: '6 mois',
    scheduleAr: 'حصة / الأسبوع',
    scheduleFr: '1 séance / semaine',
    priceAr: '4,000 دج / شهر',
    priceFr: '4 000 DA / mois',
    levelAr: 'كل المستويات مقبولة',
    levelFr: 'Tous niveaux acceptés',
    awardingBodyAr: 'تُسَلَّم من طرف مركز التكوين المهني',
    awardingBodyFr: 'Délivré par le CFPA',
    image: '/assets/aistudio/photo_2026-12-21_04-39-25_7610cf02.jpg',
    imageFit: 'contain',
    dbCode: 'OFF-CQP-02',
    searchKeyword: 'تلقين في الإعلام الآلي',
  },
  {
    id: 'cqp-loader',
    diplomaGroup: 'cqp',
    category: 'qualif',
    titleAr: 'سائق آلة الجرافة',
    titleFr: 'Conducteur de pelle / chargeuse',
    durationAr: '03 أشهر',
    durationFr: '03 mois',
    scheduleAr: 'دورة فيفري 2027 · تكوين تطبيقي',
    scheduleFr: 'Session Février 2027 · Pratique',
    priceAr: '10,000 دج / شهر (مليون للشهر)',
    priceFr: '10 000 DA / mois',
    levelAr: 'كل المستويات مقبولة',
    levelFr: 'Tous niveaux acceptés',
    awardingBodyAr: 'وزارة التكوين والتعليم المهنيين – مركز التكوين المهني',
    awardingBodyFr: 'MFEP – Délivré par le CFPA',
    image: '/assets/aistudio/photo_2026-12-21_04-16-56__2__34acde1f.jpg',
    imageFit: 'cover',
    dbCode: 'OFF-CQP-03',
    searchKeyword: 'سائق آلة الجرافة',
  },
  // CAP
  {
    id: 'cap-cooking',
    diplomaGroup: 'cap',
    category: 'qualif',
    titleAr: 'الطبخ الجماعي',
    titleFr: 'Cuisine de collectivité',
    durationAr: '12 شهراً',
    durationFr: '12 mois',
    scheduleAr: 'يوم / الأسبوع',
    scheduleFr: '1 jour / semaine',
    priceAr: '4,000 دج / شهر',
    priceFr: '4 000 DA / mois',
    levelAr: 'شهادة الكفاءة المهنية (CAP)',
    levelFr: 'Certificat d’Aptitude Professionnelle (CAP)',
    awardingBodyAr: 'تُسَلَّم من طرف مركز التكوين المهني',
    awardingBodyFr: 'Délivré par le CFPA',
    image: '/assets/aistudio/photo_2026-12-21_04-39-19_c7160401.jpg',
    imageFit: 'contain',
    dbCode: 'OFF-CAP-01',
    searchKeyword: 'الطبخ الجماعي',
  },
  // BTS
  {
    id: 'bts-db',
    diplomaGroup: 'bts',
    category: 'ts',
    titleAr: 'إعلام آلي: قاعدة المعطيات',
    titleFr: 'Informatique : Bases de données',
    durationAr: '24 شهراً + 6 أشهر تربص',
    durationFr: '24 mois + 6 mois de stage',
    scheduleAr: 'حصتان / الأسبوع',
    scheduleFr: '2 séances / semaine',
    priceAr: '3,500 دج / شهر',
    priceFr: '3 500 DA / mois',
    levelAr: 'تقني سامي (BTS)',
    levelFr: 'Brevet de Technicien Supérieur (BTS)',
    awardingBodyAr: 'تُسَلَّم من طرف المعهد CFA شحاني بشير',
    awardingBodyFr: 'Délivré par l’institut CFA Chahani Bachir',
    image: '/assets/aistudio/photo_2026-12-21_04-38-58_0dd645bd.jpg',
    imageFit: 'contain',
    dbCode: 'OFF-BTS-01',
    searchKeyword: 'قاعدة المعطيات',
  },
  {
    id: 'bts-tourism',
    diplomaGroup: 'bts',
    category: 'ts',
    titleAr: 'السياحة / خيار مرشد سياحي',
    titleFr: 'Tourisme / Option Guide Touristique',
    durationAr: '24 شهراً + 6 أشهر تربص',
    durationFr: '24 mois + 6 mois de stage',
    scheduleAr: 'حصتان / الأسبوع',
    scheduleFr: '2 séances / semaine',
    priceAr: '3,500 دج / شهر',
    priceFr: '3 500 DA / mois',
    levelAr: 'تقني سامي (BTS)',
    levelFr: 'Brevet de Technicien Supérieur (BTS)',
    awardingBodyAr: 'تُسَلَّم من طرف المعهد CFA شحاني بشير',
    awardingBodyFr: 'Délivré par l’institut CFA Chahani Bachir',
    image: '/assets/aistudio/photo_2026-12-21_04-38-28_82f925e5.jpg',
    imageFit: 'contain',
    dbCode: 'OFF-BTS-02',
    searchKeyword: 'مرشد سياحي',
  },
];

const POSTER_PATHS = new Set<string>([
  '/assets/aistudio/photo_2026-12-21_04-39-25_7610cf02.jpg',
  '/assets/aistudio/photo_2026-12-21_04-39-19_c7160401.jpg',
  '/assets/aistudio/photo_2026-12-21_04-38-58_0dd645bd.jpg',
  '/assets/aistudio/photo_2026-12-21_04-38-28_82f925e5.jpg',
  '/assets/aistudio/photo_2026-12-21_04-38-23_1a680f1f.jpg',
  '/assets/aistudio/photo_2026-12-21_04-38-52_309bd8d6.jpg',
  '/assets/aistudio/photo_2026-12-21_04-38-31_a0a4150e.jpg',
]);

export function resolveSpecialtyVisual(sp: {
  code?: string;
  nameAr: string;
  nameFr?: string;
  domainAr: string;
  domainFr?: string;
  imageUrl?: string | null;
}): { src: string; isPoster: boolean } {
  if (sp.imageUrl) {
    return { src: sp.imageUrl, isPoster: POSTER_PATHS.has(sp.imageUrl) };
  }
  const text = `${sp.nameAr} ${sp.nameFr || ''} ${sp.domainAr} ${sp.domainFr || ''}`.toLowerCase();

  if (text.includes('تصوير') || text.includes('مونتاج') || text.includes('فوتوشوب') || text.includes('سمعي') || text.includes('صحافة') || text.includes('photo') || text.includes('montage') || text.includes('design') || text.includes('تصميم')) {
    return { src: '/assets/aistudio/photo_2026-12-21_04-38-52_309bd8d6.jpg', isPoster: true };
  }
  if (text.includes('قاعدة المعطيات') || text.includes('قواعد البيانات') || text.includes('برمجة') || text.includes('تطوير') || text.includes('ويب') || text.includes('سيبراني') || text.includes('بايثون') || text.includes('أندرويد') || text.includes('لينكس') || text.includes('base de données') || text.includes('développement') || text.includes('python')) {
    return { src: '/assets/aistudio/photo_2026-12-21_04-38-58_0dd645bd.jpg', isPoster: true };
  }
  if (text.includes('تلقين في الإعلام الآلي') || text.includes('initiation en informatique')) {
    return { src: '/assets/aistudio/photo_2026-12-21_04-39-25_7610cf02.jpg', isPoster: true };
  }
  if (text.includes('إعلام آلي') || text.includes('معلوماتية') || text.includes('بيانات') || text.includes('حاسوب') || text.includes('informatique') || text.includes('saisie') || text.includes('réseau') || text.includes('شبكات')) {
    return { src: '/assets/aistudio/photo_2026-12-21_04-38-26_dfd234d2.jpg', isPoster: false };
  }
  if (text.includes('سياحة') || text.includes('مرشد') || text.includes('فندق') || text.includes('tourisme') || text.includes('hôtel')) {
    return { src: '/assets/aistudio/photo_2026-12-21_04-38-28_82f925e5.jpg', isPoster: true };
  }
  if (text.includes('طبخ') || text.includes('طباخ') || text.includes('حلويات') || text.includes('مخبزة') || text.includes('غذائية') || text.includes('cuisine') || text.includes('pâtisserie') || text.includes('boulangerie') || text.includes('alimentaire')) {
    return { src: '/assets/aistudio/photo_2026-12-21_04-39-19_c7160401.jpg', isPoster: true };
  }
  if (text.includes('جرافة') || text.includes('آليات') || text.includes('أشغال عمومية') || text.includes('ميكانيك') || text.includes('سيارات') || text.includes('بناء') || text.includes('عجلات') || text.includes('محاجر') || text.includes('engin') || text.includes('mécanique') || text.includes('auto') || text.includes('bâtiment')) {
    return { src: '/assets/aistudio/photo_2026-12-21_04-16-56__2__34acde1f.jpg', isPoster: false };
  }
  if (text.includes('أمن') || text.includes('وقاية') || text.includes('سلامة') || text.includes('hse') || text.includes('sécurité') || text.includes('hygiène')) {
    return { src: '/assets/aistudio/photo_2026-12-21_04-16-56_24ca75bd.jpg', isPoster: false };
  }
  if (text.includes('روضة') || text.includes('رياض الأطفال') || text.includes('مربية') || text.includes('شبه طبي') || text.includes('إسعاف') || text.includes('تمريض') || text.includes('صيدلي') || text.includes('بيطري') || text.includes('حجامة') || text.includes('paramédical') || text.includes('crèche') || text.includes('santé')) {
    return { src: '/assets/aistudio/photo_2026-12-21_04-38-14_0ecec72d.jpg', isPoster: false };
  }
  if (text.includes('سكرتارية') || text.includes('مكتبية') || text.includes('إدارة') || text.includes('تسيير') || text.includes('محاسبة') || text.includes('موارد بشرية') || text.includes('بنوك') || text.includes('تأمينات') || text.includes('secrétariat') || text.includes('gestion') || text.includes('comptab') || text.includes('admin')) {
    return { src: '/assets/aistudio/photo_2026-12-21_04-38-19_079643e1.jpg', isPoster: false };
  }
  return { src: '/assets/aistudio/photo_2026-12-21_04-39-28_85bc26ab.jpg', isPoster: false };
}

export const OFFICIAL_23_DOMAINS: Array<{ ar: string; fr: string }> = [
  { ar: 'المجال الإداري', fr: 'Domaine administratif' },
  { ar: 'مجال ريادة الأعمال', fr: 'Entrepreneuriat' },
  { ar: 'المجال الشبه طبي', fr: 'Paramédical' },
  { ar: 'المجال الحرفي', fr: 'Artisanat' },
  { ar: 'المجال الصناعي', fr: 'Industrie' },
  { ar: 'المجال الفندقي والسياحي', fr: 'Hôtellerie & Tourisme' },
  { ar: 'الحرف التقليدية', fr: 'Métiers traditionnels' },
  { ar: 'ميكانيك المحركات والآليات', fr: 'Mécanique moteurs & engins' },
  { ar: 'المعلوماتية', fr: 'Informatique' },
  { ar: 'الخدمات', fr: 'Services' },
  { ar: 'الفلاحة وتربية المواشي', fr: 'Agriculture & élevage' },
  { ar: 'الإنتاج الزراعي', fr: 'Production agricole' },
  { ar: 'الإنتاج الصناعي', fr: 'Production industrielle' },
  { ar: 'التكنولوجيا الغذائية', fr: 'Technologie alimentaire' },
  { ar: 'الكهرباء والإلكترونيك والطاقة', fr: 'Électricité, électronique & énergie' },
  { ar: 'السلامة والأمن', fr: 'Sécurité & sûreté' },
  { ar: 'الأمن الصناعي والوقائي', fr: 'Sécurité industrielle (HSE)' },
  { ar: 'الإدارة والتسيير', fr: 'Administration & gestion' },
  { ar: 'السكرتارية بأنواعها', fr: 'Secrétariats spécialisés' },
  { ar: 'الإدارة', fr: 'Administration' },
  { ar: 'التسيير', fr: 'Management & gestion' },
  { ar: 'البيئة والمياه', fr: 'Environnement & eau' },
  { ar: 'صناعة الألبسة والأنسجة', fr: 'Habillement & textile' },
];

export const FEATURED_LISTED_SPECIALTIES: string[] = [
  'إعلام آلي',
  'عون وقاية وأمن صناعي',
  'مفتش وقاية وأمن صناعي',
  'مربيات رياض الأطفال',
  'تأمينات وبنوك',
  'تصليح الهواتف الذكية',
  'تصميم الأزياء',
  'مدير أو مديرة روضة',
  'مفتش أو مشرف وقاية وأمن صناعي',
  'الخياطة والتفصيل',
  'مسير أشغال البناء',
  'نجارة بحرية',
  'بائع صيدلي',
  'مساعد بيطري',
  'صناعة وإصلاح شباك الصيد',
  'الإسعافات الأولية',
  'مسيرة رياض الأطفال',
  'عون حفظ البيانات',
  'الاستيراد والتصدير',
  'ميكانيك السيارات',
  'طلاء السيارات',
  'توازي العجلات',
  'تسيير النفايات',
  'الرسكلة',
  'الصحافة',
  'منشط',
  'مفتش أمن وسلامة',
  'المحاجر',
  'ألواح الطاقة الشمسية',
  'محاسبة عامة',
  'موارد بشرية',
  'سكرتارية طبية',
  'أجور العمال',
  'مشرف أمن',
  'كهرباء معمارية',
  'ترصيص صحي',
  'تركيب الكاميرا',
  'الطبوغرافيا',
  'تعلم الفوتوشوب',
  'آليات الأشغال العمومية',
  'الحجامة والإبر الصينية والمساج',
  'أمين مخزن',
  'الصيد البحري والمائيات',
  'مساعد طبيب أسنان',
  'تركيب لواحق السيارات',
  'السكرتارية المكتبية',
  'فلاحة',
  'تلحيم عام',
  'سكرتارية محامي',
  'سكرتارية مدرسية',
  'سكرتيرة فندقية',
  'سكرتيرة أعمال',
  'حلاقة نسائية ورجالية',
  'تجميل',
  'صنع حلويات',
  'مخبزة',
  'تجارة دولية',
  'البنوك',
  'التأمينات',
  'مدرب كمال الأجسام',
  'طباخ',
  'مساعد طباخ',
  'بناء',
  'إنتاج زيت الزيتون',
  'خراطة',
  'تلحيم الأنابيب',
  'مناجمنت',
  'تربية الأبقار',
  'تربية الدواجن',
  'عامل في الزراعة',
  'كهرباء السيارات',
  'تربية النحل',
];
