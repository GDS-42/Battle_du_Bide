import { describe, expect, it } from 'vitest';
import { addDays } from '../time';
import { serieAlert } from '../serie';
import { streaks } from './badges';
import { simulateBattle, simulatePlayer } from './battle';
import { ringFlame } from './flame';
import { isOffDay, RULES } from './rules';
import type { EngineBattle, EngineInput, EngineWeighIn } from './types';

const START = '2027-01-04'; // un lundi, après l'entrée en vigueur des jours off
const day = (i: number) => addDays(START, i);

/** Une pesée par jour (poids linéaire, sans arrondi), sauf les jours de `skip`. Les jours négatifs sont l'échauffement. */
function series(userId: string, from: number, to: number, skip: number[] = [], perDay = 0, w0 = 90): EngineWeighIn[] {
  const out: EngineWeighIn[] = [];
  for (let i = from; i <= to; i++) if (!skip.includes(i)) out.push({ userId, date: day(i), weight: w0 + perDay * (i - from) });
  return out;
}
const sim = (weighIns: EngineWeighIn[], to: number, sports: { userId: string; date: string }[] = [], start = START) =>
  simulatePlayer('m', { weighIns, supers: [], sports }, start, addDays(start, to)).days;

describe('jours off : un ou deux jours sautés ne coûtent rien', () => {
  it('le jab part tout seul au palier de la série, qui ne bouge pas (ni les gardes, ni la jauge)', () => {
    const d = sim(series('m', 0, 9, [7, 8]), 9);
    for (const i of [7, 8]) {
      expect(d[i].attack).toMatchObject({ weighed: false, off: true, jab: 5, crochet: 0, total: 5, gardeUsed: false, blocked: false });
      expect(d[i]).toMatchObject({ combo: 7, garde: d[6].garde, gauge: d[6].gauge });
    }
    expect([d[7].missed, d[8].missed]).toEqual([1, 2]);
    expect(d[9]).toMatchObject({ combo: 8, missed: 0 });
  });

  it('au troisième jour, plus de coup : une garde sauve la série, sinon elle repart de zéro', () => {
    const avec = sim(series('m', 0, 6), 10);
    expect(avec[9].attack).toMatchObject({ off: false, total: 0, gardeUsed: true });
    expect(avec[9].combo).toBe(7);
    expect(avec[10]).toMatchObject({ combo: 0 });
    const sans = sim(series('m', 0, 2), 5);
    expect(sans[2].garde).toBe(0);
    expect(sans.map((x) => x.combo)).toEqual([1, 2, 3, 3, 3, 0]);
    expect(sans[5].attack.total).toBe(0);
  });

  it('peser un jour sur trois suffit à garder la série', () => {
    const d = sim([0, 3, 6, 9].map((i) => ({ userId: 'm', date: day(i), weight: 90 })), 9);
    expect(d[9].combo).toBe(4);
    expect(d.every((x) => x.attack.jab === RULES.JAB[0])).toBe(true);
  });

  it('une pesée d’échauffement ouvre le droit au jour off ; sans aucune pesée, pas de jab', () => {
    expect(sim(series('m', -1, -1), 0)[0].attack).toMatchObject({ off: true, jab: 4 });
    expect(sim([], 1).map((x) => x.attack.total)).toEqual([0, 0]);
  });

  it('une perte régulière donne la même tendance, avec ou sans jours sautés', () => {
    const plein = sim(series('m', -3, 12, [], -0.1), 12);
    for (const skip of [[5], [5, 6], [2, 3, 8, 9]]) {
      const troue = sim(series('m', -3, 12, skip, -0.1), 12);
      expect(troue[12].trend).toBeCloseTo(plein[12].trend!, 5);
      // Le crochet manqué les jours off est rattrapé à la pesée suivante.
      const crochets = (d: typeof plein) => d.slice(0, 13).reduce((s, x) => s + x.attack.crochet, 0);
      expect(crochets(troue)).toBeCloseTo(crochets(plein), 0);
    }
  });

  it('une pesée tardive un jour off ne change pas le coup déjà révélé', () => {
    const base = series('m', 0, 6);
    const avant = sim(base, 7)[7];
    const apres = sim([...base, { userId: 'm', date: day(7), weight: 88, late: true }], 7)[7];
    expect(apres.attack).toMatchObject({ late: true, off: true, weighed: false, jab: avant.attack.jab, total: avant.attack.total });
    expect(apres.combo).toBe(8); // la série, elle, continue
  });

  it('ne s’applique pas aux combats d’avant l’entrée en vigueur : le passé ne bouge pas', () => {
    const start = addDays(RULES.OFF_FROM, -4);
    const w = [0, 1].map((i) => ({ userId: 'm', date: addDays(start, i), weight: 90 }));
    const d = sim(w, 4, [], start);
    expect(d[2].attack).toMatchObject({ off: false, total: 0 });
    expect(d[2].combo).toBe(0);
    expect(isOffDay(addDays(RULES.OFF_FROM, -2), RULES.OFF_FROM)).toBe(true);
    expect(isOffDay(addDays(RULES.OFF_FROM, -2), addDays(RULES.OFF_FROM, -1))).toBe(false);
  });

  it('en équipe, un jour off ne prive pas du bonus', () => {
    const battle: EngineBattle = { format: 'equipes', startDate: START, rounds: 1, members: [{ userId: 'a', team: 1 }, { userId: 'b', team: 1 }, { userId: 'c', team: 2 }, { userId: 'd', team: 2 }] };
    const weighIns = [...series('a', 0, 3), ...series('b', 0, 0), ...series('c', 0, 3), ...series('d', 0, 3)];
    const st = simulateBattle({ battle, weighIns, supers: [] }, day(3));
    const bonus = st.days.map((d) => d.pairings[0].attacks.a.teamBonus);
    expect(bonus).toEqual([2, 2, 2, 0]);
  });
});

describe('jours off : flamme, séries personnelles et alerte', () => {
  const battle: EngineBattle = { format: 'duel', startDate: START, rounds: 4, members: [{ userId: 'a' }, { userId: 'b' }] };

  it('la flamme du ring se met en pause, et ne s’éteint qu’au troisième jour', () => {
    const w = (skip: number[]) => [...series('a', 0, 9), ...series('b', 0, 9, skip)];
    expect(ringFlame({ battle, weighIns: w([4, 5]) }, day(9))).toMatchObject({ days: 8, best: 8 });
    expect(ringFlame({ battle, weighIns: w([4, 5, 6]) }, day(9))).toMatchObject({ days: 3, best: 4 });
  });

  it('la série personnelle (gants dorés) aussi', () => {
    const days = (skip: number[]) => Array.from({ length: 10 }, (_, i) => ({ date: day(i), weight: skip.includes(i) ? null : 80 }));
    expect(streaks(days([3, 4]))).toEqual({ best: 8, current: 8 });
    expect(streaks(days([3, 4, 5]))).toEqual({ best: 4, current: 4 });
  });

  it('l’alerte ne crie au loup que si la série saute vraiment ce soir', () => {
    const at = (weighed: number, i: number) => { const d = sim(series('m', 0, weighed), i); return serieAlert(d[i], d[i - 1].combo, '21 h 00'); };
    expect(at(4, 5)).toBeNull(); // premier jour off : rien à perdre
    expect(at(4, 6)?.title).toBe('Dernier jour off');
    expect(at(4, 7)?.title).toBe('Série en danger !');
    expect(at(6, 9)?.title).toBe('Ta garde va encaisser');
    expect(at(1, 4)).toBeNull(); // série trop courte pour déranger
    expect(at(5, 5)).toBeNull(); // déjà pesé
  });
});

describe('sport : l’uppercut', () => {
  const s = (...i: number[]) => i.map((x) => ({ userId: 'm', date: day(x) }));

  it('ajoute ses PV au coup du soir, avec ou sans pesée, sans toucher à la série', () => {
    const d = sim(series('m', 0, 0), 4, s(0, 1, 4));
    expect(d[0].attack).toMatchObject({ jab: 4, sport: 3, total: 7 });
    expect(d[1].attack).toMatchObject({ off: true, jab: 4, sport: 3, total: 7 });
    expect(d[4].attack).toMatchObject({ weighed: false, off: false, jab: 0, sport: 3, total: 3 });
    expect(d[4].combo).toBe(0);
  });

  it('deux séances pour le même combat (hier après la cloche, puis aujourd’hui) comptent toutes les deux', () => {
    expect(sim(series('m', 0, 0), 0, s(0, 0))[0].attack.sport).toBe(6);
  });

  it('en équipe, il compte dans la moyenne comme les autres coups', () => {
    const battle: EngineBattle = { format: 'equipes', startDate: START, rounds: 1, members: [{ userId: 'a', team: 1 }, { userId: 'b', team: 1 }, { userId: 'c', team: 2 }, { userId: 'd', team: 2 }] };
    const input: EngineInput = { battle, weighIns: ['a', 'b', 'c', 'd'].flatMap((u) => series(u, 0, 0)), supers: [], sports: [{ userId: 'a', date: START }] };
    const p = simulateBattle(input, START).days[0].pairings[0];
    expect(p.attacks.a).toMatchObject({ jab: 4, sport: 1.5, teamBonus: 2, total: 7.5 });
    expect(p.attacks.b.total).toBe(6);
  });
});
