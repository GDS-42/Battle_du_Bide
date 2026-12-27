// Barème du jeu (voir docs/01-concept.md §5). Valeurs de départ, à calibrer avec l'usage.
import { dayDiff } from '../time';

export const RULES = {
  /** Points de vie de chaque camp au début d'un round, et à chaque reprise après un K.O. (voir `hpAt`). */
  HP: 150,
  /** Barres d'avant BALANCE_FROM : elles se vidaient en quelques soirs dès que l'adversaire perdait vite. */
  HP_BEFORE: 100,
  /**
   * Barres de HP PV pour les rounds qui commencent à partir de cette date. Un round déjà commencé se termine avec ses
   * barres du début, et les combats passés ne bougent pas. Les coups, eux, n'ont pas changé : perdre du poids frappe
   * toujours aussi fort, mais un K.O. récompense une très grosse semaine au lieu de tomber tous les quatre soirs.
   */
  BALANCE_FROM: '2026-12-29',
  /**
   * K.O. : à partir des combats de cette date, le duel reprend dès le lendemain soir (tout le monde à HP) et le K.O.
   * compte un point dans le round. Avant, un K.O. terminait le round. Les soirées antérieures gardent l'ancien calcul :
   * le moteur recalcule toute la battle à chaque fois, cette date est ce qui empêche de réécrire le passé.
   */
  KO_REVIVE_FROM: '2026-11-17',
  /** Coefficient de la moyenne mobile pondérée (tendance). */
  ALPHA: 0.2,
  /** Jab selon le combo : moins de 7 jours, 7 à 20 jours, 21 jours et plus. */
  JAB: [4, 5, 6] as const,
  COMBO_TIER_1: 7,
  COMBO_TIER_2: 21,
  /** Dégâts du crochet pour 1 % de baisse de tendance (5 PV par 0,1 %). */
  CROCHET_PER_PCT: 50,
  /** Super : dégâts, crans nécessaires. */
  SUPER_DAMAGE: 15,
  SUPER_MAX: 7,
  /** Gardes (jokers) : une tous les 7 jours de combo, 2 au maximum. */
  GARDE_EVERY: 7,
  GARDE_MAX: 2,
  /**
   * Jours off : on peut sauter jusqu'à OFF_MAX pesées d'affilée sans rien perdre. Le jab part tout seul, la série et la
   * flamme sont en pause, et la tendance rattrape le trou à la pesée suivante. Au-delà : pas de coup, et une garde
   * sauve la série s'il en reste une. Comme KO_REVIVE_FROM, OFF_FROM empêche de réécrire les soirées déjà jouées.
   */
  OFF_MAX: 2,
  OFF_FROM: '2026-12-29',
  /** Sport : PV ajoutés au coup du soir par séance déclarée (une par jour). */
  SPORT_DAMAGE: 3,
  /**
   * Coup de pouce : % ajoutés au crochet, selon l'âge et ce que l'on bouge dans la journée, hors sport. À effort égal, le
   * poids descend moins vite quand on dépense moins. Un bonus, jamais une pénalité ; facultatif et privé (voir lib/boost.ts).
   * La taille n'y est pas : tous les coups sont déjà en % du poids de départ.
   */
  BOOST_AGE: { moins40: 0, de40a59: 5, plus60: 10 },
  BOOST_DAY: { bouge: 0, debout: 5, assis: 10 },
  /** Variation quotidienne au-delà de laquelle une pesée est « à confirmer ». */
  ANOMALY: 0.02,
  /** Tolérance de confirmation d'une pesée signalée. */
  CONFIRM: 0.01,
  /**
   * Boss « Le Bide » (nombre impair de camps) : il frappe comme la moyenne des autres combattants du soir,
   * avec ce minimum (un jab de base), pour qu'une absence soit toujours punie.
   */
  BOSS_MIN: 4,
  /** Équipes : bonus si tous les membres se sont pesés le même jour (un jour off compte comme présent). */
  TEAM_BONUS: 2,
  /** Défense de ceinture : écart de tendance toléré et pesées minimales sur 7 jours. */
  BELT_TOLERANCE: 0.01,
  BELT_MIN_WEIGHINS: 5,
  /** Flamme du ring : jours où tous les joueurs se sont pesés, sans vrai absent entre deux. À chaque palier, le décor du ring s'embellit. */
  FLAME_TIERS: [7, 14, 30] as const
} as const;

export const BOSS_ID = 'boss';
export const BOSS_NAME = 'Le Bide';

/** PV de départ d'un round, selon sa date de début. */
export const hpAt = (roundStart: string): number => (roundStart >= RULES.BALANCE_FROM ? RULES.HP : RULES.HP_BEFORE);

/**
 * Un jour sans pesée est-il « off », donc sans conséquence ? Oui si la dernière pesée remonte à OFF_MAX jours au plus
 * (hier : 1er jour off ; avant-hier : 2e). Une seule règle pour tout le jeu : coup du soir, séries, flamme, gants dorés.
 */
export function isOffDay(lastWeighIn: string | null, date: string): boolean {
  return lastWeighIn !== null && date >= RULES.OFF_FROM && dayDiff(lastWeighIn, date) <= RULES.OFF_MAX;
}
