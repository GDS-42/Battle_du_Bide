import { bossFighter } from '@/lib/battles';
import { fighterStyle } from '@/lib/look';
import { Fighter } from '@/components/Fighter';
import { RingScene } from '@/components/ui';

/**
 * La façade de la salle, porte d'entrée du jeu : le nom sur la marquise, Le Bide en videur, et ce qu'il a à dire.
 * La scène fait au moins les deux tiers de sa largeur (le format du dessin) : le décor est donc toujours calé sur sa
 * hauteur et centré. Les lettres, placées en fractions de cette hauteur (`cqh`), restent dans la marquise à toutes les largeurs.
 */
export async function Facade({ says }: { says: string }) {
  return (
    <RingScene place="salle" className="box-content shrink-0 border-b-[5px] border-encre [height:max(min(66.7vw,347px),min(52svh,440px))]!">
      <div className="absolute inset-0 [container-type:size]">
        <div role="img" aria-label="Battle du Bide" className="absolute inset-x-0 top-[25.2%] whitespace-nowrap text-center font-display leading-none text-encre">
          <span aria-hidden className="block text-[3.6cqh] tracking-[.12em] text-rouge">CE SOIR</span>
          <span aria-hidden className="mt-[1.5cqh] block text-[7.5cqh] [text-shadow:0_0_1.6cqh_#fff]">BATTLE DU BIDE</span>
        </div>
      </div>
      {/* Sur un écran bas, le décor rétrécit : le videur aussi, pour ne jamais passer devant la marquise. */}
      <div aria-hidden className="absolute bottom-0.5 left-[max(-22px,50%-206px)] origin-bottom-left [@media(max-height:780px)]:scale-[.86] [@media(max-height:640px)]:scale-[.62]">
        <div className="bdx-idle" style={{ transformOrigin: '50% 94%' }}><Fighter cfg={bossFighter({ w: 168 }, await fighterStyle())} /></div>
      </div>
      <p className="bulle absolute bottom-[33%] left-[calc(max(-22px,50%-206px)+158px)] w-max max-w-[168px] text-balance text-[16px] font-bold leading-tight [@media(max-height:640px)]:-translate-x-10">{says}</p>
    </RingScene>
  );
}
