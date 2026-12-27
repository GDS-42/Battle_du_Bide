// Flamme du ring : la série commune d'une battle. Fonction pure, jamais stockée.
import { addDays, dayDiff } from '../time';
import { battleEndDate } from './battle';
import { isOffDay, RULES } from './rules';
import type { EngineInput } from './types';

/** Ce que chaque palier (`RULES.FLAME_TIERS`) ajoute au décor du ring. */
export const FLAME_DECOR = ['braseros allumés', 'fanions et projecteurs', 'cordes d’or et feu d’artifice'] as const;

export interface RingFlame {
  /** Flamme en cours : jours où tous les joueurs se sont pesés, sans vrai absent entre deux. */
  days: number;
  /** Plus longue flamme depuis le début de la battle. */
  best: number;
  /** Palier de décor atteint, de 0 (aucun) à 3. Il suit la meilleure flamme : un décor gagné reste acquis. */
  level: number;
  /** Nombre de jours du prochain palier, ou null quand le dernier est atteint. */
  next: number | null;
  /** Joueurs qui ne se sont pas encore pesés aujourd'hui (0 hors de la battle). */
  missing: number;
}

/**
 * Un jour nourrit la flamme si chaque joueur s'est pesé ce jour-là. Une pesée tardive compte. Si les seuls absents
 * sont en jour off, la flamme est en pause : elle ne monte pas, mais ne s'éteint pas non plus. Une garde ne compte pas :
 * elle sauve la série du joueur, pas la flamme.
 * Seuls les jours de la battle comptent (pas l'échauffement). Tant que la journée en cours n'est pas
 * complète, elle ne casse pas encore la flamme.
 */
export function ringFlame(input: Pick<EngineInput, 'battle' | 'weighIns'>, today: string): RingFlame {
  const { battle, weighIns } = input;
  const players = battle.members.map((m) => m.userId);
  const end = battleEndDate(battle);
  const last = today > end ? end : today;
  const count = players.length ? dayDiff(battle.startDate, last) + 1 : 0;

  const weighed = new Map<string, Set<string>>();
  for (const w of weighIns) {
    if (!weighed.has(w.date)) weighed.set(w.date, new Set());
    weighed.get(w.date)!.add(w.userId);
  }
  const absent = (date: string) => players.filter((p) => !weighed.get(date)?.has(p));
  // Dernière pesée de chacun avant le jour examiné, échauffement compris.
  const lastOf = new Map<string, string>();
  for (const w of weighIns) if (w.date < battle.startDate && w.date > (lastOf.get(w.userId) ?? '')) lastOf.set(w.userId, w.date);

  let days = 0, best = 0;
  for (let i = 0; i < count; i++) {
    const date = addDays(battle.startDate, i);
    const out = absent(date);
    if (out.length === 0) days += 1;
    else if (date !== today && !out.every((p) => isOffDay(lastOf.get(p) ?? null, date))) days = 0;
    for (const p of players) if (!out.includes(p)) lastOf.set(p, date);
    best = Math.max(best, days);
  }

  const live = count > 0 && today <= end;
  const tiers = RULES.FLAME_TIERS;
  const level = tiers.filter((t) => best >= t).length;
  return { days, best, level, next: tiers[level] ?? null, missing: live ? absent(today).length : 0 };
}
