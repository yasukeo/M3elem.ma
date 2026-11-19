import type { Area } from '../types';

const rabat = { fr: 'Rabat', ar: 'الرباط', en: 'Rabat', es: 'Rabat' };
const temara = { fr: 'Témara', ar: 'تمارة', en: 'Temara', es: 'Temara' };

export const areas: Area[] = [
  { key: 'agdal', name: { fr: 'Agdal', ar: 'أكدال', en: 'Agdal', es: 'Agdal' }, city: rabat, center: { latitude: 33.9965, longitude: -6.8525 } },
  { key: 'hassan', name: { fr: 'Hassan', ar: 'حسان', en: 'Hassan', es: 'Hassan' }, city: rabat, center: { latitude: 34.0189, longitude: -6.8357 } },
  { key: 'hay-riad', name: { fr: 'Hay Riad', ar: 'حي الرياض', en: 'Hay Riad', es: 'Hay Riad' }, city: rabat, center: { latitude: 33.9586, longitude: -6.8727 } },
  { key: 'souissi', name: { fr: 'Souissi', ar: 'السويسي', en: 'Souissi', es: 'Souissi' }, city: rabat, center: { latitude: 33.9768, longitude: -6.8352 } },
  { key: 'ocean', name: { fr: "L'Océan", ar: 'المحيط', en: 'Océan', es: 'El Océano' }, city: rabat, center: { latitude: 34.0247, longitude: -6.8486 } },
  { key: 'orangers', name: { fr: 'Les Orangers', ar: 'حي الليمون', en: 'Les Orangers', es: 'Los Naranjos' }, city: rabat, center: { latitude: 34.0126, longitude: -6.8475 } },
  { key: 'akkari', name: { fr: 'Akkari', ar: 'العكاري', en: 'Akkari', es: 'Akkari' }, city: rabat, center: { latitude: 34.0048, longitude: -6.8606 } },
  { key: 'yacoub-el-mansour', name: { fr: 'Yacoub El Mansour', ar: 'يعقوب المنصور', en: 'Yacoub El Mansour', es: 'Yacoub El Mansour' }, city: rabat, center: { latitude: 33.9948, longitude: -6.8851 } },
  { key: 'temara-centre', name: { fr: 'Centre-ville', ar: 'وسط المدينة', en: 'City centre', es: 'Centro' }, city: temara, center: { latitude: 33.9281, longitude: -6.9066 } },
  { key: 'harhoura', name: { fr: 'Harhoura', ar: 'الهرهورة', en: 'Harhoura', es: 'Harhoura' }, city: temara, center: { latitude: 33.9512, longitude: -6.9435 } },
  { key: 'wifaq', name: { fr: 'Wifaq', ar: 'الوفاق', en: 'Wifaq', es: 'Wifaq' }, city: temara, center: { latitude: 33.9078, longitude: -6.9186 } },
  { key: 'massira', name: { fr: 'Massira', ar: 'المسيرة', en: 'Massira', es: 'Massira' }, city: temara, center: { latitude: 33.9149, longitude: -6.8962 } },
];

/** Mock user position: a street in Agdal, end of the demo tracking route. */
export const userLocation = { latitude: 33.99529, longitude: -6.848845 };
export const userAreaKey = 'agdal';
