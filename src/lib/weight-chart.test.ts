import { describe, expect, it } from 'vitest';
import { CHART, chartModel, shortDate, type ChartDay } from './weight-chart';
import { addDays } from './time';

/** Une pesée par jour (sauf jours sautés), tendance = pesée pour simplifier. */
function days(from: string, weights: (number | null)[]): ChartDay[] {
  let trend: number | null = null;
  return weights.map((w, i) => {
    if (w !== null) trend = w;
    return { date: addDays(from, i), weight: w, trend };
  });
}

describe('chartModel', () => {
  it('signale une série vide', () => {
    expect(chartModel([], { range: 30 }).empty).toBe(true);
  });

  it('affiche une pesée unique au centre, sans tracé', () => {
    const m = chartModel(days('2026-11-09', [137.6]));
    expect(m.empty).toBe(false);
    expect(m.count).toBe(1);
    expect(m.points).toHaveLength(1);
    expect(m.points[0].x).toBeCloseTo((CHART.left + CHART.W - CHART.right) / 2, 0);
    expect(m.path).not.toContain('L');
    expect(m.last?.value).toBe(137.6);
  });

  it('cale l’axe sur des demi-kilos avec au moins 1 kg d’amplitude', () => {
    const m = chartModel(days('2026-11-09', [137.6, 137.4, 137.5]));
    const values = m.ticks.map((t) => t.value);
    expect(values).toHaveLength(3);
    for (const v of values) expect((v * 2) % 1).toBe(0);
    expect(values[0] - values[2]).toBeGreaterThanOrEqual(1);
    expect(values[0]).toBeGreaterThan(137.6);
    expect(values[2]).toBeLessThan(137.4);
    // plus lourd = plus haut : la courbe descend quand on maigrit
    expect(m.ticks[0].y).toBeLessThan(m.ticks[2].y);
    expect(m.points[1].y).toBeGreaterThan(m.points[0].y);
  });

  it('garde tous les points dans la zone de dessin', () => {
    const m = chartModel(days('2026-10-01', [100, 99.2, null, 101.5, 98, null, null, 97.4]), { range: null });
    for (const p of m.points) {
      expect(p.x).toBeGreaterThanOrEqual(CHART.left);
      expect(p.x).toBeLessThanOrEqual(CHART.W - CHART.right);
      expect(p.y).toBeGreaterThanOrEqual(CHART.top);
      expect(p.y).toBeLessThanOrEqual(CHART.H - CHART.bottom);
    }
    expect(m.count).toBe(5);
    expect(m.from).toBe('2026-10-01');
    expect(m.to).toBe('2026-10-08');
    expect(m.firstWeight).toBe(100);
    expect(m.lastWeight).toBe(97.4);
  });

  it('ne garde que la période demandée', () => {
    const all = days('2026-09-01', Array.from({ length: 60 }, (_, i) => 100 - i * 0.1));
    const m = chartModel(all, { range: 30 });
    expect(m.from).toBe(addDays('2026-09-01', 30));
    expect(m.points).toHaveLength(30);
    expect(chartModel(all, { range: null }).points).toHaveLength(60);
  });

  it('place le repère de début de battle seulement s’il est dans la période', () => {
    const all = days('2026-11-01', [100, 99.9, 99.8, 99.7, 99.6]);
    const inside = chartModel(all, { marks: [{ date: '2026-11-03', label: 'Début' }] });
    expect(inside.marks).toEqual([{ x: inside.points[2].x, date: '2026-11-03', label: 'Début' }]);
    expect(chartModel(all, { marks: [{ date: '2026-11-20', label: 'Début' }] }).marks).toEqual([]);
  });

  it('écrit les dates en court', () => {
    expect(shortDate('2026-11-12')).toBe('12 nov.');
    expect(shortDate('2026-03-01')).toBe('1er mars');
  });
});

describe('trait du prochain palier', () => {
  const series = days('2026-11-01', [88, 87.8, 87.5, 87.3, 87, 86.7]);

  it('étend l’axe jusqu’à un palier proche, sans sortir de la zone de dessin', () => {
    const m = chartModel(series, { range: 30, target: { weight: 85.7, label: 'IMC 27' } });
    expect(m.target).toMatchObject({ weight: 85.7, label: 'IMC 27', side: 'left' });
    expect(m.target!.y).toBeLessThanOrEqual(CHART.H - CHART.bottom);
    // le palier est sous toutes les pesées
    for (const p of m.points) expect(p.y).toBeLessThan(m.target!.y);
  });

  it('ne trace pas un palier lointain et laisse alors l’axe tel quel', () => {
    const plain = chartModel(series, { range: 30 });
    const far = chartModel(series, { range: 30, target: { weight: 79.3, label: 'IMC 25' } });
    expect(plain.target).toBeNull();
    expect(far.target).toBeNull();
    expect(far.ticks).toEqual(plain.ticks);
    expect(far.points).toEqual(plain.points);
  });

  it('trace sans toucher à l’axe un palier déjà dans les valeurs affichées (poids remonté)', () => {
    const up = days('2026-11-01', [85, 85.4, 85.9, 86.3, 86.6]);
    const plain = chartModel(up, { range: 30 });
    const m = chartModel(up, { range: 30, target: { weight: 85.7, label: 'IMC 27' } });
    expect(m.ticks).toEqual(plain.ticks);
    expect(m.target!.y).toBeGreaterThan(m.points[4].y);
    expect(m.target!.y).toBeLessThan(m.points[0].y);
  });

  it('avec une courbe plate, descend d’un kilo au plus pour montrer le palier', () => {
    const flat = days('2026-11-01', [86.7, 86.7, 86.7, 86.7]);
    expect(chartModel(flat, { range: 30, target: { weight: 85.7, label: 'IMC 27' } }).target).not.toBeNull();
    expect(chartModel(flat, { range: 30, target: { weight: 85.5, label: 'IMC 27' } }).target).toBeNull();
  });

  it('pose l’étiquette à droite quand les pesées occupent la gauche du trait', () => {
    // Poids remonté : les premières pesées sont au niveau du palier, à gauche
    const up = days('2026-11-01', [85.8, 85.9, 86.4, 86.9, 87.3, 87.6, 87.9, 88.2]);
    expect(chartModel(up, { range: 30, target: { weight: 85.7, label: 'IMC 27' } }).target!.side).toBe('right');
  });
});

describe('étiquette de la dernière valeur', () => {
  it('reste au-dessus du point quand la tendance est plate ou remonte', () => {
    expect(chartModel(days('2026-11-01', Array.from({ length: 20 }, () => 90))).last?.labelBelow).toBe(false);
    expect(chartModel(days('2026-11-01', Array.from({ length: 20 }, (_, i) => 90 + i * 0.2))).last?.labelBelow).toBe(false);
  });

  it('passe dessous quand le trait descend fort juste avant le dernier point', () => {
    expect(chartModel(days('2026-11-01', Array.from({ length: 20 }, (_, i) => 100 - i * 0.5))).last?.labelBelow).toBe(true);
  });
});

describe('grande courbe : dates, sport, plus bas', () => {
  const long = (n: number, f: (i: number) => number) => days('2026-03-15', Array.from({ length: n }, (_, i) => f(i)));

  it('écrit le début et la fin sur un mois, puis des débuts de mois, jamais plus de cinq', () => {
    expect(chartModel(long(20, () => 90)).dates.map((d) => d.label)).toEqual(['15 mars', '3 avr.']);
    expect(chartModel(long(91, () => 90), { range: 91 }).dates.map((d) => d.label)).toEqual(['avr.', 'mai', 'juin']);
    for (const n of [200, 365, 800, 1500]) {
      const { dates } = chartModel(long(n, (i) => 100 - i * 0.01), { range: null });
      expect(dates.length, `${n} jours`).toBeGreaterThanOrEqual(2);
      expect(dates.length, `${n} jours`).toBeLessThanOrEqual(5);
      for (let i = 1; i < dates.length; i++) expect(dates[i].x - dates[i - 1].x).toBeGreaterThan(38);
    }
  });

  it('gradue en nombres ronds, sans en écrire trop', () => {
    for (const drop of [0, 0.5, 2, 5, 9, 18, 40, 70]) {
      const small = chartModel(long(30, (i) => 130 - (drop * i) / 29)), tall = chartModel(long(30, (i) => 130 - (drop * i) / 29), { height: CHART.tall });
      expect(small.ticks.length, `−${drop} kg`).toBeGreaterThanOrEqual(2);
      expect(small.ticks.length).toBeLessThanOrEqual(4);
      expect(tall.ticks.length).toBeLessThanOrEqual(6);
      for (const t of [...small.ticks, ...tall.ticks]) expect((t.value * 2) % 1).toBe(0);
    }
  });

  it('marque le plus bas, sauf si rien n’a vraiment baissé', () => {
    const m = chartModel(long(12, (i) => (i < 8 ? 90 - i * 0.2 : 88.6 + (i - 7) * 0.1)));
    expect(m.low).toMatchObject({ date: '2026-03-22', now: false });
    expect(m.low!.value).toBeCloseTo(88.6, 5);
    expect(chartModel(long(12, (i) => 90 - i * 0.1)).low!.now).toBe(true);
    expect(chartModel(long(12, () => 90)).low).toBeNull();
    expect(chartModel(long(12, (i) => 90 + i * 0.1)).low).toBeNull();
    expect(chartModel(long(3, (i) => 90 - i)).low).toBeNull();
  });

  it('montre les séances de sport tant qu’on peut les distinguer', () => {
    const sporty = long(120, () => 90).map((d, i) => ({ ...d, sport: i % 3 === 0 }));
    expect(chartModel(sporty).sports).toHaveLength(10);
    expect(chartModel(sporty, { range: null }).sports).toEqual([]);
  });

  it('ne fait pas se chevaucher les noms des repères : le plus récent garde le sien', () => {
    const marks = ['2026-04-10', '2026-04-12', '2026-03-20'].map((date) => ({ date, label: 'Battle' }));
    expect(chartModel(long(40, () => 90), { range: null, marks }).marks.map((m) => [m.date, m.label])).toEqual([['2026-03-20', 'Battle'], ['2026-04-10', ''], ['2026-04-12', 'Battle']]);
  });

  it('chaque jour affiché se lit, pesé ou non', () => {
    const m = chartModel(days('2026-11-01', [90, null, 89.8]));
    expect(m.days.map((d) => [d.date, d.weight, d.trend])).toEqual([['2026-11-01', 90, 90], ['2026-11-02', null, 90], ['2026-11-03', 89.8, 89.8]]);
    expect(m.delta).toBeCloseTo(-0.2, 5);
  });
});
