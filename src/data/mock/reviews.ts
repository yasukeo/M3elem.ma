import type { I18nText } from '@/i18n/languages';

import type { Pro, Review } from '../types';

type ReviewSeed = { author: string; initial: string; rating: number; text: I18nText };

/** Trade-agnostic review pool; each pro gets a deterministic slice of it. */
export const reviewPool: ReviewSeed[] = [
  {
    author: 'Salma', initial: 'R', rating: 5,
    text: {
      fr: 'Arrivé à l’heure, travail propre et prix annoncé respecté. Je le recommande.',
      ar: 'وصل في الوقت، عمل نظيف والتزم بالثمن المتّفق عليه. أنصح به.',
      en: 'Arrived on time, tidy work and stuck to the quoted price. Recommended.',
      es: 'Llegó a la hora, trabajo limpio y respetó el precio acordado. Lo recomiendo.',
    },
  },
  {
    author: 'Mehdi', initial: 'K', rating: 5,
    text: {
      fr: 'Intervention un dimanche soir en moins d’une heure. Très professionnel et de bon conseil.',
      ar: 'تدخّل مساء يوم أحد في أقل من ساعة. محترف جداً ويقدّم نصائح مفيدة.',
      en: 'Came out on a Sunday evening in under an hour. Very professional and gave good advice.',
      es: 'Vino un domingo por la noche en menos de una hora. Muy profesional y buen consejo.',
    },
  },
  {
    author: 'Nadia', initial: 'B', rating: 4,
    text: {
      fr: 'Bon travail, un peu de retard mais il a prévenu par message. Je referai appel à lui.',
      ar: 'عمل جيّد، تأخّر قليلاً لكنه أخبرني برسالة. سأتصل به مجدداً.',
      en: 'Good work, a little late but he let me know by message. I’ll book again.',
      es: 'Buen trabajo, llegó algo tarde pero avisó por mensaje. Volveré a llamarle.',
    },
  },
  {
    author: 'Omar', initial: 'T', rating: 5,
    text: {
      fr: 'Il a expliqué le problème avant de toucher à quoi que ce soit. Rare et appréciable.',
      ar: 'شرح المشكلة قبل أن يلمس أي شيء. أمر نادر ومحمود.',
      en: 'Explained the problem before touching anything. Rare and much appreciated.',
      es: 'Explicó el problema antes de tocar nada. Algo poco común y muy de agradecer.',
    },
  },
  {
    author: 'Sara', initial: 'E', rating: 5,
    text: {
      fr: 'Je viens d’arriver à Rabat et je ne connaissais personne : service rapide et honnête.',
      ar: 'انتقلت حديثاً إلى الرباط ولا أعرف أحداً: خدمة سريعة وأمينة.',
      en: 'I just moved to Rabat and didn’t know anyone: quick, honest service.',
      es: 'Acabo de mudarme a Rabat y no conocía a nadie: servicio rápido y honesto.',
    },
  },
  {
    author: 'Yassir', initial: 'M', rating: 4,
    text: {
      fr: 'Prix correct pour le quartier, il a nettoyé après son passage. Rien à redire.',
      ar: 'ثمن معقول بالنسبة للحي، ونظّف المكان بعد العمل. لا شيء يُقال.',
      en: 'Fair price for the area, and he cleaned up afterwards. Nothing to complain about.',
      es: 'Precio justo para el barrio y limpió al terminar. Nada que objetar.',
    },
  },
  {
    author: 'Leila', initial: 'A', rating: 5,
    text: {
      fr: 'Ponctuelle, souriante et efficace. Le code de sécurité à l’arrivée rassure beaucoup.',
      ar: 'دقّة في الموعد وابتسامة وفعالية. رمز الأمان عند الوصول يبعث على الاطمئنان.',
      en: 'Punctual, friendly and efficient. The security code on arrival is really reassuring.',
      es: 'Puntual, amable y eficaz. El código de seguridad al llegar da mucha tranquilidad.',
    },
  },
  {
    author: 'Reda', initial: 'F', rating: 5,
    text: {
      fr: 'Deuxième fois que je réserve, toujours aussi sérieux. Devis clair, aucune surprise.',
      ar: 'ثاني مرة أحجز، دائماً بنفس الجدّية. عرض سعر واضح ودون مفاجآت.',
      en: 'Second time booking, just as reliable. Clear quote, no surprises.',
      es: 'Segunda vez que reservo, igual de serio. Presupuesto claro, sin sorpresas.',
    },
  },
];

export const REVIEW_DAYS = [3, 9, 16, 24];

export function reviewsFor(pro: Pro): Review[] {
  // Same rule as the reviews SQL in scripts/generate-seed.ts — keep them in step.
  const offset = pro.id.length % reviewPool.length;
  return Array.from({ length: REVIEW_DAYS.length }, (_, i) => {
    const seed = reviewPool[(offset + i * 3) % reviewPool.length] as ReviewSeed;
    const service = pro.services[i % pro.services.length];
    return {
      id: `${pro.id}:r${i}`,
      proId: pro.id,
      authorFirstName: seed.author,
      authorLastInitial: seed.initial,
      rating: seed.rating,
      serviceId: service?.id ?? '',
      daysAgo: REVIEW_DAYS[i] ?? 30,
      text: seed.text,
    };
  });
}
