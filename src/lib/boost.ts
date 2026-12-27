// Coup de pouce : les questions, les réponses et le bonus. Pur, partagé par le schéma, l'action et l'écran.
import { RULES } from './engine/rules';

export type AgeBand = keyof typeof RULES.BOOST_AGE;
export type DayKind = keyof typeof RULES.BOOST_DAY;

/** Des tranches, pas une date de naissance : on ne demande que ce qui sert. */
export const AGES: { key: AgeBand; label: string }[] = [
  { key: 'moins40', label: 'Moins de 40 ans' }, { key: 'de40a59', label: '40 à 59 ans' }, { key: 'plus60', label: '60 ans et plus' }
];

/** La journée ordinaire, hors sport : le sport a déjà ses propres PV. */
export const DAYS: { key: DayKind; label: string; hint: string }[] = [
  { key: 'assis', label: 'Plutôt assis', hint: 'bureau, volant, canapé' },
  { key: 'debout', label: 'Souvent debout', hint: 'classe, magasin, enfants' },
  { key: 'bouge', label: 'Toujours en mouvement', hint: 'chantier, ménage, livraison' }
];

export interface BoostAnswers { age: AgeBand | null; day: DayKind | null }

export const isAge = (v: unknown): v is AgeBand => typeof v === 'string' && Object.hasOwn(RULES.BOOST_AGE, v);
export const isDay = (v: unknown): v is DayKind => typeof v === 'string' && Object.hasOwn(RULES.BOOST_DAY, v);

/** Bonus total sur le crochet, en % : de 0 à 20. Sans réponse, rien : ni bonus, ni pénalité. */
export function boostPct({ age, day }: BoostAnswers): number {
  return (age ? RULES.BOOST_AGE[age] : 0) + (day ? RULES.BOOST_DAY[day] : 0);
}
