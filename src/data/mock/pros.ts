import { LANGUAGES, type I18nText } from '@/i18n/languages';

import type { Pro, SpokenLanguage, Vehicle } from '../types';
import { areas } from './areas';
import { bioTemplates, serviceCatalog } from './services';

type Seed = {
  id: string;
  first: string;
  last: string;
  ar: string;
  cat: string;
  area: string;
  lat: number;
  lng: number;
  rating: number;
  reviews: number;
  years: number;
  jobs: number;
  /** Multiplier applied to the trade's base prices. */
  price: number;
  fee: number;
  verified: boolean;
  available: boolean;
  reply: number;
  langs: SpokenLanguage[];
  photos: number;
  car: [model: string, color: keyof typeof colorNames, plate: string, letter: string, region: number];
  phone: string;
};

const colorNames = {
  white: { fr: 'blanc', ar: 'بيضاء', en: 'white', es: 'blanco' },
  grey: { fr: 'gris', ar: 'رمادية', en: 'grey', es: 'gris' },
  blue: { fr: 'bleu', ar: 'زرقاء', en: 'blue', es: 'azul' },
  black: { fr: 'noir', ar: 'سوداء', en: 'black', es: 'negro' },
  red: { fr: 'rouge', ar: 'حمراء', en: 'red', es: 'rojo' },
} satisfies Record<string, I18nText>;

const seeds: Seed[] = [
  // Plumbers — the five on the map mockup
  { id: 'karim-benali', first: 'Karim', last: 'Benali', ar: 'كريم بنعلي', cat: 'plombier', area: 'agdal', lat: 34.0045, lng: -6.855, rating: 4.9, reviews: 128, years: 8, jobs: 340, price: 1, fee: 50, verified: true, available: true, reply: 10, langs: ['darija', 'ar', 'fr', 'es'], photos: 24, car: ['Dacia Dokker', 'white', '12345', 'أ', 6], phone: '+212661234501' },
  { id: 'rachid-ouazzani', first: 'Rachid', last: 'Ouazzani', ar: 'رشيد الوزاني', cat: 'plombier', area: 'agdal', lat: 33.9905, lng: -6.866, rating: 4.8, reviews: 206, years: 15, jobs: 612, price: 1.2, fee: 60, verified: true, available: true, reply: 15, langs: ['darija', 'ar', 'fr'], photos: 41, car: ['Renault Kangoo', 'white', '48213', 'ب', 1], phone: '+212661234502' },
  { id: 'hamza-mernissi', first: 'Hamza', last: 'Mernissi', ar: 'حمزة المرنيسي', cat: 'plombier', area: 'orangers', lat: 34.013, lng: -6.84, rating: 4.7, reviews: 61, years: 5, jobs: 154, price: 0.8, fee: 40, verified: false, available: true, reply: 20, langs: ['darija', 'fr', 'en'], photos: 9, car: ['Peugeot Partner', 'grey', '90377', 'د', 1], phone: '+212661234503' },
  { id: 'nabil-saidi', first: 'Nabil', last: 'Saidi', ar: 'نبيل السعيدي', cat: 'plombier', area: 'souissi', lat: 33.9975, lng: -6.833, rating: 4.6, reviews: 37, years: 4, jobs: 88, price: 0.9, fee: 40, verified: true, available: false, reply: 30, langs: ['darija', 'ar'], photos: 6, car: ['Fiat Doblo', 'white', '30561', 'هـ', 1], phone: '+212661234504' },
  { id: 'adil-tazi', first: 'Adil', last: 'Tazi', ar: 'عادل التازي', cat: 'plombier', area: 'souissi', lat: 33.982, lng: -6.844, rating: 4.9, reviews: 173, years: 11, jobs: 450, price: 1.1, fee: 50, verified: true, available: true, reply: 12, langs: ['darija', 'ar', 'fr', 'en'], photos: 30, car: ['Citroën Berlingo', 'blue', '77120', 'أ', 1], phone: '+212661234505' },

  // Electricians
  { id: 'youssef-alaoui', first: 'Youssef', last: 'Alaoui', ar: 'يوسف العلوي', cat: 'electricien', area: 'akkari', lat: 34.0105, lng: -6.856, rating: 4.8, reviews: 94, years: 12, jobs: 380, price: 1, fee: 50, verified: true, available: true, reply: 15, langs: ['darija', 'ar', 'fr'], photos: 18, car: ['Renault Express', 'white', '23984', 'و', 1], phone: '+212661234506' },
  { id: 'mehdi-chraibi', first: 'Mehdi', last: 'Chraibi', ar: 'مهدي الشرايبي', cat: 'electricien', area: 'hay-riad', lat: 33.9605, lng: -6.8705, rating: 4.7, reviews: 58, years: 7, jobs: 190, price: 1.1, fee: 60, verified: true, available: true, reply: 20, langs: ['darija', 'fr', 'en'], photos: 12, car: ['Dacia Logan', 'grey', '61450', 'ب', 1], phone: '+212661234507' },
  { id: 'soufiane-idrissi', first: 'Soufiane', last: 'El Idrissi', ar: 'سفيان الإدريسي', cat: 'electricien', area: 'temara-centre', lat: 33.9265, lng: -6.909, rating: 4.5, reviews: 23, years: 3, jobs: 61, price: 0.8, fee: 70, verified: false, available: true, reply: 25, langs: ['darija', 'ar'], photos: 4, car: ['Dacia Dokker', 'grey', '15402', 'د', 3], phone: '+212661234508' },

  // Mechanics
  { id: 'abdelilah-fassi', first: 'Abdelilah', last: 'Fassi', ar: 'عبد الإله الفاسي', cat: 'mecanicien', area: 'agdal', lat: 33.9988, lng: -6.8478, rating: 4.9, reviews: 212, years: 18, jobs: 905, price: 1.1, fee: 0, verified: true, available: true, reply: 10, langs: ['darija', 'ar', 'fr', 'es'], photos: 22, car: ['Renault Kangoo', 'blue', '50919', 'أ', 1], phone: '+212661234509' },
  { id: 'omar-berrada', first: 'Omar', last: 'Berrada', ar: 'عمر برادة', cat: 'mecanicien', area: 'yacoub-el-mansour', lat: 33.993, lng: -6.882, rating: 4.6, reviews: 75, years: 9, jobs: 260, price: 0.9, fee: 50, verified: true, available: false, reply: 30, langs: ['darija', 'ar'], photos: 10, car: ['Peugeot Partner', 'white', '84302', 'ط', 1], phone: '+212661234510' },
  { id: 'ayoub-lahrichi', first: 'Ayoub', last: 'Lahrichi', ar: 'أيوب الحريشي', cat: 'mecanicien', area: 'wifaq', lat: 33.909, lng: -6.916, rating: 4.7, reviews: 44, years: 6, jobs: 132, price: 0.85, fee: 60, verified: false, available: true, reply: 20, langs: ['darija', 'fr'], photos: 7, car: ['Fiat Doblo', 'red', '27716', 'هـ', 3], phone: '+212661234511' },

  // Architects
  { id: 'salma-bennani', first: 'Salma', last: 'Bennani', ar: 'سلمى بناني', cat: 'architecte', area: 'souissi', lat: 33.974, lng: -6.838, rating: 4.9, reviews: 46, years: 10, jobs: 85, price: 1, fee: 0, verified: true, available: true, reply: 60, langs: ['ar', 'fr', 'en', 'es'], photos: 36, car: ['Volkswagen Golf', 'black', '66031', 'أ', 1], phone: '+212661234512' },
  { id: 'imane-lahlou', first: 'Imane', last: 'Lahlou', ar: 'إيمان لحلو', cat: 'architecte', area: 'hay-riad', lat: 33.956, lng: -6.877, rating: 4.8, reviews: 31, years: 6, jobs: 52, price: 0.9, fee: 0, verified: true, available: true, reply: 90, langs: ['darija', 'ar', 'fr'], photos: 27, car: ['Peugeot 208', 'white', '71284', 'ب', 1], phone: '+212661234513' },

  // Painters
  { id: 'mustapha-ait-taleb', first: 'Mustapha', last: 'Ait Taleb', ar: 'مصطفى آيت طالب', cat: 'peintre', area: 'akkari', lat: 34.0062, lng: -6.8625, rating: 4.8, reviews: 88, years: 14, jobs: 290, price: 1, fee: 50, verified: true, available: true, reply: 20, langs: ['darija', 'tamazight', 'ar'], photos: 33, car: ['Renault Express', 'white', '19850', 'د', 1], phone: '+212661234514' },
  { id: 'hicham-kettani', first: 'Hicham', last: 'Kettani', ar: 'هشام الكتاني', cat: 'peintre', area: 'massira', lat: 33.9162, lng: -6.8945, rating: 4.6, reviews: 29, years: 5, jobs: 74, price: 0.85, fee: 60, verified: false, available: true, reply: 25, langs: ['darija', 'fr'], photos: 11, car: ['Dacia Dokker', 'white', '33018', 'و', 3], phone: '+212661234515' },

  // Carpenters
  { id: 'brahim-amzil', first: 'Brahim', last: 'Amzil', ar: 'إبراهيم أمزيل', cat: 'menuisier', area: 'yacoub-el-mansour', lat: 33.9965, lng: -6.8875, rating: 4.9, reviews: 67, years: 20, jobs: 410, price: 1.1, fee: 60, verified: true, available: false, reply: 30, langs: ['darija', 'tamazight', 'fr'], photos: 45, car: ['Hyundai H100', 'white', '40227', 'أ', 1], phone: '+212661234516' },
  { id: 'driss-sqalli', first: 'Driss', last: 'Sqalli', ar: 'إدريس الصقلي', cat: 'menuisier', area: 'hassan', lat: 34.0175, lng: -6.8335, rating: 4.7, reviews: 52, years: 9, jobs: 170, price: 1, fee: 50, verified: true, available: true, reply: 20, langs: ['darija', 'ar', 'fr'], photos: 19, car: ['Renault Kangoo', 'grey', '58394', 'ب', 1], phone: '+212661234517' },

  // Locksmiths
  { id: 'anas-bouzidi', first: 'Anas', last: 'Bouzidi', ar: 'أنس البوزيدي', cat: 'serrurier', area: 'agdal', lat: 33.9932, lng: -6.8552, rating: 4.8, reviews: 119, years: 7, jobs: 520, price: 1, fee: 0, verified: true, available: true, reply: 5, langs: ['darija', 'ar', 'fr', 'en'], photos: 8, car: ['Dacia Sandero', 'grey', '82640', 'هـ', 1], phone: '+212661234518' },
  { id: 'zakaria-haddad', first: 'Zakaria', last: 'Haddad', ar: 'زكرياء الحداد', cat: 'serrurier', area: 'ocean', lat: 34.0238, lng: -6.8505, rating: 4.5, reviews: 40, years: 4, jobs: 150, price: 0.9, fee: 0, verified: false, available: true, reply: 10, langs: ['darija', 'es'], photos: 3, car: ['Peugeot 208', 'red', '12981', 'و', 1], phone: '+212661234519' },

  // Cleaning
  { id: 'fatima-zahra-amrani', first: 'Fatima Zahra', last: 'Amrani', ar: 'فاطمة الزهراء العمراني', cat: 'menage', area: 'hay-riad', lat: 33.9612, lng: -6.8768, rating: 4.9, reviews: 143, years: 9, jobs: 640, price: 1, fee: 30, verified: true, available: true, reply: 15, langs: ['darija', 'ar', 'fr'], photos: 5, car: ['Dacia Sandero', 'white', '29035', 'أ', 1], phone: '+212661234520' },
  { id: 'khadija-ouali', first: 'Khadija', last: 'Ouali', ar: 'خديجة الوالي', cat: 'menage', area: 'harhoura', lat: 33.9498, lng: -6.9402, rating: 4.7, reviews: 56, years: 5, jobs: 230, price: 0.9, fee: 40, verified: true, available: true, reply: 20, langs: ['darija', 'tamazight'], photos: 4, car: ['Kia Picanto', 'red', '64712', 'ب', 3], phone: '+212661234521' },

  // Others
  { id: 'yassine-belkadi', first: 'Yassine', last: 'Belkadi', ar: 'ياسين بلقاضي', cat: 'climatisation', area: 'orangers', lat: 34.0118, lng: -6.849, rating: 4.8, reviews: 77, years: 8, jobs: 300, price: 1, fee: 50, verified: true, available: true, reply: 15, langs: ['darija', 'ar', 'fr'], photos: 14, car: ['Renault Kangoo', 'white', '37752', 'د', 1], phone: '+212661234522' },
  { id: 'jamal-ait-lhaj', first: 'Jamal', last: 'Ait Lhaj', ar: 'جمال آيت الحاج', cat: 'macon', area: 'temara-centre', lat: 33.93, lng: -6.902, rating: 4.6, reviews: 34, years: 16, jobs: 140, price: 0.9, fee: 60, verified: true, available: false, reply: 40, langs: ['darija', 'tamazight', 'ar'], photos: 21, car: ['Isuzu D-Max', 'white', '45861', 'هـ', 3], phone: '+212661234523' },
  { id: 'said-ouchen', first: 'Said', last: 'Ouchen', ar: 'سعيد أوشن', cat: 'jardinier', area: 'souissi', lat: 33.9705, lng: -6.8285, rating: 4.8, reviews: 49, years: 13, jobs: 210, price: 1, fee: 40, verified: true, available: true, reply: 30, langs: ['darija', 'tamazight', 'fr'], photos: 26, car: ['Dacia Dokker', 'grey', '50284', 'و', 1], phone: '+212661234524' },
  { id: 'tarik-benjelloun', first: 'Tarik', last: 'Benjelloun', ar: 'طارق بنجلون', cat: 'demenagement', area: 'hay-riad', lat: 33.9548, lng: -6.866, rating: 4.7, reviews: 63, years: 10, jobs: 280, price: 1, fee: 0, verified: true, available: true, reply: 20, langs: ['darija', 'ar', 'fr', 'en'], photos: 12, car: ['Hyundai H100', 'white', '88013', 'أ', 1], phone: '+212661234525' },
  { id: 'lahcen-ait-ouahmane', first: 'Lahcen', last: 'Ait Ouahmane', ar: 'لحسن آيت وحمان', cat: 'ferronnier', area: 'yacoub-el-mansour', lat: 33.9912, lng: -6.8898, rating: 4.9, reviews: 38, years: 22, jobs: 190, price: 1, fee: 60, verified: true, available: true, reply: 45, langs: ['darija', 'tamazight', 'ar'], photos: 39, car: ['Mitsubishi L200', 'black', '20645', 'ب', 1], phone: '+212661234526' },
];

function roundPrice(value: number): number {
  return value >= 1000 ? Math.round(value / 100) * 100 : Math.round(value / 10) * 10;
}

function fillBio(cat: string, years: number, areaKey: string): I18nText {
  const template = bioTemplates[cat];
  const area = areas.find((a) => a.key === areaKey);
  const out = {} as I18nText;
  for (const lang of LANGUAGES) {
    let text = (template?.[lang] ?? '').replace('{{years}}', String(years)).replace('{{area}}', area?.name[lang] ?? '');
    // Arabic counted noun: 3–10 → سنوات, 11+ → سنة
    if (lang === 'ar' && years > 10) text = text.replace('سنوات', 'سنة');
    out[lang] = text;
  }
  return out;
}

function vehicle(car: Seed['car']): Vehicle {
  const [model, color, number, letter, region] = car;
  return { model, color: colorNames[color], plate: { number, letter, region } };
}

export const pros: Pro[] = seeds.map((s) => {
  const services = (serviceCatalog[s.cat] ?? []).slice(0, 3).map((tpl) => ({
    id: `${s.id}:${tpl.key}`,
    name: tpl.name,
    durationMin: tpl.durationMin,
    durationMax: tpl.durationMax,
    priceFrom: roundPrice(tpl.basePrice * s.price),
  }));
  return {
    id: s.id,
    firstName: s.first,
    lastName: s.last,
    fullNameAr: s.ar,
    categorySlug: s.cat,
    areaKey: s.area,
    location: { latitude: s.lat, longitude: s.lng },
    rating: s.rating,
    reviewsCount: s.reviews,
    yearsExperience: s.years,
    jobsDone: s.jobs,
    priceFrom: Math.min(...services.map((x) => x.priceFrom)),
    travelFee: s.fee,
    verified: s.verified,
    isAvailable: s.available,
    responseMinutes: s.reply,
    languages: s.langs,
    bio: fillBio(s.cat, s.years, s.area),
    services,
    photosCount: s.photos,
    vehicle: vehicle(s.car),
    phone: s.phone,
  };
});
