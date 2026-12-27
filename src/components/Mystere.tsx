import { Fighter } from '@/components/Fighter';
import { BD_FRAME } from '@/components/BdFighter';
import { poseFor, spriteUrl } from '@/lib/fighter/bd';
import type { BdKey } from '@/lib/fighter/types';

const OR = '#FFD23D';

/**
 * L'adversaire mystère : la silhouette d'un combattant dessiné, à contre-jour, avec un « ? » à la place du visage.
 * Elle tient dans le même cadre que `Fighter`. Sans les dessins (`bd` faux), c'est la silhouette du générateur.
 */
export function Mystere({ bd, who = 'tornado', w, flip = true }: { bd: boolean; who?: BdKey; w: number; flip?: boolean }) {
  const { pose, meta } = poseFor(who, 'garde');
  const k = w / BD_FRAME.w, url = spriteUrl(who, pose);
  const headX = BD_FRAME.cx + (flip ? meta.ax - meta.head[0] : meta.head[0] - meta.ax);
  return (
    <div className="relative" style={{ width: w, height: Math.round((w * 4) / 3) }} aria-hidden>
      {bd ? (
        <div className="absolute inset-0" style={{ transform: flip ? 'scaleX(-1)' : undefined }}>
          <span className="absolute rounded-full" style={{ left: 17 * k, top: 178 * k, width: 116 * k, height: 18 * k, background: 'radial-gradient(closest-side, rgba(20,10,34,.6), rgba(20,10,34,0))' }} />
          <span className="absolute" style={{ left: (BD_FRAME.cx - meta.ax) * k, top: (BD_FRAME.ground - meta.h) * k, width: meta.w * k, height: meta.h * k }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={url} alt="" draggable={false} className="size-full max-w-none" style={{ filter: `brightness(0) drop-shadow(2px 0 0 ${OR}) drop-shadow(-2px 0 0 ${OR}) drop-shadow(0 -2px 0 ${OR})` }} />
            {/* La nuit par-dessus : elle bouche les traits d'encre un peu transparents, où le liseré doré se verrait. */}
            <span className="absolute inset-0" style={{ background: 'linear-gradient(180deg,#4A2A78,#1C0E33 70%)', WebkitMask: `url(${url}) 0 0 / 100% 100%`, mask: `url(${url}) 0 0 / 100% 100%` }} />
          </span>
        </div>
      ) : <Fighter cfg={{ k: 0.42, ghost: true, flip, w }} />}
      <span className="stroke-text absolute -translate-x-1/2 -translate-y-1/2 font-sans font-black italic leading-none text-soleil"
        style={{ left: (bd ? headX : BD_FRAME.cx) * k, top: (bd ? BD_FRAME.ground - meta.h + meta.head[1] : 30) * k, fontSize: 46 * k }}>?</span>
    </div>
  );
}
