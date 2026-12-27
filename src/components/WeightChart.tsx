import { CHART, chartModel, shortDate, type ChartDay, type ChartModel } from '@/lib/weight-chart';

const kg = (n: number) => n.toLocaleString('fr-FR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });

/** Cartouche de la dernière valeur. */
const TAG = { w: 50, h: 22, gap: 9 } as const;
/** Le dessin rétrécit avec l'écran : ses textes grossissent d'autant, pour rester lisibles sur un petit téléphone. */
const TXT = 'text-[13px] max-[389px]:text-[14.5px] max-[359px]:text-[16.5px]';

/**
 * Où poser le cartouche : à droite, juste au-dessus ou juste en dessous de tout ce qui passe là (trait et pesées),
 * pour ne jamais rien recouvrir. Le côté que laisse libre la pente d'abord ; l'autre s'il n'y a pas la place.
 */
function tagFor(m: ChartModel, line: boolean): { x: number; y: number } {
  const { W, H, bottom } = CHART, last = m.last!;
  const x = Math.min(line ? last.x + 7 - TAG.w : last.x - TAG.w / 2, W - TAG.w - 1);
  const trend = [...m.path.matchAll(/(-?[\d.]+) (-?[\d.]+)/g)].map((v) => ({ x: Number(v[1]), y: Number(v[2]) }));
  const near = [...trend, ...m.points].filter((p) => p.x > x - 6).map((p) => p.y).concat(last.y);
  const above = Math.min(...near) - TAG.gap - TAG.h, below = Math.max(...near) + TAG.gap;
  const fits = (y: number) => y >= 1 && y + TAG.h <= H - bottom + 2;
  const [first, second] = last.labelBelow ? [below, above] : [above, below];
  return { x, y: fits(first) ? first : fits(second) ? second : Math.max(1, above) };
}

/**
 * Courbe de pesées du joueur, en kilos : points = pesées, trait jaune = tendance lissée.
 * Toujours réservée à son propriétaire (les autres joueurs ne voient que des %).
 */
export function WeightChart({ days, range = 30, marker = null, target = null, label = 'Courbe de tes pesées' }: {
  days: ChartDay[];
  /** Nombre de jours affichés ; null = tout l'historique. */
  range?: number | null;
  /** Repère vertical, par exemple le début de la battle. */
  marker?: { date: string; label: string } | null;
  /** Prochain palier (poids en kg, et son nom pour la légende) : tracé seulement s'il est assez proche de la courbe. */
  target?: { weight: number; label: string } | null;
  label?: string;
}) {
  const m = chartModel(days, range, marker, target);
  if (m.empty) return <p className="text-sm text-lilas">Ta courbe démarre à ta première pesée.</p>;
  const { W, H, left, right, bottom } = CHART;
  const aria = `${label} : ${m.count} pesée${m.count > 1 ? 's' : ''} du ${shortDate(m.from)} au ${shortDate(m.to)}, de ${kg(m.firstWeight!)} à ${kg(m.lastWeight!)} kg${m.last ? `, tendance ${kg(m.last.value)} kg` : ''}${m.target ? `, prochain palier à ${kg(m.target.weight)} kg` : ''}.`;
  const line = m.path.includes('L');
  // Sur un long historique, des points plus petits pour ne pas noyer la tendance
  const dot = m.count > 60 ? { r: 1.7, sw: 0.8 } : m.count > 35 ? { r: 2.4, sw: 1.1 } : { r: 3.2, sw: 1.5 };
  const trait = m.count > 60 ? 2.6 : 3.8;
  const tag = m.last ? tagFor(m, line) : null;
  return (
    <div className="flex flex-col gap-1">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full overflow-visible" role="img" aria-label={aria}>
        {m.ticks.map((t) => (
          <g key={t.value}>
            <path d={`M ${left} ${t.y} H ${W - right}`} stroke="#3A1F5E" strokeWidth="1" />
            <text x={left - 6} y={t.y + 4.5} textAnchor="end" className={TXT} fill="#CDB8F0">{kg(t.value)}</text>
          </g>
        ))}
        {m.marker ? (
          <g>
            <path d={`M ${m.marker.x} 14 V ${H - bottom}`} stroke="#2BB5FF" strokeWidth="1.5" strokeDasharray="3 3" />
            <text x={Math.min(Math.max(m.marker.x, left + 18), W - right - 18)} y={11} textAnchor="middle" className={TXT} fontWeight="700" fill="#2BB5FF">{m.marker.label}</text>
          </g>
        ) : null}
        {m.target ? (
          <g>
            <path d={`M ${left} ${m.target.y} H ${W - right}`} stroke="#FFF4E3" strokeOpacity=".8" strokeWidth="1.5" strokeDasharray="5 4" />
            <text x={m.target.side === 'left' ? left + 4 : W - right - 4} y={m.target.y - 5} textAnchor={m.target.side === 'left' ? 'start' : 'end'}
              className={TXT} fontWeight="700" fill="#FFF4E3" stroke="#2A1548" strokeWidth="3.5" paintOrder="stroke">palier {kg(m.target.weight)}</text>
          </g>
        ) : null}
        {m.points.map((p) => <circle key={p.date} cx={p.x} cy={p.y} r={line ? dot.r : 5} fill="#CDB8F0" stroke="#140A22" strokeWidth={line ? dot.sw : 2} />)}
        {/* La tendance est tracée deux fois : l'encre dessous, le jaune dessus, comme un trait de BD. */}
        {line ? [['#140A22', trait + 4], ['#FFD23D', trait]].map(([color, width]) => (
          <path key={color} d={m.path} fill="none" stroke={color as string} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" />
        )) : null}
        {m.last && tag ? (
          <g>
            {line ? <circle cx={m.last.x} cy={m.last.y} r={6} fill="#FFD23D" stroke="#140A22" strokeWidth={2.5} /> : null}
            <rect x={tag.x} y={tag.y} width={TAG.w} height={TAG.h} rx={6} fill={line ? '#FFD23D' : '#FFF4E3'} stroke="#140A22" strokeWidth={2} />
            <text x={tag.x + TAG.w / 2} y={tag.y + TAG.h / 2} dominantBaseline="central" textAnchor="middle" className={TXT} fontWeight="800" fill="#140A22">{kg(m.last.value)}</text>
          </g>
        ) : null}
        <text x={left} y={H - 6} className={TXT} fill="#CDB8F0">{shortDate(m.from)}</text>
        {m.to !== m.from ? <text x={W - right} y={H - 6} textAnchor="end" className={TXT} fill="#CDB8F0">{shortDate(m.to)}</text> : null}
      </svg>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[12px] text-lilas">
        <span className="flex items-center gap-1.5"><span aria-hidden className="inline-block size-2.5 rounded-full border border-encre bg-lilas" /> tes pesées</span>
        <span className="flex items-center gap-1.5"><span aria-hidden className="inline-block h-1 w-5 rounded bg-soleil" /> ta tendance (kg)</span>
        {m.target ? <span className="flex items-center gap-1.5"><span aria-hidden className="inline-block w-5 border-t-2 border-dashed border-creme" /> prochain palier ({m.target.label})</span> : null}
        {m.count < 2 ? <span className="text-creme">Encore une pesée et ta courbe se dessine.</span> : null}
      </div>
    </div>
  );
}
