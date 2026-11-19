import type { I18nText } from '@/i18n/languages';

export type ServiceTemplate = {
  key: string;
  name: I18nText;
  durationMin: number;
  durationMax: number;
  basePrice: number;
};

/** Typical services and Rabat-area starting prices (DH) per trade. */
export const serviceCatalog: Record<string, ServiceTemplate[]> = {
  plombier: [
    { key: 'fuite', name: { fr: 'Réparation de fuite', ar: 'إصلاح تسرّب', en: 'Leak repair', es: 'Reparación de fuga' }, durationMin: 30, durationMax: 60, basePrice: 150 },
    { key: 'debouchage', name: { fr: 'Débouchage canalisation', ar: 'تسريح القنوات', en: 'Drain unblocking', es: 'Desatasco de tuberías' }, durationMin: 45, durationMax: 90, basePrice: 200 },
    { key: 'chauffe-eau', name: { fr: 'Installation chauffe-eau', ar: 'تركيب سخّان الماء', en: 'Water heater installation', es: 'Instalación de calentador' }, durationMin: 120, durationMax: 180, basePrice: 400 },
    { key: 'robinet', name: { fr: 'Remplacement de robinet', ar: 'تغيير صنبور', en: 'Tap replacement', es: 'Cambio de grifo' }, durationMin: 30, durationMax: 60, basePrice: 120 },
  ],
  electricien: [
    { key: 'panne', name: { fr: 'Dépannage électrique', ar: 'إصلاح عطل كهربائي', en: 'Electrical fault repair', es: 'Reparación de avería' }, durationMin: 30, durationMax: 90, basePrice: 150 },
    { key: 'prise', name: { fr: 'Pose de prise ou interrupteur', ar: 'تركيب مقبس أو مفتاح', en: 'Socket or switch fitting', es: 'Instalación de enchufe' }, durationMin: 30, durationMax: 60, basePrice: 100 },
    { key: 'tableau', name: { fr: 'Mise aux normes du tableau', ar: 'مطابقة اللوحة الكهربائية', en: 'Fuse box upgrade', es: 'Adecuación del cuadro' }, durationMin: 180, durationMax: 300, basePrice: 900 },
    { key: 'luminaire', name: { fr: 'Pose de luminaire', ar: 'تركيب إنارة', en: 'Light fitting', es: 'Instalación de lámpara' }, durationMin: 30, durationMax: 60, basePrice: 120 },
  ],
  mecanicien: [
    { key: 'diagnostic', name: { fr: 'Diagnostic à domicile', ar: 'تشخيص في المنزل', en: 'At-home diagnosis', es: 'Diagnóstico a domicilio' }, durationMin: 30, durationMax: 60, basePrice: 150 },
    { key: 'vidange', name: { fr: 'Vidange et filtres', ar: 'تغيير الزيت والمصافي', en: 'Oil and filter change', es: 'Cambio de aceite y filtros' }, durationMin: 45, durationMax: 60, basePrice: 200 },
    { key: 'freins', name: { fr: 'Changement de plaquettes', ar: 'تغيير صفائح الفرامل', en: 'Brake pad replacement', es: 'Cambio de pastillas' }, durationMin: 60, durationMax: 90, basePrice: 300 },
    { key: 'batterie', name: { fr: 'Remplacement de batterie', ar: 'تغيير البطارية', en: 'Battery replacement', es: 'Cambio de batería' }, durationMin: 20, durationMax: 40, basePrice: 100 },
  ],
  architecte: [
    { key: 'conseil', name: { fr: 'Visite et conseil', ar: 'زيارة واستشارة', en: 'Site visit & advice', es: 'Visita y asesoría' }, durationMin: 60, durationMax: 120, basePrice: 600 },
    { key: 'amenagement', name: { fr: "Plan d'aménagement intérieur", ar: 'تصميم التهيئة الداخلية', en: 'Interior layout plan', es: 'Plano de reforma interior' }, durationMin: 240, durationMax: 480, basePrice: 4500 },
    { key: 'autorisation', name: { fr: 'Dossier de permis de construire', ar: 'ملف رخصة البناء', en: 'Building permit file', es: 'Expediente de licencia' }, durationMin: 240, durationMax: 480, basePrice: 8000 },
  ],
  peintre: [
    { key: 'piece', name: { fr: "Peinture d'une pièce", ar: 'صباغة غرفة', en: 'Painting one room', es: 'Pintar una habitación' }, durationMin: 240, durationMax: 480, basePrice: 900 },
    { key: 'retouches', name: { fr: 'Retouches et rebouchage', ar: 'ترميم وسدّ الشقوق', en: 'Touch-ups & filling', es: 'Retoques y masillado' }, durationMin: 60, durationMax: 120, basePrice: 250 },
    { key: 'facade', name: { fr: 'Ravalement de façade', ar: 'صباغة الواجهة', en: 'Façade repainting', es: 'Pintura de fachada' }, durationMin: 480, durationMax: 960, basePrice: 3500 },
  ],
  menuisier: [
    { key: 'reparation', name: { fr: 'Réparation porte ou placard', ar: 'إصلاح باب أو خزانة', en: 'Door or cupboard repair', es: 'Reparación de puerta o armario' }, durationMin: 60, durationMax: 120, basePrice: 200 },
    { key: 'montage', name: { fr: 'Montage de meuble', ar: 'تركيب أثاث', en: 'Furniture assembly', es: 'Montaje de muebles' }, durationMin: 60, durationMax: 180, basePrice: 180 },
    { key: 'cuisine', name: { fr: 'Cuisine sur mesure', ar: 'مطبخ حسب الطلب', en: 'Custom kitchen', es: 'Cocina a medida' }, durationMin: 480, durationMax: 960, basePrice: 12000 },
  ],
  serrurier: [
    { key: 'ouverture', name: { fr: 'Ouverture de porte claquée', ar: 'فتح باب مغلق', en: 'Locked-out door opening', es: 'Apertura de puerta' }, durationMin: 20, durationMax: 40, basePrice: 200 },
    { key: 'cylindre', name: { fr: 'Changement de cylindre', ar: 'تغيير أسطوانة القفل', en: 'Lock cylinder change', es: 'Cambio de bombín' }, durationMin: 30, durationMax: 60, basePrice: 250 },
    { key: 'blindee', name: { fr: 'Pose de porte blindée', ar: 'تركيب باب مصفّح', en: 'Security door fitting', es: 'Instalación de puerta blindada' }, durationMin: 120, durationMax: 240, basePrice: 4500 },
  ],
  menage: [
    { key: 'appartement', name: { fr: "Ménage d'appartement", ar: 'تنظيف شقة', en: 'Apartment cleaning', es: 'Limpieza de piso' }, durationMin: 120, durationMax: 240, basePrice: 200 },
    { key: 'grand', name: { fr: 'Grand nettoyage', ar: 'تنظيف شامل', en: 'Deep clean', es: 'Limpieza a fondo' }, durationMin: 240, durationMax: 480, basePrice: 450 },
    { key: 'chantier', name: { fr: 'Nettoyage fin de chantier', ar: 'تنظيف بعد الأشغال', en: 'After-works cleaning', es: 'Limpieza fin de obra' }, durationMin: 300, durationMax: 480, basePrice: 700 },
  ],
  climatisation: [
    { key: 'entretien', name: { fr: 'Entretien de climatiseur', ar: 'صيانة المكيّف', en: 'AC servicing', es: 'Mantenimiento de aire' }, durationMin: 45, durationMax: 90, basePrice: 250 },
    { key: 'gaz', name: { fr: 'Recharge de gaz', ar: 'شحن الغاز', en: 'Gas recharge', es: 'Recarga de gas' }, durationMin: 45, durationMax: 90, basePrice: 450 },
    { key: 'split', name: { fr: 'Installation de split', ar: 'تركيب مكيّف سبليت', en: 'Split unit installation', es: 'Instalación de split' }, durationMin: 120, durationMax: 240, basePrice: 900 },
  ],
  macon: [
    { key: 'petits', name: { fr: 'Petits travaux de maçonnerie', ar: 'أشغال بناء صغيرة', en: 'Small masonry jobs', es: 'Pequeñas obras' }, durationMin: 120, durationMax: 240, basePrice: 300 },
    { key: 'fissures', name: { fr: 'Réparation de fissures', ar: 'إصلاح الشقوق', en: 'Crack repair', es: 'Reparación de grietas' }, durationMin: 120, durationMax: 240, basePrice: 400 },
    { key: 'carrelage', name: { fr: 'Pose de carrelage', ar: 'تركيب الزليج', en: 'Tiling', es: 'Colocación de azulejos' }, durationMin: 240, durationMax: 480, basePrice: 800 },
  ],
  jardinier: [
    { key: 'taille', name: { fr: 'Tonte et taille de haies', ar: 'قصّ العشب والأسيجة', en: 'Mowing & hedge trimming', es: 'Césped y setos' }, durationMin: 60, durationMax: 180, basePrice: 200 },
    { key: 'mensuel', name: { fr: 'Entretien mensuel du jardin', ar: 'صيانة شهرية للحديقة', en: 'Monthly garden care', es: 'Mantenimiento mensual' }, durationMin: 120, durationMax: 240, basePrice: 500 },
    { key: 'arrosage', name: { fr: 'Arrosage automatique', ar: 'سقي أوتوماتيكي', en: 'Automatic watering', es: 'Riego automático' }, durationMin: 240, durationMax: 480, basePrice: 1500 },
  ],
  demenagement: [
    { key: 'petit', name: { fr: 'Petit déménagement', ar: 'نقل صغير', en: 'Small move', es: 'Mudanza pequeña' }, durationMin: 120, durationMax: 240, basePrice: 800 },
    { key: 'complet', name: { fr: 'Appartement complet', ar: 'نقل شقة كاملة', en: 'Full apartment move', es: 'Piso completo' }, durationMin: 240, durationMax: 480, basePrice: 2500 },
    { key: 'demontage', name: { fr: 'Démontage et remontage', ar: 'فكّ وتركيب الأثاث', en: 'Dismantling & reassembly', es: 'Desmontaje y montaje' }, durationMin: 60, durationMax: 180, basePrice: 300 },
  ],
  ferronnier: [
    { key: 'grille', name: { fr: 'Réparation de grille', ar: 'إصلاح شبّاك حديدي', en: 'Window grille repair', es: 'Reparación de reja' }, durationMin: 60, durationMax: 120, basePrice: 250 },
    { key: 'garde-corps', name: { fr: 'Garde-corps sur mesure', ar: 'درابزين حسب الطلب', en: 'Custom railing', es: 'Barandilla a medida' }, durationMin: 240, durationMax: 480, basePrice: 2000 },
    { key: 'garage', name: { fr: 'Porte de garage', ar: 'باب المرآب', en: 'Garage door', es: 'Puerta de garaje' }, durationMin: 240, durationMax: 480, basePrice: 3500 },
  ],
};

/** Short bio per trade; {{years}} and {{area}} are filled per pro. */
export const bioTemplates: Record<string, I18nText> = {
  plombier: {
    fr: 'Plombier depuis {{years}} ans à {{area}}. Fuites, débouchage, chauffe-eau : j’arrive vite et je donne le prix avant de commencer.',
    ar: 'سبّاك منذ {{years}} سنوات في {{area}}. تسرّبات، تسريح القنوات، سخّانات الماء: أصل بسرعة وأحدّد الثمن قبل البدء.',
    en: 'Plumber in {{area}} for {{years}} years. Leaks, blocked drains, water heaters: I come quickly and quote before I start.',
    es: 'Fontanero en {{area}} desde hace {{years}} años. Fugas, atascos, calentadores: llego rápido y doy el precio antes de empezar.',
  },
  electricien: {
    fr: 'Électricien qualifié, {{years}} ans d’expérience à {{area}}. Dépannage, mise aux normes et installations neuves, travail propre et sécurisé.',
    ar: 'كهربائي مؤهَّل، {{years}} سنوات من الخبرة في {{area}}. إصلاح الأعطال والمطابقة والتركيبات الجديدة بعمل نظيف وآمن.',
    en: 'Qualified electrician with {{years}} years in {{area}}. Fault repairs, upgrades and new installs — clean, safe work.',
    es: 'Electricista cualificado, {{years}} años en {{area}}. Averías, adecuaciones e instalaciones nuevas, trabajo limpio y seguro.',
  },
  mecanicien: {
    fr: 'Mécanicien mobile, {{years}} ans d’expérience. Je viens chez vous à {{area}} pour l’entretien et les petites réparations, pièces d’origine.',
    ar: 'ميكانيكي متنقّل، {{years}} سنوات من الخبرة. آتيك إلى {{area}} للصيانة والإصلاحات الصغيرة بقطع أصلية.',
    en: 'Mobile mechanic, {{years}} years of experience. I come to you in {{area}} for servicing and small repairs, genuine parts.',
    es: 'Mecánico a domicilio, {{years}} años de experiencia. Voy a {{area}} para mantenimiento y pequeñas reparaciones, piezas originales.',
  },
  architecte: {
    fr: 'Architecte DPLG, {{years}} ans de pratique. Rénovation d’appartements et villas à {{area}}, des plans jusqu’au suivi de chantier.',
    ar: 'مهندسة معمارية، {{years}} سنوات من الممارسة. تجديد الشقق والفيلات في {{area}}، من التصاميم إلى تتبّع الورش.',
    en: 'Licensed architect, {{years}} years of practice. Flat and villa renovations in {{area}}, from plans to site supervision.',
    es: 'Arquitecta colegiada, {{years}} años de ejercicio. Reformas de pisos y villas en {{area}}, de los planos a la obra.',
  },
  peintre: {
    fr: 'Peintre en bâtiment depuis {{years}} ans. Intérieur et façades à {{area}}, protection des meubles et finitions soignées.',
    ar: 'صبّاغ منذ {{years}} سنوات. داخل المنازل والواجهات في {{area}}، مع حماية الأثاث وتشطيب متقن.',
    en: 'House painter for {{years}} years. Interiors and façades in {{area}}, furniture protected and a neat finish.',
    es: 'Pintor desde hace {{years}} años. Interiores y fachadas en {{area}}, muebles protegidos y acabados cuidados.',
  },
  menuisier: {
    fr: 'Menuisier ébéniste, {{years}} ans de métier à {{area}}. Réparations, montage et fabrication sur mesure en bois massif.',
    ar: 'نجّار، {{years}} سنوات في المهنة في {{area}}. إصلاح وتركيب وصناعة حسب الطلب بالخشب الطبيعي.',
    en: 'Carpenter and joiner, {{years}} years in {{area}}. Repairs, assembly and made-to-measure solid wood.',
    es: 'Carpintero ebanista, {{years}} años en {{area}}. Reparaciones, montaje y fabricación a medida en madera maciza.',
  },
  serrurier: {
    fr: 'Serrurier disponible 7j/7 à {{area}}, {{years}} ans d’expérience. Ouverture sans casse quand c’est possible.',
    ar: 'صانع أقفال متاح طوال الأسبوع في {{area}}، {{years}} سنوات من الخبرة. فتح دون كسر كلما أمكن.',
    en: 'Locksmith available 7 days a week in {{area}}, {{years}} years of experience. Damage-free opening whenever possible.',
    es: 'Cerrajero disponible 7 días en {{area}}, {{years}} años de experiencia. Apertura sin daños siempre que se pueda.',
  },
  menage: {
    fr: '{{years}} ans d’expérience dans le ménage à {{area}}. Produits fournis, sérieuse et ponctuelle.',
    ar: '{{years}} سنوات من الخبرة في التنظيف في {{area}}. المواد متوفّرة، جدّية ودقيقة في المواعيد.',
    en: '{{years}} years of cleaning experience in {{area}}. Products supplied, reliable and on time.',
    es: '{{years}} años de experiencia en limpieza en {{area}}. Productos incluidos, seria y puntual.',
  },
  climatisation: {
    fr: 'Frigoriste, {{years}} ans d’expérience. Installation et entretien de climatiseurs toutes marques à {{area}}.',
    ar: 'تقني تبريد، {{years}} سنوات من الخبرة. تركيب وصيانة المكيّفات من كل العلامات في {{area}}.',
    en: 'Refrigeration technician, {{years}} years of experience. Installs and services all AC brands in {{area}}.',
    es: 'Frigorista, {{years}} años de experiencia. Instalación y mantenimiento de todas las marcas en {{area}}.',
  },
  macon: {
    fr: 'Maçon, {{years}} ans sur les chantiers de {{area}}. Petits travaux, carrelage et réparations, devis gratuit.',
    ar: 'بنّاء، {{years}} سنوات في أوراش {{area}}. أشغال صغيرة وزليج وإصلاحات، مع عرض سعر مجاني.',
    en: 'Mason, {{years}} years on sites around {{area}}. Small jobs, tiling and repairs, free quote.',
    es: 'Albañil, {{years}} años en obras de {{area}}. Pequeñas obras, azulejos y reparaciones, presupuesto gratis.',
  },
  jardinier: {
    fr: 'Jardinier paysagiste, {{years}} ans à {{area}}. Entretien régulier, plantations et arrosage automatique.',
    ar: 'بستاني ومنسّق حدائق، {{years}} سنوات في {{area}}. صيانة منتظمة وغرس وسقي أوتوماتيكي.',
    en: 'Landscape gardener, {{years}} years in {{area}}. Regular upkeep, planting and automatic watering.',
    es: 'Jardinero paisajista, {{years}} años en {{area}}. Mantenimiento, plantaciones y riego automático.',
  },
  demenagement: {
    fr: 'Déménagement avec camion et équipe de deux, {{years}} ans d’expérience. Rabat, Témara et environs.',
    ar: 'نقل الأثاث بشاحنة وفريق من شخصين، {{years}} سنوات من الخبرة. الرباط وتمارة والنواحي.',
    en: 'Removals with a van and a two-person crew, {{years}} years of experience. Rabat, Temara and around.',
    es: 'Mudanzas con camión y equipo de dos, {{years}} años de experiencia. Rabat, Temara y alrededores.',
  },
  ferronnier: {
    fr: 'Ferronnier d’art, {{years}} ans d’atelier à {{area}}. Grilles, portes et garde-corps sur mesure.',
    ar: 'حدّاد فنّي، {{years}} سنوات في ورشتي بـ{{area}}. شبابيك وأبواب ودرابزين حسب الطلب.',
    en: 'Art metalworker, {{years}} years in my {{area}} workshop. Custom grilles, gates and railings.',
    es: 'Herrero artístico, {{years}} años de taller en {{area}}. Rejas, puertas y barandillas a medida.',
  },
};
