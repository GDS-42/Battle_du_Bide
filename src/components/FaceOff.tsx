import type { FighterRender } from '@/lib/fighter/types';
import { Fighter } from './Fighter';

/**
 * Deux camps face à face, à poser dans une scène (`RingScene`). En équipe, le second se tient derrière le premier,
 * plus petit et dans l'ombre. Ils respirent, sauf si le joueur a demandé moins de mouvement. `inset` les rapproche.
 */
export function FaceOff({ a, b, w = 190, bottom = 24, inset = 0 }: { a: FighterRender[]; b: FighterRender[]; w?: number; bottom?: number; inset?: number }) {
  return (
    <div className="absolute inset-0 isolate overflow-hidden" aria-hidden>
      <Camp side="left" team={a} w={w} bottom={bottom} inset={inset} />
      <Camp side="right" team={b} w={w} bottom={bottom} inset={inset} />
    </div>
  );
}

function Camp({ side, team, w, bottom, inset }: { side: 'left' | 'right'; team: FighterRender[]; w: number; bottom: number; inset: number }) {
  const flip = side === 'right', duo = team.length > 1;
  // Le cadre d'un dessin a de l'air sur les côtés : on déborde un peu, pour des combattants plus grands.
  const edge = inset + Math.round(w * (duo ? 0.06 : -0.09));
  return team.slice(0, 2).map((cfg, i) => (
    <div key={i} className="absolute" style={{ bottom: bottom + (i ? 12 : 0), [side]: i ? edge - Math.round(w * 0.36) : edge, zIndex: i ? 0 : 1, filter: i ? 'brightness(.78)' : undefined }}>
      <div className="bdx-idle" style={{ transformOrigin: '50% 94%', animationDelay: flip ? '-.8s' : undefined }}>
        <Fighter cfg={{ ...cfg, flip, w: i ? Math.round(w * 0.82) : w }} />
      </div>
    </div>
  )).reverse();
}
