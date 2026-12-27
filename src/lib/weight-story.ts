// Ce que raconte la courbe (pur, testé) : le rythme, les semaines, et de quoi se rendre compte des kilos perdus.
import type { ChartDay } from './weight-chart';
import { addDays, weekday } from './time';

export interface Pace {
  /** Variation de la tendance, en kg par semaine (négatif = perte). */
  perWeek: number;
  /** Nombre de semaines observées, de 2 à 4. */
  weeks: number;
  kind: 'baisse' | 'rapide' | 'stable' | 'hausse';
}

/**
 * Rythme récent : la tendance d'aujourd'hui contre celle d'il y a quatre semaines (deux au moins).
 * Rien si la dernière pesée date de plus d'une semaine : on ne commente pas une courbe à l'arrêt.
 */
export function pace(days: ChartDay[]): Pace | null {
  const n = days.length, end = days[n - 1];
  if (!end || end.trend === null || !days.slice(-7).some((d) => d.weight !== null)) return null;
  const weeks = Math.min(4, Math.floor((n - 1) / 7));
  const from = days[n - 1 - weeks * 7]?.trend;
  if (weeks < 2 || from === null || from === undefined) return null;
  const perWeek = (end.trend - from) / weeks;
  // « Rapide » : plus d'un kilo ET plus de 1 % par semaine (NICE conseille 0,5 à 1 kg, voir docs/00-recherche.md).
  const kind = Math.abs(perWeek) < 0.05 ? 'stable' : perWeek > 0 ? 'hausse' : -perWeek > 1 && -perWeek > end.trend / 100 ? 'rapide' : 'baisse';
  return { perWeek, weeks, kind };
}

const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];

/**
 * Quand le palier tomberait en gardant ce rythme : « la mi-mars », « fin juin »… Jamais une date précise, ce n'est pas une promesse.
 * Rien si on ne descend pas, si on descend trop vite pour que ça dure, ou si c'est à plus de six mois.
 */
export function stepAround(p: Pace | null, left: number, today: string): string | null {
  if (!p || p.kind !== 'baisse') return null;
  const weeks = left / -p.perWeek;
  if (weeks > 26) return null;
  const [y, m, d] = addDays(today, Math.round(weeks * 7)).split('-').map(Number);
  const part = d <= 10 ? 'début' : d <= 20 ? 'la mi-' : 'fin';
  return `${part}${part === 'la mi-' ? '' : ' '}${MOIS[m - 1]}${y === Number(today.slice(0, 4)) ? '' : ` ${y}`}`;
}

export interface Week { monday: string; trend: number; delta: number | null; weighIns: number; sports: number }

const mondayOf = (date: string) => addDays(date, -weekday(date));

/** Semaine par semaine, la plus récente d'abord : tendance du dernier jour, et écart avec la semaine d'avant. */
export function weekly(days: ChartDay[]): Week[] {
  const out: Week[] = [];
  let before = days.find((d) => d.trend !== null)?.trend ?? null;
  for (let i = 0; i < days.length;) {
    const monday = mondayOf(days[i].date), next = addDays(monday, 7);
    const week: ChartDay[] = [];
    while (i < days.length && days[i].date < next) week.push(days[i++]);
    const trend = week[week.length - 1].trend;
    if (trend === null) continue;
    // La toute première semaine se compare à la première pesée, donc seulement si elle dure plus d'un jour.
    const delta = before === null || (!out.length && week.length < 2) ? null : trend - before;
    out.push({ monday, trend, delta, weighIns: week.filter((d) => d.weight !== null).length, sports: week.filter((d) => d.sport).length });
    before = trend;
  }
  return out.reverse();
}

/** Le poids perdu, en objets de tous les jours. On parle de l'objet, jamais du corps. */
const OBJETS: [number, string][] = [
  [0.5, 'une boîte de pâtes'], [1, 'un paquet de sucre'], [1.5, 'une grande bouteille d’eau'], [2, 'deux briques de lait'], [3, 'un ordinateur portable et son sac'],
  [4, 'un beau chat'], [5, 'un sac de patates'], [6, 'une boule de bowling'], [7.3, 'la boule de bowling des pros'], [9, 'un pack d’eau de six bouteilles'],
  [10, 'un pneu de voiture'], [12, 'un vélo de ville tout léger'], [15, 'deux boules de bowling de pro'], [18, 'deux packs d’eau'], [23, 'une valise de soute pleine à craquer'],
  [27, 'trois packs d’eau'], [35, 'un gros sac de ciment'], [45, 'cinq packs d’eau'], [60, 'une machine à laver']
];

/** « d’un beau chat », « de deux packs d’eau » : se lit après « le poids… ». */
export function lostAs(kg: number): string | null {
  const name = OBJETS.reduce<string | null>((best, [w, n]) => (kg >= w - 0.05 ? n : best), null);
  return name && (name.startsWith('un') ? `d’${name}` : `de ${name}`);
}
