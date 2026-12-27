'use client';
import { useActionState, useEffect, useRef, useState } from 'react';
import { createBattle, type CreateState } from '@/app/actions/battle';
import { Mystere } from '@/components/Mystere';
import { Fighter } from '@/components/Fighter';
import { Icon, Ribbon, RingScene, SectionTitle, Sticker } from '@/components/ui';
import type { StickerName } from '@/lib/art';
import type { BdKey, FighterRender } from '@/lib/fighter/types';
import { addDays, prettyDate } from '@/lib/time';

const FORMATS = [
  { v: 'duel', t: 'Duel', art: 'gants', d: 'Un contre un, le format roi.' },
  { v: 'tournoi', t: 'Tournoi', art: 'coupe', d: '3 à 8 joueurs, un adversaire par semaine.' },
  { v: 'equipes', t: 'Équipes', art: 'masque', d: 'Binômes : couples contre couples, potes contre potes.' }
] as const;
const STAKES = [
  { v: 'gage', t: 'Un gage', art: 'serviette', recap: 'un gage' },
  { v: 'cagnotte', t: 'Une cagnotte', art: 'cagnotte', recap: 'une cagnotte' },
  { v: 'aucun', t: "L'honneur", art: 'lauriers', recap: "l'honneur" }
] as const;

type Format = (typeof FORMATS)[number]['v'];
type Stake = (typeof STAKES)[number]['v'];
type StartChoice = 'tonight' | 'tomorrow' | 'monday' | 'custom';

/**
 * Création d'une battle. En haut, l'affiche se compose en direct ; dessous, quatre groupes : l'affiche, le calendrier,
 * l'enjeu, l'ambiance. Tout a une valeur par défaut : on peut ouvrir le ring sans rien toucher.
 */
export function CreateForm({ me, today, nowTime, monday, maxDate, defaultName }: {
  me: FighterRender;
  /** Date du jour et heure actuelle (HH:MM) dans le fuseau du joueur, prochain lundi, date limite. */
  today: string; nowTime: string; monday: string; maxDate: string; defaultName: string;
}) {
  const [state, action, pending] = useActionState<CreateState, FormData>(createBattle, {});
  const [name, setName] = useState(defaultName);
  const [format, setFormat] = useState<Format>('duel');
  const [stake, setStake] = useState<Stake>('gage');
  const [fightTime, setFightTime] = useState('21:00');
  const [rounds, setRounds] = useState('8');
  const [choice, setChoice] = useState<StartChoice>('tomorrow');
  const tomorrow = addDays(today, 1);
  const [custom, setCustom] = useState(tomorrow);
  // « Ce soir » n'a de sens que si l'heure du combat n'est pas passée.
  const tonightOk = fightTime > nowTime;
  const effective: StartChoice = choice === 'tonight' && !tonightOk ? 'tomorrow' : choice;
  const startDate = effective === 'tonight' ? today : effective === 'tomorrow' ? tomorrow : effective === 'monday' ? monday : custom || tomorrow;
  const starts: [StartChoice, string][] = [
    ['tonight', 'Ce soir'], ['tomorrow', 'Demain'],
    ...(monday > tomorrow ? [['monday', `Lundi ${prettyDate(monday, false)}`] as [StartChoice, string]] : []),
    ['custom', 'Autre date']
  ];
  const time = fightTime.replace(':', ' h ');
  const chosen = FORMATS.find((f) => f.v === format)!;

  // React vide le formulaire après chaque envoi, même refusé : on garde les choix du joueur quand le serveur renvoie une erreur.
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => {
    const el = form.current, keep = (e: Event) => e.preventDefault();
    el?.addEventListener('reset', keep);
    return () => el?.removeEventListener('reset', keep);
  }, []);

  return (
    <form ref={form} action={action} className="flex flex-col">
      <Affiche me={me} format={format} name={name} />

      <div className="flex flex-col gap-8 px-4 pb-6 pt-5">
        <section className="flex flex-col gap-4">
          <SectionTitle>L'affiche</SectionTitle>
          <label className="flex flex-col gap-2"><span className="label">Nom de la battle</span>
            <input className="field font-bold" name="name" value={name} onChange={(e) => setName(e.target.value)} maxLength={40} required /></label>
          <fieldset className="flex min-w-0 flex-col gap-2.5">
            <legend className="label mb-2">Format</legend>
            <div className="grid grid-cols-3 gap-2">
              {FORMATS.map((f) => (
                <Radio key={f.v} name="format" value={f.v} checked={format === f.v} onChange={() => setFormat(f.v)} className="tuile min-h-[112px]! justify-center!">
                  <Sticker name={f.art} size={58} /><strong>{f.t}</strong>
                </Radio>
              ))}
            </div>
            <p className="text-[14px] leading-snug text-lilas">{chosen.d}</p>
          </fieldset>
          {format === 'tournoi' ? (
            <Pills key="tournoi" name="maxPlayers" label="Joueurs maximum" cols="grid-cols-6" options={[3, 4, 5, 6, 7, 8].map((n) => [String(n), String(n)])} defaultValue="8" />
          ) : format === 'equipes' ? (
            <>
              <Pills key="equipes" name="maxPlayers" label="Nombre d'équipes de 2" cols="grid-cols-3" options={[['4', '2 équipes'], ['6', '3 équipes'], ['8', '4 équipes']]} defaultValue="4" />
              <div className="grid grid-cols-2 gap-2">
                <input className="field" name="team1" aria-label="Nom de ton équipe" placeholder="Ton équipe" maxLength={24} />
                <input className="field" name="team2" aria-label="Nom de l'équipe 2" placeholder="Équipe 2" maxLength={24} />
              </div>
            </>
          ) : <input type="hidden" name="maxPlayers" value="2" />}
        </section>

        <section className="flex flex-col gap-4">
          <SectionTitle>Le calendrier</SectionTitle>
          <div className="flex flex-col gap-2">
            <span className="label" id="start-label">Premier combat</span>
            <div className="grid grid-cols-2 gap-2" role="group" aria-labelledby="start-label">
              {starts.map(([v, l]) => (
                <button type="button" key={v} className="pill min-h-11 px-2 disabled:opacity-40" aria-pressed={effective === v}
                  disabled={v === 'tonight' && !tonightOk} onClick={() => setChoice(v)}>{l}</button>
              ))}
            </div>
            {effective === 'custom' ? (
              <input className="field" type="date" aria-label="Date du premier combat" value={custom} min={today} max={maxDate}
                onChange={(e) => setCustom(e.target.value)} required />
            ) : null}
            <input type="hidden" name="startDate" value={startDate} />
          </div>
          <fieldset className="min-w-0">
            <legend className="label mb-2">Durée</legend>
            <div className="grid grid-cols-3 gap-2">
              {(['4', '8', '12'] as const).map((n) => (
                <Radio key={n} name="rounds" value={n} checked={rounds === n} onChange={() => setRounds(n)} className="tuile min-h-[84px]! justify-center!">
                  <span className="font-sans text-[32px] font-black italic leading-none">{n}</span>
                  <small>{n === '8' ? 'semaines, l’idéal' : 'semaines'}</small>
                </Radio>
              ))}
            </div>
          </fieldset>
          <label className="flex items-center gap-3">
            <Sticker name="reveil" size={44} />
            <span className="min-w-0 flex-1 font-display text-[18px] leading-tight">Chaque soir à</span>
            <input className="field w-[144px]! text-center font-bold" type="time" name="fightTime" value={fightTime} onChange={(e) => setFightTime(e.target.value)} required />
          </label>
        </section>

        <section className="flex flex-col gap-4">
          <SectionTitle>L'enjeu</SectionTitle>
          <div className="grid grid-cols-3 gap-2" role="group" aria-label="Enjeu">
            {STAKES.map((s) => (
              <button type="button" key={s.v} className="tuile min-h-[112px]! justify-center!" data-ton={stake === s.v ? 'soleil' : undefined} aria-pressed={stake === s.v} onClick={() => setStake(s.v)}>
                <Sticker name={s.art} size={56} /><strong className="text-[16px]! max-[359px]:text-[14px]!">{s.t}</strong>
              </button>
            ))}
          </div>
          {stake === 'gage' ? <label className="flex flex-col gap-2"><span className="label">Le gage</span><input className="field" name="stakeText" placeholder="Le perdant paie le resto" maxLength={120} /></label> : null}
          {stake === 'cagnotte' ? (
            <>
              <div className="grid grid-cols-2 gap-2">
                <label className="flex flex-col gap-2"><span className="label">Mise (€)</span>
                  <input className="field" name="potEuros" type="number" inputMode="numeric" min={1} max={1000} step={1} defaultValue={20} /></label>
                <label className="flex flex-col gap-2"><span className="label">Objectif (%)</span>
                  <input className="field" name="potObjective" type="number" inputMode="decimal" min={1} max={30} step={0.5} defaultValue={5} /></label>
              </div>
              <fieldset className="min-w-0">
                <legend className="label mb-2">Qui gagne la cagnotte ?</legend>
                <div className="grid gap-2">
                  <Card name="potMode" value="objectif" art="marches" title="Ceux qui atteignent l'objectif" defaultChecked>Conseillé : tout le monde peut gagner.</Card>
                  <Card name="potMode" value="winner" art="ceinture" title="Le vainqueur rafle tout">Pour les durs.</Card>
                </div>
              </fieldset>
              <p className="text-[13px] leading-snug text-lilas">La mise est par joueur, l'objectif en % du poids de départ. L'app note les mises et calcule qui doit quoi à qui. Vous vous payez entre vous (Lydia, Wero, espèces).</p>
            </>
          ) : null}
          {stake === 'aucun' ? <p className="text-[14px] leading-snug text-lilas">Pas d'argent, pas de gage : juste la ceinture, et le droit de chambrer.</p> : null}
        </section>

        <section className="flex flex-col gap-4">
          <SectionTitle>L'ambiance</SectionTitle>
          <fieldset className="min-w-0">
            <legend className="label mb-2">Ce que voient les autres</legend>
            <div className="grid gap-2">
              <Card name="privacy" value="pudique" art="cadenas" title="Pudique" defaultChecked>On voit des %, jamais de kilos.</Card>
              <Card name="privacy" value="transparent" art="natation" title="Transparent">Les kilos sont visibles.</Card>
            </div>
          </fieldset>
          <fieldset className="min-w-0">
            <legend className="label mb-2">Ton du commentateur</legend>
            <div className="grid grid-cols-2 gap-2 max-[359px]:grid-cols-1">
              <Card name="tone" value="bon" art="micro" title="Bon enfant" defaultChecked />
              <Card name="tone" value="trash" art="eclair" title="Trash talk">Entre potes.</Card>
            </div>
          </fieldset>
          <label className="flex min-h-11 cursor-pointer items-start gap-3 text-[14px] leading-snug text-lilas">
            <input type="checkbox" name="photoProof" className="mt-px size-6 shrink-0 [color-scheme:dark] accent-[#FFD23D]" />
            <span><b className="text-creme">Photo de la balance</b> en option, avec le « mot du jour » (visible en mode transparent).</span>
          </label>
        </section>

        {/* Ce que ça donne, avant d'ouvrir. */}
        <section className="affiche flex flex-col gap-3 px-4 pb-5 pt-4" aria-label="Récapitulatif">
          <div className="flex items-center gap-3">
            <Sticker name="cloche" size={60} />
            <div className="min-w-0">
              <p className="font-display text-[21px] leading-tight">{startDate === today ? 'Ce soir' : startDate === tomorrow ? 'Demain' : cap(prettyDate(startDate))} à {time}, ça cogne.</p>
              <p className="mt-0.5 text-[14px] leading-snug">{chosen.t}, {rounds} rounds de 7 jours, pour {STAKES.find((s) => s.v === stake)!.recap}. Fin le {prettyDate(addDays(startDate, Number(rounds) * 7 - 1))}.</p>
            </div>
          </div>
          <p className="border-t-2 border-encre/20 pt-2.5 text-[14px] leading-snug">
            {startDate > today ? 'D’ici là, c’est l’échauffement : tes pesées fixent ton poids de départ.' : 'Pèse-toi avant le combat : cette pesée sera ton poids de départ.'}
          </p>
          {state.error ? <p role="alert" className="flex items-center gap-2 rounded-xl border-2 border-encre bg-rouge px-3 py-2 text-[14px] font-bold text-white"><Icon name="bell" size={18} className="shrink-0" />{state.error}</p> : null}
          <button className="btn btn-soleil w-full text-[25px]" disabled={pending}>{pending ? 'Ouverture…' : 'OUVRIR LE RING'}</button>
        </section>
      </div>
    </form>
  );
}

const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

/** L'affiche en direct : toi devant, et autant de silhouettes mystère que le format appelle d'adversaires. */
function Affiche({ me, format, name }: { me: FighterRender; format: Format; name: string }) {
  const bd = !!me.sprite;
  // Une silhouette par place : décalage depuis le bord de son camp, hauteur sur le tapis, taille.
  const foes: { who: BdKey; x: number; y: number; w: number }[] = format === 'tournoi'
    ? [{ who: 'fusee', x: 78, y: 34, w: 104 }, { who: 'bulldozer', x: -20, y: 30, w: 112 }, { who: 'tornado', x: 26, y: 8, w: 132 }]
    : format === 'equipes' ? [{ who: 'fusee', x: -20, y: 28, w: 120 }, { who: 'tornado', x: 30, y: 8, w: 138 }] : [{ who: 'tornado', x: -4, y: 8, w: 146 }];
  return (
    <RingScene height={300} voile className="border-b-[5px] border-encre">
      <div className="absolute inset-x-4 top-3 z-10 flex flex-col items-center gap-1.5 text-center">
        <Ribbon>{format === 'duel' ? 'DUEL AU SOMMET' : format === 'tournoi' ? 'GRAND TOURNOI' : 'COMBAT PAR ÉQUIPES'}</Ribbon>
        <p className="stroke-text line-clamp-2 max-w-full text-balance break-words font-display text-[24px] leading-[1.05]" aria-hidden>{name || '…'}</p>
      </div>
      <div className="absolute inset-0" aria-hidden>
        {format === 'equipes' ? <div className="absolute bottom-[28px] left-[max(-20px,50%-206px)]"><Mystere bd={bd} who="bulldozer" w={120} flip={false} /></div> : null}
        <div className="absolute bottom-2" style={{ left: format === 'equipes' ? 'max(30px, 50% - 156px)' : 'max(-4px, 50% - 190px)' }}>
          <div className="bdx-idle" style={{ transformOrigin: '50% 94%' }}><Fighter cfg={{ ...me, w: 156 }} /></div>
        </div>
        {foes.map((f) => (
          <div key={`${format}-${f.who}`} className="absolute animate-rise" style={{ right: `max(${f.x}px, 50% - ${186 - f.x}px)`, bottom: f.y }}><Mystere bd={bd} who={f.who} w={f.w} /></div>
        ))}
      </div>
    </RingScene>
  );
}

const FOCUS = 'has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-soleil';

/** Un vrai bouton radio, caché dans sa tuile : elle s'allume quand il est coché, et le clavier marche. */
function Radio({ name, value, checked, defaultChecked, onChange, className, children }: {
  name: string; value: string; checked?: boolean; defaultChecked?: boolean; onChange?: () => void; className: string; children: React.ReactNode;
}) {
  return (
    <label className={`relative cursor-pointer has-checked:bg-soleil has-checked:text-encre has-checked:shadow-[inset_0_3px_0_rgba(255,255,255,.45),inset_0_-5px_0_rgba(20,10,34,.16)] ${FOCUS} ${className}`}>
      <input type="radio" name={name} value={value} checked={checked} defaultChecked={defaultChecked} onChange={onChange} className="sr-only" />
      {children}
    </label>
  );
}

/** Choix en carte : vignette, titre, une phrase. */
function Card({ art, title, children, ...radio }: { name: string; value: string; defaultChecked?: boolean; art: StickerName; title: string; children?: React.ReactNode }) {
  return (
    <Radio {...radio} className="flex min-h-[68px] items-center gap-2.5 rounded-2xl border-[3px] border-encre bg-encre px-2.5 py-2 shadow-[inset_0_0_0_2px_#5A2A7A]">
      <Sticker name={art} size={46} />
      <span className="min-w-0">
        <span className="block font-display text-[17px] leading-tight">{title}</span>
        {children ? <span className="block text-[13px] leading-snug">{children}</span> : null}
      </span>
    </Radio>
  );
}

/** Choix courts sur une ligne. */
function Pills({ name, label, cols, options, defaultValue }: { name: string; label: string; cols: string; options: (readonly [string, string])[]; defaultValue: string }) {
  return (
    <fieldset className="min-w-0">
      <legend className="label mb-2">{label}</legend>
      <div className={`grid gap-1 ${cols}`}>
        {options.map(([v, l]) => (
          <Radio key={v} name={name} value={v} defaultChecked={v === defaultValue} className="pill grid min-h-11 place-items-center px-0! has-checked:shadow-[0_3px_0_#140A22]!">{l}</Radio>
        ))}
      </div>
    </fieldset>
  );
}
