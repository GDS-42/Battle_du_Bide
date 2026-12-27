import Link from 'next/link';
import type { BmiView } from '@/lib/engine/silhouette';
import { Icon, Sticker } from './ui';

const kg = (n: number) => n.toLocaleString('fr-FR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });

/** Palier à tracer sur la courbe du joueur (voir WeightChart). */
export function chartTarget(view: BmiView | null): { weight: number; label: string } | null {
  return view?.step ? { weight: view.step.weight, label: `IMC ${view.step.bmi}` } : null;
}

/** Barre d'avancement biseautée, cousine des barres de vie. Décorative : le texte voisin dit la même chose. */
export function ProgressBar({ ratio, className = 'h-[16px]' }: { ratio: number; className?: string }) {
  const pct = Math.max(0, Math.min(1, ratio)) * 100;
  return (
    <div aria-hidden className={`-skew-x-[16deg] overflow-hidden border-2 border-encre bg-encre shadow-[inset_0_0_0_1px_#5A2A7A] ${className}`}>
      <div className="h-full" style={{ width: `${pct}%`, background: 'linear-gradient(180deg,#FFF0A8 0 34%,#FFD23D 34% 78%,#F0B020 78%)' }} />
    </div>
  );
}

/**
 * IMC du joueur en clair, prochain palier et chemin parcouru depuis son poids de départ.
 * Réservé aux écrans que le joueur est seul à voir : ni l'IMC ni sa catégorie ne sont montrés aux rivaux.
 */
export function BmiTarget({ view, start }: { view: BmiView; start: number | null }) {
  const s = view.step;
  const ratio = s?.progress ?? null;
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-3">
        <p className="flex flex-wrap items-baseline gap-x-2">
          <b className="font-sans text-[22px] font-black italic leading-none">IMC {kg(view.bmi)}</b>
          <span className="text-[13.5px] text-lilas">{view.category}</span>
        </p>
        <Link href="/aide#imc" aria-label="C'est quoi, l'IMC ?" className="-my-2 -mr-2 grid size-11 shrink-0 place-items-center text-lilas"><Icon name="help" size={20} /></Link>
      </div>
      {s ? (
        <div className="flex items-center gap-3">
          <div className="min-w-0 flex-1">
            {ratio !== null && start !== null ? (
              <div role="img" aria-label={`Du départ, ${kg(start)} kg, au palier, ${kg(s.weight)} kg : ${Math.round(ratio * 100)} % du chemin parcouru`}>
                <ProgressBar ratio={ratio} />
                <div className="mt-1 flex justify-between text-[12px] text-lilas"><span>départ {kg(start)}</span><span>palier {kg(s.weight)}</span></div>
              </div>
            ) : null}
            <p className="text-[14px] leading-snug">Encore <b className="text-soleil">{kg(s.left)}&nbsp;kg</b> avant le palier IMC&nbsp;{s.bmi}{ratio === null || start === null ? <>, à {kg(s.weight)}&nbsp;kg</> : null}.</p>
          </div>
          <Sticker name="escabeau" size={58} />
        </div>
      ) : view.low ? (
        <p className="text-[14px] leading-snug">
          Ton IMC est sous 18,5. Le jeu ne remplace pas un médecin : parles-en à un professionnel de santé.
        </p>
      ) : (
        <p className="text-[14px] leading-snug"><b className="text-soleil">Forme équilibrée</b> : plus de palier à franchir, l'objectif est de tenir.</p>
      )}
    </div>
  );
}
