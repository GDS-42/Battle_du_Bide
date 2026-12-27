// Moteur de battle : fonction pure et déterministe.
// À partir des pesées et des supers déclenchés, recalcule toute la battle jour par jour.
import { addDays, dayDiff } from '../time';
import { BOSS_ID, hpAt, isOffDay, RULES } from './rules';
import type {
  BattleState, DayFight, EngineBattle, EngineInput, EngineWeighIn, PairingDay, PlayerAttack,
  PlayerDay, PlayerSummary, RoundPairingResult, RoundResult, Side, SideAttack, Standing
} from './types';

const r1 = (n: number) => Math.round(n * 10) / 10;

export function battleEndDate(b: Pick<EngineBattle, 'startDate' | 'rounds'>): string {
  return addDays(b.startDate, b.rounds * 7 - 1);
}

export function buildSides(b: EngineBattle): Side[] {
  let sides: Side[];
  if (b.format === 'equipes') {
    const teams = new Map<number, string[]>();
    for (const m of b.members) {
      const t = m.team ?? 1;
      if (!teams.has(t)) teams.set(t, []);
      teams.get(t)!.push(m.userId);
    }
    sides = [...teams.keys()].sort((x, y) => x - y).map((t) => ({ id: `team-${t}`, members: teams.get(t)!, isBoss: false }));
  } else {
    sides = b.members.map((m) => ({ id: m.userId, members: [m.userId], isBoss: false }));
  }
  if (sides.length === 1 || (sides.length > 2 && sides.length % 2 === 1)) {
    sides.push({ id: BOSS_ID, members: [], isBoss: true });
  }
  return sides;
}

/** Appariements d'un round (méthode du cercle : chacun rencontre tout le monde avant de recommencer). */
export function roundPairings(ids: string[], roundIndex: number): [string, string][] {
  const n = ids.length;
  if (n < 2) return [];
  if (n === 2) return [[ids[0], ids[1]]];
  const rest = ids.slice(1);
  const turns = roundIndex % (n - 1);
  for (let i = 0; i < turns; i++) rest.unshift(rest.pop()!);
  const line = [ids[0], ...rest];
  const pairs: [string, string][] = [];
  for (let i = 0; i < n / 2; i++) pairs.push([line[i], line[n - 1 - i]]);
  return pairs;
}

/**
 * Pour un joueur, à une date donnée : ses adversaires du round (les membres du camp d'en face)
 * et ses coéquipiers. Vide contre Le Bide ou hors battle.
 */
export function rivalsOn(b: EngineBattle, userId: string, date: string): { opponents: string[]; mates: string[] } {
  const none = { opponents: [], mates: [] };
  if (date < b.startDate || date > battleEndDate(b)) return none;
  const sides = buildSides(b);
  const mine = sides.find((s) => s.members.includes(userId));
  if (!mine) return none;
  const pair = roundPairings(sides.map((s) => s.id), Math.floor(dayDiff(b.startDate, date) / 7)).find(([x, y]) => x === mine.id || y === mine.id);
  const other = pair ? sides.find((s) => s.id === (pair[0] === mine.id ? pair[1] : pair[0])) : undefined;
  return { opponents: other ? [...other.members] : [], mates: mine.members.filter((u) => u !== userId) };
}

function emptyAttack(): PlayerAttack {
  return { weighed: false, late: false, combo: 0, flagged: false, jab: 0, crochet: 0, crochetPct: 0, boost: 0, super: 0, sport: 0, total: 0, off: false, blocked: false, gardeUsed: false };
}

/** Une pesée par jour : la première. */
export function firstPerDay(weighIns: EngineWeighIn[]): Map<string, number> {
  const m = new Map<string, number>();
  for (const w of weighIns) if (!m.has(w.date)) m.set(w.date, w.weight);
  return m;
}

export interface PlayerSim {
  startWeight: number | null;
  days: PlayerDay[];
  bestCombo: number;
  supers: number;
}

/** Simule un joueur du jour de départ jusqu'à `until` (inclus). */
export function simulatePlayer(
  userId: string,
  input: Pick<EngineInput, 'weighIns' | 'supers' | 'sports' | 'boosts'>,
  startDate: string,
  until: string
): PlayerSim {
  const mine = input.weighIns.filter((w) => w.userId === userId).sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
  const byDay = firstPerDay(mine);
  // Pesées faites après l'heure du combat : elles comptent pour la série et la tendance, pas pour le coup du soir.
  const lateDays = new Set(mine.filter((w) => w.late).map((w) => w.date));
  const supers = new Set(input.supers.filter((s) => s.userId === userId).map((s) => s.date));

  const sports = new Map<string, number>();
  for (const s of input.sports ?? []) if (s.userId === userId) sports.set(s.date, (sports.get(s.date) ?? 0) + 1);

  const boosts = (input.boosts ?? []).filter((x) => x.userId === userId);
  const boostOn = (d: string) => boosts.reduce((pct, x) => (x.from <= d ? x.pct : pct), 0);

  const warmDays = [...byDay.entries()].filter(([d]) => d < startDate);
  const warm = warmDays.map(([, w]) => w);
  const last3 = warm.slice(-3);
  let startWeight: number | null = last3.length ? last3.reduce((s, x) => s + x, 0) / last3.length : null;
  let trend: number | null = startWeight;
  let lastAccepted: number | null = warm.length ? warm[warm.length - 1] : null;
  let pending: number | null = null;
  let lastWeighIn: string | null = warmDays.length ? warmDays[warmDays.length - 1][0] : null;
  const jabFor = (c: number) => (c >= RULES.COMBO_TIER_2 ? RULES.JAB[2] : c >= RULES.COMBO_TIER_1 ? RULES.JAB[1] : RULES.JAB[0]);
  let combo = 0, garde = 0, gauge = 0, bestCombo = 0, supersUsed = 0;
  let roundLow: number | null = null;
  const days: PlayerDay[] = [];

  const total = dayDiff(startDate, until);
  for (let i = 0; i <= total; i++) {
    const d = addDays(startDate, i);
    if (i % 7 === 0) roundLow = trend;
    const w = byDay.get(d);
    const att = emptyAttack();
    att.sport = RULES.SPORT_DAMAGE * (sports.get(d) ?? 0);
    att.boost = boostOn(d);
    const late = lateDays.has(d);
    // Jour off : pas de pesée à l'heure du combat, mais la dernière est récente. Le jab part tout seul. Une pesée tardive
    // n'y change rien : le combat est déjà révélé, il doit rester tel quel.
    if ((w === undefined || late) && isOffDay(lastWeighIn, d)) {
      att.off = true;
      att.jab = jabFor(combo);
    }
    if (w !== undefined) {
      att.weighed = !late;
      att.late = late;
      let accepted: boolean;
      if (startWeight === null || trend === null) {
        startWeight = w; trend = w; lastAccepted = w; roundLow = roundLow ?? w; accepted = true;
      } else {
        const ref = lastAccepted ?? trend;
        if (Math.abs(w - ref) / ref <= RULES.ANOMALY) accepted = true;
        else if (pending !== null && Math.abs(w - pending) / pending <= RULES.CONFIRM) accepted = true;
        else { accepted = false; pending = w; }
        if (accepted) {
          // Jours off : la tendance rattrape le trou, comme si le poids avait suivi une ligne droite entre les deux pesées.
          // Sans cela, elle prendrait un jour de retard par pesée sautée, et le crochet avec elle.
          const gap = lastWeighIn !== null && d >= RULES.OFF_FROM ? Math.min(RULES.OFF_MAX, dayDiff(lastWeighIn, d) - 1) : 0;
          for (let g = 1; g <= gap; g++) trend = trend + RULES.ALPHA * (ref + ((w - ref) * g) / (gap + 1) - trend);
          trend = trend + RULES.ALPHA * (w - trend);
          lastAccepted = w;
          pending = null;
        }
      }
      att.flagged = !accepted;
      combo += 1;
      bestCombo = Math.max(bestCombo, combo);
      if (combo % RULES.GARDE_EVERY === 0 && garde < RULES.GARDE_MAX) garde += 1;
      gauge = Math.min(RULES.SUPER_MAX, gauge + 1);
      // Une pesée tardive ne frappe pas : le plus bas du round ne bouge pas, le crochet attendra la prochaine pesée à l'heure.
      if (!late) {
        att.jab = jabFor(combo);
        if (accepted && roundLow !== null && trend < roundLow - 1e-9) {
          const pct = ((roundLow - trend) / startWeight) * 100;
          att.crochetPct = Math.round(pct * 100) / 100;
          att.crochet = r1(RULES.CROCHET_PER_PCT * pct * (1 + att.boost / 100));
          roundLow = trend;
        } else {
          att.blocked = true;
        }
        if (supers.has(d) && gauge >= RULES.SUPER_MAX) {
          att.super = RULES.SUPER_DAMAGE;
          gauge = 0;
          supersUsed += 1;
        }
      }
      lastWeighIn = d;
    } else if (att.off) {
      // rien ne bouge : ni la série, ni les gardes, ni la jauge
    } else if (combo > 0 && garde > 0) {
      garde -= 1;
      att.gardeUsed = true;
    } else {
      combo = 0;
    }
    att.combo = combo;
    att.total = r1(att.jab + att.crochet + att.super + att.sport);
    days.push({
      date: d, weight: w ?? null, trend: trend === null ? null : Math.round(trend * 100) / 100, combo, garde, gauge,
      missed: lastWeighIn === null ? 0 : dayDiff(lastWeighIn, d), attack: att
    });
  }
  return { startWeight, days, bestCombo, supers: supersUsed };
}

/** Le Bide frappe comme la moyenne des autres vrais camps du soir (sans compter son adversaire), au moins BOSS_MIN. */
function bossAttack(others: SideAttack[]): SideAttack {
  const mean = others.length ? others.reduce((s, a) => s + a.total, 0) / others.length : 0;
  const total = r1(Math.max(RULES.BOSS_MIN, mean));
  return { total, jab: total, crochet: 0, super: 0, sport: 0, teamBonus: 0, members: {} };
}

function sideAttack(side: Side, dayIdx: number, sims: Map<string, PlayerSim>, format: EngineBattle['format']): SideAttack {
  const members: Record<string, PlayerAttack> = {};
  let sum = 0, jab = 0, crochet = 0, sup = 0, sport = 0, allPresent = side.members.length > 0;
  for (const uid of side.members) {
    const a = sims.get(uid)?.days[dayIdx]?.attack ?? emptyAttack();
    members[uid] = a;
    sum += a.total; jab += a.jab; crochet += a.crochet; sup += a.super; sport += a.sport;
    if (!a.weighed && !a.off) allPresent = false;
  }
  const n = Math.max(1, side.members.length);
  const teamBonus = format === 'equipes' && side.members.length > 1 && allPresent ? RULES.TEAM_BONUS : 0;
  return { total: r1(sum / n + teamBonus), jab: r1(jab / n), crochet: r1(crochet / n), super: r1(sup / n), sport: r1(sport / n), teamBonus, members };
}

function sideWeighIns(side: Side, dayIdx: number, sims: Map<string, PlayerSim>): number {
  return side.members.reduce((s, uid) => s + (sims.get(uid)?.days[dayIdx]?.attack.weighed ? 1 : 0), 0);
}

/** Simule toute la battle jusqu'à `until` inclus (en pratique : la dernière soirée révélée). */
export function simulateBattle(input: EngineInput, until: string | null): BattleState {
  const b = input.battle;
  const sides = buildSides(b);
  const end = battleEndDate(b);
  const last = until === null || until < b.startDate ? null : (until > end ? end : until);

  const sims = new Map<string, PlayerSim>();
  const players: Record<string, PlayerSummary> = {};
  for (const m of b.members) {
    const sim = simulatePlayer(m.userId, input, b.startDate, last ?? addDays(b.startDate, -1));
    sims.set(m.userId, sim);
    const lastDay = sim.days[sim.days.length - 1];
    const trend = lastDay?.trend ?? sim.startWeight;
    const weighs = sim.days.filter((d) => d.attack.weighed);
    players[m.userId] = {
      userId: m.userId,
      startWeight: sim.startWeight,
      trend,
      lastWeight: weighs.length ? weighs[weighs.length - 1].weight : null,
      lossPct: sim.startWeight && trend ? Math.round(((sim.startWeight - trend) / sim.startWeight) * 10000) / 100 : 0,
      combo: lastDay?.combo ?? 0,
      bestCombo: sim.bestCombo,
      garde: lastDay?.garde ?? 0,
      gauge: lastDay?.gauge ?? 0,
      weighIns: weighs.length,
      supers: sim.supers,
      damage: r1(sim.days.reduce((s, d) => s + d.attack.total, 0)),
      series: sim.days.map((d) => ({ date: d.date, weight: d.weight, trend: d.trend }))
    };
  }

  const days: DayFight[] = [];
  const rounds: RoundResult[] = [];
  const ids = sides.map((s) => s.id);
  const sideById = new Map(sides.map((s) => [s.id, s]));

  if (last !== null) {
    for (let r = 0; r < b.rounds; r++) {
      const rStart = addDays(b.startDate, r * 7);
      if (rStart > last) break;
      const rEnd = addDays(rStart, 6);
      const hpMax = hpAt(rStart);
      // `done` : un K.O. vient de tomber, le duel est arrêté (jusqu'à la reprise du lendemain, ou pour de bon avec l'ancienne règle).
      // `kA`/`kB` : K.O. marqués par chaque camp dans le round. `winner` : vainqueur du dernier K.O.
      const pairs = roundPairings(ids, r).map(([a, c]) => ({
        a, b: c, hpA: hpMax, hpB: hpMax, done: false, ko: false, koDate: null as string | null,
        winner: null as string | null, kA: 0, kB: 0, wA: 0, wB: 0, dA: 0, dB: 0, played: 0
      }));
      for (let i = 0; i < 7; i++) {
        const d = addDays(rStart, i);
        if (d > last) break;
        const dayIdx = r * 7 + i;
        const fight: DayFight = { date: d, roundIndex: r, dayIndex: i, pairings: [] };
        // Les coups des vrais camps d'abord : celui du boss en dépend.
        const real = new Map(sides.filter((s) => !s.isBoss).map((s) => [s.id, sideAttack(s, dayIdx, sims, b.format)]));
        const attackOf = (side: Side, opponent: Side): SideAttack =>
          side.isBoss ? bossAttack([...real].filter(([sid]) => sid !== opponent.id).map(([, a]) => a)) : real.get(side.id)!;
        for (const p of pairs) {
          const sa = sideById.get(p.a)!, sb = sideById.get(p.b)!;
          const attA = attackOf(sa, sb);
          const attB = attackOf(sb, sa);
          // Reprise : K.O. un soir précédent, et le combat de ce soir relève de la nouvelle règle. Tout le monde repart barre pleine.
          const fresh = p.done && d >= RULES.KO_REVIVE_FROM;
          if (fresh) { p.hpA = hpMax; p.hpB = hpMax; p.done = false; }
          const before = { a: p.hpA, b: p.hpB };
          let ko: PairingDay['ko'] = null;
          let resumes = false;
          if (!p.done) {
            p.hpA = r1(p.hpA - attB.total);
            p.hpB = r1(p.hpB - attA.total);
            p.wA += sideWeighIns(sa, dayIdx, sims);
            p.wB += sideWeighIns(sb, dayIdx, sims);
            p.dA = r1(p.dA + attA.total);
            p.dB = r1(p.dB + attB.total);
            p.played += 1;
            if (p.hpA <= 0 || p.hpB <= 0) {
              ko = p.hpA <= 0 && p.hpB <= 0 ? 'both' : p.hpA <= 0 ? 'a' : 'b';
              p.done = true; p.ko = true; p.koDate = d;
              // Le K.O. va au camp à qui il reste le plus de PV ; double K.O. à PV égaux : à celui qui a frappé le plus fort, sinon à personne.
              p.winner = null;
              if (p.hpA !== p.hpB) p.winner = p.hpA > p.hpB ? p.a : p.b;
              else if (attA.total !== attB.total) p.winner = attA.total > attB.total ? p.a : p.b;
              if (p.winner === p.a) p.kA += 1; else if (p.winner === p.b) p.kB += 1;
              resumes = i < 6 && addDays(d, 1) >= RULES.KO_REVIVE_FROM;
            }
          }
          fight.pairings.push({
            a: p.a, b: p.b, hpMax, hpBefore: before, attacks: { a: attA, b: attB },
            hpAfter: { a: p.hpA, b: p.hpB }, ko, idle: before.a === p.hpA && before.b === p.hpB && p.done && ko === null,
            fresh, kos: { a: p.kA, b: p.kB }, resumes
          });
        }
        days.push(fight);
      }
      const allPlayed = rEnd <= last;
      rounds.push({
        index: r, startDate: rStart, endDate: rEnd,
        pairings: pairs.map((p): RoundPairingResult => {
          // Duel arrêté par un K.O. : il reprend au premier combat du round qui relève de la nouvelle règle (pas encore
          // joué, sinon `done` serait retombé). S'il n'en reste aucun, le K.O. a clos le round : 7e soir, ou ancienne règle.
          const next = p.done && p.koDate ? addDays(p.koDate, 1) : null;
          const resumeOn = next === null ? null : next >= RULES.KO_REVIVE_FROM ? next : RULES.KO_REVIVE_FROM;
          const resuming = resumeOn !== null && resumeOn <= rEnd;
          const complete = allPlayed || (p.done && !resuming);
          let winner: string | null = null;
          if (p.done && !resuming && p.koDate! < RULES.KO_REVIVE_FROM) {
            // Ancienne règle (K.O. d'avant la bascule, jamais repris) : le K.O. donne le round, sans autre départage.
            winner = p.winner;
          } else if (complete) {
            // Le plus de K.O., puis le plus de PV, puis le plus de jours de pesée.
            if (p.kA !== p.kB) winner = p.kA > p.kB ? p.a : p.b;
            else if (p.hpA !== p.hpB) winner = p.hpA > p.hpB ? p.a : p.b;
            else if (p.wA !== p.wB) winner = p.wA > p.wB ? p.a : p.b;
          }
          return {
            a: p.a, b: p.b, hpMax, hp: { a: p.hpA, b: p.hpB }, winner,
            ko: p.ko, koDate: p.koDate, kos: { a: p.kA, b: p.kB }, resuming,
            weighIns: { a: p.wA, b: p.wB }, damage: { a: p.dA, b: p.dB }, complete
          };
        })
      });
    }
  }

  const st = new Map<string, Standing>();
  for (const s of sides) if (!s.isBoss) st.set(s.id, { sideId: s.id, wins: 0, losses: 0, draws: 0, kos: 0, damageDealt: 0, damageTaken: 0 });
  for (const r of rounds) {
    for (const p of r.pairings) {
      const A = st.get(p.a), B = st.get(p.b);
      if (A) { A.damageDealt = r1(A.damageDealt + p.damage.a); A.damageTaken = r1(A.damageTaken + p.damage.b); A.kos += p.kos.a; }
      if (B) { B.damageDealt = r1(B.damageDealt + p.damage.b); B.damageTaken = r1(B.damageTaken + p.damage.a); B.kos += p.kos.b; }
      if (!p.complete) continue;
      if (p.winner === null) { if (A) A.draws++; if (B) B.draws++; continue; }
      const W = st.get(p.winner), L = st.get(p.winner === p.a ? p.b : p.a);
      if (W) W.wins++;
      if (L) L.losses++;
    }
  }
  const standings = [...st.values()].sort((x, y) => y.wins - x.wins || y.damageDealt - x.damageDealt);
  const finished = last !== null && last >= end;
  let champion: string | null = null;
  if (finished && standings.length) {
    const [s1, s2] = standings;
    if (!s2 || s1.wins > s2.wins || (s1.wins === s2.wins && s1.damageDealt > s2.damageDealt)) champion = s1.sideId;
  }
  return { sides, days, rounds, standings, players, until: last, finished, champion };
}

/** Coup chargé d'un joueur pour un jour donné (aperçu immédiat après la pesée). */
export function playerDayPreview(input: EngineInput, userId: string, date: string): PlayerDay | null {
  if (date < input.battle.startDate) return null;
  const end = battleEndDate(input.battle);
  if (date > end) return null;
  const sim = simulatePlayer(userId, input, input.battle.startDate, date);
  return sim.days[sim.days.length - 1] ?? null;
}

/**
 * Défense de ceinture : le champion la garde tant que sa tendance reste à ±1 % de son niveau
 * de fin de battle et qu'il continue à se peser (5 jours sur 7).
 */
export function beltHeld(userId: string, input: EngineInput, today: string): boolean {
  const end = battleEndDate(input.battle);
  if (today <= end) return true;
  const sim = simulatePlayer(userId, input, input.battle.startDate, today);
  const endIdx = dayDiff(input.battle.startDate, end);
  const endTrend = sim.days[endIdx]?.trend;
  const nowTrend = sim.days[sim.days.length - 1]?.trend;
  if (!endTrend || !nowTrend) return false;
  if (Math.abs(nowTrend - endTrend) / endTrend > RULES.BELT_TOLERANCE) return false;
  const since = dayDiff(end, today);
  const window = Math.min(7, since);
  const recent = sim.days.slice(-window).filter((d) => d.attack.weighed).length;
  const required = Math.min(RULES.BELT_MIN_WEIGHINS, Math.max(0, window - 2));
  return recent >= required;
}
