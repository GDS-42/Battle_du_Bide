'use client';
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { CHART, chartModel, shortDate, type ChartDay, type ChartMark, type ChartModel, type ChartTarget } from '@/lib/weight-chart';

const kg = (n: number) => n.toLocaleString('fr-FR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
/** Un écart, toujours signé : « −0,4 », « +0,2 », « 0,0 ». */
const gap = (n: number) => `${Math.abs(n) < 0.05 ? '' : n < 0 ? '−' : '+'}${kg(Math.abs(n))}`;
const JOURS = ['dim.', 'lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.'];
const dayLabel = (date: string) => `${JOURS[new Date(`${date}T12:00:00Z`).getUTCDay()]} ${shortDate(date)}`;

/** Cartouche de la dernière valeur. */
const TAG = { w: 50, h: 22, gap: 9 } as const;
/** Le dessin rétrécit avec l'écran : ses textes grossissent d'autant, pour rester lisibles sur un petit téléphone. */
const TXT = 'text-[12.5px] max-[389px]:text-[14px] max-[359px]:text-[16px]';

const PERIODS: { days: number | null; label: string; title: string }[] = [
  { days: 30, label: '1 mois', title: 'Sur 30 jours' }, { days: 91, label: '3 mois', title: 'Sur 3 mois' },
  { days: 365, label: '1 an', title: 'Sur un an' }, { days: null, label: 'Tout', title: '' }
];

/**
 * Où poser le cartouche : à droite, juste au-dessus ou juste en dessous de tout ce qui passe là (trait et pesées),
 * pour ne jamais rien recouvrir. Le côté que laisse libre la pente d'abord ; l'autre s'il n'y a pas la place.
 */
function tagFor(m: ChartModel, line: boolean): { x: number; y: number } {
  const { W, bottom } = CHART, last = m.last!;
  const x = Math.min(line ? last.x + 7 - TAG.w : last.x - TAG.w / 2, W - TAG.w - 1);
  const near = [...m.days.flatMap((d) => (d.y === null ? [] : [{ x: d.x, y: d.y }])), ...m.points].filter((p) => p.x > x - 6).map((p) => p.y).concat(last.y);
  const above = Math.min(...near) - TAG.gap - TAG.h, below = Math.max(...near) + TAG.gap;
  const fits = (y: number) => y >= 1 && y + TAG.h <= m.height - bottom + 2;
  const [first, second] = last.labelBelow ? [below, above] : [above, below];
  return { x, y: fits(first) ? first : fits(second) ? second : Math.max(1, above) };
}

const HINT = 'Glisse le doigt sur la courbe pour lire un jour.';
const STAR = 'M0 -7.5 2.2 -2.6 7.4 -2.2 3.4 1.2 4.7 6.4 0 3.6 -4.7 6.4 -3.4 1.2 -7.4 -2.2 -2.2 -2.6Z';

/**
 * Courbe de pesées du joueur, en kilos : points = pesées, trait jaune = tendance lissée, étoile = son plus bas.
 * On pose le doigt (ou la souris, ou les flèches du clavier) pour lire un jour.
 * Toujours réservée à son propriétaire (les autres joueurs ne voient que des %).
 */
export function WeightChart({ days, periods = false, marks = [], target = null, record = true, label = 'Courbe de tes pesées' }: {
  days: ChartDay[];
  /** Grande courbe avec choix de la période ; sinon, une petite carte des 30 derniers jours. */
  periods?: boolean;
  marks?: ChartMark[];
  /** Prochain palier (poids en kg, et son nom pour la légende) : tracé seulement s'il est assez proche de la courbe. */
  target?: ChartTarget | null;
  /** Fêter le point le plus bas. Non quand descendre n'est pas un objectif. */
  record?: boolean;
  label?: string;
}) {
  const [range, setRange] = useState<number | null>(30);
  const [sel, setSel] = useState<number | null>(null);
  const svg = useRef<SVGSVGElement>(null);
  const uid = useId();
  const m = useMemo(
    () => chartModel(days, { range: periods ? range : 30, marks, target, height: periods ? CHART.tall : CHART.H }),
    [days, periods, range, marks, target]
  );
  // Au doigt, la bulle reste pour qu'on ait le temps de lire ; toucher ailleurs la referme.
  const reading = sel !== null;
  useEffect(() => {
    if (!reading) return;
    const close = (e: PointerEvent) => { if (!svg.current?.contains(e.target as Node)) setSel(null); };
    document.addEventListener('pointerdown', close);
    return () => document.removeEventListener('pointerdown', close);
  }, [reading]);
  if (!days.some((d) => d.weight !== null)) return <p className="text-sm text-lilas">Ta courbe démarre à ta première pesée.</p>;

  const { W, left, right, bottom } = CHART, H = m.height, floor = H - bottom;
  // Une période n'est proposée que si elle en montre moins que « Tout ».
  const choices = PERIODS.filter((p) => days.length > (p.days ?? 30));
  const picker = periods && choices.length > 1 ? (
    <div className="flex gap-1.5" role="group" aria-label="Période affichée">
      {choices.map((p) => (
        <button key={p.label} type="button" className="pill min-h-11 flex-1 px-2" aria-pressed={range === p.days} onClick={() => { setRange(p.days); setSel(null); }}>{p.label}</button>
      ))}
    </div>
  ) : null;
  if (m.empty) return <div className="flex flex-col gap-3">{picker}<p className="py-6 text-center text-sm text-lilas">Pas de pesée sur cette période. La prochaine relance la courbe.</p></div>;

  const line = m.path.includes('L');
  const title = m.days.length < days.length ? PERIODS.find((p) => p.days === (periods ? range : 30))!.title : `Depuis le ${shortDate(m.from)}`;
  // Sur un long historique, des points plus petits pour ne pas noyer la tendance
  const dot = m.count > 120 ? { r: 1.3, sw: 0 } : m.count > 60 ? { r: 1.8, sw: 0.8 } : m.count > 35 ? { r: 2.4, sw: 1.1 } : { r: 3.2, sw: 1.5 };
  const trait = m.count > 60 ? 2.6 : 3.6;
  const tag = m.last ? tagFor(m, line) : null;
  const star = record && m.low && !m.low.now ? m.low : null;
  const top = record && !!m.low?.now;

  const read = (i: number) => {
    const d = m.days[i];
    return `${dayLabel(d.date)} : ${d.trend !== null ? `tendance ${kg(d.trend)} kg` : 'pas encore de tendance'}, ${d.weight !== null ? `pesée ${kg(d.weight)} kg` : 'pas de pesée'}${d.sport ? ', sport' : ''}`;
  };
  /** Le jour le plus proche du doigt : on vise une date, jamais un point de trois pixels. */
  const pick = (clientX: number) => {
    const box = svg.current!.getBoundingClientRect(), px = ((clientX - box.left) / box.width) * W;
    const step = m.days.length > 1 ? (W - left - right) / (m.days.length - 1) : 1;
    setSel(m.days.length > 1 ? Math.max(0, Math.min(m.days.length - 1, Math.round((px - left) / step))) : 0);
  };
  const cur = sel !== null ? m.days[Math.min(sel, m.days.length - 1)] : null;
  const curMark = cur ? marks.find((k) => k.date === cur.date) : null;
  const aria = `${label} : ${m.count} pesée${m.count > 1 ? 's' : ''} du ${shortDate(m.from)} au ${shortDate(m.to)}, de ${kg(m.firstWeight!)} à ${kg(m.lastWeight!)} kg${m.last ? `, tendance ${kg(m.last.value)} kg` : ''}${m.target ? `, prochain palier à ${kg(m.target.weight)} kg` : ''}.`;

  return (
    <div className="flex flex-col gap-2">
      {picker}
      <div>
        {/* Une seule ligne, deux usages : le bilan de la période, ou la bulle du jour que l'on touche. */}
        <div className="relative h-[54px]">
          {cur ? (
            <div className="pointer-events-none absolute inset-x-0 bottom-[5px]">
              <div className="bulle-courbe" style={{ left: `clamp(0px, calc(${(cur.x / W) * 100}% - 96px), calc(100% - 192px))` }}>
                <div className="text-[12px] leading-tight">{dayLabel(cur.date)}{curMark ? <b> · {curMark.label}</b> : null}{cur.sport ? <b> · sport</b> : null}</div>
                <div className="whitespace-nowrap leading-tight">
                  <b className="font-sans text-[19px] font-black italic">{cur.trend !== null ? kg(cur.trend) : '—'}</b><span className="text-[12px]"> kg · {cur.weight !== null ? <>pesée {kg(cur.weight)}</> : 'pas de pesée'}</span>
                </div>
              </div>
              <span aria-hidden className="bulle-courbe-pointe" style={{ left: `${(cur.x / W) * 100}%` }} />
            </div>
          ) : (
            <div className="flex h-full items-center justify-between gap-3">
              {/* Sur la grande courbe, tout l'historique est déjà résumé au-dessus : on ne le répète pas. */}
              {periods && m.days.length === days.length && line ? <span className="max-w-[190px] text-[12.5px] leading-snug text-lilas">{HINT}</span> : (
                <div className="shrink-0 whitespace-nowrap">
                  <div className="text-[12.5px] text-lilas">{title}</div>
                  <div className="font-sans text-[20px] font-black italic leading-tight">
                    {m.delta === null ? `${kg(m.lastWeight!)} kg` : Math.abs(m.delta) < 0.05 ? 'stable' : `${gap(m.delta)} kg`}
                  </div>
                </div>
              )}
              {top ? <span className="flex items-center gap-1.5 whitespace-nowrap text-[14px] font-bold text-soleil"><Star />Ton plus bas !</span>
                : !line ? <span className="max-w-[170px] text-right text-[13px] leading-snug">Encore une pesée et ta courbe se dessine.</span>
                : periods && m.days.length === days.length ? null : <span className="max-w-[150px] text-right text-[12.5px] leading-snug text-lilas">{HINT}</span>}
            </div>
          )}
        </div>
        <div className="relative rounded-lg has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-soleil">
          <svg ref={svg} viewBox={`0 0 ${W} ${H}`} className="block w-full touch-pan-y select-none overflow-visible" role="img" aria-label={aria}
            onPointerDown={(e) => pick(e.clientX)} onPointerMove={(e) => pick(e.clientX)}
            onPointerLeave={(e) => { if (e.pointerType === 'mouse') setSel(null); }} onPointerCancel={() => setSel(null)}>
            <defs>
              <linearGradient id={`${uid}s`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#FFD23D" stopOpacity=".3" /><stop offset="1" stopColor="#FFD23D" stopOpacity="0" /></linearGradient>
            </defs>
            <rect width={W} height={H} fill="transparent" />
            {m.ticks.map((t) => (
              <g key={t.value}>
                <path d={`M ${left} ${t.y} H ${W - right}`} stroke="#4A2A78" strokeWidth="1" />
                <text x={left - 6} y={t.y + 4.5} textAnchor="end" className={TXT} fill="#CDB8F0">{t.value.toLocaleString('fr-FR')}</text>
              </g>
            ))}
            {m.dates.map((d) => <text key={d.x} x={d.x} y={H - 5} textAnchor={d.anchor} className={TXT} fill="#CDB8F0">{d.label}</text>)}
            {m.marks.map((k) => (
              <g key={k.date}>
                <path d={`M ${k.x} ${k.label ? 14 : 18} V ${floor}`} stroke="#2BB5FF" strokeWidth="1.5" strokeDasharray="3 3" />
                {k.label ? <text x={Math.min(Math.max(k.x, left + k.label.length * 3.6), W - right - k.label.length * 3.6)} y={11} textAnchor="middle" className={TXT} fontWeight="700" fill="#A9DEFF">{k.label}</text> : null}
              </g>
            ))}
            {line ? <path key={`a${range}`} d={m.area} fill={`url(#${uid}s)`} className="courbe-aire" /> : null}
            {m.target ? (
              <g>
                <path d={`M ${left} ${m.target.y} H ${W - right}`} stroke="#FFF4E3" strokeOpacity=".8" strokeWidth="1.5" strokeDasharray="6 4" />
                <text x={m.target.side === 'left' ? left + 4 : W - right - 4} y={m.target.y - 5} textAnchor={m.target.side === 'left' ? 'start' : 'end'}
                  className={TXT} fontWeight="700" fill="#FFF4E3" stroke="#2A1548" strokeWidth="3.5" paintOrder="stroke">palier {kg(m.target.weight)}</text>
              </g>
            ) : null}
            {m.points.map((p) => <circle key={p.date} cx={p.x} cy={p.y} r={line ? dot.r : 5} fill="#CDB8F0" stroke="#140A22" strokeWidth={line ? dot.sw : 2} />)}
            {/* La tendance est tracée deux fois : l'encre dessous, le jaune dessus, comme un trait de BD. */}
            {line ? [['#140A22', trait + 3.6], ['#FFD23D', trait]].map(([color, width]) => (
              <path key={`${color}${range}`} d={m.path} pathLength={1} className="courbe-trait" fill="none" stroke={color as string} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" />
            )) : null}
            {/* Le sport, sur sa propre ligne : un losange bleu par séance. */}
            {m.sports.map((x) => <path key={x} d={`M${x} ${floor + 3}l3.6 4.6-3.6 4.6-3.6-4.6z`} fill="#2BB5FF" stroke="#140A22" strokeWidth="1" />)}
            {star ? <path d={STAR} transform={`translate(${star.x} ${star.y})`} fill="#FFF4E3" stroke="#140A22" strokeWidth="1.8" strokeLinejoin="round" /> : null}
            {m.last && tag && !cur ? (
              <g>
                {line ? (top ? <path d={STAR} transform={`translate(${m.last.x} ${m.last.y}) scale(1.25)`} fill="#FFF4E3" stroke="#140A22" strokeWidth="1.8" strokeLinejoin="round" />
                  : <circle cx={m.last.x} cy={m.last.y} r={6} fill="#FFD23D" stroke="#140A22" strokeWidth={2.5} />) : null}
                <rect x={tag.x} y={tag.y} width={TAG.w} height={TAG.h} rx={6} fill={line ? '#FFD23D' : '#FFF4E3'} stroke="#140A22" strokeWidth={2} />
                <text x={tag.x + TAG.w / 2} y={tag.y + TAG.h / 2} dominantBaseline="central" textAnchor="middle" className={TXT} fontWeight="800" fill="#140A22">{kg(m.last.value)}</text>
              </g>
            ) : null}
            {cur ? (
              <g>
                <path d={`M ${cur.x} 0 V ${floor}`} stroke="#FFF4E3" strokeWidth="1.5" />
                {cur.y !== null ? <circle cx={cur.x} cy={cur.y} r={6.5} fill="#FFD23D" stroke="#140A22" strokeWidth={2.5} /> : null}
              </g>
            ) : null}
          </svg>
          {/* Le même geste au clavier et au lecteur d'écran : un curseur, un cran par jour. */}
          {m.days.length > 1 ? (
            <input type="range" className="sr-only" min={0} max={m.days.length - 1} step={1} value={sel ?? m.days.length - 1} aria-label="Lire la courbe jour par jour" aria-valuetext={read(sel ?? m.days.length - 1)}
              onChange={(e) => setSel(Number(e.target.value))} onKeyDown={() => { if (sel === null) setSel(m.days.length - 1); }} onBlur={() => setSel(null)} />
          ) : null}
        </div>
      </div>
      <ul className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[12px] text-lilas">
        {line ? <Key text="ta tendance"><span className="h-1 w-5 rounded bg-soleil" /></Key> : null}
        <Key text="tes pesées"><span className="size-2.5 rounded-full border border-encre bg-lilas" /></Key>
        {star ? <Key text={`ton plus bas, ${kg(star.value)}`}><Star /></Key> : null}
        {m.sports.length ? <Key text="sport"><span className="size-[9px] rotate-45 border border-encre bg-neon" /></Key> : null}
        {m.target ? <Key text={`prochain palier (${m.target.label})`}><span className="w-5 border-t-2 border-dashed border-creme" /></Key> : null}
      </ul>
    </div>
  );
}

function Star() {
  return <svg aria-hidden viewBox="-9 -9 18 18" width="16" height="16" className="shrink-0"><path d={STAR} fill="#FFF4E3" stroke="#140A22" strokeWidth="1.8" strokeLinejoin="round" /></svg>;
}

function Key({ text, children }: { text: string; children: React.ReactNode }) {
  return <li className="flex items-center gap-1.5"><span aria-hidden className="grid place-items-center">{children}</span>{text}</li>;
}
