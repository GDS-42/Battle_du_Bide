export type Format = 'duel' | 'tournoi' | 'equipes';

export interface EngineMember {
  userId: string;
  team?: number | null;
}

export interface EngineWeighIn {
  userId: string;
  /** Date locale 'YYYY-MM-DD' (une seule pesée retenue par jour : la première). */
  date: string;
  weight: number;
  /** Pesée faite après l'heure du combat : pas de coup ce soir-là, mais elle compte pour la série et la tendance. */
  late?: boolean;
}

export interface EngineSuper {
  userId: string;
  date: string;
}

/** Séance de sport : `date` est le soir où elle compte (la veille au soir après la cloche → le lendemain). */
export interface EngineSport {
  userId: string;
  date: string;
}

export interface EngineBattle {
  format: Format;
  /** Jour du premier combat (n'importe quel jour de la semaine) ; un round dure 7 jours à partir de là. */
  startDate: string;
  /** Nombre de rounds (semaines). */
  rounds: number;
  members: EngineMember[];
}

/** Coup de pouce d'un joueur, à partir du combat de cette date (le dernier déclaré l'emporte). */
export interface EngineBoost { userId: string; from: string; pct: number }

export interface EngineInput {
  battle: EngineBattle;
  weighIns: EngineWeighIn[];
  supers: EngineSuper[];
  sports?: EngineSport[];
  boosts?: EngineBoost[];
}

/** Ce qu'un joueur charge comme coup un soir donné. */
export interface PlayerAttack {
  /** Pesé à temps pour le combat du soir. */
  weighed: boolean;
  /** Pesé, mais après l'heure du combat : pas de coup, série conservée. */
  late: boolean;
  /** Série (jours de pesée d'affilée) à l'issue de cette journée. */
  combo: number;
  flagged: boolean;
  jab: number;
  crochet: number;
  /** Baisse de tendance qui a provoqué le crochet, en % du poids de départ. */
  crochetPct: number;
  /** Coup de pouce en vigueur ce soir-là, en % ajoutés au crochet (0 = aucun). Déjà compris dans `crochet`. */
  boost: number;
  super: number;
  /** PV apportés par le sport du jour (l'uppercut). Il porte même sans pesée. */
  sport: number;
  total: number;
  /** Pas pesé à temps, mais c'est un jour off : le jab part tout seul et la série est en pause. */
  off: boolean;
  /** Pesé, mais la tendance n'a pas battu le plus bas du round. */
  blocked: boolean;
  gardeUsed: boolean;
}

export interface PlayerDay {
  date: string;
  weight: number | null;
  trend: number | null;
  combo: number;
  garde: number;
  gauge: number;
  /** Jours sans pesée d'affilée, celui-ci compris (0 si pesé, ou avant toute pesée). */
  missed: number;
  attack: PlayerAttack;
}

export interface SideAttack {
  total: number;
  jab: number;
  crochet: number;
  super: number;
  sport: number;
  teamBonus: number;
  members: Record<string, PlayerAttack>;
}

export interface PairingDay {
  a: string;
  b: string;
  /** PV d'une barre pleine dans ce round (la règle a changé en cours de route : voir `hpAt`). */
  hpMax: number;
  hpBefore: { a: number; b: number };
  attacks: { a: SideAttack; b: SideAttack };
  hpAfter: { a: number; b: number };
  /** Côté mis KO ce soir-là. */
  ko: 'a' | 'b' | 'both' | null;
  /** Le duel était déjà terminé (KO un soir précédent, ancienne règle) : pas d'échange. */
  idle: boolean;
  /** Reprise après un K.O. de la veille : les deux camps sont repartis barre pleine avant ce combat. */
  fresh: boolean;
  /** K.O. marqués par chaque camp dans le round, ce combat compris. */
  kos: { a: number; b: number };
  /** Le K.O. de ce soir ne termine pas le round : le duel reprend le lendemain. */
  resumes: boolean;
}

export interface DayFight {
  date: string;
  roundIndex: number;
  dayIndex: number;
  pairings: PairingDay[];
}

export interface RoundPairingResult {
  a: string;
  b: string;
  /** PV d'une barre pleine dans ce round. */
  hpMax: number;
  hp: { a: number; b: number };
  winner: string | null;
  /** Il y a eu au moins un K.O. dans le round. */
  ko: boolean;
  /** Date du dernier K.O. du round. */
  koDate: string | null;
  /** K.O. marqués par chaque camp dans le round. */
  kos: { a: number; b: number };
  /** Un K.O. vient de tomber et le duel reprend au prochain combat (pas encore joué). */
  resuming: boolean;
  weighIns: { a: number; b: number };
  damage: { a: number; b: number };
  complete: boolean;
}

export interface RoundResult {
  index: number;
  startDate: string;
  endDate: string;
  pairings: RoundPairingResult[];
}

export interface Standing {
  sideId: string;
  wins: number;
  losses: number;
  draws: number;
  kos: number;
  damageDealt: number;
  damageTaken: number;
}

export interface PlayerSummary {
  userId: string;
  startWeight: number | null;
  trend: number | null;
  lastWeight: number | null;
  /** Perte de tendance en % du poids de départ (positif = perte). */
  lossPct: number;
  combo: number;
  bestCombo: number;
  garde: number;
  gauge: number;
  weighIns: number;
  supers: number;
  damage: number;
  series: { date: string; weight: number | null; trend: number | null }[];
}

export interface Side {
  id: string;
  members: string[];
  isBoss: boolean;
}

export interface BattleState {
  sides: Side[];
  days: DayFight[];
  rounds: RoundResult[];
  standings: Standing[];
  players: Record<string, PlayerSummary>;
  /** Dernière date simulée. */
  until: string | null;
  finished: boolean;
  champion: string | null;
}
