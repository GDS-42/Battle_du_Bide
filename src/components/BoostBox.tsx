'use client';
import { useState, useTransition } from 'react';
import { unstable_rethrow } from 'next/navigation';
import { updateBoost } from '@/app/actions/boost';
import { AGES, boostPct, DAYS, type BoostAnswers } from '@/lib/boost';
import { Icon } from './ui';

/**
 * Coup de pouce : deux questions facultatives, un bonus sur le crochet. `saved` : les dernières réponses, null si le joueur
 * n'a jamais répondu. Toucher une réponse déjà choisie la retire.
 */
export function BoostBox({ saved }: { saved: BoostAnswers | null }) {
  const [a, setA] = useState<BoostAnswers>(saved ?? { age: null, day: null });
  const [busy, start] = useTransition();
  const [note, setNote] = useState<'ok' | 'ko' | null>(null);
  const pct = boostPct(a);
  const same = !!saved && saved.age === a.age && saved.day === a.day;
  const none = !a.age && !a.day;
  const set = (next: Partial<BoostAnswers>) => { setA({ ...a, ...next }); setNote(null); };
  const save = () => start(async () => {
    const f = new FormData();
    if (a.age) f.set('age', a.age);
    if (a.day) f.set('day', a.day);
    try { await updateBoost(f); setNote('ok'); } catch (e) { unstable_rethrow(e); setNote('ko'); }
  });

  return (
    <div className="card flex flex-col gap-4 p-4">
      <p className="text-[14.5px] leading-snug">
        À effort égal, le poids descend moins vite quand on reste assis toute la journée, et un peu moins vite avec les années.
        Alors tes <b className="text-soleil">crochets</b> cognent un peu plus fort.
      </p>
      <div role="group" aria-label="Ton âge" className="flex flex-col gap-2">
        <span className="label">Ton âge</span>
        <div className="grid grid-cols-3 gap-1.5">
          {AGES.map((x) => <Choice key={x.key} on={a.age === x.key} onClick={() => set({ age: a.age === x.key ? null : x.key })} label={x.label} />)}
        </div>
      </div>
      <div role="group" aria-label="Tes journées, hors sport" className="flex flex-col gap-2">
        <span className="label">Tes journées, hors sport</span>
        <div className="flex flex-col gap-1.5">
          {DAYS.map((x) => <Choice key={x.key} on={a.day === x.key} onClick={() => set({ day: a.day === x.key ? null : x.key })} label={x.label} hint={x.hint} />)}
        </div>
      </div>
      <div className="flex items-center gap-3 border-t-2 border-prune pt-3">
        <div className="min-w-0 flex-1">
          <div className={`font-sans text-[30px] font-black italic leading-none ${pct ? 'text-soleil' : 'text-lilas'}`}>+{pct} %</div>
          <div className="mt-1 text-[13px] leading-snug text-lilas">sur chaque crochet</div>
        </div>
        <button type="button" onClick={save} disabled={busy || same} className={`btn min-h-12 px-5 text-base ${same ? 'btn-violet' : 'btn-soleil'}`}>
          {busy ? 'Enregistrement…' : same ? <><Icon name="check" size={18} /> C’est réglé</> : none ? (saved ? 'Tout effacer' : 'Non merci') : 'Enregistrer'}
        </button>
      </div>
      {note === 'ko' ? <p role="alert" className="text-sm text-[#FF8FA3]">Pas de réseau : rien n’a été enregistré. Réessaie dans un instant.</p> : null}
      {note === 'ok' ? <p role="status" className="text-sm text-neon">Enregistré. Ça compte dès ton prochain combat.</p> : null}
      <p className="flex gap-2 text-[13px] leading-snug text-lilas">
        <Icon name="lock" size={16} className="mt-px shrink-0" />
        <span>Facultatif. Tes rivaux voient le total, jamais tes réponses. Et ta taille ? Elle compte déjà : tous les coups sont en % de ton poids.</span>
      </p>
    </div>
  );
}

function Choice({ on, label, hint, onClick }: { on: boolean; label: string; hint?: string; onClick: () => void }) {
  return (
    <button type="button" aria-pressed={on} onClick={onClick}
      className={`min-h-12 cursor-pointer rounded-xl border-[2.5px] border-encre px-2.5 py-1.5 leading-tight ${hint ? 'flex flex-wrap content-center items-baseline gap-x-2 text-left' : 'text-center'} ${on ? 'bg-soleil text-encre shadow-[0_3px_0_#140A22]' : 'bg-[#4A2A78] shadow-[inset_0_2px_0_rgba(255,255,255,.14)]'}`}>
      <span className="text-[14.5px] font-bold">{label}</span>
      {hint ? <span className={`text-[13px] ${on ? '' : 'text-lilas'}`}>{hint}</span> : null}
    </button>
  );
}
