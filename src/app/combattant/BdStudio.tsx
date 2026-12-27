'use client';
import { useState, useTransition } from 'react';
import { BdFace, BdFighter } from '@/components/BdFighter';
import { Icon, Ribbon, RingScene, SectionTitle, Sticker } from '@/components/ui';
import { saveFighter } from '@/app/actions/fighter';
import { bmi, stageLabel } from '@/lib/engine/silhouette';
import { BD_CAST, BD_KEYS, paletteFor } from '@/lib/fighter/bd';
import type { BdKey, SpriteLook } from '@/lib/fighter/types';
import type { StudioInitial } from './FighterStudio';
import { Field, StudioFooter, StudioHeader } from './parts';

/**
 * Studio des combattants dessinés : on choisit son combattant masqué et sa couleur (masque, tenue et gants),
 * puis on remplit sa fiche de combat. L'enregistrement n'envoie que ce choix : le serveur l'ajoute au réglage
 * existant du joueur, sans rien effacer.
 */
export function BdStudio({ initial, look, next }: { initial: StudioInitial; look: { bd: BdKey; color: string }; next: string }) {
  const [step, setStep] = useState<1 | 2>(1);
  const [bd, setBd] = useState<BdKey>(look.bd);
  const [color, setColor] = useState(look.color);
  const [name, setName] = useState(initial.name);
  const [nickname, setNickname] = useState(initial.nickname);
  const [superMove, setSuperMove] = useState(initial.superMove || BD_CAST[look.bd].move);
  const [entrance, setEntrance] = useState(initial.entrance);
  const [height, setHeight] = useState(initial.heightCm ? String(initial.heightCm) : '');
  const [weighTime, setWeighTime] = useState(initial.weighTime || '07:30');
  const [weight, setWeight] = useState(initial.weight ? String(initial.weight).replace('.', ',') : '');
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const info = BD_CAST[bd];
  const palette = paletteFor(bd);
  const w = Number(weight.replace(',', '.')) || null;
  const h = Number(height) || null;
  const b = bmi(w, h);
  const same = (x: string, y: string) => x.toLowerCase() === y.toLowerCase();
  const shown: SpriteLook = { who: bd, color: same(color, info.color) ? null : color };

  // Chaque étape se lit depuis le haut : sans ça, la seconde s'ouvrirait au milieu de la page.
  const go = (n: 1 | 2) => { setStep(n); window.scrollTo(0, 0); };
  const choose = (key: BdKey) => {
    // Le coup spécial proposé suit le combattant, tant que le joueur n'a pas écrit le sien.
    if (!initial.superMove && superMove === BD_CAST[bd].move) setSuperMove(BD_CAST[key].move);
    // La couleur du liseré d'un combattant n'est pas proposée pour lui : on revient alors à sa couleur d'origine.
    if (!paletteFor(key).some(([c]) => same(c, color))) setColor(BD_CAST[key].color);
    setBd(key);
  };

  const submit = () => {
    setError(null);
    start(async () => {
      const res = await saveFighter({
        look: { bd, bdColor: color }, name, nickname, superMove, entrance, heightCm: h ?? 0, weighTime,
        weight: initial.firstTime && w ? w : undefined, next
      });
      if (res && !res.ok) setError(res.error);
    });
  };

  return (
    <div className="mx-auto flex min-h-dvh max-w-[520px] flex-col">
      <StudioHeader step={step} steps={2} title={step === 1 ? 'Choisis ton combattant' : 'Ta fiche de combat'} exit={initial.firstTime ? null : next} onBack={() => go(1)} />

      {step === 1 ? (
        <>
          <RingScene height={368} place="vestiaire" voile className="border-b-[5px] border-encre">
            <div className="absolute inset-x-0 bottom-1 flex justify-center">
              <div key={bd} className="animate-rise"><div className="bdx-idle" style={{ transformOrigin: '50% 94%' }}><BdFighter look={shown} pose="garde" w={236} title={`Aperçu : ${info.name}`} /></div></div>
            </div>
            <div className="stroke-text absolute left-4 top-3 font-display leading-none" aria-live="polite">
              <div className="text-[34px] text-soleil">{info.name}</div>
              <div className="mt-1 text-[17px]">{info.tag}</div>
            </div>
            {/* Son gros plan, dans une case de BD. */}
            <div className="absolute right-3 top-[66px] origin-top-right rotate-3 overflow-hidden rounded-lg border-[4px] border-encre bg-[linear-gradient(180deg,#E8287C,#F7893B_60%,#FFD23D)] shadow-[4px_4px_0_rgba(20,10,34,.6)] max-[359px]:scale-[.72]">
              <BdFace look={shown} expr="defi" size={92} flip />
            </div>
          </RingScene>

          <section className="flex flex-col gap-6 px-4 pb-6 pt-5">
            {/* Quatre par ligne ; la dernière, incomplète, est centrée. */}
            <div className="flex flex-wrap justify-center gap-2 max-[359px]:gap-1.5" role="group" aria-label="Ton combattant">
              {BD_KEYS.map((key) => (
                <button key={key} type="button" onClick={() => choose(key)} aria-pressed={key === bd}
                  className={`flex w-[calc(25%-6.5px)] min-w-0 flex-col overflow-hidden rounded-2xl max-[359px]:w-[calc(25%-5px)] border-[3px] border-encre text-center ${key === bd ? 'bg-soleil text-encre shadow-[0_0_0_3px_#FFD23D,0_8px_0_#140A22]' : 'bg-violet-2 shadow-[0_5px_0_#140A22]'}`}>
                  <span className="relative block h-[78px] w-full shrink-0 overflow-hidden border-b-[3px] border-encre bg-[linear-gradient(180deg,#E8287C,#F7893B_60%,#FFD23D)]">
                    <span className="absolute left-1/2 top-0.5 -ml-[63px]"><BdFighter look={key === bd ? shown : { who: key, color: null }} pose="garde" w={126} /></span>
                  </span>
                  <span className="grid flex-1 place-items-center px-0.5 py-1.5 font-display text-[14px] leading-[1.1] max-[359px]:text-[12.5px]">{BD_CAST[key].name}</span>
                </button>
              ))}
            </div>
            <div className="flex flex-col gap-3">
              <SectionTitle right={palette.find(([c]) => same(c, color))?.[1]}>Ta couleur</SectionTitle>
              <div className="grid grid-cols-7 justify-items-center gap-y-2.5 max-[359px]:grid-cols-4" role="group" aria-label="Couleur du masque, de la tenue et des gants">
                {palette.map(([c, l]) => {
                  const on = same(color, c);
                  return (
                    <button key={c} type="button" title={l} aria-label={l} aria-pressed={on} onClick={() => setColor(c)}
                      className="grid size-11 place-items-center rounded-full border-[3px] border-encre text-creme" style={{ background: c, boxShadow: on ? '0 0 0 3px #FFD23D' : '0 0 0 2px rgba(205,184,240,.4)' }}>
                      {on ? <Icon name="check" className="drop-shadow-[0_1px_0_#140A22] [&>path]:[stroke-width:4]" /> : null}
                    </button>
                  );
                })}
              </div>
            </div>
            <p className="text-[14px] leading-snug text-lilas">Tous les combattants sont masqués : on se reconnaît à son masque et à sa couleur. Ta silhouette réelle, elle, se suit sur ta courbe et à chaque « Transformation ! ».</p>
          </section>
        </>
      ) : (
        <>
          {/* La fiche prend vie : le nom de scène, le coup spécial et la phrase d'entrée se lisent sur la scène. */}
          <RingScene height={276} place="vestiaire" voile className="border-b-[5px] border-encre">
            <div className="absolute bottom-1 left-[max(-18px,50%-206px)]"><div className="bdx-idle" style={{ transformOrigin: '50% 94%' }}><BdFighter look={shown} pose="garde" w={184} title={`Aperçu : ${info.name}`} /></div></div>
            <div className="absolute bottom-0 left-[max(150px,50%-38px)] right-3 top-3 flex flex-col items-start justify-between pb-4">
              <div className="stroke-text max-w-full font-display leading-[1.05]">
                <div className="truncate text-[20px]">{name || 'Toi'}</div>
                <div className="line-clamp-2 break-words text-[27px] text-soleil">{nickname || info.name}</div>
              </div>
              <p className="bulle max-w-full text-[14px]! font-bold leading-tight!"><span className="line-clamp-4 break-words">{entrance || 'Que le meilleur perde\u00a0!'}</span></p>
              <Ribbon color="#E8287C" className="ml-1 [&>span]:align-top"><span className="block max-w-[min(100vw-196px,230px)] truncate">{superMove || info.move}</span></Ribbon>
            </div>
          </RingScene>

          <section className="flex flex-col gap-8 px-4 pb-6 pt-5">
            <div className="flex flex-col gap-4">
              <SectionTitle>Ton nom de scène</SectionTitle>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Ton prénom" value={name} onChange={setName} placeholder="Marc" autoComplete="given-name" maxLength={30} />
                <Field label="Surnom" value={nickname} onChange={setNickname} placeholder={info.name} maxLength={30} />
              </div>
              <Field label="Nom de ton coup spécial" value={superMove} onChange={setSuperMove} placeholder={info.move} maxLength={40} />
              <Field label="Phrase d'entrée, sur tes invitations (facultatif)" value={entrance} onChange={setEntrance} placeholder="Ce soir, je mange léger… et toi aussi !" maxLength={80} />
            </div>
            <div className="flex flex-col gap-4">
              <SectionTitle>Ta pesée</SectionTitle>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Taille (cm)" value={height} onChange={setHeight} inputMode="numeric" placeholder="175" />
                <Field label="Ton heure" value={weighTime} onChange={setWeighTime} type="time" />
              </div>
              {initial.firstTime ? (
                <Field label="Ton poids ce matin (kg) : ta première pesée" value={weight} onChange={setWeight} inputMode="decimal" placeholder="82,4" />
              ) : null}
              <p className="flex items-start gap-3 text-[13px] leading-snug text-lilas">
                <Sticker name="cadenas" size={40} />
                <span>{b ? <>Ton IMC : <b className="text-creme">{String(b).replace('.', ',')}</b> ({stageLabel(b)}). Toi seul le vois. </> : null}En mode pudique, taille et poids ne sont jamais montrés aux autres : ils voient des %, des PV et ton combattant masqué.</span>
              </p>
            </div>
          </section>
        </>
      )}

      <StudioFooter error={error}>
        {step === 1 ? (
          <button type="button" className="btn btn-soleil w-full text-[24px]" onClick={() => go(2)}>C’EST MOI !</button>
        ) : (
          <button type="button" className="btn btn-soleil w-full text-[24px]" disabled={pending || !name || !height} onClick={submit}>{pending ? 'Enregistrement…' : 'MONTER SUR LE RING'}</button>
        )}
      </StudioFooter>
    </div>
  );
}
