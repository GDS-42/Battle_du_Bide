'use client';
import Link from 'next/link';
import { useActionState, useEffect, useRef, useState } from 'react';
import { submitWeighIn, type WeighState } from '@/app/actions/weigh';
import { unstable_rethrow } from 'next/navigation';
import { Icon, Sticker } from '@/components/ui';
import { play } from '@/lib/sound';

const fmt = (n: number) => n.toLocaleString('fr-FR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const clamp = (n: number) => Math.min(350, Math.max(25, Math.round(n * 10) / 10));
/** Course du gant, de part et d'autre de la dernière pesée (kg) : assez courte pour viser au dixième près. */
const SPAN = 2;

/** Envoi de la pesée. Sans réseau, il échoue : on le dit sous le formulaire, le chiffre saisi reste en place. */
async function send(prev: WeighState, form: FormData): Promise<WeighState> {
  try { return await submitWeighIn(prev, form); } catch (e) { unstable_rethrow(e); return { error: 'Pas de réseau : ta pesée n’est pas partie. Réessaie dans un instant.' }; }
}

export function WeighForm({ initial, last, existing, rivals, fightTime, late, photoWord, noBattle }: {
  initial: number;
  last: number | null;
  existing: { weight: number; editable: boolean } | null;
  rivals: string[];
  fightTime: string | null;
  late: string[];
  photoWord: string | null;
  noBattle: boolean;
}) {
  const [state, action, pending] = useActionState<WeighState, FormData>(send, {});
  const [w, setW] = useState(clamp(initial));
  const [text, setText] = useState(fmt(clamp(initial)));
  const [editing, setEditing] = useState(false);
  const [photo, setPhoto] = useState(false);
  const set = (n: number) => { const v = clamp(n); setW(v); setText(fmt(v)); };
  const diff = last !== null ? Math.round((w - last) * 10) / 10 : null;

  const slider = clamp(initial);

  if (existing && !existing.editable) {
    return (
      <section className="flex flex-col gap-4 px-4 py-5">
        <div className="affiche flex items-center gap-4 px-4 py-3">
          <Sticker name="cloche" size={76} />
          <div className="min-w-0">
            <div className="font-display text-[19px] leading-tight">Pesée du jour enregistrée</div>
            <div className="font-sans text-[46px] font-black italic leading-none">{fmt(existing.weight)} <span className="text-[20px] not-italic">kg</span></div>
            <p className="text-[13px] leading-snug">Seule la première pesée du jour compte.</p>
          </div>
        </div>
        <Link href="/pesee/coup" className="btn btn-soleil w-full text-[22px]">VOIR MON COUP</Link>
      </section>
    );
  }

  return (
    <form action={action} onSubmit={() => play('pesee')} className="flex flex-col gap-4 px-4 py-5">
      <div className="card flex flex-col gap-3 px-4 pb-4 pt-4">
        <div className="flex w-full items-center justify-between gap-2">
          <Step label="Retirer 100 grammes" sign="−" onStep={() => set(w - 0.1)} />
          {editing ? (
            <input
              autoFocus
              inputMode="decimal"
              className="w-[180px] rounded-xl border-[3px] border-soleil bg-encre text-center font-sans text-[54px] font-black italic leading-none text-creme"
              value={text}
              aria-label="Poids en kilos"
              onChange={(e) => { setText(e.target.value); const n = Number(e.target.value.replace(',', '.')); if (Number.isFinite(n) && n > 0) setW(clamp(n)); }}
              onBlur={() => { setEditing(false); setText(fmt(w)); }}
            />
          ) : (
            <button type="button" onClick={() => setEditing(true)} className={`font-sans font-black italic leading-none text-soleil ${w >= 100 ? 'text-[50px] max-[389px]:text-[41px] max-[359px]:text-[38px] max-[359px]:[&>span]:block' : 'text-[66px] max-[359px]:text-[52px]'}`} aria-label={`${fmt(w)} kilos, toucher pour saisir`}>
              {fmt(w)}<span className="ml-1 text-[22px] not-italic text-lilas">kg</span>
            </button>
          )}
          <Step label="Ajouter 100 grammes" sign="+" onStep={() => set(w + 0.1)} />
        </div>
        <input type="range" min={clamp(slider - SPAN)} max={clamp(slider + SPAN)} step={0.1} value={w} onChange={(e) => set(Number(e.target.value))}
          className="gant" aria-label="Ajuster le poids" aria-valuetext={`${fmt(w)} kilos`} />
        <p className="text-center text-[13px] leading-snug text-lilas">
          {last !== null ? <>Dernière pesée : <b className="text-creme">{fmt(last)} kg</b>{diff ? ` (${diff > 0 ? '+' : '−'}${fmt(Math.abs(diff))})` : ''}. </> : null}
          Glisse le gant, ou touche le chiffre pour l’écrire.
        </p>
        <input type="hidden" name="weight" value={String(w)} />
      </div>

      <input className="field" name="comment" maxLength={140} placeholder="Un mot pour tes rivaux ? (facultatif)" aria-label="Un mot pour tes rivaux, facultatif" autoComplete="off" />

      {photoWord ? (
        <label className="card-line flex cursor-pointer items-center gap-3 px-3 py-2.5">
          <span className="grid size-12 shrink-0 place-items-center rounded-full border-[3px] border-encre bg-[#4A2A78]"><Icon name={photo ? 'check' : 'camera'} size={22} /></span>
          <span className="min-w-0 text-[14px] leading-snug"><b>{photo ? 'Photo prête' : 'Ajouter la photo (facultatif)'}</b><br />
            <span className="text-lilas">Écris <b className="text-soleil">{photoWord}</b> sur un papier posé à côté du chiffre.</span></span>
          <input type="file" name="photo" accept="image/*" capture="environment" className="sr-only" onChange={(e) => setPhoto(!!e.target.files?.length)} />
        </label>
      ) : null}

      {late.length ? (
        <p role="note" className="rounded-xl border-2 border-orange bg-encre px-3 py-2 text-[14px] leading-snug">
          Le combat du soir est déjà passé pour {late.join(', ')} : cette pesée ne frappera pas ce soir, mais elle sauve ta série et met ta tendance à jour.
        </p>
      ) : null}
      {state.error ? <p role="alert" className="text-sm text-[#FF8FA3]">{state.error}</p> : null}
      <button className="btn btn-soleil w-full text-[24px]" disabled={pending}>{pending ? 'Pesée…' : existing ? 'CORRIGER MA PESÉE' : 'VALIDER MA PESÉE'}</button>

      {rivals.length ? (
        <div className="flex items-center gap-3 px-1">
          <Sticker name="cadenas" size={42} />
          <p className="text-[14px] leading-snug"><b>{rivals.join(', ')}</b> {rivals.length > 1 ? 'se sont déjà pesés' : "s'est déjà pesé(e)"}. <span className="text-lilas">{fightTime ? `Résultat secret jusqu'à ${fightTime.replace(':', ' h ')}.` : 'Résultat secret jusqu’au combat.'}</span></p>
        </div>
      ) : null}
      {noBattle ? <p className="text-[14px] leading-snug text-lilas">Tu n'as pas de battle en cours : ta pesée sert à suivre ta tendance et ta silhouette.</p> : null}
      <p className="text-center text-[12.5px] text-lilas">Seule la première pesée du jour compte. Correction possible pendant 10 min.</p>
    </form>
  );
}

/** Bouton − ou + : un appui, 100 g ; maintenu, il défile. */
function Step({ label, sign, onStep }: { label: string; sign: string; onStep: () => void }) {
  const step = useRef(onStep);
  const timers = useRef<{ wait?: ReturnType<typeof setTimeout>; run?: ReturnType<typeof setInterval> }>({});
  useEffect(() => { step.current = onStep; });
  const stop = () => { clearTimeout(timers.current.wait); clearInterval(timers.current.run); };
  useEffect(() => stop, []);
  const press = () => {
    stop();
    step.current();
    timers.current.wait = setTimeout(() => { timers.current.run = setInterval(() => step.current(), 80); }, 420);
  };
  return (
    <button type="button" aria-label={label} onPointerDown={press} onPointerUp={stop} onPointerLeave={stop} onPointerCancel={stop} onContextMenu={(e) => e.preventDefault()}
      onClick={(e) => { if (e.detail === 0) step.current(); }} // au clavier : pas d'appui du doigt, seulement un clic
      className="grid size-14 shrink-0 touch-manipulation select-none place-items-center rounded-full border-[3px] border-encre bg-[#4A2A78] pb-1 font-sans text-[30px] font-black shadow-[inset_0_3px_0_rgba(255,255,255,.18),0_4px_0_#140A22] active:translate-y-[2px]">{sign}</button>
  );
}
