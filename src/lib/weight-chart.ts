// Géométrie de la courbe de pesées (pure, testée) : le composant WeightChart ne fait que la dessiner.

export interface ChartDay { date: string; weight: number | null; trend: number | null; sport?: boolean }
/** Repère vertical : le début d'une battle, par exemple. */
export interface ChartMark { date: string; label: string }
export interface ChartTarget { weight: number; label: string }

export interface ChartOptions {
  /** Nombre de jours affichés ; null = tout l'historique. */
  range?: number | null;
  marks?: ChartMark[];
  /** Prochain palier (poids en kg). */
  target?: ChartTarget | null;
  /** Hauteur du dessin : CHART.H (petite carte) ou CHART.tall (la grande courbe du profil). */
  height?: number;
}

export const CHART = { W: 340, H: 158, tall: 214, left: 38, right: 12, top: 18, bottom: 32 } as const;

export interface ChartModel {
  /** Aucune pesée dans la période. */
  empty: boolean;
  /** Nombre de pesées dans la période. */
  count: number;
  from: string;
  to: string;
  height: number;
  /** Les jours affichés, un par un : ce que lit le doigt posé sur la courbe. */
  days: (ChartDay & { x: number; y: number | null })[];
  points: { x: number; y: number; date: string; weight: number }[];
  /** Tracé SVG de la tendance, et la surface dessous. */
  path: string;
  area: string;
  /** Graduations horizontales (kg), de haut en bas. */
  ticks: { y: number; value: number }[];
  /** Dates écrites sous la courbe. */
  dates: { x: number; label: string; anchor: 'start' | 'middle' | 'end' }[];
  /** Séances de sport ; vide quand la période est trop longue pour les distinguer. */
  sports: number[];
  /** Dernier point de la tendance ; `labelBelow` = le trait passe au-dessus à gauche, l'étiquette va donc dessous. */
  last: { x: number; y: number; value: number; labelBelow: boolean } | null;
  /** Tendance la plus basse de la période, si elle a vraiment baissé ; `now` = c'est aujourd'hui. */
  low: { x: number; y: number; value: number; date: string; now: boolean } | null;
  /** Variation de la tendance sur la période. */
  delta: number | null;
  /** Repères qui tombent dans la période ; `label` est vide quand il en chevaucherait un plus récent. */
  marks: { x: number; date: string; label: string }[];
  /** Trait horizontal du prochain palier, quand il tient dans le cadre (voir chartModel) ; `side` = côté libre pour son étiquette. */
  target: { y: number; weight: number; label: string; side: 'left' | 'right' } | null;
  firstWeight: number | null;
  lastWeight: number | null;
}

const MOIS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];

/** '2026-11-12' → '12 nov.' */
export function shortDate(date: string): string {
  const [, m, d] = date.split('-').map(Number);
  return `${d === 1 ? '1er' : d} ${MOIS[m - 1]}`;
}

const r1 = (n: number) => Math.round(n * 10) / 10;
const STEPS = [0.5, 1, 2, 5, 10, 20, 50];

/** Multiples ronds compris entre lo et hi, au plus `max`, du plus haut au plus bas. */
function niceTicks(lo: number, hi: number, max: number): number[] {
  for (const step of STEPS) {
    const from = Math.ceil(lo / step - 1e-9), to = Math.floor(hi / step + 1e-9);
    if (to - from < max) return Array.from({ length: to - from + 1 }, (_, i) => (to - i) * step);
  }
  return [hi, lo];
}

/** Sous la courbe : le début et la fin sur un mois ou deux, puis les débuts de mois, éclaircis si besoin. */
function dateLabels(days: ChartDay[], x: (i: number) => number): ChartModel['dates'] {
  const n = days.length, from = days[0].date, to = days[n - 1].date;
  if (n === 1) return [{ x: x(0), label: shortDate(from), anchor: 'middle' }];
  const firsts = days.flatMap((d, i) => (d.date.endsWith('-01') ? [i] : []));
  if (n <= 45 || firsts.length < 2) {
    return [{ x: x(0), label: shortDate(from), anchor: 'start' }, { x: x(n - 1), label: shortDate(to), anchor: 'end' }];
  }
  const every = [1, 2, 3, 6, 12].find((k) => firsts.length / k <= 5) ?? 12;
  // On compte depuis janvier, pour que les mois écrits restent les mêmes d'un jour à l'autre.
  return firsts.filter((i) => (Number(days[i].date.slice(5, 7)) - 1) % every === 0)
    .filter((i) => x(i) <= CHART.W - CHART.right - 10)
    .map((i) => {
      const [y, m] = days[i].date.split('-').map(Number);
      return { x: x(i), label: every >= 6 || (m === 1 && every > 1) ? `${MOIS[m - 1]} ${String(y).slice(2)}` : MOIS[m - 1], anchor: 'middle' as const };
    });
}

/**
 * Prépare la courbe des `range` derniers jours (toute la série si `range` est nul).
 * L'axe vertical est en kg, calé sur des demi-kilos, avec au moins 1 kg d'amplitude
 * pour qu'une variation de 200 g ne ressemble pas à une chute libre.
 * `target` (prochain palier, en kg) est tracé s'il tombe dans les valeurs affichées, ou si l'axe peut descendre
 * jusqu'à lui sans plus que doubler d'amplitude : un palier lointain écraserait la courbe, il n'est alors pas tracé.
 */
export function chartModel(all: ChartDay[], { range = 30, marks = [], target = null, height = CHART.H }: ChartOptions = {}): ChartModel {
  const shownDays = range && all.length > range ? all.slice(-range) : all;
  const n = shownDays.length;
  const weights = shownDays.filter((d): d is ChartDay & { weight: number } => d.weight !== null);
  const base = { from: shownDays[0]?.date ?? '', to: shownDays[n - 1]?.date ?? '', height, count: weights.length };
  if (!weights.length) {
    return {
      ...base, empty: true, days: [], points: [], path: '', area: '', ticks: [], dates: [], sports: [], last: null, low: null, delta: null,
      marks: [], target: null, firstWeight: null, lastWeight: null
    };
  }
  const values = shownDays.flatMap((d) => [d.weight, d.trend]).filter((v): v is number => v !== null);
  const max = Math.max(...values);
  let min = Math.min(...values);
  // L'amplitude se juge sur la tendance : une pesée isolée, très basse, ne fait pas apparaître un palier lointain.
  const trends = shownDays.flatMap((d) => (d.trend === null ? [] : [d.trend])), low0 = trends.length ? Math.min(...trends) : min;
  const shown = !!target && target.weight <= max && low0 - target.weight <= Math.max(1, trends.length ? Math.max(...trends) - low0 : 0) + 1e-9;
  if (shown) min = Math.min(min, target.weight);
  let lo = Math.floor((min - 0.15) * 2) / 2, hi = Math.ceil((max + 0.15) * 2) / 2;
  if (hi - lo < 1) { const mid = (lo + hi) / 2; lo = Math.floor((mid - 0.5) * 2) / 2; hi = lo + 1; }
  const { W, left, right, top, bottom } = CHART, floor = height - bottom;
  const x = (i: number) => r1(n === 1 ? (left + W - right) / 2 : left + (i * (W - left - right)) / (n - 1));
  const y = (v: number) => r1(top + ((hi - v) / (hi - lo)) * (floor - top));

  const days = shownDays.map((d, i) => ({ ...d, x: x(i), y: d.trend === null ? null : y(d.trend) }));
  const line = days.flatMap((d) => (d.trend === null ? [] : [{ x: d.x, y: d.y!, value: d.trend, date: d.date }]));
  const path = line.map((p, i) => `${i ? 'L' : 'M'}${p.x} ${p.y}`).join(' ');
  const end = line[line.length - 1];
  // L'étiquette de la dernière valeur se place en haut à gauche du point, sauf si le trait y passe déjà.
  const last: ChartModel['last'] = end
    ? { x: end.x, y: end.y, value: end.value, labelBelow: line.some((p) => p.x >= end.x - 34 && p.x <= end.x - 8 && p.y < end.y - 4) }
    : null;
  // Le plus bas : sa date la plus récente. Au moins une semaine et 100 g de baisse, sinon ce n'est qu'un frémissement.
  const best = line.reduce<typeof end | null>((m, p) => (!m || p.value <= m.value + 1e-9 ? p : m), null);
  const low = best && line.length >= 7 && line[0].value - best.value >= 0.1 - 1e-9 ? { ...best, now: best.date === end.date } : null;

  const at = new Map(days.map((d) => [d.date, d.x]));
  const placed = marks.filter((m) => at.has(m.date)).map((m) => ({ x: at.get(m.date)!, date: m.date, label: m.label })).sort((a, b) => b.x - a.x);
  let limit = Infinity;
  for (const m of placed) { const half = m.label.length * 3.8 + 5; if (m.x + half > limit) m.label = ''; else limit = m.x - half; }

  const points = days.flatMap((d) => (d.weight === null ? [] : [{ x: d.x, y: y(d.weight), date: d.date, weight: d.weight }]));
  // L'étiquette du palier se pose au-dessus du trait, à gauche ; à droite si des pesées ou la tendance occupent la place.
  const ty = shown ? y(target.weight) : 0;
  const busy = (x0: number, x1: number) => [...points, ...line].some((p) => p.x >= x0 && p.x <= x1 && p.y >= ty - 16 && p.y <= ty + 3);
  const side = !busy(left, left + 72) || busy(W - right - 72, W - right) ? 'left' as const : 'right' as const;
  return {
    ...base,
    empty: false,
    days,
    points,
    path,
    area: line.length > 1 ? `${path} L${end.x} ${floor} L${line[0].x} ${floor} Z` : '',
    ticks: niceTicks(lo, hi, height > CHART.H ? 6 : 4).map((value) => ({ y: y(value), value })),
    dates: dateLabels(shownDays, x),
    sports: n <= 100 ? days.filter((d) => d.sport).map((d) => d.x) : [],
    last,
    low,
    delta: line.length > 1 ? end.value - line[0].value : null,
    marks: placed.reverse(),
    target: shown ? { y: ty, weight: target.weight, label: target.label, side } : null,
    firstWeight: weights[0].weight,
    lastWeight: weights[weights.length - 1].weight
  };
}
