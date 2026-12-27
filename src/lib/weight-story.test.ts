import { describe, expect, it } from 'vitest';
import { addDays } from './time';
import type { ChartDay } from './weight-chart';
import { lostAs, pace, stepAround, weekly } from './weight-story';

const series = (n: number, f: (i: number) => number | null, from = '2026-11-02'): ChartDay[] => {
  let trend: number | null = null;
  return Array.from({ length: n }, (_, i) => { const w = f(i); if (w !== null) trend = w; return { date: addDays(from, i), weight: w, trend }; });
};

describe('le rythme', () => {
  it('compare aujourd’hui à il y a quatre semaines au plus, deux au moins', () => {
    expect(pace(series(14, (i) => 90 - i * 0.1))).toBeNull();
    expect(pace(series(15, (i) => 90 - i * 0.1))).toMatchObject({ weeks: 2, kind: 'baisse' });
    const p = pace(series(80, (i) => 90 - i * 0.1))!;
    expect(p.weeks).toBe(4);
    expect(p.perWeek).toBeCloseTo(-0.7, 5);
  });

  it('nomme la pente : stable, hausse, rapide seulement au-delà d’un kilo et de 1 % par semaine', () => {
    const kind = (w0: number, perWeek: number) => pace(series(40, (i) => w0 + (perWeek * i) / 7))!.kind;
    expect(kind(90, 0)).toBe('stable');
    expect(kind(90, 0.3)).toBe('hausse');
    expect(kind(90, -0.8)).toBe('baisse');
    expect(kind(90, -1.4)).toBe('rapide');
    expect(kind(140, -1.2)).toBe('baisse');
    expect(kind(55, -0.8)).toBe('baisse');
  });

  it('se tait quand la dernière pesée date de plus d’une semaine', () => {
    expect(pace(series(40, (i) => (i < 33 ? 90 - i * 0.1 : null)))).toBeNull();
  });
});

describe('le palier, à ce rythme', () => {
  const p = { perWeek: -0.5, weeks: 4, kind: 'baisse' as const };
  it('donne un moment du mois, jamais une date', () => {
    expect(stepAround(p, 2, '2026-12-27')).toBe('fin janvier 2027');
    expect(stepAround(p, 2, '2027-02-15')).toBe('la mi-mars');
    expect(stepAround(p, 0.5, '2027-02-26')).toBe('début mars');
  });
  it('se tait si c’est loin, ou si la courbe ne descend pas comme il faut', () => {
    expect(stepAround(p, 14, '2027-02-15')).toBeNull();
    for (const kind of ['stable', 'hausse', 'rapide'] as const) expect(stepAround({ ...p, kind }, 1, '2027-02-15')).toBeNull();
    expect(stepAround(null, 1, '2027-02-15')).toBeNull();
  });
});

describe('semaine par semaine', () => {
  it('la plus récente d’abord ; les écarts s’additionnent pour redonner toute la baisse', () => {
    const d = series(24, (i) => 90 - i * 0.1, '2026-11-05').map((x, i) => ({ ...x, sport: i % 5 === 0 })); // un jeudi
    const w = weekly(d);
    expect(w.map((x) => x.monday)).toEqual(['2026-11-23', '2026-11-16', '2026-11-09', '2026-11-02']);
    expect(w.reduce((s, x) => s + (x.delta ?? 0), 0)).toBeCloseTo(d[23].trend! - d[0].trend!, 5);
    expect(w.reduce((s, x) => s + x.weighIns, 0)).toBe(24);
    expect(w.reduce((s, x) => s + x.sports, 0)).toBe(5);
  });
  it('une semaine sans pesée reste dans le tableau, à égalité', () => {
    const w = weekly(series(21, (i) => (i < 7 || i > 13 ? 90 : null)));
    expect(w[1]).toMatchObject({ weighIns: 0, delta: 0 });
  });
});

describe('le poids perdu, en objets', () => {
  it('prend le plus gros objet qui tient dedans', () => {
    expect(lostAs(0.3)).toBeNull();
    expect(lostAs(-2)).toBeNull();
    expect(lostAs(4.2)).toBe('d’un beau chat');
    expect(lostAs(18.4)).toBe('de deux packs d’eau');
  });
});
