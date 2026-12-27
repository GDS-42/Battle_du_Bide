import type { FighterRender } from '@/lib/fighter/types';
import { BdFace } from './BdFighter';
import { Fighter } from './Fighter';

/** Médaillon d'un combattant : son gros plan dessiné, ou le haut de son tracé quand il n'a pas de dessin. */
export function Portrait({ cfg, size = 48, expr = 'defi', flip, title, className = '' }: { cfg: FighterRender; size?: number; expr?: string; flip?: boolean; title?: string; className?: string }) {
  const w = Math.round(size * 1.5);
  return (
    <span className={`relative block shrink-0 overflow-hidden rounded-full border-[3px] border-encre bg-orange ${className}`}
      style={{ width: size, height: size, backgroundImage: 'linear-gradient(180deg,#E8287C,#F7893B 60%,#FFD23D)' }}>
      {cfg.sprite && !cfg.ghost
        ? <BdFace look={cfg.sprite} expr={expr} size={size - 6} flip={flip} title={title} />
        : <span className="absolute left-1/2 top-0" style={{ marginLeft: -w / 2 }}><Fighter cfg={{ ...cfg, w, flip }} title={title} /></span>}
    </span>
  );
}
