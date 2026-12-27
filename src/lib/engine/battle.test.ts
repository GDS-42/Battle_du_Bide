import { describe, expect, it } from 'vitest';
import { battleEndDate, beltHeld, buildSides, playerDayPreview, rivalsOn, roundPairings, simulateBattle, simulatePlayer } from './battle';
import { commentary, commentaryParts } from './commentary';
import { RULES } from './rules';
import { settleStakes } from './stakes';
import { bmi, kFromBmi, stageIndex } from './silhouette';
import type { EngineInput, EngineWeighIn } from './types';
import { addDays } from '../time';

const START = '2026-11-16'; // un lundi

/** Génère une pesée par jour entre deux dates, poids linéaire. */
function series(userId: string, from: string, days: number, w0: number, perDay: number, skip: number[] = []): EngineWeighIn[] {
  const out: EngineWeighIn[] = [];
  for (let i = 0; i < days; i++) {
    if (skip.includes(i)) continue;
    out.push({ userId, date: addDays(from, i), weight: Math.round((w0 + perDay * i) * 10) / 10 });
  }
  return out;
}

function duel(weighIns: EngineWeighIn[], supers: { userId: string; date: string }[] = [], rounds = 2): EngineInput {
  return { battle: { format: 'duel', startDate: START, rounds, members: [{ userId: 'marc' }, { userId: 'julie' }] }, weighIns, supers };
}

describe('joueur : tendance, jab, crochet', () => {
  it("prend la moyenne des 3 dernières pesées d'échauffement comme poids de départ", () => {
    const w = [
      { userId: 'm', date: addDays(START, -5), weight: 101 },
      { userId: 'm', date: addDays(START, -3), weight: 99 },
      { userId: 'm', date: addDays(START, -2), weight: 98 },
      { userId: 'm', date: addDays(START, -1), weight: 97 }
    ];
    const sim = simulatePlayer('m', { weighIns: w, supers: [] }, START, START);
    expect(sim.startWeight).toBeCloseTo(98, 5);
  });

  it('sans échauffement, la première pesée fixe le départ et ne donne pas de crochet', () => {
    const sim = simulatePlayer('m', { weighIns: [{ userId: 'm', date: START, weight: 90 }], supers: [] }, START, START);
    expect(sim.startWeight).toBe(90);
    expect(sim.days[0].attack).toMatchObject({ weighed: true, jab: 4, crochet: 0, blocked: true, total: 4 });
  });

  it('jab de 4, puis 5 à 7 jours de combo, puis 6 à 21 jours', () => {
    const sim = simulatePlayer('m', { weighIns: series('m', START, 21, 90, 0), supers: [] }, START, addDays(START, 20));
    expect(sim.days[0].attack.jab).toBe(4);
    expect(sim.days[5].attack.jab).toBe(4);
    expect(sim.days[6].attack.jab).toBe(5);
    expect(sim.days[19].attack.jab).toBe(5);
    expect(sim.days[20].attack.jab).toBe(6);
  });

  it('le crochet vaut 50 PV par % de baisse de tendance sous le plus bas du round', () => {
    const w = [{ userId: 'm', date: addDays(START, -1), weight: 100 }, { userId: 'm', date: START, weight: 99 }];
    const sim = simulatePlayer('m', { weighIns: w, supers: [] }, START, START);
    // tendance : 100 + 0,2 × (99 − 100) = 99,8 → baisse de 0,2 % du départ (100) → 10 PV
    expect(sim.days[0].trend).toBeCloseTo(99.8, 5);
    expect(sim.days[0].attack.crochetPct).toBeCloseTo(0.2, 5);
    expect(sim.days[0].attack.crochet).toBeCloseTo(10, 5);
    expect(sim.days[0].attack.total).toBeCloseTo(14, 5);
  });

  it('une tendance qui remonte bloque le crochet sans pénalité', () => {
    const w = [{ userId: 'm', date: addDays(START, -1), weight: 100 }, { userId: 'm', date: START, weight: 101 }];
    const sim = simulatePlayer('m', { weighIns: w, supers: [] }, START, START);
    expect(sim.days[0].attack).toMatchObject({ crochet: 0, blocked: true, total: 4 });
  });

  it('le plus bas de référence repart de la tendance du lundi (nouveau départ)', () => {
    // semaine 1 : baisse ; semaine 2 : on repart du niveau du lundi, pas du plus bas absolu
    const w = [{ userId: 'm', date: addDays(START, -1), weight: 100 }, ...series('m', START, 14, 99, -0.1)];
    const sim = simulatePlayer('m', { weighIns: w, supers: [] }, START, addDays(START, 13));
    expect(sim.days[7].attack.crochet).toBeGreaterThan(0);
  });
});

describe('combo, gardes et super', () => {
  it('gagne une garde tous les 7 jours et la consomme un jour raté', () => {
    const w = series('m', START, 10, 90, 0, [7]);
    const sim = simulatePlayer('m', { weighIns: w, supers: [] }, START, addDays(START, 9));
    expect(sim.days[6].garde).toBe(1);
    expect(sim.days[7].attack.gardeUsed).toBe(true);
    expect(sim.days[7].combo).toBe(7);
    expect(sim.days[8].combo).toBe(8);
  });

  it('sans garde, un jour raté remet le combo à zéro', () => {
    const w = series('m', START, 5, 90, 0, [2]);
    const sim = simulatePlayer('m', { weighIns: w, supers: [] }, START, addDays(START, 4));
    expect(sim.days[2].combo).toBe(0);
    expect(sim.days[3].combo).toBe(1);
  });

  it('le super ajoute 15 PV quand la jauge est pleine, puis la vide', () => {
    const w = series('m', START, 9, 90, 0);
    const sim = simulatePlayer('m', { weighIns: w, supers: [{ userId: 'm', date: addDays(START, 2) }, { userId: 'm', date: addDays(START, 7) }] }, START, addDays(START, 8));
    expect(sim.days[2].attack.super).toBe(0); // jauge pas encore pleine
    expect(sim.days[6].gauge).toBe(RULES.SUPER_MAX);
    expect(sim.days[7].attack.super).toBe(15);
    expect(sim.days[7].gauge).toBe(0);
    expect(sim.supers).toBe(1);
  });
});

describe('anti-triche', () => {
  it('une variation de plus de 2 % est signalée et ignorée par la tendance, puis confirmée', () => {
    const w = [
      { userId: 'm', date: addDays(START, -1), weight: 100 },
      { userId: 'm', date: START, weight: 95 },
      { userId: 'm', date: addDays(START, 1), weight: 95.2 }
    ];
    const sim = simulatePlayer('m', { weighIns: w, supers: [] }, START, addDays(START, 1));
    expect(sim.days[0].attack.flagged).toBe(true);
    expect(sim.days[0].trend).toBe(100);
    expect(sim.days[0].attack.crochet).toBe(0);
    expect(sim.days[1].attack.flagged).toBe(false);
    expect(sim.days[1].trend).toBeLessThan(100);
  });
});

describe('duel', () => {
  it('remet les PV à 100 chaque lundi et désigne le vainqueur du round aux PV', () => {
    const w = [
      ...series('marc', addDays(START, -1), 15, 100, -0.15),
      ...series('julie', addDays(START, -1), 15, 70, 0)
    ];
    const s = simulateBattle(duel(w), addDays(START, 13));
    expect(s.rounds).toHaveLength(2);
    expect(s.rounds[0].pairings[0].winner).toBe('marc');
    const mondayRound2 = s.days.find((d) => d.date === addDays(START, 7))!;
    expect(mondayRound2.pairings[0].hpBefore).toEqual({ a: 100, b: 100 });
    expect(s.finished).toBe(true);
    expect(s.champion).toBe('marc');
    expect(s.standings[0]).toMatchObject({ sideId: 'marc', wins: 2, losses: 0 });
  });

  it('égalité parfaite : départage aux pesées, sinon match nul', () => {
    const w = [...series('marc', START, 7, 90, 0), ...series('julie', START, 7, 70, 0, [3])];
    // julie rate un jour sans garde : moins de pesées, mais elle a aussi moins de PV infligés
    const s = simulateBattle(duel(w, [], 1), addDays(START, 6));
    expect(s.rounds[0].pairings[0].winner).toBe('marc');
    const w2 = [...series('marc', START, 7, 90, 0), ...series('julie', START, 7, 70, 0)];
    const s2 = simulateBattle(duel(w2, [], 1), addDays(START, 6));
    expect(s2.rounds[0].pairings[0].winner).toBeNull();
    expect(s2.champion).toBeNull();
  });

  it('ancienne règle (soirées d’avant la bascule) : un K.O. arrête le round pour ce duel', () => {
    const OLD = '2026-10-05'; // un lundi, bien avant RULES.KO_REVIVE_FROM
    const w = [
      { userId: 'marc', date: addDays(OLD, -1), weight: 100 },
      ...series('marc', OLD, 7, 99, -0.6),
      ...series('julie', OLD, 7, 70, 0)
    ];
    const input: EngineInput = { ...duel(w, [], 1), battle: { ...duel(w, [], 1).battle, startDate: OLD } };
    const s = simulateBattle(input, addDays(OLD, 6));
    const r = s.rounds[0].pairings[0];
    expect(r).toMatchObject({ ko: true, winner: 'marc', complete: true, resuming: false, kos: { a: 1, b: 0 } });
    const koDay = s.days.find((d) => d.date === r.koDate)!;
    expect(koDay.pairings[0]).toMatchObject({ ko: 'b', resumes: false });
    const after = s.days.filter((d) => d.date > r.koDate!);
    expect(after.length).toBeGreaterThan(0);
    for (const d of after) {
      expect(d.pairings[0].hpAfter).toEqual(d.pairings[0].hpBefore);
      expect(d.pairings[0]).toMatchObject({ idle: true, fresh: false });
    }
    // Le round est acquis dès le soir du K.O., sans attendre le 7e soir.
    expect(simulateBattle(input, r.koDate!).rounds[0].pairings[0]).toMatchObject({ complete: true, winner: 'marc' });
    expect(s.standings[0]).toMatchObject({ sideId: 'marc', wins: 1, kos: 1 });
  });

  it('rien n’est simulé avant le premier lundi', () => {
    const s = simulateBattle(duel([]), addDays(START, -1));
    expect(s.days).toHaveLength(0);
    expect(s.until).toBeNull();
  });

  it("l'aperçu du coup chargé ne dépend que de ses propres pesées", () => {
    const input = duel([{ userId: 'marc', date: addDays(START, -1), weight: 100 }, { userId: 'marc', date: START, weight: 99 }]);
    const p = playerDayPreview(input, 'marc', START)!;
    expect(p.attack.total).toBeCloseTo(14, 5);
  });
});

describe('tournoi et équipes', () => {
  it('appariements : chacun rencontre tout le monde en n − 1 rounds', () => {
    const ids = ['a', 'b', 'c', 'd'];
    const seen = new Set<string>();
    for (let r = 0; r < 3; r++) for (const [x, y] of roundPairings(ids, r)) seen.add([x, y].sort().join('-'));
    expect(seen.size).toBe(6);
  });

  it('nombre impair : le boss « Le Bide » complète le tableau et ne figure pas au classement', () => {
    const input: EngineInput = {
      battle: { format: 'tournoi', startDate: START, rounds: 3, members: [{ userId: 'a' }, { userId: 'b' }, { userId: 'c' }] },
      weighIns: [...series('a', START, 21, 80, -0.05), ...series('b', START, 21, 80, 0), ...series('c', START, 21, 80, 0.02)],
      supers: []
    };
    expect(buildSides(input.battle).map((s) => s.id)).toContain('boss');
    const s = simulateBattle(input, battleEndDate(input.battle));
    expect(s.standings.map((x) => x.sideId)).not.toContain('boss');
    for (const r of s.rounds) expect(r.pairings).toHaveLength(2);
  });

  it('équipes : moyenne des coups des membres + 2 PV si tout le monde est pesé', () => {
    const input: EngineInput = {
      battle: { format: 'equipes', startDate: START, rounds: 1, members: [{ userId: 'a', team: 1 }, { userId: 'b', team: 1 }, { userId: 'c', team: 2 }, { userId: 'd', team: 2 }] },
      weighIns: [...series('a', START, 7, 80, 0), ...series('b', START, 7, 80, 0), ...series('c', START, 7, 80, 0), ...series('d', START, 7, 80, 0, [0])],
      supers: []
    };
    const s = simulateBattle(input, START);
    const p = s.days[0].pairings[0];
    expect(p.attacks.a.total).toBe(6); // (4 + 4) / 2 + 2
    expect(p.attacks.b.total).toBe(2); // (4 + 0) / 2, pas de bonus
  });
});

describe('ceinture', () => {
  it('le champion garde la ceinture s’il se pèse et reste à ±1 %', () => {
    const w = [...series('marc', START, 30, 90, 0), ...series('julie', START, 30, 70, 0)];
    const input = duel(w, [], 2);
    expect(beltHeld('marc', input, addDays(START, 20))).toBe(true);
    const w2 = [...series('marc', START, 14, 90, 0), ...series('julie', START, 30, 70, 0)];
    expect(beltHeld('marc', duel(w2, [], 2), addDays(START, 24))).toBe(false);
  });
});

describe('cagnotte', () => {
  const players = [{ userId: 'a', lossPct: 6 }, { userId: 'b', lossPct: 3 }, { userId: 'c', lossPct: 5.5 }];
  it('mode « le vainqueur rafle tout »', () => {
    const s = settleStakes({ mode: 'winner', amount: 2000, objectivePct: 5, players, championMembers: ['a'] });
    expect(s.transfers).toEqual([{ from: 'b', to: 'a', amount: 2000 }, { from: 'c', to: 'a', amount: 2000 }]);
  });
  it('mode « objectif commun » : les perdants paient ceux qui réussissent', () => {
    const s = settleStakes({ mode: 'objectif', amount: 2000, objectivePct: 5, players, championMembers: [] });
    expect(s.winners).toEqual(['a', 'c']);
    expect(s.transfers).toEqual([{ from: 'b', to: 'a', amount: 1000 }, { from: 'b', to: 'c', amount: 1000 }]);
  });
  it('personne ne réussit : la cagnotte est reportée sur la revanche', () => {
    const s = settleStakes({ mode: 'objectif', amount: 2000, objectivePct: 10, players, championMembers: [] });
    expect(s.carryOver).toBe(true);
    expect(s.transfers).toHaveLength(0);
  });
});

describe('K.O. : on se relève (combats à partir de RULES.KO_REVIVE_FROM)', () => {
  const CUT = RULES.KO_REVIVE_FROM;
  /** Marc fond à vue d'œil : il met Julie K.O. au 5e soir (jours 0 à 4 : 14, 18, 21,2, 23,8 puis 25,8 PV). */
  const fonte = (from: string, skip: number[] = []) => [{ userId: 'marc', date: addDays(from, -1), weight: 100 }, ...series('marc', from, 7, 99, -0.6, skip)];
  const at = (startDate: string, w: EngineWeighIn[], rounds = 1): EngineInput => ({ battle: { format: 'duel', startDate, rounds, members: [{ userId: 'marc' }, { userId: 'julie' }] }, weighIns: w, supers: [] });

  it('après un K.O., le duel reprend le lendemain à 100 PV partout et le K.O. compte un point', () => {
    const input = at(CUT, [...fonte(CUT), ...series('julie', CUT, 7, 70, 0)]);
    const s = simulateBattle(input, addDays(CUT, 6));
    const koDay = s.days.find((d) => d.pairings[0].ko)!;
    expect(koDay.dayIndex).toBe(4);
    expect(koDay.pairings[0]).toMatchObject({ ko: 'b', resumes: true, kos: { a: 1, b: 0 }, fresh: false });
    const next = s.days[5].pairings[0];
    expect(next).toMatchObject({ fresh: true, idle: false, hpBefore: { a: 100, b: 100 }, ko: null, kos: { a: 1, b: 0 } });
    expect(next.hpAfter.a).toBe(96);
    expect(next.hpAfter.b).toBeLessThan(80);
    expect(s.days[6].pairings[0]).toMatchObject({ fresh: false, idle: false });
    // Aucune soirée sans combat : les dégâts de tous les soirs comptent.
    expect(s.days.every((d) => !d.pairings[0].idle)).toBe(true);
    const r = s.rounds[0].pairings[0];
    expect(r).toMatchObject({ ko: true, kos: { a: 1, b: 0 }, winner: 'marc', complete: true, resuming: false });
    expect(r.damage.a).toBeGreaterThan(150);
    expect(s.standings[0]).toMatchObject({ sideId: 'marc', wins: 1, kos: 1 });
  });

  it('le round n’est plus terminé par le K.O. : il reste en cours jusqu’au 7e soir', () => {
    const input = at(CUT, [...fonte(CUT), ...series('julie', CUT, 7, 70, 0)]);
    const s = simulateBattle(input, addDays(CUT, 4));
    expect(s.rounds[0].pairings[0]).toMatchObject({ ko: true, kos: { a: 1, b: 0 }, complete: false, winner: null, resuming: true, koDate: addDays(CUT, 4) });
    expect(s.standings.find((x) => x.sideId === 'marc')).toMatchObject({ wins: 0, kos: 1 });
    expect(simulateBattle(input, addDays(CUT, 5)).rounds[0].pairings[0]).toMatchObject({ complete: false, resuming: false, hp: { a: 96 } });
  });

  it('le round va au plus de K.O., même si l’autre finit avec plus de PV', () => {
    // Marc met Julie K.O. au 5e soir, puis ne se pèse plus : dans la dernière manche, Julie mène aux PV.
    const s = simulateBattle(at(CUT, [...fonte(CUT, [5, 6]), ...series('julie', CUT, 7, 70, 0)]), addDays(CUT, 6));
    const r = s.rounds[0].pairings[0];
    expect(r.hp.b).toBe(100);
    expect(r.hp.a).toBeLessThan(100);
    expect(r).toMatchObject({ kos: { a: 1, b: 0 }, winner: 'marc' });
  });

  it('un K.O. partout : le round se joue aux PV ; un K.O. du 7e soir clôt le round', () => {
    // Marc met Julie K.O. au 4e soir puis s'arrête ; Julie, qui stagnait, fond à son tour et le couche au 7e soir.
    const marc = [{ userId: 'marc', date: addDays(CUT, -1), weight: 100 }, ...series('marc', CUT, 7, 98.8, -1.2, [4, 5, 6])];
    const julie = [...series('julie', CUT, 4, 70, 0), ...series('julie', addDays(CUT, 4), 3, 68.7, -1.3)];
    const s = simulateBattle(at(CUT, [...marc, ...julie]), addDays(CUT, 6));
    expect(s.days[3].pairings[0]).toMatchObject({ ko: 'b', resumes: true, kos: { a: 1, b: 0 } });
    expect(s.days[4].pairings[0]).toMatchObject({ fresh: true, hpBefore: { a: 100, b: 100 } });
    expect(s.days[6].pairings[0]).toMatchObject({ ko: 'a', resumes: false, kos: { a: 1, b: 1 } });
    const r = s.rounds[0].pairings[0];
    expect(r).toMatchObject({ kos: { a: 1, b: 1 }, winner: 'julie', complete: true, resuming: false });
    expect(r.hp.a).toBeLessThanOrEqual(0);
    expect(r.hp.b).toBe(100);
  });

  it('bascule en cours de round : un K.O. de la veille reprend le soir de la bascule', () => {
    // Battle commencée 5 jours avant : K.O. au 5e soir (la veille de la bascule), sous l'ancienne règle.
    const start = addDays(CUT, -5);
    const input = at(start, [...fonte(start), ...series('julie', start, 7, 70, 0)]);
    const eve = simulateBattle(input, addDays(CUT, -1));
    expect(eve.days[4].pairings[0]).toMatchObject({ ko: 'b', resumes: true, kos: { a: 1, b: 0 } });
    expect(eve.rounds[0].pairings[0]).toMatchObject({ ko: true, complete: false, winner: null, resuming: true, hp: { b: expect.any(Number) } });
    expect(eve.rounds[0].pairings[0].hp.b).toBeLessThanOrEqual(0);
    const first = simulateBattle(input, CUT);
    expect(first.days[5].pairings[0]).toMatchObject({ fresh: true, idle: false, hpBefore: { a: 100, b: 100 }, kos: { a: 1, b: 0 } });
    const end = simulateBattle(input, addDays(start, 6));
    expect(end.rounds[0].pairings[0]).toMatchObject({ complete: true, winner: 'marc', kos: { a: 1, b: 0 } });
    // Les soirées d'avant la bascule ne bougent pas, quel que soit l'instant du calcul.
    expect(end.days.slice(0, 5).map((d) => d.pairings[0].hpAfter)).toEqual(eve.days.map((d) => d.pairings[0].hpAfter));
  });

  it('duel plié depuis plusieurs jours : les soirs d’avant la bascule restent sans combat, il reprend à la bascule', () => {
    // Battle commencée 5 jours avant : K.O. au 4e soir, un soir sans combat (ancienne règle), puis reprise.
    const start = addDays(CUT, -5);
    const marc = [{ userId: 'marc', date: addDays(start, -1), weight: 100 }, ...series('marc', start, 7, 98.8, -1.2)];
    const input = at(start, [...marc, ...series('julie', start, 7, 70, 0)]);
    const s = simulateBattle(input, addDays(start, 6));
    expect(s.days[3].pairings[0]).toMatchObject({ ko: 'b', resumes: false });
    expect(s.days[4].pairings[0]).toMatchObject({ idle: true, fresh: false });
    expect(s.days[5].pairings[0]).toMatchObject({ idle: false, fresh: true, hpBefore: { a: 100, b: 100 } });
    // Tant que la reprise n'a pas eu lieu, le round est annoncé « en reprise », pas terminé.
    expect(simulateBattle(input, addDays(CUT, -1)).rounds[0].pairings[0]).toMatchObject({ complete: false, resuming: true, winner: null });
  });

  it('un round entièrement joué avant la bascule garde son K.O. final, même si la battle continue après', () => {
    const start = addDays(CUT, -7);
    const marc = [{ userId: 'marc', date: addDays(start, -1), weight: 100 }, ...series('marc', start, 14, 99, -0.6)];
    const s = simulateBattle(at(start, [...marc, ...series('julie', start, 14, 70, 0)], 2), addDays(start, 13));
    expect(s.rounds[0].pairings[0]).toMatchObject({ ko: true, complete: true, winner: 'marc', resuming: false, kos: { a: 1, b: 0 } });
    expect(s.days.filter((d) => d.roundIndex === 0 && d.pairings[0].idle)).toHaveLength(2);
    expect(s.days.filter((d) => d.roundIndex === 1 && d.pairings[0].idle)).toHaveLength(0);
  });

  it('tournoi et équipes : jamais de soir sans combat, reprise à 100 PV, vainqueur cohérent avec le score', () => {
    let seed = 7;
    const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
    let kos = 0, fresh = 0, multi = 0;
    for (let t = 0; t < 60; t++) {
      const format = (['duel', 'tournoi', 'equipes'] as const)[t % 3];
      const n = format === 'duel' ? 2 : format === 'tournoi' ? 3 + (t % 4) : 4;
      const members = Array.from({ length: n }, (_, i) => ({ userId: `u${i}`, team: format === 'equipes' ? Math.floor(i / 2) + 1 : null }));
      const weighIns: EngineWeighIn[] = members.flatMap((m, i) => {
        const slope = [-1.2, -0.8, -0.5, 0, -1, 0.1][(i + t) % 6];
        return [{ userId: m.userId, date: addDays(CUT, -1), weight: 90 }, ...series(m.userId, CUT, 14, 90 + slope, slope).filter(() => rnd() > 0.1)];
      });
      const s = simulateBattle({ battle: { format, startDate: CUT, rounds: 2, members }, weighIns, supers: [] }, addDays(CUT, 13));
      for (const d of s.days) {
        const prev = d.dayIndex > 0 ? s.days.find((x) => x.roundIndex === d.roundIndex && x.dayIndex === d.dayIndex - 1)! : null;
        d.pairings.forEach((p, j) => {
          expect(p.idle).toBe(false);
          const before = prev?.pairings[j];
          expect(p.fresh).toBe(!!before?.ko);
          if (p.fresh || d.dayIndex === 0) expect(p.hpBefore).toEqual({ a: 100, b: 100 });
          else expect(p.hpBefore).toEqual(before!.hpAfter);
          expect(p.kos.a + p.kos.b - (before ? before.kos.a + before.kos.b : 0)).toBeLessThanOrEqual(1);
          expect(p.resumes).toBe(!!p.ko && d.dayIndex < 6);
          if (p.ko) kos++;
          if (p.fresh) fresh++;
        });
      }
      for (const r of s.rounds) for (const p of r.pairings) {
        expect(p.complete).toBe(true);
        if (p.kos.a + p.kos.b > 1) multi++;
        const expected = p.kos.a !== p.kos.b ? (p.kos.a > p.kos.b ? p.a : p.b)
          : p.hp.a !== p.hp.b ? (p.hp.a > p.hp.b ? p.a : p.b)
          : p.weighIns.a !== p.weighIns.b ? (p.weighIns.a > p.weighIns.b ? p.a : p.b) : null;
        expect(p.winner).toBe(expected);
      }
      // Classement : une victoire par duel et par round, K.O. additionnés.
      const wins = s.standings.reduce((x, y) => x + y.wins, 0), draws = s.standings.reduce((x, y) => x + y.draws, 0);
      const realPairs = s.rounds.flatMap((r) => r.pairings).length;
      expect(wins).toBeLessThanOrEqual(realPairs);
      expect(wins + draws).toBeGreaterThan(0);
    }
    expect(kos).toBeGreaterThan(20);
    expect(fresh).toBeGreaterThan(15);
    expect(multi).toBeGreaterThan(0);
  });
});

describe('silhouette', () => {
  it('convertit l’IMC en corpulence du combattant', () => {
    expect(bmi(98, 178)).toBeCloseTo(30.9, 1);
    expect(kFromBmi(42)).toBe(1);
    expect(kFromBmi(30)).toBeCloseTo(0.6, 5);
    expect(kFromBmi(22)).toBe(0);
    expect(stageIndex(41)).toBe(0);
    expect(stageIndex(23)).toBe(5);
  });
});

describe('commentateur', () => {
  it('commente chaque soirée sans jamais viser le corps', () => {
    const w = [...series('marc', addDays(START, -1), 8, 100, -0.3), ...series('julie', START, 7, 70, 0, [2])];
    const s = simulateBattle(duel(w, [], 1), addDays(START, 6));
    for (const tone of ['bon', 'trash'] as const) {
      for (const d of s.days) {
        const lines = commentary(d.pairings[0], { marc: 'Marc', julie: 'Julie' }, tone, d.date);
        if (!d.pairings[0].idle) expect(lines.length).toBeGreaterThan(1);
        for (const l of lines) expect(l).not.toMatch(/\b(gros|grosse|ventre|bouboule|obèse|graisse)\b/i);
      }
    }
  });
});

describe('date de départ libre', () => {
  // Mercredi 11 novembre 2026 : la battle ne démarre pas un lundi.
  const WED = '2026-11-11';
  const input = (weighIns: EngineWeighIn[], rounds = 2): EngineInput => ({
    battle: { format: 'duel', startDate: WED, rounds, members: [{ userId: 'marc' }, { userId: 'julie' }] }, weighIns, supers: []
  });

  it('découpe la battle en rounds de 7 jours à partir du jour de départ', () => {
    expect(battleEndDate({ startDate: WED, rounds: 2 })).toBe('2026-11-24'); // un mardi
    const w = [...series('marc', WED, 14, 100, -0.1), ...series('julie', WED, 14, 80, 0)];
    const state = simulateBattle(input(w), '2026-11-24');
    expect(state.rounds).toHaveLength(2);
    expect(state.rounds[0]).toMatchObject({ startDate: WED, endDate: '2026-11-17' });
    expect(state.rounds[1]).toMatchObject({ startDate: '2026-11-18', endDate: '2026-11-24' });
    expect(state.finished).toBe(true);
    // Les PV repartent à 100 au 8e jour, un mercredi
    const day8 = state.days.find((d) => d.date === '2026-11-18')!;
    expect(day8.roundIndex).toBe(1);
    expect(day8.pairings[0].hpBefore).toEqual({ a: 100, b: 100 });
  });

  it('se joue dès le premier soir, la première pesée servant de poids de départ', () => {
    const state = simulateBattle(input([{ userId: 'marc', date: WED, weight: 100 }]), WED);
    expect(state.players.marc.startWeight).toBe(100);
    const p = state.days[0].pairings[0];
    expect(state.days[0].date).toBe(WED);
    // Marc s'est pesé : jab ; Julie non : pas de coup
    expect(p.hpAfter).toEqual({ a: 100, b: 100 - RULES.JAB[0] });
  });

  it('remet la référence du crochet à zéro au début de chaque round', () => {
    // Tendance qui descend régulièrement : un crochet chaque jour, y compris au 8e jour (nouveau round)
    const w = [...series('marc', addDays(WED, -3), 17, 100, -0.2), ...series('julie', WED, 14, 80, 0)];
    const sim = simulatePlayer('marc', { weighIns: w, supers: [] }, WED, '2026-11-24');
    expect(sim.days[7].date).toBe('2026-11-18');
    expect(sim.days[7].attack.crochet).toBeGreaterThan(0);
    expect(sim.days.every((d) => d.attack.crochet > 0)).toBe(true);
  });
});

describe('Le Bide : il frappe comme la moyenne des autres combattants', () => {
  const trio = (weighIns: EngineWeighIn[]): EngineInput => ({
    battle: { format: 'tournoi', startDate: START, rounds: 1, members: [{ userId: 'a' }, { userId: 'b' }, { userId: 'c' }] }, weighIns, supers: []
  });
  /** Le duel contre le boss du premier soir, et le coup de chaque vrai joueur. */
  function firstNight(input: EngineInput) {
    const day = simulateBattle(input, START).days[0];
    const hits: Record<string, number> = {};
    for (const p of day.pairings) for (const k of ['a', 'b'] as const) if (p[k] !== 'boss') hits[p[k]] = p.attacks[k].total;
    const vs = day.pairings.find((p) => p.a === 'boss' || p.b === 'boss')!;
    const bossKey = vs.a === 'boss' ? 'a' : 'b';
    return { boss: vs.attacks[bossKey].total, opponent: vs[bossKey === 'a' ? 'b' : 'a'], hits };
  }

  it('moyenne des camps autres que son adversaire', () => {
    // Échauffement à 100 kg pour tous ; le premier soir, a et b descendent (crochet), c reste stable (jab seul)
    const warm = ['a', 'b', 'c'].flatMap((u) => series(u, addDays(START, -3), 3, 100, 0));
    const { boss, opponent, hits } = firstNight(trio([...warm,
      { userId: 'a', date: START, weight: 99 }, { userId: 'b', date: START, weight: 98 }, { userId: 'c', date: START, weight: 100 }
    ]));
    const others = Object.keys(hits).filter((u) => u !== opponent);
    expect(others).toHaveLength(2);
    expect(boss).toBeCloseTo((hits[others[0]] + hits[others[1]]) / 2, 1);
    expect(boss).not.toBe(10);
  });

  it('au moins un jab de base, même si personne d’autre ne s’est pesé', () => {
    const { boss } = firstNight(trio([]));
    expect(boss).toBe(RULES.BOSS_MIN);
  });

  it('un joueur régulier peut battre Le Bide quand il fait mieux que ses rivaux', () => {
    // a perd du poids toute la semaine ; b et c se pèsent sans bouger
    const input = trio([...series('a', START, 7, 100, -0.15), ...series('b', START, 7, 100, 0), ...series('c', START, 7, 100, 0)]);
    const state = simulateBattle(input, battleEndDate(input.battle));
    // Au premier round, c'est « a » qui affronte le boss : il frappe plus fort que la moyenne de b et c, donc il gagne
    const vs = state.rounds[0].pairings.find((p) => p.a === 'boss' || p.b === 'boss')!;
    expect([vs.a, vs.b].sort()).toEqual(['a', 'boss']);
    expect(vs.winner).toBe('a');
    // À l'inverse, un joueur qui ne fait que se peser fait jeu égal avec un boss calé sur des rivaux identiques
    const flat = trio(['a', 'b', 'c'].flatMap((u) => series(u, START, 7, 100, 0)));
    const draw = simulateBattle(flat, battleEndDate(flat.battle)).rounds[0].pairings.find((p) => p.a === 'boss' || p.b === 'boss')!;
    expect(draw.hp.a).toBe(draw.hp.b);
    expect(state.standings.map((s) => s.sideId)).not.toContain('boss');
  });
});

describe('pesée après l’heure du combat', () => {
  const late = (date: string, weight: number): EngineWeighIn => ({ userId: 'marc', date, weight, late: true });

  it('ne donne pas de coup ce soir-là, mais conserve la série, la jauge et la tendance', () => {
    const w = [...series('marc', START, 3, 100, -0.2), late(addDays(START, 3), 99.2), ...series('marc', addDays(START, 4), 1, 99, 0)];
    const sim = simulatePlayer('marc', { weighIns: w, supers: [] }, START, addDays(START, 4));
    const d3 = sim.days[3], d4 = sim.days[4];
    expect(d3.attack).toMatchObject({ weighed: false, late: true, total: 0, jab: 0, crochet: 0, gardeUsed: false });
    expect(d3.combo).toBe(4);
    expect(d3.gauge).toBe(4);
    expect(d3.weight).toBe(99.2);
    expect(d3.trend).toBeLessThan(sim.days[2].trend!);
    expect(d4.combo).toBe(5);
    expect(d4.attack.weighed).toBe(true);
  });

  it('une vraie absence, elle, remet la série à zéro', () => {
    const w = [...series('marc', START, 3, 100, -0.2), ...series('marc', addDays(START, 4), 1, 99, 0)];
    const sim = simulatePlayer('marc', { weighIns: w, supers: [] }, START, addDays(START, 4));
    expect(sim.days[3].combo).toBe(0);
    expect(sim.days[4].combo).toBe(1);
  });

  it('reporte le crochet sur la prochaine pesée à l’heure', () => {
    // Deux jours de baisse : pesés à l'heure, ils donnent deux crochets ; avec le 2e jour en retard, un seul crochet, du même total
    const onTime = simulatePlayer('marc', { weighIns: [...series('marc', addDays(START, -3), 3, 100, 0), ...series('marc', START, 3, 99.5, -0.5)], supers: [] }, START, addDays(START, 2));
    const withLate = simulatePlayer('marc', {
      weighIns: [...series('marc', addDays(START, -3), 3, 100, 0), { userId: 'marc', date: START, weight: 99.5 }, late(addDays(START, 1), 99), { userId: 'marc', date: addDays(START, 2), weight: 98.5 }],
      supers: []
    }, START, addDays(START, 2));
    const crochets = (s: typeof onTime) => s.days.reduce((t, d) => t + d.attack.crochet, 0);
    expect(withLate.days[1].attack.crochet).toBe(0);
    expect(crochets(withLate)).toBeCloseTo(crochets(onTime), 1);
  });

  it('ne déclenche pas le super armé et ne compte pas comme pesée pour départager le round', () => {
    const w = [...series('marc', addDays(START, -8), 8, 100, 0), late(START, 100), ...series('julie', START, 1, 80, 0)];
    const input = duel(w, [{ userId: 'marc', date: START }], 1);
    const p = simulateBattle(input, START).days[0].pairings[0];
    expect(p.attacks.a.total).toBe(0);
    expect(p.attacks.a.members.marc.super).toBe(0);
    expect(simulateBattle(input, START).rounds[0].pairings[0].weighIns).toEqual({ a: 0, b: 1 });
  });
});

describe('rivalsOn : qui prévenir quand un joueur se pèse', () => {
  it('duel : l’adversaire, pas de coéquipier', () => {
    const b = duel([]).battle;
    expect(rivalsOn(b, 'marc', START)).toEqual({ opponents: ['julie'], mates: [] });
  });

  it('rien avant le départ ni après la fin', () => {
    const b = duel([]).battle;
    expect(rivalsOn(b, 'marc', addDays(START, -1)).opponents).toEqual([]);
    expect(rivalsOn(b, 'marc', addDays(battleEndDate(b), 1)).opponents).toEqual([]);
    expect(rivalsOn(b, 'inconnu', START)).toEqual({ opponents: [], mates: [] });
  });

  it('équipes : les deux adversaires et le coéquipier', () => {
    const b = { format: 'equipes' as const, startDate: START, rounds: 2, members: [{ userId: 'a', team: 1 }, { userId: 'b', team: 1 }, { userId: 'c', team: 2 }, { userId: 'd', team: 2 }] };
    expect(rivalsOn(b, 'a', START)).toEqual({ opponents: ['c', 'd'], mates: ['b'] });
  });

  it('tournoi : l’adversaire change à chaque round, et personne face au Bide', () => {
    const b = { format: 'tournoi' as const, startDate: START, rounds: 3, members: [{ userId: 'a' }, { userId: 'b' }, { userId: 'c' }] };
    const perRound = [0, 7, 14].map((d) => rivalsOn(b, 'a', addDays(START, d)).opponents.join(','));
    expect(new Set(perRound).size).toBe(3);
    expect(perRound).toContain(''); // un round contre Le Bide : aucun humain à prévenir
    expect(perRound).toContain('b');
    expect(perRound).toContain('c');
  });
});

describe('barres de 150 PV (rounds à partir de RULES.BALANCE_FROM)', () => {
  const CUT = RULES.BALANCE_FROM;
  // Marc fond (3 % par semaine), Julie est stable : le cas qui enchaînait les K.O.
  const fonte = (start: string, n: number) => [
    ...series('marc', addDays(start, -3), n + 3, 100, -0.9), ...series('julie', addDays(start, -3), n + 3, 70, 0)];
  const from = (startDate: string, weighIns: EngineWeighIn[]): EngineInput => { const d = duel(weighIns); return { ...d, battle: { ...d.battle, startDate } }; };
  const run = (start: string, n: number) => simulateBattle(from(start, fonte(start, n)), addDays(start, n - 1));

  it('un round commencé avant la bascule garde ses barres de 100 PV jusqu’au bout, le suivant passe à 150', () => {
    const s = run(addDays(CUT, -3), 14);
    for (const d of s.days) expect(d.pairings[0].hpMax).toBe(d.roundIndex === 0 ? RULES.HP_BEFORE : RULES.HP);
    expect(s.days[7].pairings[0].hpBefore).toEqual({ a: RULES.HP, b: RULES.HP });
    expect(s.rounds.map((r) => r.pairings[0].hpMax)).toEqual([RULES.HP_BEFORE, RULES.HP]);
  });

  it('les coups ne changent pas, seul le K.O. se fait attendre', () => {
    const before = run(addDays(CUT, -28), 7), after = run(CUT, 7);
    const hits = (s: typeof before) => s.days.map((d) => d.pairings[0].attacks.a.crochet);
    expect(hits(after)).toEqual(hits(before));
    const first = (s: typeof before) => s.days.findIndex((d) => d.pairings[0].ko === 'b');
    expect(first(before)).toBeGreaterThan(-1);
    if (first(after) > -1) expect(first(after)).toBeGreaterThan(first(before));
    expect(after.rounds[0].pairings[0].kos.a).toBeLessThanOrEqual(1);
    expect(after.rounds[0].pairings[0].winner).toBe(before.rounds[0].pairings[0].winner);
  });

  it('après un K.O., tout le monde repart à 150 PV et le commentateur dit le bon chiffre', () => {
    const w = [...series('marc', addDays(CUT, -8), 15, 110, -1), ...series('julie', CUT, 7, 70, 0)];
    const s = simulateBattle(from(CUT, w), addDays(CUT, 6));
    const i = s.days.findIndex((d) => d.pairings[0].fresh);
    expect(i).toBeGreaterThan(0);
    const p = s.days[i].pairings[0];
    expect(p.hpBefore).toEqual({ a: 150, b: 150 });
    for (const tone of ['bon', 'trash'] as const) {
      const c = commentaryParts(p, { [p.a]: 'Marc', [p.b]: 'Julie' }, tone, 'x');
      expect(c.intro).not.toContain('100 PV');
      expect(c.intro).toContain('150 PV');
    }
  });
});
